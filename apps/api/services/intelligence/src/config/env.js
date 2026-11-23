import dotenv from 'dotenv';
dotenv.config();

export const config = Object.freeze({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.INTELLIGENCE_SERVICE_PORT || process.env.PORT || '4011', 10),
  db: {
    url: process.env.INTELLIGENCE_DB_URL || process.env.DATABASE_URL || 'sqlite::memory:',
    logging: process.env.DB_LOGGING === 'true'
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  rabbitmq: {
    url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
    exchange: 'vyapaar.events.topic',
    queue: 'intelligence-service.events'
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here'
  },
  upstream: {
    accessControlUrl: process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003',
    customersUrl: process.env.CUSTOMERS_SERVICE_URL || 'http://localhost:4004',
    invoicesUrl: process.env.INVOICE_SERVICE_URL || 'http://localhost:4006',
    paymentsUrl: process.env.PAYMENTS_SERVICE_URL || 'http://localhost:4007',
    collectionsUrl: process.env.COLLECTIONS_SERVICE_URL || 'http://localhost:4009'
  }
});
