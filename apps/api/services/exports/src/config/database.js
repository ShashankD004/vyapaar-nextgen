import { Sequelize } from 'sequelize';
import { config } from './env.js';

export const sequelize = config.isTest
  ? new Sequelize('sqlite::memory:', { logging: false })
  : new Sequelize(config.db.url, {
      dialect: 'postgres',
      logging: config.env === 'development' ? (msg) => console.debug('[SQL]', msg) : false,
      pool: { max: 15, min: 2, acquire: 30000, idle: 10000 },
      define: { underscored: true, timestamps: true }
    });
