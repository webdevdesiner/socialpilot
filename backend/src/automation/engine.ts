import {
  AutomationStatus,
  AutomationTriggerType,
  AutomationActionType,
  ExecutionResult,
  PrismaClient,
} from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import { matchesKeywords, parseKeywords } from '../lib/keywords.js';
import type { NormalizedEvent } from './types.js';
import { privateReplyToComment, replyToComment, sendDm } from '../services/metaClient.js';

export class AutomationEngine {
  constructor(
    private prisma: PrismaClient,
    private env: AppEnv,
  ) {}

  private isOwnInstagramComment(event: NormalizedEvent) {
    if (event.commentAuthorId && event.commentAuthorId === this.env.INSTAGRAM_ACCOUNT_ID) {
      return true;
    }
    const author = event.commentAuthorUsername?.toLowerCase();
    const own = this.env.INSTAGRAM_USERNAME.toLowerCase();
    return Boolean(author && author === own);
  }

  private async isBotOwnCommentEcho(event: NormalizedEvent) {
    const text = event.commentText?.trim();
    if (!text) return false;
    const rules = await this.prisma.automation.findMany({
      where: { status: AutomationStatus.ACTIVE },
      select: { responseText: true },
    });
    return rules.some((r) => r.responseText.trim() === text);
  }

  async processEvent(event: NormalizedEvent): Promise<void> {
    if (event.isEcho) return;

    const settings = await this.prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings) return;

    if (event.type === 'comment' && event.parentCommentId) {
      return;
    }

    if (event.type === 'comment' && this.isOwnInstagramComment(event)) {
      if (await this.isBotOwnCommentEcho(event)) return;
      if (!settings.allowSelfInteraction) {
        await this.logExecution({
          event,
          result: ExecutionResult.SKIPPED,
          status: 'own_account_comment',
          errorMessage:
            'Comentário da própria conta ignorado. Use outra conta ou ative teste com sua conta em Configurações.',
          dryRun: settings.dryRun,
        });
        return;
      }
    }

    if (event.instagramAccountId !== this.env.INSTAGRAM_ACCOUNT_ID) {
      await this.logExecution({
        event,
        result: ExecutionResult.BLOCKED,
        status: 'wrong_account',
        errorMessage: 'Evento de conta não autorizada',
        dryRun: settings.dryRun,
      });
      return;
    }

    const existing = await this.prisma.processedEvent.findUnique({
      where: { dedupeKey: event.dedupeKey },
    });
    if (existing) return;

    await this.prisma.processedEvent.create({ data: { dedupeKey: event.dedupeKey } });

    if (settings.automationsPaused) {
      await this.logExecution({
        event,
        result: ExecutionResult.SKIPPED,
        status: 'global_pause',
        dryRun: settings.dryRun,
      });
      return;
    }

    const dryRun = settings.dryRun || this.env.AUTOMATION_DRY_RUN;

