import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
import { sequelize } from './database.js';
import { logger } from '@vyapaar/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  const migrationsDir = path.resolve(__dirname, '../../migrations');
  if (!fs.existsSync(migrationsDir)) {
    logger.info('[Migrate] No migrations directory found.');
    return;
  }

  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.cjs')).sort();
  logger.info(`[Migrate] Found ${files.length} migration file(s)`);

  const queryInterface = sequelize.getQueryInterface();

  for (const file of files) {
    logger.info(`[Migrate] Executing migration: ${file}`);
    const migrationPath = path.join(migrationsDir, file);
    const migration = require(migrationPath);
    const m = migration.default || migration;
    if (typeof m.up === 'function') {
      try {
        await m.up(queryInterface, sequelize.constructor);
        logger.info(`[Migrate] Successfully applied: ${file}`);
      } catch (err) {
        if (err?.parent?.code === 'ER_DUP_KEYNAME' || err?.original?.code === 'ER_DUP_KEYNAME' || err?.message?.includes('Duplicate key name')) {
          logger.warn(`[Migrate] Skipping already-applied index in ${file}: ${err.message}`);
        } else {
          throw err;
        }
      }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => {
      logger.info('[Migrate] Notifications migrations complete.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error(`[Migrate] Migration failed: ${err.message}`);
      process.exit(1);
    });
}
