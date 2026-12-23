import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const jobs = await p.jobQueue.findMany({ orderBy: { createdAt: 'desc' }, take: 10 });
const failed = await p.jobQueue.count({ where: { status: 'failed' } });
console.log(JSON.stringify({ failed, jobs }, null, 2));
await p.$disconnect();