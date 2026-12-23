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
const fields = 'messages,comments';
const url = new URL(`https://graph.facebook.com/${version}/${igId}/subscribed_apps`);
url.searchParams.set('subscribed_fields', fields);
url.searchParams.set('access_token', env.META_ACCESS_TOKEN.trim());

const res = await fetch(url, { method: 'POST' });
const body = await res.json();

console.log(
  JSON.stringify(
    {
      ok: res.ok && body.success === true,
      status: res.status,
      success: body.success,
      error: body.error?.message,
      code: body.error?.code,
      igAccountId: igId,
      fields,
    },
    null,
    2,
  ),
);

process.exit(res.ok && body.success === true ? 0 : 1);