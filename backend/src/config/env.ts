import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  META_APP_ID: z.string().min(1),
  META_CONFIG_ID: z.string().optional(),
  META_GRAPH_VERSION: z.string().default('v27.0'),
  META_APP_SECRET: z.string().optional(),
  META_ACCESS_TOKEN: z.string().min(1),
  META_WEBHOOK_VERIFY_TOKEN: z.string().min(8),
  INSTAGRAM_ACCOUNT_ID: z.string().min(1),
  INSTAGRAM_USERNAME: z.string().min(1),
  APP_BASE_URL: z.string().url(),
  ADMIN_PASSWORD_HASH: z.string().min(10),
  SESSION_SECRET: z.string().min(16),
  AUTOMATION_DRY_RUN: z
    .string()
    .transform((v) => v === 'true' || v === '1')
    .default('true'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(): AppEnv {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Variáveis de ambiente inválidas ou ausentes: ${missing}`);
  }
  return parsed.data;
}

export function getGraphBaseUrl(env: AppEnv): string {
  return `https://graph.facebook.com/${env.META_GRAPH_VERSION}`;
}