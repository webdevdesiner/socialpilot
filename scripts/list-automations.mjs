import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const rows = await p.automation.findMany({
  select: { name: true, status: true, triggerType: true, priority: true },
  orderBy: { priority: 'asc' },
});
console.log(JSON.stringify(rows, null, 2));
await p.$disconnect();