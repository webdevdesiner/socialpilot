import {
  PrismaClient,
  AutomationStatus,
  AutomationTriggerType,
  AutomationActionType,
} from '@prisma/client';

const prisma = new PrismaClient();

const COMMENT_THANKS = 'TKS Obrigado 🤝';

const coreRules = [
  {
    name: 'Boas-vindas no Direct',
    triggerType: AutomationTriggerType.FIRST_DM_ELIGIBLE,
    keywords: null,
    mediaId: null,
    responseText:
      'Olá! Tudo bem? Obrigado pelo contato. Como posso ajudar você hoje?',
    actionType: AutomationActionType.SEND_DM,
    priority: 10,
    status: AutomationStatus.ACTIVE,
  },
  {
    name: 'Solicitação de orçamento',
    triggerType: AutomationTriggerType.DM_KEYWORD,
    keywords: 'orçamento,valor,preço,quanto custa',
    mediaId: null,
    responseText:
      'Olá! Vou te ajudar com seu orçamento. Pode me contar um pouco mais sobre o seu projeto?',
    actionType: AutomationActionType.SEND_DM,
    priority: 20,
    status: AutomationStatus.ACTIVE,
  },
  {
    name: 'Serviços',
    triggerType: AutomationTriggerType.DM_KEYWORD,
    keywords: 'site,aplicativo,design,automação,inteligência artificial',
    mediaId: null,
    responseText:
      'Que legal! Trabalho com desenvolvimento web, aplicativos, design e automações. Me conta o que você está precisando.',
    actionType: AutomationActionType.SEND_DM,
    priority: 25,
    status: AutomationStatus.ACTIVE,
  },
  {
    name: 'Comentário com palavra-chave',
    triggerType: AutomationTriggerType.COMMENT_KEYWORD,
    keywords: 'quero,tenho interesse,informações',
    mediaId: null,
    responseText:
      'Obrigado pelo interesse! Me chama no Direct para conversarmos.',
    actionType: AutomationActionType.REPLY_COMMENT,
    priority: 30,
    status: AutomationStatus.ACTIVE,
  },
  {
    name: 'comentando',
    triggerType: AutomationTriggerType.COMMENT_RECEIVED,
    keywords: null,
    mediaId: null,
    responseText: COMMENT_THANKS,
    actionType: AutomationActionType.REPLY_COMMENT,
    priority: 100,
    status: AutomationStatus.ACTIVE,
  },
];

async function upsertByName(data) {
  const existing = await prisma.automation.findFirst({ where: { name: data.name } });
  if (existing) {
    return prisma.automation.update({ where: { id: existing.id }, data });
  }
  return prisma.automation.create({ data });
}

const updated = [];
for (const rule of coreRules) {
  const row = await upsertByName(rule);
  updated.push({
    name: row.name,
    status: row.status,
    triggerType: row.triggerType,
    actionType: row.actionType,
    priority: row.priority,
    responsePreview: row.responseText.slice(0, 60),
  });
}

const settings = await prisma.settings.update({
  where: { id: 1 },
  data: { dryRun: false, automationsPaused: false },
});

console.log(
  JSON.stringify(
    {
      ok: true,
      rules: updated,
      settings: {
        dryRun: settings.dryRun,
        automationsPaused: settings.automationsPaused,
      },
      hint: 'Comentários: palavra-chave (30) antes de qualquer comentário (100).',
    },
    null,
    2,
  ),
);

await prisma.$disconnect();