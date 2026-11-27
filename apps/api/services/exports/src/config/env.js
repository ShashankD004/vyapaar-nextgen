import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config();

const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  EXPORTS_SERVICE_PORT: z.coerce.number().int().min(1024).max(65535).default(4015),
  EXPORTS_DB_URL: z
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
  PRODUCTS_SERVICE_URL: z.string().default('http://localhost:4005'),
  INVOICES_SERVICE_URL: z.string().default('http://localhost:4006'),
  PAYMENTS_SERVICE_URL: z.string().default('http://localhost:4007'),
  RECONCILIATION_SERVICE_URL: z.string().default('http://localhost:4008'),
  COLLECTIONS_SERVICE_URL: z.string().default('http://localhost:4009'),
  COMMUNICATIONS_SERVICE_URL: z.string().default('http://localhost:4010'),
  INTELLIGENCE_SERVICE_URL: z.string().default('http://localhost:4011'),
  AUDIT_SERVICE_URL: z.string().default('http://localhost:4012'),
  CREDIT_NOTES_SERVICE_URL: z.string().default('http://localhost:4014'),
  EXPORTS_STORAGE_DIR: z.string().default(path.resolve(process.cwd(), '.exports_storage')),
  EXPORTS_MAX_ROWS: z.coerce.number().int().min(100).max(100000).default(10000),
  EXPORTS_MAX_FILE_SIZE_BYTES: z.coerce.number().int().min(1024).default(25 * 1024 * 1024),
  EXPORTS_MAX_DATE_RANGE_DAYS: z.coerce.number().int().min(1).max(3650).default(366),
  EXPORTS_DEFAULT_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(24),
  EXPORTS_MAX_CONCURRENT_PER_ORG: z.coerce.number().int().min(1).max(20).default(5),
  LOG_LEVEL: z.string().default('info')
});

const parsed = envSchema.safeParse({
  ...process.env,
  NODE_ENV: isTestEnv ? 'test' : process.env.NODE_ENV
});

const raw = parsed.success ? parsed.data : envSchema.parse({});

export const config = {
  env: raw.NODE_ENV,
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test' || isTestEnv,
  port: raw.EXPORTS_SERVICE_PORT,
  db: { url: raw.EXPORTS_DB_URL },
  redis: { url: raw.REDIS_URL },
  rabbitmq: {
    url: raw.RABBITMQ_URL,
    exchange: 'vyapaar.events.topic',
    queue: 'exports-service.events'
  },
  jwt: {
    secret: raw.JWT_ACCESS_SECRET,
    issuer: raw.JWT_ISSUER,
    audience: raw.JWT_AUDIENCE
  },
  cors: {
    origin: raw.CORS_ORIGIN.split(',').map((o) => o.trim())
  },
  services: {
    accessControl: raw.ACCESS_CONTROL_SERVICE_URL,
    customers: raw.CUSTOMERS_SERVICE_URL,
    products: raw.PRODUCTS_SERVICE_URL,
    invoices: raw.INVOICES_SERVICE_URL,
    payments: raw.PAYMENTS_SERVICE_URL,
    reconciliation: raw.RECONCILIATION_SERVICE_URL,
    collections: raw.COLLECTIONS_SERVICE_URL,
    communications: raw.COMMUNICATIONS_SERVICE_URL,
    intelligence: raw.INTELLIGENCE_SERVICE_URL,
    audit: raw.AUDIT_SERVICE_URL,
    creditNotes: raw.CREDIT_NOTES_SERVICE_URL
  },
  storage: {
    dir: raw.EXPORTS_STORAGE_DIR
  },
  limits: {
    maxRows: raw.EXPORTS_MAX_ROWS,
    maxFileSizeBytes: raw.EXPORTS_MAX_FILE_SIZE_BYTES,
    maxDateRangeDays: raw.EXPORTS_MAX_DATE_RANGE_DAYS,
    defaultTtlHours: raw.EXPORTS_DEFAULT_TTL_HOURS,
    maxConcurrentPerOrg: raw.EXPORTS_MAX_CONCURRENT_PER_ORG
  },
  logLevel: raw.LOG_LEVEL
};
