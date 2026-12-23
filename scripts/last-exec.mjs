import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const r = await p.automationExecution.findMany({
  orderBy: { createdAt: 'desc' },
  take: 10,
  include: { automation: { select: { name: true } } },
});
const s = await p.settings.findUnique({ where: { id: 1 } });
console.log(JSON.stringify({ settings: s, exec: r }, null, 2));
await p.$disconnect();