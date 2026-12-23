import { describe, expect, it } from 'vitest';
import { normalizeInstagramWebhook } from '../automation/normalizeWebhook.js';

describe('normalizeInstagramWebhook', () => {
  it('deduplicates message events by mid', () => {
    const events = normalizeInstagramWebhook({
      object: 'instagram',
      entry: [
        {
          id: '17841465858855365',
          messaging: [
            {
              sender: { id: 'user1' },
              recipient: { id: '17841465858855365' },
              message: { mid: 'm123', text: 'orçamento' },
            },
          ],
        },
      ],
    });
    expect(events).toHaveLength(1);
    expect(events[0].dedupeKey).toBe('msg:m123');
    expect(events[0].messageText).toBe('orçamento');
  });

  it('maps comment events to professional account id (entry.id)', () => {
    const events = normalizeInstagramWebhook({
      object: 'instagram',
      entry: [
        {
          id: '17841465858855365',
          changes: [
            {
              field: 'comments',
              value: {
                id: '18136082053874288',
                text: 'top',
                from: { id: '4678612352373467', username: 'tester' },
                media: { id: '123_media' },
              },
            },
          ],
        },
      ],
    });
    expect(events).toHaveLength(1);
    expect(events[0].instagramAccountId).toBe('17841465858855365');
    expect(events[0].commentId).toBe('18136082053874288');
    expect(events[0].commentText).toBe('top');
  });

  it('includes parentCommentId for reply webhooks', () => {
    const events = normalizeInstagramWebhook({
      object: 'instagram',
      entry: [
        {
          id: '17841465858855365',
          changes: [
            {
              field: 'comments',
              value: {
                id: 'reply1',
                parent_id: 'parent1',
                text: 'obrigado',
                from: { id: '17841465858855365', username: 'fg_fernando_guedes' },
              },
            },
          ],
        },
      ],
    });
    expect(events[0].parentCommentId).toBe('parent1');
  });
});