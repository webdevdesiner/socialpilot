import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { AppEnv } from '../config/env.js';

const COOKIE_NAME = 'spfg_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type SessionPayload = {
  sub: string;
  exp: number;
};

function sign(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

export function createSessionToken(userId: string, env: AppEnv): string {
  const payload: SessionPayload = {
    sub: userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(body, env.SESSION_SECRET);
  return `${body}.${sig}`;
}

export function parseSessionToken(token: string | undefined, env: AppEnv): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body, env.SESSION_SECRET);
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
  if (payload.exp < Date.now()) return null;
  return payload;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
  } catch {
    return false;
  }
}

export function setSessionCookie(res: Response, token: string, env: AppEnv) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function requireAuth(env: AppEnv) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.[COOKIE_NAME] as string | undefined;
    const session = parseSessionToken(token, env);
    if (!session) {
      res.status(401).json({ error: 'Não autenticado' });
      return;
    }
    req.sessionUserId = session.sub;
    next();
  };
}

declare global {
  namespace Express {
    interface Request {
      sessionUserId?: string;
      rawBody?: Buffer;
    }
  }
}