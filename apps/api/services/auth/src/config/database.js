import { Sequelize } from 'sequelize';
import { config } from './env.js';

const isSqlite = config.databaseUrl.startsWith('sqlite:');

export const sequelize = new Sequelize(config.databaseUrl, {
  dialect: isSqlite ? 'sqlite' : 'postgres',
  logging: config.isTest ? false : false, // Quiet logging during test runs
  timezone: '+00:00',
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true
  },
  ...(isSqlite
    ? { storage: config.databaseUrl === 'sqlite::memory:' ? ':memory:' : undefined }
    : {
        pool: {
          max: 10,
          min: 2,
          acquire: 30000,
          idle: 10000
        }
      })
});

/**
 * Validates connection to the database.
 * @returns {Promise<boolean>}
 */
export async function checkDatabaseConnection() {
  try {
    await sequelize.authenticate();
    return true;
  } catch (err) {
    return false;
  }
}
