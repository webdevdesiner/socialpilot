import { PrismaClient, AutomationTriggerType } from '@prisma/client';

const prisma = new PrismaClient();

await prisma.settings.update({
  where: { id: 1 },
  data: { dryRun: false },
});

const welcome = await prisma.automation.updateMany({
  where: { name: 'Boas-vindas no Direct' },
  data: { triggerType: AutomationTriggerType.FIRST_DM_ELIGIBLE },
});

const settings = await prisma.settings.findUnique({ where: { id: 1 } });
const rules = await prisma.automation.findMany({
  where: { status: 'ACTIVE' },
  select: { name: true, triggerType: true, priority: true },
  orderBy: { priority: 'asc' },
});

console.log(
  JSON.stringify(
    {
      ok: true,
      panelDryRun: settings?.dryRun,
      envHint: 'Reinicie o backend após AUTOMATION_DRY_RUN=false no .env',
      welcomeRulesUpdated: welcome.count,
      activeRules: rules,
    },
    null,
    2,
  ),
);

await prisma.$disconnect();