import { Router, raw } from 'express';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import { verifyHubSignature } from '../lib/webhookSignature.js';
import { normalizeInstagramWebhook } from '../automation/normalizeWebhook.js';
import { auditWebhookVerify } from '../lib/webhookVerifyAudit.js';

export function webhookRoutes(prisma: PrismaClient, env: AppEnv) {
  const router = Router();

  router.get('/instagram', (req, res) => {
    const mode = (req.query['hub.mode'] ?? req.query['hub_mode']) as string | undefined;
    const tokenRaw = (req.query['hub.verify_token'] ?? req.query['hub_verify_token']) as
      | string
      | undefined;
    const challenge = (req.query['hub.challenge'] ?? req.query['hub_challenge']) as
      | string
      | undefined;

    const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
    const expected = env.META_WEBHOOK_VERIFY_TOKEN.trim();
    const tokenMatch = mode === 'subscribe' && token.length > 0 && token === expected;
    const challengeStr = String(challenge ?? '');

    if (tokenMatch) {
      auditWebhookVerify(req, {
        hubMode: mode,
        tokenMatch: true,
        status: 200,
        challengeLength: challengeStr.length,
      });
      res.status(200).type('text/plain').send(challengeStr);
      return;
    }

    auditWebhookVerify(req, {
      hubMode: mode,
      tokenMatch: false,
      status: 403,
      challengeLength: challengeStr.length,
    });
    res.sendStatus(403);
  });

  router.post(
    '/instagram',
    raw({ type: 'application/json' }),
    async (req, res) => {
      const rawBody = req.body as Buffer;
      const sig = req.header('X-Hub-Signature-256');

      if (env.META_APP_SECRET) {
        if (!verifyHubSignature(rawBody, sig, env.META_APP_SECRET)) {
          res.sendStatus(403);
          return;
        }
      } else if (env.NODE_ENV === 'production') {
        res.status(503).json({ error: 'META_APP_SECRET não configurado' });
        return;
      }

      let payload: unknown;
      try {
        payload = JSON.parse(rawBody.toString('utf8'));
      } catch {
        res.sendStatus(400);
        return;
      }

      const externalId = crypto.createHash('sha256').update(rawBody).digest('hex');

      try {
        await prisma.webhookEvent.create({
          data: {
            externalId,
            objectType: (payload as { object?: string }).object ?? 'unknown',
            field: extractFirstField(payload),
            payload: rawBody.toString('utf8'),
            instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
          },
        });
      } catch {
        res.sendStatus(200);
        return;
      }

      res.sendStatus(200);

      await prisma.settings.update({
        where: { id: 1 },
        data: { webhookLastReceivedAt: new Date() },
      });

      const events = normalizeInstagramWebhook(payload);
      for (const event of events) {
        await prisma.jobQueue.create({
          data: {
            type: 'automation_event',
            payload: JSON.stringify(event),
          },
        });
      }
    },
  );

  return router;
}

function extractFirstField(payload: unknown): string | null {
  const p = payload as { entry?: { changes?: { field?: string }[] }[] };
  return p.entry?.[0]?.changes?.[0]?.field ?? null;
}