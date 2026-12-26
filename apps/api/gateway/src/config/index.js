import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

// Zod schema for startup environment validation
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production', 'staging']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000), // 1 minute
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(600), // 600 requests / minute
  RATE_LIMIT_WRITE_MAX_REQUESTS: z.coerce.number().int().positive().default(180), // 180 writes / minute
  RATE_LIMIT_AUTH_MAX_REQUESTS: z.coerce.number().int().positive().default(30), // 30 auth attempts / minute
  JWT_ACCESS_SECRET: z.string().optional().default('your_jwt_secret_key_minimum_32_characters_here'),
  BODY_LIMIT: z.string().default('1mb'),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30000)
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues.map((i) => ` - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`[FATAL] Gateway environment configuration validation failed:\n${issues}`);
  process.exit(1);
}

const env = parsedEnv.data;

// Parse CORS allowed origins into an array of strings
const corsAllowedOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  corsOrigins: corsAllowedOrigins,
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX_REQUESTS,
    writeMax: env.RATE_LIMIT_WRITE_MAX_REQUESTS,
    authMax: env.RATE_LIMIT_AUTH_MAX_REQUESTS
  },
  jwtAccessSecret: env.JWT_ACCESS_SECRET,
  bodyLimit: env.BODY_LIMIT,
  requestTimeoutMs: env.REQUEST_TIMEOUT_MS,
  serviceName: 'api-gateway',
  version: '0.1.0'
});
