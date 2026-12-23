import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');
const env = Object.fromEntries(
  fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

const base = `https://graph.facebook.com/${env.META_GRAPH_VERSION || 'v27.0'}`;
const token = env.META_ACCESS_TOKEN.trim();
const commentId = process.argv[2] || '17921953740551177';

async function get(path, extra = {}) {
  const u = new URL(base + path);
  u.searchParams.set('access_token', token);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  const r = await fetch(u);
  return { status: r.status, body: await r.json() };
}

const comment = await get(`/${commentId}`, { fields: 'id,text,username,timestamp' });
console.log('comment', JSON.stringify(comment, null, 2));

const replies = await get(`/${commentId}/replies`, { fields: 'id,text,username' });
console.log('replies', JSON.stringify(replies, null, 2));