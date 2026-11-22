import { Sequelize } from 'sequelize';
import { config } from './env.js';

export const sequelize = config.isTest
  ? new Sequelize('sqlite::memory:', {
      logging: false
    })
  : new Sequelize(config.db.url, {
      dialect: 'postgres',
      logging: config.env === 'development' ? (msg) => console.debug('[SQL]', msg) : false,
      pool: {
        max: 15,
        min: 2,
        acquire: 30000,
        idle: 10000
      },
      define: {
        underscored: true,
        timestamps: true
      }
    });

if (config.isTest) {
  const rawTransaction = sequelize.transaction.bind(sequelize);
  let sqliteTxQueue = Promise.resolve();

  sequelize.transaction = function serializedSqliteTransaction(optionsOrCallback, callback) {
    if (typeof optionsOrCallback === 'function' || typeof callback === 'function') {
      const hasExplicitParentTx =
        optionsOrCallback &&
        typeof optionsOrCallback === 'object' &&
        Boolean(optionsOrCallback.transaction);
      if (hasExplicitParentTx) {
        return rawTransaction(optionsOrCallback, callback);
      }

      const run = sqliteTxQueue.then(
        () => rawTransaction(optionsOrCallback, callback),
        () => rawTransaction(optionsOrCallback, callback)
      );
      sqliteTxQueue = run.catch(() => {});
      return run;
    }

    return rawTransaction(optionsOrCallback);
  };
}
