import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const [
  settings,
  execs,
  webhooks,
  messages,
  conversations,
  jobs,
] = await Promise.all([
  prisma.settings.findUnique({ where: { id: 1 } }),
  prisma.automationExecution.findMany({
    orderBy: { createdAt: 'desc' },
    take: 15,
    include: { automation: { select: { name: true } } },
  }),
  prisma.webhookEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: { id: true, objectType: true, field: true, createdAt: true, externalId: true },
  }),
  prisma.message.findMany({
    orderBy: { sentAt: 'desc' },
    take: 10,
    select: {
      id: true,
      direction: true,
      source: true,
      dryRun: true,
      text: true,
      sentAt: true,
      conversationId: true,
    },
  }),
  prisma.conversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    take: 5,
    select: {
      id: true,
      participantIgsid: true,
      participantUsername: true,
      lastMessageAt: true,
      automationPaused: true,
    },
  }),
  prisma.jobQueue.findMany({
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { id: true, type: true, status: true, createdAt: true, lastError: true },
  }),
]);

console.log(
  JSON.stringify(
    {
      dryRun: settings?.dryRun,
      automationsPaused: settings?.automationsPaused,
      webhookLastReceivedAt: settings?.webhookLastReceivedAt,
      recentExecutions: execs.map((e) => ({
        at: e.createdAt,
        rule: e.automation?.name,
        result: e.result,
        status: e.status,
        dryRun: e.dryRun,
        eventType: e.eventType,
        metadata: e.metadata,
      })),
      recentWebhookPosts: webhooks,
      recentMessages: messages,
      conversations,
      recentJobs: jobs,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();