import dotenv from 'dotenv';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.IMPORT_SERVICE_PORT || process.env.PORT || 4018),
  dbUrl: process.env.IMPORTS_DB_URL || process.env.DATABASE_URL || null,
  mysqlHost: process.env.MYSQL_HOST || 'localhost',
  mysqlPort: Number(process.env.MYSQL_PORT || 3306),
  mysqlUser: process.env.MYSQL_USER || 'root',
  mysqlPassword: process.env.MYSQL_PASSWORD || '',
  mysqlDatabase: process.env.MYSQL_DATABASE || 'vyapaar_nextgen',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here',
  jwtIssuer: process.env.JWT_ISSUER || 'vyapaar.auth',
  jwtAudience: process.env.JWT_AUDIENCE || 'vyapaar.client',
  customersServiceUrl: process.env.CUSTOMERS_SERVICE_URL || 'http://localhost:4004',
  productsServiceUrl: process.env.PRODUCTS_SERVICE_URL || 'http://localhost:4005',
  invoicesServiceUrl: process.env.INVOICES_SERVICE_URL || 'http://localhost:4006'
};
