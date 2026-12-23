import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import type { AppEnv } from '../config/env.js';
import {
  clearSessionCookie,
  createSessionToken,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../lib/auth.js';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export function authRoutes(prisma: PrismaClient, env: AppEnv) {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

  router.post('/login', limiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos' });
      return;
    }

    const user = await prisma.adminUser.findUnique({
      where: { username: parsed.data.username },
    });
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Credenciais inválidas' });
      return;
    }

    const token = createSessionToken(user.id, env);
    setSessionCookie(res, token, env);
    res.json({ ok: true, username: user.username });
  });

  router.post('/logout', requireAuth(env), (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth(env), async (req, res) => {
    const user = await prisma.adminUser.findUnique({ where: { id: req.sessionUserId! } });
    res.json({ username: user?.username ?? 'admin' });
  });

  return router;
}