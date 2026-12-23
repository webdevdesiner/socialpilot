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

const publicBase = process.argv[2] ?? 'https://quick-symbols-bathe-64vm.loca.lt';
const challenge = 'meta_probe_challenge_991';

async function probe(label, url, headers = {}) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  const text = await r.text();
  const isHtml = /<!doctype html|<html/i.test(text);
  const challengeOk = text === challenge;
  return {
    label,
    status: r.status,
    contentType: r.headers.get('content-type'),
    bodyLength: text.length,
    isHtml,
    challengeOk,
    bodyPreview: isHtml ? text.slice(0, 80).replace(/\s+/g, ' ') : challengeOk ? '[challenge]' : text.slice(0, 40),
  };
}

const token = env.META_WEBHOOK_VERIFY_TOKEN;
const qs = new URLSearchParams({
  'hub.mode': 'subscribe',
  'hub.verify_token': token,
  'hub.challenge': challenge,
});

const local = `http://localhost:3001/webhooks/instagram?${qs}`;
const remote = `${publicBase}/webhooks/instagram?${qs}`;

const results = [
  await probe('local_correct_token', local),
  await probe('public_no_extra_headers', remote),
  await probe('public_bypass_header', remote, { 'Bypass-Tunnel-Reminder': 'true' }),
  await probe('public_meta_like_ua', remote, {
    'User-Agent': 'facebookplatform/1.0 (+https://developers.facebook.com/docs/graph-api/webhooks/)',
  }),
];

console.log(JSON.stringify({ publicBase, results }, null, 2));