import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const automations = await p.automation.findMany();
const exec = await p.automationExecution.findMany({
  orderBy: { createdAt: 'desc' },
  take: 15,
  include: { automation: { select: { name: true } } },
});
const settings = await p.settings.findUnique({ where: { id: 1 } });
const queue = await p.webhookEvent.count();
console.log(JSON.stringify({ automations, exec, settings, webhookEventCount: queue }, null, 2));
await p.$disconnect();