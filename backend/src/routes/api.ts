import { Router } from 'express';
import { z } from 'zod';
import {
  AutomationActionType,
  AutomationStatus,
  AutomationTriggerType,
  PrismaClient,
} from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import { requireAuth } from '../lib/auth.js';
import {
  getConversationMessages,
  getWebhookSubscriptionStatus,
  listComments,
  listConversations,
  listMedia,
  sendDm,
  subscribeWebhooks,
  testConnection,
} from '../services/metaClient.js';
import type { NormalizedEvent } from '../automation/types.js';

const automationSchema = z.object({
  name: z.string().min(1),
  triggerType: z.nativeEnum(AutomationTriggerType),
  keywords: z.string().optional().nullable(),
  mediaId: z.string().optional().nullable(),
  responseText: z.string().min(1),
  actionType: z.nativeEnum(AutomationActionType),
  priority: z.number().int().min(0).max(9999).default(100),
  status: z.nativeEnum(AutomationStatus).default(AutomationStatus.INACTIVE),
});

export function apiRoutes(prisma: PrismaClient, env: AppEnv) {
  const router = Router();
  router.use(requireAuth(env));

  router.get('/dashboard', async (_req, res) => {
    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    const connection = await testConnection(env);
    const subscription = await getWebhookSubscriptionStatus(env, env.INSTAGRAM_ACCOUNT_ID);
    const subscribedFields = subscription.data?.data?.[0]?.subscribed_fields;
    const webhookSubscribed =
      Boolean(subscription.ok && subscribedFields && subscribedFields.length > 0) ||
      Boolean(settings?.webhookSubscribed);

    if (webhookSubscribed && settings && !settings.webhookSubscribed) {
      await prisma.settings.update({
        where: { id: 1 },
        data: { webhookSubscribed: true },
      });
    }

    const [
      inboundCount,
      outboundCount,
      activeAutomations,
      recentExecutions,
      webhookEvents,
      automations,
    ] = await Promise.all([
      prisma.message.count({ where: { direction: 'INBOUND' } }),
      prisma.message.count({ where: { direction: 'OUTBOUND' } }),
      prisma.automation.count({ where: { status: AutomationStatus.ACTIVE } }),
      prisma.automationExecution.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { automation: { select: { name: true } } },
      }),
      prisma.webhookEvent.count({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } },
      }),
      prisma.automation.findMany({
        orderBy: { priority: 'asc' },
        select: {
          id: true,
          name: true,
          status: true,
          triggerType: true,
          priority: true,
        },
      }),
    ]);

    res.json({
      connection,
      stats: {
        messagesReceived: inboundCount,
        messagesSent: outboundCount,
        activeAutomations,
        webhookEventsWeek: webhookEvents,
      },
      settings: {
        automationsPaused: settings?.automationsPaused ?? false,
        dryRun: settings?.dryRun ?? true,
        webhookLastReceivedAt: settings?.webhookLastReceivedAt,
        webhookSubscribed,
        subscribedFields: subscribedFields ?? [],
      },
      automations,
      recentExecutions,
    });
  });

  router.get('/connection/test', async (_req, res) => {
    res.json(await testConnection(env));
  });

  router.get('/automations', async (_req, res) => {
    const items = await prisma.automation.findMany({ orderBy: { priority: 'asc' } });
    res.json(items);
  });

  router.post('/automations', async (req, res) => {
    const parsed = automationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const item = await prisma.automation.create({ data: parsed.data });
    res.status(201).json(item);
  });

  router.put('/automations/:id', async (req, res) => {
    const parsed = automationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const item = await prisma.automation.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(item);
  });

  router.delete('/automations/:id', async (req, res) => {
    await prisma.automation.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  });

  router.patch('/automations/:id/status', async (req, res) => {
    const schema = z.object({ status: z.nativeEnum(AutomationStatus) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Status inválido' });
      return;
    }
    const item = await prisma.automation.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
    });
    res.json(item);
  });

  router.get('/messages/conversations', async (_req, res) => {
    const local = await prisma.conversation.findMany({
      orderBy: { lastMessageAt: 'desc' },
      take: 50,
      include: {
        messages: {
          orderBy: { sentAt: 'desc' },
          take: 1,
          select: {
            text: true,
            sentAt: true,
            direction: true,
            source: true,
            dryRun: true,
          },
        },
      },
    });

    const remote = await listConversations(env, env.INSTAGRAM_ACCOUNT_ID);
    res.json({
      local: local.map((c) => ({
        ...c,
        displayName: c.participantUsername ?? `Contato ${c.participantIgsid.slice(-6)}`,
        lastMessage: c.messages[0] ?? null,
      })),
      remote: remote.ok ? remote.data?.data : [],
      remoteError: remote.error?.message,
    });
  });

  router.get('/messages/conversations/:id', async (req, res) => {
    const messages = await prisma.message.findMany({
      where: { conversationId: req.params.id },
      orderBy: { sentAt: 'asc' },
    });
    const remote = await getConversationMessages(env, req.params.id);
    res.json({ local: messages, remote: remote.data?.messages?.data ?? [], remoteError: remote.error?.message });
  });

  router.post('/messages/conversations/:id/send', async (req, res) => {
    const schema = z.object({ text: z.string().min(1).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Texto inválido' });
      return;
    }

    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    const dryRun = settings?.dryRun ?? true;

    const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id } });
    if (!conversation) {
      res.status(404).json({ error: 'Conversa não encontrada' });
      return;
    }

    if (dryRun) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: 'OUTBOUND',
          source: 'MANUAL',
          text: parsed.data.text,
          dryRun: true,
        },
      });
      res.json({ ok: true, simulated: true });
      return;
    }

    const result = await sendDm(
      env,
      env.INSTAGRAM_ACCOUNT_ID,
      conversation.participantIgsid,
      parsed.data.text,
    );
    if (!result.ok) {
      res.status(502).json({ error: result.error?.message ?? 'Falha ao enviar' });
      return;
    }

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'OUTBOUND',
        source: 'MANUAL',
        text: parsed.data.text,
        dryRun: false,
      },
    });
    res.json({ ok: true, simulated: false });
  });

  router.patch('/messages/conversations/:id', async (req, res) => {
    const schema = z.object({
      automationPaused: z.boolean().optional(),
      needsHuman: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos' });
      return;
    }
    const conv = await prisma.conversation.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(conv);
  });

  router.get('/media', async (_req, res) => {
    const result = await listMedia(env, env.INSTAGRAM_ACCOUNT_ID);
    res.json({
      items: result.data?.data ?? [],
      error: result.error?.message,
    });
  });

  router.get('/media/:id/comments', async (req, res) => {
    const result = await listComments(env, req.params.id);
    res.json({
      items: result.data?.data ?? [],
      error: result.error?.message,
    });
  });

  router.get('/history', async (req, res) => {
    const take = Math.min(Number(req.query.limit ?? 100), 200);
    const { automationId, result, from, to } = req.query;
    const where: Record<string, unknown> = {};
    if (typeof automationId === 'string' && automationId) where.automationId = automationId;
    if (typeof result === 'string' && result) where.result = result;
    if (from || to) {
      where.createdAt = {
        ...(typeof from === 'string' ? { gte: new Date(from) } : {}),
        ...(typeof to === 'string' ? { lte: new Date(to) } : {}),
      };
    }
    const items = await prisma.automationExecution.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: { automation: { select: { name: true } } },
    });
    res.json(items);
  });

  router.get('/settings', async (_req, res) => {
    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    const connection = await testConnection(env);
    const subscription = await getWebhookSubscriptionStatus(env, env.INSTAGRAM_ACCOUNT_ID);
    res.json({
      settings,
      envInfo: {
        graphVersion: env.META_GRAPH_VERSION,
        instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
        instagramUsername: env.INSTAGRAM_USERNAME,
        metaAppId: env.META_APP_ID,
        metaConfigId: env.META_CONFIG_ID,
        appBaseUrl: env.APP_BASE_URL,
        automationDryRunEnv: env.AUTOMATION_DRY_RUN,
        hasAppSecret: Boolean(env.META_APP_SECRET),
      },
      connection,
      webhookSubscription: subscription.data?.data ?? [],
      webhookSubscriptionError: subscription.error?.message,
    });
  });

  router.patch('/settings', async (req, res) => {
    const schema = z.object({
      automationsPaused: z.boolean().optional(),
      dryRun: z.boolean().optional(),
      allowSelfInteraction: z.boolean().optional(),
      rateLimitPerMinute: z.number().int().min(1).max(120).optional(),
      historyRetentionDays: z.number().int().min(7).max(365).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos' });
      return;
    }

    if (parsed.data.dryRun === false && env.AUTOMATION_DRY_RUN) {
      res.status(400).json({
        error:
          'Para desativar a simulação, defina AUTOMATION_DRY_RUN=false no .env e reinicie o servidor.',
      });
      return;
    }

    const settings = await prisma.settings.update({
      where: { id: 1 },
      data: parsed.data,
    });
    res.json(settings);
  });

  router.post('/settings/webhook/subscribe', async (_req, res) => {
    const fields = ['messages', 'comments', 'messaging_seen'];
    const result = await subscribeWebhooks(env, env.INSTAGRAM_ACCOUNT_ID, fields);
    if (result.ok) {
      await prisma.settings.update({
        where: { id: 1 },
        data: { webhookSubscribed: true },
      });
    }
    res.json(result);
  });

  router.post('/simulator/webhook', async (req, res) => {
    const eventSchema = z.object({
      type: z.enum(['message', 'comment']),
      text: z.string(),
      senderIgsid: z.string().optional(),
      mediaId: z.string().optional(),
      commentId: z.string().optional(),
    });
    const parsed = eventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Payload inválido' });
      return;
    }

    const stamp = Date.now();
    let normalized: NormalizedEvent;

    if (parsed.data.type === 'message') {
      const igsid = parsed.data.senderIgsid ?? `sim_${stamp}`;
      normalized = {
        dedupeKey: `sim:msg:${stamp}`,
        type: 'message',
        instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
        conversationId: `${env.INSTAGRAM_ACCOUNT_ID}_${igsid}`,
        messageId: `sim_mid_${stamp}`,
        senderIgsid: igsid,
        messageText: parsed.data.text,
        rawField: 'simulator',
      };
    } else {
      normalized = {
        dedupeKey: `sim:comment:${stamp}`,
        type: 'comment',
        instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
        commentId: parsed.data.commentId ?? `sim_c_${stamp}`,
        mediaId: parsed.data.mediaId,
        commentText: parsed.data.text,
        commentAuthorId: parsed.data.senderIgsid ?? `sim_user_${stamp}`,
        rawField: 'simulator',
      };
    }

    await prisma.jobQueue.create({
      data: {
        type: 'automation_event',
        payload: JSON.stringify(normalized),
      },
    });

    res.json({ ok: true, queued: normalized.dedupeKey });
  });

  return router;
}