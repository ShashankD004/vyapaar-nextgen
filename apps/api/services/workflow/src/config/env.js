import dotenv from 'dotenv';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.WORKFLOW_SERVICE_PORT || process.env.PORT || 4020),
  dbUrl:
    process.env.WORKFLOW_DB_URL ||
    process.env.DATABASE_URL ||
    'postgresql://vyapaar:vyapaar_secure_dev_pass_2026@localhost:5432/vyapaar_nextgen',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@localhost:5672',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here',
  jwtIssuer: process.env.JWT_ISSUER || 'vyapaar.auth',
  jwtAudience: process.env.JWT_AUDIENCE || 'vyapaar.client',
  accessControlServiceUrl: process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003',
  organizationsServiceUrl: process.env.ORGANIZATIONS_SERVICE_URL || 'http://localhost:4002',
  invoicesServiceUrl: process.env.INVOICES_SERVICE_URL || 'http://localhost:4006',
  paymentsServiceUrl: process.env.PAYMENTS_SERVICE_URL || 'http://localhost:4007',
  collectionsServiceUrl: process.env.COLLECTIONS_SERVICE_URL || 'http://localhost:4009',
  creditNotesServiceUrl: process.env.CREDIT_NOTES_SERVICE_URL || 'http://localhost:4014',
  exportsServiceUrl: process.env.EXPORTS_SERVICE_URL || 'http://localhost:4015',
  reportingServiceUrl: process.env.REPORTING_SERVICE_URL || 'http://localhost:4017',
  defaultTimezone: process.env.WORKFLOW_DEFAULT_TIMEZONE || 'Asia/Kolkata'
};
