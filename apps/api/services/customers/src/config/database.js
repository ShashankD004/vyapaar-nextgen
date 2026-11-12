import { Sequelize } from 'sequelize';
import { config } from './env.js';

const isSqlite = config.databaseUrl.startsWith('sqlite:');

export const sequelize = isSqlite
  ? new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    })
  : new Sequelize(config.databaseUrl, {
      dialect: 'postgres',
      logging: false,
      pool: {
        max: 10,
        min: 2,
        acquire: 30000,
        idle: 10000
      }
    });

// SQLite :memory: shares a single DB connection; serialize top-level transactions in tests cleanly
if (isSqlite) {
  const originalTransaction = sequelize.transaction.bind(sequelize);
  let sqliteTxQueue = Promise.resolve();
  sequelize.transaction = (optionsOrCallback, maybeCallback) => {
    const isNested =
      optionsOrCallback &&
      typeof optionsOrCallback === 'object' &&
      Boolean(optionsOrCallback.transaction);
    if (isNested) {
      return originalTransaction(optionsOrCallback, maybeCallback);
    }
    const execute = () => originalTransaction(optionsOrCallback, maybeCallback);
    const result = sqliteTxQueue.then(execute, execute);
    sqliteTxQueue = result.catch(() => {});
    return result;
  };
}
