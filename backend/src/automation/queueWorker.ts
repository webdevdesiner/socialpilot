import { PrismaClient } from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import { AutomationEngine } from './engine.js';
import type { NormalizedEvent } from './types.js';

const BACKOFF_MS = [1000, 5000, 15000];

export function startQueueWorker(prisma: PrismaClient, env: AppEnv) {
  const engine = new AutomationEngine(prisma, env);

  const tick = async () => {
    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    const limit = settings?.rateLimitPerMinute ?? 30;

    const since = new Date(Date.now() - 60_000);
    const processedLastMinute = await prisma.jobQueue.count({
      where: { status: 'done', updatedAt: { gte: since } },
    });
    if (processedLastMinute >= limit) return;

    const job = await prisma.jobQueue.findFirst({
      where: { status: 'pending', scheduledAt: { lte: new Date() } },
      orderBy: { scheduledAt: 'asc' },
    });
    if (!job) return;

    await prisma.jobQueue.update({
      where: { id: job.id },
      data: { status: 'processing' },
    });

    try {
      if (job.type === 'automation_event') {
        const event = JSON.parse(job.payload) as NormalizedEvent;
        await engine.processEvent(event);
      }
      await prisma.jobQueue.update({
        where: { id: job.id },
        data: { status: 'done', lastError: null },
      });
    } catch (err) {
      const attempts = job.attempts + 1;
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      const delay = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)];
      await prisma.jobQueue.update({
        where: { id: job.id },
        data: {
          status: attempts >= 5 ? 'failed' : 'pending',
          attempts,
          lastError: message.slice(0, 500),
          scheduledAt: new Date(Date.now() + delay),
        },
      });
    }
  };

  setInterval(() => {
    void tick();
  }, 800);
}