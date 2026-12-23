import type { AutomationTriggerType } from '@prisma/client';

export type NormalizedEvent = {
  dedupeKey: string;
  type: 'message' | 'comment' | 'unknown';
  instagramAccountId: string;
  conversationId?: string;
  messageId?: string;
  senderIgsid?: string;
  messageText?: string;
  mediaId?: string;
  commentId?: string;
  commentText?: string;
  commentAuthorId?: string;
  isEcho?: boolean;
  rawField?: string;
};

export type TriggerMatch = {
  automationId: string;
  triggerType: AutomationTriggerType;
  name: string;
  actionType: string;
  responseText: string;
};