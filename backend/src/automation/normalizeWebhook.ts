import type { NormalizedEvent } from './types.js';

export function normalizeInstagramWebhook(payload: unknown): NormalizedEvent[] {
  const events: NormalizedEvent[] = [];
  if (!payload || typeof payload !== 'object') return events;
  const p = payload as { object?: string; entry?: unknown[] };
  if (!Array.isArray(p.entry)) return events;

  for (const entry of p.entry) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as { id?: string; messaging?: unknown[]; changes?: unknown[] };

    if (Array.isArray(e.messaging)) {
      for (const m of e.messaging) {
        if (!m || typeof m !== 'object') continue;
        const msg = m as {
          sender?: { id?: string };
          recipient?: { id?: string };
          message?: { mid?: string; text?: string; is_echo?: boolean };
          timestamp?: number;
        };
        const mid = msg.message?.mid;
        const accountId = msg.recipient?.id ?? e.id ?? '';
        const sender = msg.sender?.id;
        if (!mid || !accountId) continue;
        events.push({
          dedupeKey: `msg:${mid}`,
          type: 'message',
          instagramAccountId: accountId,
          messageId: mid,
          senderIgsid: sender,
          messageText: msg.message?.text,
          isEcho: Boolean(msg.message?.is_echo),
          rawField: 'messages',
        });
      }
    }

    if (Array.isArray(e.changes)) {
      for (const ch of e.changes) {
        if (!ch || typeof ch !== 'object') continue;
        const change = ch as { field?: string; value?: Record<string, unknown> };
        const field = change.field;
        const value = change.value ?? {};

        if (field === 'comments' || field === 'live_comments') {
          const commentId = String(value.id ?? value.comment_id ?? '');
          const parentCommentId = value.parent_id ? String(value.parent_id) : undefined;
          const mediaObj = value.media as { id?: string } | undefined;
          const mediaId = value.media_id
            ? String(value.media_id)
            : mediaObj?.id
              ? String(mediaObj.id)
              : undefined;
          const text = value.text ? String(value.text) : undefined;
          if (!commentId) continue;
          // Em comentários, value.id é o ID do comentário — a conta é entry.id (IG profissional).
          const accountId = e.id ?? '';
          events.push({
            dedupeKey: `comment:${commentId}`,
            type: 'comment',
            instagramAccountId: accountId,
            commentId,
            parentCommentId,
            mediaId,
            commentText: text,
            commentAuthorId: value.from ? String((value.from as { id?: string }).id ?? '') : undefined,
            commentAuthorUsername: value.from
              ? String((value.from as { username?: string }).username ?? '')
              : undefined,
            rawField: field,
          });
        }
      }
    }
  }

  return events;
}