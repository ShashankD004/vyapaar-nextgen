import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4005),
  PRODUCTS_PORT: z.coerce.number().optional(),
  PRODUCTS_SERVICE_PORT: z.coerce.number().optional(),
  SERVICE_NAME: z.string().default('products-service'),
  SERVICE_VERSION: z.string().default('0.1.0'),
  DATABASE_URL: z.string().optional(),
  PRODUCTS_DB_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
    .default('super_secret_jwt_access_token_signing_key_32_chars_min!'),
  JWT_ISSUER: z.string().default('vyapaar.auth'),
  JWT_AUDIENCE: z.string().default('vyapaar.client'),
  REDIS_URL: z.string().optional(),
  RABBITMQ_URL: z.string().optional(),
  ACCESS_CONTROL_SERVICE_URL: z.string().default('http://localhost:4003'),
  ORG_SERVICE_URL: z.string().default('http://localhost:4002'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4000,*'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info')
});

const parsed = envSchema.parse(process.env);
const isTest = parsed.NODE_ENV === 'test';

const effectiveDbUrl =
  parsed.PRODUCTS_DB_URL ||
  parsed.DATABASE_URL ||
  (isTest
    ? 'sqlite::memory:'
    : 'postgresql://vyapaar:your_secure_postgres_password_here@localhost:5432/vyapaar_nextgen');

export const config = Object.freeze({
  env: parsed.NODE_ENV,
  isTest,
  isDev: parsed.NODE_ENV === 'development',
  isProd: parsed.NODE_ENV === 'production',
  port: parsed.PRODUCTS_SERVICE_PORT || parsed.PRODUCTS_PORT || parsed.PORT,
  serviceName: parsed.SERVICE_NAME,
  version: parsed.SERVICE_VERSION,
  databaseUrl: effectiveDbUrl,
  jwt: {
    secret: parsed.JWT_ACCESS_SECRET,
    issuer: parsed.JWT_ISSUER,
    audience: parsed.JWT_AUDIENCE
  },
  redis: {
    url: parsed.REDIS_URL || 'redis://localhost:6379'
  },
  rabbitmq: {
    url: parsed.RABBITMQ_URL || 'amqp://localhost:5672'
  },
  accessControl: {
    url: parsed.ACCESS_CONTROL_SERVICE_URL
  },
  organizations: {
    url: parsed.ORG_SERVICE_URL
  },
  corsOrigins: parsed.CORS_ORIGINS.split(',').map((o) => o.trim()),
  logLevel: parsed.LOG_LEVEL
});
