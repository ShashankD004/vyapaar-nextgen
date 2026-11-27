import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { sequelize } from './database.js';
import { logger } from '@vyapaar/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, '../../migrations');

export async function runMigrations() {
  await sequelize.authenticate();
  const queryInterface = sequelize.getQueryInterface();

  if (!fs.existsSync(migrationsDir)) {
    return;
  }

  const files = fs.readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.cjs') || f.endsWith('.js'))
    .sort();

  for (const file of files) {
    const migrationPath = path.join(migrationsDir, file);
    const migration = await import(`file://${migrationPath}`);
    const mig = migration.default || migration;
    if (mig && typeof mig.up === 'function') {
      logger.info(`Running Payments migration: ${file}`);
      try {
        await mig.up(queryInterface, sequelize.Sequelize);
      } catch (err) {
        if (err?.parent?.code === 'ER_DUP_KEYNAME' || err?.original?.code === 'ER_DUP_KEYNAME' || err?.message?.includes('Duplicate key name')) {
          logger.warn(`Skipping already-applied index in ${file}: ${err.message}`);
        } else {
          throw err;
        }
      }
    }
  }
}

if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  runMigrations()
    .then(() => {
      logger.info('Payments migrations completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Payments migration error:', err);
      process.exit(1);
    });
}
