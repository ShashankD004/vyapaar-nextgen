import { logger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { sequelize } from './config/database.js';
import { config } from './config/env.js';
import { closeRabbitMQ, getRabbitMQChannel } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { reportService } from './services/report.service.js';
import './models/index.js';

let server;
let schedulerInterval;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL database connection established for Reporting Service');
    if (config.isTest) await sequelize.sync();
    await reportService.ensureSystemDefinitionsSeeded();

    getRedisClient();
    await getRabbitMQChannel();

    schedulerInterval = setInterval(() => {
      reportService.processDueSchedules().catch(() => {});
    }, 60000);

    const app = createApp();
    server = app.listen(config.port, () => {
      logger.info(`Vyapaar Reporting Service running on port ${config.port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start Reporting Service');
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down Reporting Service cleanly...');
  if (schedulerInterval) clearInterval(schedulerInterval);
  if (server) await new Promise((resolve) => server.close(resolve));
  await closeRabbitMQ();
  await closeRedis();
  await sequelize.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

startServer();
