import dotenv from 'dotenv';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.STORAGE_SERVICE_PORT || process.env.PORT || 4021),
  dbUrl:
    process.env.FILE_STORAGE_DB_URL ||
    process.env.DATABASE_URL ||
    'mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@localhost:5672',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here',
  jwtIssuer: process.env.JWT_ISSUER || 'vyapaar.auth',
  jwtAudience: process.env.JWT_AUDIENCE || 'vyapaar.client',
  storageProvider: process.env.FILE_STORAGE_PROVIDER || 'local',
  localStorageDir:
    process.env.FILE_STORAGE_LOCAL_DIR || resolve(__dirname, '../../../private_storage'),
  s3Bucket: process.env.FILE_STORAGE_S3_BUCKET || '',
  s3Region: process.env.FILE_STORAGE_S3_REGION || 'ap-south-1',
  s3Endpoint: process.env.FILE_STORAGE_S3_ENDPOINT || '',
  subscriptionsServiceUrl: process.env.SUBSCRIPTION_SERVICE_URL || 'http://localhost:4022',
  accessControlServiceUrl: process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003',
  defaultQuotaBytes: Number(process.env.FILE_STORAGE_DEFAULT_QUOTA_BYTES || 100 * 1024 * 1024),
  defaultMaxFileBytes: Number(process.env.FILE_STORAGE_MAX_FILE_BYTES || 10 * 1024 * 1024)
};
