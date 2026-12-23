import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const count = await prisma.webhookEvent.count();
const settings = await prisma.settings.findUnique({ where: { id: 1 } });
console.log(
  JSON.stringify(
    {
      postWebhookEventsStored: count,
      webhookLastReceivedAt: settings?.webhookLastReceivedAt ?? null,
      note: 'GET de verificacao da Meta nao persiste em WebhookEvent (somente POST)',
    },
    null,
    2,
  ),
);
await prisma.$disconnect();