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

const version = env.META_GRAPH_VERSION || 'v27.0';
const igId = env.INSTAGRAM_ACCOUNT_ID;
const url = new URL(`https://graph.facebook.com/${version}/${igId}/subscribed_apps`);
url.searchParams.set('access_token', env.META_ACCESS_TOKEN.trim());

const res = await fetch(url);
const body = await res.json();

const apps = body.data ?? [];
console.log(
  JSON.stringify(
    {
      ok: res.ok && !body.error,
      status: res.status,
      igAccountId: igId,
      apps: apps.map((a) => ({
        id: a.id,
        subscribed_fields: a.subscribed_fields,
        name: a.name,
      })),
      error: body.error?.message,
      code: body.error?.code,
      subcode: body.error?.error_subcode,
    },
    null,
    2,
  ),
);

process.exit(res.ok && !body.error ? 0 : 1);