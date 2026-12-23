import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicBase = process.argv[2];
if (!publicBase) {
  console.error('Usage: node validate-tunnel-public.mjs https://host.trycloudflare.com');
  process.exit(1);
}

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

const host = new URL(publicBase).hostname;
const results = [];

async function dnsCheck() {
  return new Promise((resolve) => {
    const proc = spawn('nslookup', [host], { shell: true });
    let out = '';
    proc.stdout.on('data', (d) => {
      out += d.toString();
    });
    proc.stderr.on('data', (d) => {
      out += d.toString();
    });
    proc.on('close', () => {
      const ok = /Address:\s+[\d.]+/.test(out) && !/can't find/i.test(out);
      resolve({ ok, detail: ok ? 'resolved' : 'nxdomain_or_failed' });
    });
  });
}

const dns = await dnsCheck();
results.push({ step: 'dns', ...dns });

try {
  const health = await fetch(`${publicBase}/health`, { signal: AbortSignal.timeout(20000) });
  const body = await health.text();
  results.push({
    step: 'health',
    ok: health.ok && body.includes('"ok":true'),
    status: health.status,
  });
} catch (e) {
  results.push({ step: 'health', ok: false, error: e.message });
}

try {
  const challenge = '91827364';
  const url = `${publicBase}/webhooks/instagram?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(env.META_WEBHOOK_VERIFY_TOKEN)}&hub.challenge=${challenge}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const body = await r.text();
  results.push({
    step: 'webhook_challenge',
    ok: r.status === 200 && body === challenge,
    status: r.status,
  });
} catch (e) {
  results.push({ step: 'webhook_challenge', ok: false, error: e.message });
}

const ok = results.every((r) => r.ok);
console.log(
  JSON.stringify(
    {
      ok,
      publicWebhookUrl: `${publicBase}/webhooks/instagram`,
      results,
    },
    null,
    2,
  ),
);
process.exit(ok ? 0 : 1);