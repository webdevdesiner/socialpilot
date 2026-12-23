import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const required = [
  'META_APP_ID',
  'META_CONFIG_ID',
  'INSTAGRAM_ACCOUNT_ID',
  'INSTAGRAM_USERNAME',
  'META_ACCESS_TOKEN',
  'META_GRAPH_VERSION',
  'META_APP_SECRET',
  'META_WEBHOOK_VERIFY_TOKEN',
  'APP_BASE_URL',
  'ADMIN_PASSWORD_HASH',
  'SESSION_SECRET',
  'AUTOMATION_DRY_RUN',
  'DATABASE_URL',
  'PORT',
  'FRONTEND_URL',
];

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

const report = required.map((key) => {
  const val = env[key];
  const present = val !== undefined && val !== '';
  return {
    key,
    present,
    length: present ? String(val).length : 0,
    ...(key === 'AUTOMATION_DRY_RUN' ? { value: val } : {}),
    ...(key === 'META_GRAPH_VERSION' ? { value: val } : {}),
    ...(key === 'PORT' ? { value: val } : {}),
    ...(key === 'INSTAGRAM_ACCOUNT_ID'
      ? { matchesExpected: val === '17841465858855365' }
      : {}),
  };
});

const missing = report.filter((r) => !r.present).map((r) => r.key);
const dryRunOk = env.AUTOMATION_DRY_RUN === 'true';

console.log(
  JSON.stringify(
    {
      ok: missing.length === 0 && dryRunOk,
      missing,
      dryRunPreserved: dryRunOk,
      variables: report,
    },
    null,
    2,
  ),
);

process.exit(missing.length === 0 && dryRunOk ? 0 : 1);