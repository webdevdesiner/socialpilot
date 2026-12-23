import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const rows = await p.webhookEvent.findMany({
  orderBy: { createdAt: 'desc' },
  take: 5,
  select: { createdAt: true, field: true, payload: true },
});
for (const r of rows) {
  console.log('---', r.createdAt, r.field);
  console.log(r.payload.slice(0, 2000));
}
await p.$disconnect();