import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const s = await p.settings.update({
  where: { id: 1 },
  data: { allowSelfInteraction: true },
});
console.log(JSON.stringify(s, null, 2));
await p.$disconnect();