    if (event.type === 'message' && event.senderIgsid) {
      await this.handleMessage(event, dryRun);
    } else if (event.type === 'comment') {
      await this.handleComment(event, dryRun);
    }
  }

  private async handleMessage(event: NormalizedEvent, dryRun: boolean) {
    const convId = event.conversationId ?? `${event.instagramAccountId}_${event.senderIgsid}`;
    const conversation = await this.prisma.conversation.upsert({
      where: { id: convId },
      create: {
        id: convId,
        instagramAccountId: event.instagramAccountId,
        participantIgsid: event.senderIgsid!,
        firstMessageAt: new Date(),
        lastMessageAt: new Date(),
      },
      update: { lastMessageAt: new Date() },
    });

    if (conversation.automationPaused) {
      await this.logExecution({
        event,
        result: ExecutionResult.SKIPPED,
        status: 'conversation_paused',
        dryRun,
      });
      return;
    }

    await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        metaMessageId: event.messageId,
        direction: 'INBOUND',
        source: 'SYSTEM',
        text: event.messageText,
      },
    });

    const automations = await this.prisma.automation.findMany({
      where: { status: AutomationStatus.ACTIVE },
      orderBy: { priority: 'asc' },
    });

    const text = event.messageText ?? '';
    const inboundCount = await this.prisma.message.count({
      where: { conversationId: conversation.id, direction: 'INBOUND' },
    });
    const isFirst = inboundCount <= 1 && !conversation.welcomeSentAt;

    for (const rule of automations) {
      let match = false;
      switch (rule.triggerType) {
        case AutomationTriggerType.DM_RECEIVED:
          match = true;
          break;
        case AutomationTriggerType.DM_KEYWORD:
          match = matchesKeywords(text, parseKeywords(rule.keywords));
          break;
        case AutomationTriggerType.FIRST_DM_ELIGIBLE:
          match = isFirst;
          break;
        default:
          match = false;
      }

      if (!match) continue;
      if (rule.mediaId) continue;

      if (
        rule.actionType !== AutomationActionType.SEND_DM &&
        rule.actionType !== AutomationActionType.PRIVATE_REPLY_COMMENT
      ) {
        continue;
      }

      await this.executeDmRule(rule, event, dryRun);
      return;
    }

    await this.logExecution({
      event,
      result: ExecutionResult.SKIPPED,
      status: 'no_rule',
      dryRun,
    });
  }

  private async handleComment(event: NormalizedEvent, dryRun: boolean) {
    const automations = await this.prisma.automation.findMany({
      where: { status: AutomationStatus.ACTIVE },
      orderBy: { priority: 'asc' },
    });

    const text = event.commentText ?? '';

    for (const rule of automations) {
      if (rule.mediaId && event.mediaId && rule.mediaId !== event.mediaId) continue;

      let match = false;
      switch (rule.triggerType) {
        case AutomationTriggerType.COMMENT_RECEIVED:
          match = true;
          break;
        case AutomationTriggerType.COMMENT_KEYWORD:
          match = matchesKeywords(text, parseKeywords(rule.keywords));
          break;
        case AutomationTriggerType.PRIVATE_REPLY_COMMENT:
          match = matchesKeywords(text, parseKeywords(rule.keywords));
          break;
        default:
          match = false;
      }

      if (!match) continue;

      if (rule.actionType === AutomationActionType.REPLY_COMMENT && event.commentId) {
        await this.executeCommentReply(rule, event, dryRun);
        return;
      }

      if (
        (rule.actionType === AutomationActionType.PRIVATE_REPLY_COMMENT ||
          rule.actionType === AutomationActionType.SEND_DM) &&
        event.commentAuthorId
      ) {
        await this.executePrivateReply(rule, event, dryRun);
        return;
      }
    }

    await this.logExecution({
      event,
      result: ExecutionResult.SKIPPED,
      status: 'no_rule',
      dryRun,
    });
  }

  private async executeDmRule(
    rule: { id: string; name: string; responseText: string; triggerType: AutomationTriggerType },
    event: NormalizedEvent,
    dryRun: boolean,
  ) {
    if (!event.senderIgsid) return;

    if (dryRun) {
      await this.logExecution({
        event,
        automationId: rule.id,
        triggerType: rule.triggerType,
        result: ExecutionResult.SIMULATED,
        status: 'dry_run',
        dryRun: true,
      });
      return;
    }

    const result = await sendDm(
      this.env,
      event.instagramAccountId,
      event.senderIgsid,
      rule.responseText,
    );

    if (!result.ok) {
      await this.logExecution({
        event,
        automationId: rule.id,
        triggerType: rule.triggerType,
        result: ExecutionResult.FAILED,
        status: 'send_failed',
        errorMessage: result.error?.message,
        dryRun: false,
      });
      return;
    }

    const convId = `${event.instagramAccountId}_${event.senderIgsid}`;
    await this.prisma.message.create({
      data: {
        conversationId: convId,
        direction: 'OUTBOUND',
        source: 'AUTOMATION',
        text: rule.responseText,
        automationId: rule.id,
        dryRun: false,
      },
    });

    if (rule.triggerType === AutomationTriggerType.FIRST_DM_ELIGIBLE) {
      await this.prisma.conversation.update({
        where: { id: convId },
        data: { welcomeSentAt: new Date() },
      });
    }

    await this.logExecution({
      event,
      automationId: rule.id,
      triggerType: rule.triggerType,
      result: ExecutionResult.SENT,
      status: 'sent',
      dryRun: false,
    });
  }

  private async executeCommentReply(
    rule: { id: string; responseText: string; triggerType: AutomationTriggerType },
    event: NormalizedEvent,
    dryRun: boolean,
  ) {
    if (dryRun) {
      await this.logExecution({
        event,
        automationId: rule.id,
        triggerType: rule.triggerType,
        result: ExecutionResult.SIMULATED,
        status: 'dry_run',
        dryRun: true,
      });
      return;
    }

    const result = await replyToComment(this.env, event.commentId!, rule.responseText);
    const replyId = result.data?.id;
    const sent = Boolean(result.ok && replyId);

    await this.logExecution({
      event,
      automationId: rule.id,
      triggerType: rule.triggerType,
      result: sent ? ExecutionResult.SENT : ExecutionResult.FAILED,
      status: sent ? 'sent' : 'send_failed',
      errorMessage: sent ? undefined : result.error?.message ?? 'Resposta pública sem ID da Meta',
      dryRun: false,
      replyCommentId: replyId,
    });
  }

  private async executePrivateReply(
    rule: { id: string; responseText: string; triggerType: AutomationTriggerType },
    event: NormalizedEvent,
    dryRun: boolean,
  ) {
    const recipient = event.commentAuthorId;
    if (!recipient) return;

    if (dryRun) {
      await this.logExecution({
        event,
        automationId: rule.id,
        triggerType: rule.triggerType,
        result: ExecutionResult.SIMULATED,
        status: 'dry_run_private',
        dryRun: true,
      });
      return;
    }

    const result = event.commentId
      ? await privateReplyToComment(this.env, event.commentId, rule.responseText)
      : await sendDm(this.env, event.instagramAccountId, recipient, rule.responseText);

    await this.logExecution({
      event,
      automationId: rule.id,
      triggerType: rule.triggerType,
      result: result.ok ? ExecutionResult.SENT : ExecutionResult.FAILED,
      status: result.ok ? 'private_sent' : 'send_failed',
      errorMessage: result.error?.message,
      dryRun: false,
    });
  }

  private async logExecution(opts: {
    event: NormalizedEvent;
    automationId?: string;
    triggerType?: AutomationTriggerType;
    result: ExecutionResult;
    status: string;
    errorMessage?: string;
    dryRun: boolean;
    replyCommentId?: string;
  }) {
    await this.prisma.automationExecution.create({
      data: {
        automationId: opts.automationId,
        eventType: opts.event.type,
        triggerType: opts.triggerType,
        result: opts.result,
        status: opts.status,
        errorMessage: opts.errorMessage?.slice(0, 500),
        dryRun: opts.dryRun,
        metadata: JSON.stringify({
          dedupeKey: opts.event.dedupeKey,
          messageId: opts.event.messageId,
          commentId: opts.event.commentId,
          mediaId: opts.event.mediaId,
          replyCommentId: opts.replyCommentId,
        }),
      },
    });
  }
}