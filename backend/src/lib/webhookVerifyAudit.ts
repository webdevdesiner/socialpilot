import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Request } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const auditPath = path.join(__dirname, '../../../logs/webhook-verify-audit.jsonl');

export type VerifyAuditEntry = {
  at: string;
  method: string;
  path: string;
  clientIp: string;
  hubMode: string | undefined;
  tokenMatch: boolean;
  status: number;
  challengeLength: number;
};

export function auditWebhookVerify(req: Request, entry: Omit<VerifyAuditEntry, 'at' | 'method' | 'path' | 'clientIp'>) {
  const line: VerifyAuditEntry = {
    at: new Date().toISOString(),
    method: req.method,
    path: req.path,
    clientIp: req.ip ?? req.socket.remoteAddress ?? 'unknown',
    hubMode: entry.hubMode,
    tokenMatch: entry.tokenMatch,
    status: entry.status,
    challengeLength: entry.challengeLength,
  };
  try {
    fs.mkdirSync(path.dirname(auditPath), { recursive: true });
    fs.appendFileSync(auditPath, `${JSON.stringify(line)}\n`, 'utf8');
  } catch {
    // não registrar segredos; falha de audit não deve quebrar webhook
  }
}

export function readRecentVerifyAudits(limit = 20): VerifyAuditEntry[] {
  try {
    if (!fs.existsSync(auditPath)) return [];
    const lines = fs.readFileSync(auditPath, 'utf8').trim().split('\n').filter(Boolean);
    return lines.slice(-limit).map((l) => JSON.parse(l) as VerifyAuditEntry);
  } catch {
    return [];
  }
}