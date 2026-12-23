/**
 * Testa gatilhos/ações em modo simulação (dryRun). Não envia mensagens reais.
 */
import { PrismaClient, AutomationStatus, AutomationTriggerType, AutomationActionType } from '@prisma/client';
import { loadEnv } from '../backend/dist/config/env.js';
import { AutomationEngine } from '../backend/dist/automation/engine.js';

const prisma = new PrismaClient();
const env = loadEnv();
const engine = new AutomationEngine(prisma, env);

const stamp = Date.now();
const virtualUser = '900001';
const ownUser = env.INSTAGRAM_USERNAME;

const scenarios = [
  {
    name: 'DM_RECEIVED',
    rule: {
      triggerType: AutomationTriggerType.DM_RECEIVED,
      actionType: AutomationActionType.SEND_DM,
      keywords: null,
    },
    event: {
      dedupeKey: `matrix:dm:any:${stamp}`,
      type: 'message',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      messageId: `matrix_m_${stamp}`,
      senderIgsid: virtualUser,
      messageText: 'oi',
    },
  },
  {
    name: 'DM_KEYWORD',
    rule: {
      triggerType: AutomationTriggerType.DM_KEYWORD,
      actionType: AutomationActionType.SEND_DM,
      keywords: 'orcamento',
    },
    event: {
      dedupeKey: `matrix:dm:kw:${stamp}`,
      type: 'message',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      messageId: `matrix_m2_${stamp}`,
      senderIgsid: virtualUser,
      messageText: 'quero orcamento',
    },
  },
  {
    name: 'FIRST_DM_ELIGIBLE',
    rule: {
      triggerType: AutomationTriggerType.FIRST_DM_ELIGIBLE,
      actionType: AutomationActionType.SEND_DM,
      keywords: null,
    },
    event: {
      dedupeKey: `matrix:dm:first:${stamp}`,
      type: 'message',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      messageId: `matrix_m3_${stamp}`,
      senderIgsid: `first_${stamp}`,
      messageText: 'primeira msg',
    },
  },
  {
    name: 'COMMENT_RECEIVED public',
    rule: {
      triggerType: AutomationTriggerType.COMMENT_RECEIVED,
      actionType: AutomationActionType.REPLY_COMMENT,
      keywords: null,
    },
    event: {
      dedupeKey: `matrix:c:any:${stamp}`,
      type: 'comment',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      commentId: `matrix_c_${stamp}`,
      commentText: 'top',
      commentAuthorId: virtualUser,
      commentAuthorUsername: 'visitante_teste',
    },
  },
  {
    name: 'COMMENT_KEYWORD private',
    rule: {
      triggerType: AutomationTriggerType.COMMENT_KEYWORD,
      actionType: AutomationActionType.PRIVATE_REPLY_COMMENT,
      keywords: 'presente',
    },
    event: {
      dedupeKey: `matrix:c:kw:${stamp}`,
      type: 'comment',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      commentId: `matrix_c2_${stamp}`,
      commentText: 'quero presente',
      commentAuthorId: virtualUser,
      commentAuthorUsername: 'visitante_teste',
    },
  },
  {
    name: 'own_account_skipped',
    rule: null,
    event: {
      dedupeKey: `matrix:c:own:${stamp}`,
      type: 'comment',
      instagramAccountId: env.INSTAGRAM_ACCOUNT_ID,
      commentId: `matrix_c3_${stamp}`,
      commentText: 'meu teste',
      commentAuthorId: env.INSTAGRAM_ACCOUNT_ID,
      commentAuthorUsername: ownUser,
    },
    expect: 'own_account_comment',
  },
];

const prevDry = (await prisma.settings.findUnique({ where: { id: 1 } }))?.dryRun;
await prisma.settings.update({
  where: { id: 1 },
  data: { dryRun: true, allowSelfInteraction: false },
});

const results = [];

for (const scenario of scenarios) {
  let automationId = null;
  if (scenario.rule) {
    const created = await prisma.automation.create({
      data: {
        name: `matrix_${scenario.name}_${stamp}`,
        status: AutomationStatus.ACTIVE,
        priority: 1,
        responseText: `resposta matrix ${scenario.name}`,
        ...scenario.rule,
      },
    });
    automationId = created.id;
  }

  await engine.processEvent(scenario.event);

  const exec = await prisma.automationExecution.findFirst({
    where: { metadata: { contains: scenario.event.dedupeKey } },
    orderBy: { createdAt: 'desc' },
  });

  const ok = scenario.expect
    ? exec?.status === scenario.expect
    : exec?.result === 'SIMULATED' || exec?.result === 'SENT';

  results.push({
    scenario: scenario.name,
    ok: Boolean(ok),
    result: exec?.result,
    status: exec?.status,
    error: exec?.errorMessage,
  });

  if (automationId) {
    await prisma.automation.delete({ where: { id: automationId } });
  }
}

await prisma.settings.update({
  where: { id: 1 },
  data: { dryRun: prevDry ?? true },
});

console.log(JSON.stringify({ matrix: results, allOk: results.every((r) => r.ok) }, null, 2));
await prisma.$disconnect();
process.exit(results.every((r) => r.ok) ? 0 : 1);