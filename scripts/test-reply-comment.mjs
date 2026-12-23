import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(__dirname, '..', '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);
const base = `https://graph.facebook.com/${env.META_GRAPH_VERSION || 'v27.0'}`;
const token = env.META_ACCESS_TOKEN.trim();
const commentId = process.argv[2];
const message = process.argv[3] || 'teste resposta publica api';

const url = new URL(`${base}/${commentId}/replies`);
url.searchParams.set('access_token', token);
const res = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message }),
});
const body = await res.json();
console.log({ status: res.status, body });