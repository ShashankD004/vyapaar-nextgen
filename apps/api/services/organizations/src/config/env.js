import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production', 'staging']).default('development'),
  ORGANIZATIONS_PORT: z.coerce.number().int().positive().default(4002),
  PORT: z.coerce.number().int().positive().optional(),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  ORGANIZATIONS_DATABASE_URL: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16).default('vyapaar_dev_jwt_super_secret_key_minimum_32_chars!'),
  JWT_ISSUER: z.string().default('vyapaar.auth'),
  JWT_AUDIENCE: z.string().default('vyapaar.client'),
  RABBITMQ_URL: z.string().default('amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@127.0.0.1:5672'),
  INVITATION_TOKEN_TTL_SEC: z.coerce.number().int().positive().default(604800), // 7 days
  EMAIL_SIMULATOR: z
    .string()
    .transform((val) => val === 'true' || val === '1')
    .default('true'),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://localhost:4000,http://127.0.0.1:5173,http://127.0.0.1:4000')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues.map((i) => ` - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`[FATAL] Organizations Service environment validation failed:\n${issues}`);
  process.exit(1);
}

const env = parsedEnv.data;

const resolvedDatabaseUrl =
  env.ORGANIZATIONS_DATABASE_URL ||
  env.DATABASE_URL ||
  (env.NODE_ENV === 'test'
    ? 'sqlite::memory:'
    : `postgresql://${process.env.POSTGRES_USER || 'vyapaar'}:${process.env.POSTGRES_PASSWORD || 'vyapaar_secure_dev_pass_2026'}@127.0.0.1:${process.env.POSTGRES_PORT || '5433'}/${process.env.POSTGRES_DB || 'vyapaar_nextgen'}`);

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.ORGANIZATIONS_PORT || env.PORT || 4002,
  logLevel: env.LOG_LEVEL,
  databaseUrl: resolvedDatabaseUrl,
  jwt: {
    secret: env.JWT_ACCESS_SECRET,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE
  },
  rabbitmq: {
    url: env.RABBITMQ_URL,
    exchange: 'vyapaar.events.topic'
  },
  invitationTokenTtlSec: env.INVITATION_TOKEN_TTL_SEC,
  emailSimulator: env.EMAIL_SIMULATOR,
  corsOrigins: env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  serviceName: 'organizations-service',
  version: '0.1.0'
});

