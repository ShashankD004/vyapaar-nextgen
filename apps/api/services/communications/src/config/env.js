import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  COMMUNICATIONS_SERVICE_PORT: z.coerce.number().int().min(1024).max(65535).default(4010),
  COMMUNICATIONS_DB_URL: z
    .string()
    .default('postgresql://vyapaar:vyapaar_secure_dev_pass_2026@localhost:5432/vyapaar_nextgen'),
  REDIS_URL: z.string().default('redis://:vyapaar_redis_dev_secret_2026@localhost:6379'),
  RABBITMQ_URL: z.string().default('amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@localhost:5672'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32)
    .default('dev_jwt_access_secret_key_for_vyapaar_nextgen_32chars'),
  JWT_ISSUER: z.string().default('vyapaar.auth'),
  JWT_AUDIENCE: z.string().default('vyapaar.client'),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  ACCESS_CONTROL_SERVICE_URL: z.string().default('http://localhost:4003'),
  CUSTOMERS_SERVICE_URL: z.string().default('http://localhost:4004'),
  INVOICE_SERVICE_URL: z.string().default('http://localhost:4006'),
  PAYMENTS_SERVICE_URL: z.string().default('http://localhost:4007'),
  COLLECTIONS_SERVICE_URL: z.string().default('http://localhost:4009'),
  ORG_SERVICE_URL: z.string().default('http://localhost:4002'),
  PROVIDER_MODE: z.enum(['mock', 'production']).default('mock'),
  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),
  WEBHOOK_SECRET: z.string().default('vyapaar_communications_webhook_secret_2026'),
  LOG_LEVEL: z.string().default('info')
});

const parsed = envSchema.safeParse({
  ...process.env,
  COMMUNICATIONS_SERVICE_PORT: process.env.COMMUNICATIONS_SERVICE_PORT || process.env.COMMUNICATIONS_PORT || 4010,
  COMMUNICATIONS_DB_URL:
    process.env.COMMUNICATIONS_DB_URL ||
    process.env.COMMUNICATIONS_DATABASE_URL ||
    'postgresql://vyapaar:vyapaar_secure_dev_pass_2026@localhost:5432/vyapaar_nextgen',
  NODE_ENV: isTestEnv ? 'test' : process.env.NODE_ENV
});

if (!parsed.success) {
  console.error('Communications Service Configuration Error:', parsed.error.format());
  if (!isTestEnv) {
    process.exit(1);
  }
}

const raw = parsed.success ? parsed.data : envSchema.parse({});

export const config = {
  env: raw.NODE_ENV,
  isTest: isTestEnv,
  isProduction: raw.NODE_ENV === 'production',
  port: raw.COMMUNICATIONS_SERVICE_PORT,
  db: {
    url: raw.COMMUNICATIONS_DB_URL
  },
  redis: {
    url: raw.REDIS_URL
  },
  rabbitmq: {
    url: raw.RABBITMQ_URL
  },
  jwt: {
    accessSecret: raw.JWT_ACCESS_SECRET,
    issuer: raw.JWT_ISSUER,
    audience: raw.JWT_AUDIENCE
  },
  corsOrigin: raw.CORS_ORIGIN,
  services: {
    accessControl: raw.ACCESS_CONTROL_SERVICE_URL,
    customers: raw.CUSTOMERS_SERVICE_URL,
    invoices: raw.INVOICE_SERVICE_URL,
    payments: raw.PAYMENTS_SERVICE_URL,
    collections: raw.COLLECTIONS_SERVICE_URL,
    organizations: raw.ORG_SERVICE_URL
  },
  providerMode: raw.PROVIDER_MODE,
  defaultTimezone: raw.DEFAULT_TIMEZONE,
  webhookSecret: raw.WEBHOOK_SECRET,
  logLevel: raw.LOG_LEVEL
};
