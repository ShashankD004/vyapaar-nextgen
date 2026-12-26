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
  AUTH_PORT: z.coerce.number().int().positive().default(4001),
  PORT: z.coerce.number().int().positive().optional(),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  AUTH_DATABASE_URL: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16).default('vyapaar_dev_jwt_super_secret_key_minimum_32_chars!'),
  JWT_ISSUER: z.string().default('vyapaar.auth'),
  JWT_AUDIENCE: z.string().default('vyapaar.client'),
  ACCESS_TOKEN_TTL: z.coerce.number().int().positive().default(900), // 15 minutes (in seconds)
  REFRESH_TOKEN_TTL: z.coerce.number().int().positive().default(604800), // 7 days (in seconds)
  PASSWORD_RESET_TOKEN_TTL: z.coerce.number().int().positive().default(900), // 15 minutes (in seconds)
  EMAIL_VERIFICATION_TOKEN_TTL: z.coerce.number().int().positive().default(86400), // 24 hours (in seconds)
  REQUIRE_EMAIL_VERIFICATION: z
    .string()
    .transform((val) => val === 'true' || val === '1')
    .default('false'),
  EMAIL_SIMULATOR: z
    .string()
    .transform((val) => val === 'true' || val === '1')
    .default('true'),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://localhost:4000,http://127.0.0.1:5173,http://127.0.0.1:4000'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(30),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z.string().optional().default('http://localhost:4000/api/v1/auth/google/callback')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues.map((i) => ` - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`[FATAL] Auth Service environment configuration validation failed:\n${issues}`);
  process.exit(1);
}

const env = parsedEnv.data;

const resolvedDatabaseUrl =
  env.NODE_ENV === 'test'
    ? 'sqlite::memory:'
    : env.AUTH_DATABASE_URL ||
      env.DATABASE_URL ||
      'mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen';

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.AUTH_PORT || env.PORT || 4001,
  logLevel: env.LOG_LEVEL,
  databaseUrl: resolvedDatabaseUrl,
  jwt: {
    secret: env.JWT_ACCESS_SECRET,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    accessTokenTtlSec: env.ACCESS_TOKEN_TTL,
    refreshTokenTtlSec: env.REFRESH_TOKEN_TTL
  },
  tokens: {
    passwordResetTtlSec: env.PASSWORD_RESET_TOKEN_TTL,
    emailVerificationTtlSec: env.EMAIL_VERIFICATION_TOKEN_TTL
  },
  requireEmailVerification: env.REQUIRE_EMAIL_VERIFICATION,
  emailSimulator: env.EMAIL_SIMULATOR,
  corsOrigins: env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX_REQUESTS
  },
  google: {
    clientId: env.GOOGLE_CLIENT_ID.trim(),
    clientSecret: env.GOOGLE_CLIENT_SECRET.trim(),
    callbackUrl: env.GOOGLE_CALLBACK_URL.trim()
  },
  serviceName: 'auth-service',
  version: '0.1.0'
});

