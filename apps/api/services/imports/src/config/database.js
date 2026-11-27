import { Sequelize } from 'sequelize';
import { env } from './env.js';

const isTest = process.env.NODE_ENV === 'test';

export const sequelize = isTest
  ? new Sequelize('sqlite::memory:', { logging: false })
  : env.dbUrl
    ? new Sequelize(env.dbUrl, { logging: false })
    : new Sequelize(env.mysqlDatabase, env.mysqlUser, env.mysqlPassword, {
        host: env.mysqlHost,
        port: env.mysqlPort,
        dialect: 'mysql',
        logging: false
      });
