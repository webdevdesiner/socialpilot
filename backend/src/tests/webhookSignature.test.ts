import crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import { verifyHubSignature } from '../lib/webhookSignature.js';

describe('verifyHubSignature', () => {
  it('accepts valid sha256 signature', () => {
    const secret = 'test-secret';
    const body = Buffer.from('{"object":"instagram"}');
    const digest = crypto.createHmac('sha256', secret).update(body).digest('hex');
    expect(verifyHubSignature(body, `sha256=${digest}`, secret)).toBe(true);
  });

  it('rejects invalid signature', () => {
    const body = Buffer.from('{}');
    expect(verifyHubSignature(body, 'sha256=deadbeef', 'secret')).toBe(false);
  });
});