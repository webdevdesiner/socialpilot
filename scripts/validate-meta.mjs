import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

function loadEnv() {
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    env[line.slice(0, i)] = line.slice(i + 1);
  }
  return env;
}

async function graphGet(base, graphPath, params) {
  const u = new URL(base + graphPath);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u);
  const body = await r.json();
  return { status: r.status, body };
}

const env = loadEnv();
const version = env.META_GRAPH_VERSION || 'v27.0';
const base = `https://graph.facebook.com/${version}`;
const token = env.META_ACCESS_TOKEN?.trim();
const expectedId = env.INSTAGRAM_ACCOUNT_ID;
const expectedUser = env.INSTAGRAM_USERNAME;

const tokenMeta = {
  length: token?.length ?? 0,
  dotCount: (token?.match(/\./g) || []).length,
  prefix: token?.slice(0, 4) ?? '',
  hasWhitespace: /\s/.test(token ?? ''),
};

const checks = [];
const assigned = await graphGet(base, '/me/assigned_instagram_accounts', {
  fields: 'id,username',
  access_token: token,
});
checks.push({
  endpoint: '/me/assigned_instagram_accounts',
  status: assigned.status,
  error: assigned.body.error?.message,
  code: assigned.body.error?.code,
});

const accounts = assigned.body.data ?? [];
const match = accounts.find((a) => a.id === expectedId);
checks.push({
  assignedCount: accounts.length,
  expectedIdFound: Boolean(match),
  usernames: accounts.map((a) => ({ id: a.id, username: a.username })),
});

const prof = await graphGet(base, `/${expectedId}`, {
  fields: 'id,username,name',
  access_token: token,
});
checks.push({
  endpoint: `/${expectedId}`,
  status: prof.status,
  profile: prof.body.error
    ? null
    : { id: prof.body.id, username: prof.body.username, name: prof.body.name },
  error: prof.body.error?.message,
  code: prof.body.error?.code,
});

const me = await graphGet(base, '/me', {
  fields: 'id,name,client_business_id',
  access_token: token,
});
checks.push({
  endpoint: '/me',
  status: me.status,
  systemUser: me.body.error ? null : { id: me.body.id, client_business_id: me.body.client_business_id },
  error: me.body.error?.message,
});

const ok =
  Boolean(match) &&
  prof.status === 200 &&
  prof.body.id === expectedId &&
  prof.body.username === expectedUser;

console.log(
  JSON.stringify(
    {
      ok,
      tokenMeta,
      expected: { id: expectedId, username: expectedUser },
      checks,
    },
    null,
    2,
  ),
);

process.exit(ok ? 0 : 1);