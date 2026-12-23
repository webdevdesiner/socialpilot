import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const auditPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'logs', 'webhook-verify-audit.jsonl');
if (!fs.existsSync(auditPath)) {
  console.log(JSON.stringify({ entries: [], message: 'Nenhuma verificacao GET registrada ainda' }, null, 2));
  process.exit(0);
}
const lines = fs.readFileSync(auditPath, 'utf8').trim().split('\n').filter(Boolean);
const entries = lines.slice(-30).map((l) => JSON.parse(l));
console.log(JSON.stringify({ count: entries.length, entries }, null, 2));