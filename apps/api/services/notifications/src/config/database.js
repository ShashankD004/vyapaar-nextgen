import { Sequelize } from 'sequelize';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

const isSqlite = config.db.url.startsWith('sqlite:');

export const sequelize = new Sequelize(config.db.url, {
  logging: config.db.logging ? (msg) => logger.debug(msg) : false,
  dialectOptions: isSqlite
    ? {}
    : {
        ssl:
          process.env.DB_SSL === 'true'
            ? {
                require: true,
                rejectUnauthorized: false
              }
            : false
      },
  pool: {
    max: 10,
    min: 2,
    acquire: 30000,
    idle: 10000
  }
});

let sqliteQueue = Promise.resolve();

export async function withTransaction(callback) {
  if (isSqlite) {
    const run = sqliteQueue.then(async () => {
      const t = await sequelize.transaction();
      try {
        const result = await callback(t);
        await t.commit();
        return result;
      } catch (err) {
        await t.rollback();
        throw err;
      }
    });
    sqliteQueue = run.catch(() => {});
    return run;
  }

  const t = await sequelize.transaction();
  try {
    const result = await callback(t);
    await t.commit();
    return result;
  } catch (err) {
    await t.rollback();
    throw err;
  }
}
