import dotenv from 'dotenv';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PLATFORM_ADMIN_SERVICE_PORT || process.env.PORT || 4023),
  dbUrl:
    process.env.PLATFORM_ADMIN_DB_URL ||
    process.env.DATABASE_URL ||
    'postgresql://vyapaar:vyapaar_secure_dev_pass_2026@localhost:5432/vyapaar_nextgen',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@localhost:5672',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here',
  jwtIssuer: process.env.JWT_ISSUER || 'vyapaar.auth',
  jwtAudience: process.env.JWT_AUDIENCE || 'vyapaar.client',
  organizationsServiceUrl: process.env.ORGANIZATIONS_SERVICE_URL || 'http://localhost:4002',
  subscriptionsServiceUrl: process.env.SUBSCRIPTION_SERVICE_URL || 'http://localhost:4022',
  auditServiceUrl: process.env.AUDIT_SERVICE_URL || 'http://localhost:4012'
};
