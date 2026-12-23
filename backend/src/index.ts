import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import { loadEnv } from './config/env.js';
import { authRoutes } from './routes/auth.js';
import { apiRoutes } from './routes/api.js';
import { webhookRoutes } from './routes/webhooks.js';
import { startQueueWorker } from './automation/queueWorker.js';

const env = loadEnv();
const prisma = new PrismaClient();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(cookieParser());

app.use('/webhooks', webhookRoutes(prisma, env));

app.use(rateLimit({ windowMs: 60_000, max: 240 }));

app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, name: 'SocialPilot FG' });
});

app.use('/api/auth', authRoutes(prisma, env));
app.use('/api', apiRoutes(prisma, env));

const frontendDist = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/webhooks')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
    if (err) res.status(404).json({ error: 'Frontend não compilado. Execute npm run build.' });
  });
});

async function bootstrap() {
  await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      dryRun: env.AUTOMATION_DRY_RUN,
      automationsPaused: false,
    },
    update: {},
  });

  startQueueWorker(prisma, env);

  app.listen(env.PORT, () => {
    console.log(`SocialPilot FG API em http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Falha ao iniciar:', err.message);
  process.exit(1);
});