import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(__dirname, '..', '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

const base = 'http://localhost:3001';
const results = [];

async function step(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, ...detail });
  } catch (e) {
    results.push({ name, ok: false, error: e.message });
  }
}

await step('GET_verify_challenge', async () => {
  const challenge = '48291037';
  const url = `${base}/webhooks/instagram?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(env.META_WEBHOOK_VERIFY_TOKEN)}&hub.challenge=${challenge}`;
  const r = await fetch(url);
  const body = await r.text();
  if (r.status !== 200) throw new Error(`status ${r.status}`);
  if (body !== challenge) throw new Error('challenge mismatch');
  return { status: r.status };
});

await step('GET_wrong_token_rejected', async () => {
  const url = `${base}/webhooks/instagram?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1`;
  const r = await fetch(url);
  if (r.status !== 403) throw new Error(`expected 403 got ${r.status}`);
  return { status: r.status };
});

await step('POST_invalid_signature_rejected', async () => {
  const body = JSON.stringify({ object: 'instagram', entry: [] });
  const r = await fetch(`${base}/webhooks/instagram`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': 'sha256=deadbeef',
    },
    body,
  });
  if (r.status !== 403) throw new Error(`expected 403 got ${r.status}`);
  return { status: r.status };
});

await step('POST_valid_signature_accepted', async () => {
  const body = JSON.stringify({
    object: 'instagram',
    entry: [{ id: env.INSTAGRAM_ACCOUNT_ID, time: Math.floor(Date.now() / 1000), changes: [] }],
  });
  const raw = Buffer.from(body);
  const digest = crypto.createHmac('sha256', env.META_APP_SECRET).update(raw).digest('hex');
  const r = await fetch(`${base}/webhooks/instagram`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': `sha256=${digest}`,
    },
    body,
  });
  if (r.status !== 200) throw new Error(`expected 200 got ${r.status}`);
  return { status: r.status };
});

await step('POST_duplicate_idempotent_200', async () => {
  const body = JSON.stringify({ object: 'instagram', entry: [] });
  const raw = Buffer.from(body);
  const digest = crypto.createHmac('sha256', env.META_APP_SECRET).update(raw).digest('hex');
  const opts = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': `sha256=${digest}`,
    },
    body,
  };
  const r1 = await fetch(`${base}/webhooks/instagram`, opts);
  const r2 = await fetch(`${base}/webhooks/instagram`, opts);
  if (r1.status !== 200 || r2.status !== 200) throw new Error(`dup handling failed ${r1.status}/${r2.status}`);
  return { first: r1.status, second: r2.status };
});

console.log(JSON.stringify({ results }, null, 2));
process.exit(results.every((x) => x.ok) ? 0 : 1);