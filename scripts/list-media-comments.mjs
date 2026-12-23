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
const igId = env.INSTAGRAM_ACCOUNT_ID;

async function get(path, params = {}) {
  const u = new URL(base + path);
  u.searchParams.set('access_token', token);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u);
  return r.json();
}

const mediaId = process.argv[2];
if (mediaId) {
  const comments = await get(`/${mediaId}/comments`, {
    fields: 'id,text,username,timestamp,replies{id,text,username}',
  });
  console.log(JSON.stringify(comments, null, 2));
} else {
  const media = await get(`/${igId}/media`, {
    fields: 'id,caption,comments.limit(15){id,text,username,timestamp,replies{id,text,username}}',
  });
  console.log(JSON.stringify(media, null, 2));
}