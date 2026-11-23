import dotenv from 'dotenv';
dotenv.config();

export const config = Object.freeze({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.NOTIFICATION_SERVICE_PORT || process.env.PORT || '4013', 10),
  serviceName: 'notification-service',
  db: {
    url: process.env.NOTIFICATION_DATABASE_URL || process.env.NOTIFICATIONS_DB_URL || process.env.DATABASE_URL || 'sqlite::memory:',
    logging: process.env.DB_LOGGING === 'true'
  },
  rabbitmq: {
    url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
    exchange: process.env.RABBITMQ_EXCHANGE || 'vyapaar.events.topic',
    queue: process.env.NOTIFICATION_QUEUE || 'notification.events.queue'
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'dev-jwt-secret-do-not-use-in-production-vyapaar-2026'
  }
});
