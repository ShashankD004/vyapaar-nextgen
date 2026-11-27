import { Sequelize } from 'sequelize';
import { env } from './env.js';

const isTest = process.env.NODE_ENV === 'test';

export const sequelize = isTest
  ? new Sequelize('sqlite::memory:', { logging: false })
  : new Sequelize(env.dbUrl, {
      dialect: 'postgres',
      logging: false,
      pool: { max: 10, min: 0, acquire: 30000, idle: 10000 }
    });
