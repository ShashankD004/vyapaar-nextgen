import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sequelize } from './database.js';
import { logger } from '@vyapaar/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  const migrationsDir = path.resolve(__dirname, '../../migrations');

  if (!fs.existsSync(migrationsDir)) {
    logger.warn('[Migrate] No migrations directory found at', migrationsDir);
    return;
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.cjs') || f.endsWith('.js'))
    .sort();

  logger.info(`[Migrate] Found ${files.length} migration file(s)`);

  const queryInterface = sequelize.getQueryInterface();

  for (const file of files) {
    logger.info(`[Migrate] Executing migration: ${file}`);
    const filePath = path.join(migrationsDir, file);
    const migration = await import(`file://${filePath}`);
    const migrationModule = migration.default || migration;

    if (typeof migrationModule.up === 'function') {
      await migrationModule.up(queryInterface, sequelize.Sequelize);
      logger.info(`[Migrate] Successfully applied: ${file}`);
    }
  }
}

if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  runMigrations()
    .then(() => {
      logger.info('[Migrate] Migrations completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('[Migrate] Migration failed:', err);
      process.exit(1);
    });
}
