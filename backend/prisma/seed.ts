import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { PrismaClient, AutomationStatus, AutomationTriggerType, AutomationActionType } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

const prisma = new PrismaClient();

const seedRules = [
  {
    name: 'Boas-vindas no Direct',
    triggerType: AutomationTriggerType.FIRST_DM_ELIGIBLE,
    keywords: null,
    responseText:
      'Olá! Tudo bem? Obrigado pelo contato. Como posso ajudar você hoje?',
    actionType: AutomationActionType.SEND_DM,
    priority: 10,
  },
  {
    name: 'Solicitação de orçamento',
    triggerType: AutomationTriggerType.DM_KEYWORD,
    keywords: 'orçamento,valor,preço,quanto custa',
    responseText:
      'Olá! Vou te ajudar com seu orçamento. Pode me contar um pouco mais sobre o seu projeto?',
    actionType: AutomationActionType.SEND_DM,
    priority: 20,
  },
  {
    name: 'Comentário com palavra-chave',
    triggerType: AutomationTriggerType.COMMENT_KEYWORD,
    keywords: 'quero,tenho interesse,informações',
    responseText:
      'Obrigado pelo interesse! Me chama no Direct para conversarmos.',
    actionType: AutomationActionType.REPLY_COMMENT,
    priority: 30,
  },
  {
    name: 'Serviços',
    triggerType: AutomationTriggerType.DM_KEYWORD,
    keywords: 'site,aplicativo,design,automação,inteligência artificial',
    responseText:
      'Que legal! Trabalho com desenvolvimento web, aplicativos, design e automações. Me conta o que você está precisando.',
    actionType: AutomationActionType.SEND_DM,
    priority: 25,
  },
  {
    name: 'comentando',
    triggerType: AutomationTriggerType.COMMENT_RECEIVED,
    keywords: null,
    responseText: 'TKS Obrigado 🤝',
    actionType: AutomationActionType.REPLY_COMMENT,
    priority: 100,
  },
];

async function main() {
  const count = await prisma.automation.count();
  if (count === 0) {
    for (const rule of seedRules) {
      await prisma.automation.create({
        data: { ...rule, status: AutomationStatus.INACTIVE },
      });
    }
  }

  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, dryRun: true, automationsPaused: false },
    update: {},
  });

  const adminCount = await prisma.adminUser.count();
  if (adminCount === 0) {
    const hash = process.env.ADMIN_PASSWORD_HASH;
    if (hash) {
      await prisma.adminUser.create({
        data: { username: 'admin', passwordHash: hash },
      });
    }
  }

  const igId = process.env.INSTAGRAM_ACCOUNT_ID;
  const igUser = process.env.INSTAGRAM_USERNAME;
  if (igId && igUser) {
    await prisma.instagramAccount.upsert({
      where: { id: igId },
      create: { id: igId, username: igUser },
      update: { username: igUser },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });