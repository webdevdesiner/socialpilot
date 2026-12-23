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

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
  } catch (e) {
    results.push({ name, ok: false, error: e.message });
  }
}

await check('health', async () => {
  const r = await fetch(`${base}/health`);
  if (!r.ok) throw new Error(String(r.status));
});

await check('webhook_verify', async () => {
  const token = env.META_WEBHOOK_VERIFY_TOKEN;
  const url = `${base}/webhooks/instagram?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(token)}&hub.challenge=9999`;
  const r = await fetch(url);
  const body = await r.text();
  if (body !== '9999') throw new Error(`challenge mismatch: ${body}`);
});

await check('login_and_connection_test', async () => {
  const r = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'SocialPilot@Setup2026' }),
  });
  if (!r.ok) throw new Error('login failed');
  const cookie = r.headers.get('set-cookie');
  const conn = await fetch(`${base}/api/connection/test`, {
    headers: { cookie: cookie?.split(';')[0] ?? '' },
  });
  const json = await conn.json();
  if (typeof json.connected !== 'boolean') throw new Error('invalid response');
  if (json.connected) throw new Error('expected disconnected token in dev');
});

await check('webhook_signature_reject', async () => {
  const r = await fetch(`${base}/webhooks/instagram`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': 'sha256=00' },
    body: '{}',
  });
  if (env.META_APP_SECRET && r.status !== 403) throw new Error(`expected 403 got ${r.status}`);
});

console.log(JSON.stringify({ results }, null, 2));
process.exit(results.every((x) => x.ok) ? 0 : 1);