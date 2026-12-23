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
});