import { readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { sequelize } from './database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function runMigrations() {
  await sequelize.authenticate();
  const migrationPath = resolve(__dirname, '../../migrations/20261123000001-create-platform-admin-tables.cjs');
  const migrationModule = await import(`file://${migrationPath}`);
  const queryInterface = sequelize.getQueryInterface();
  await migrationModule.default.up(queryInterface, sequelize.constructor);
  console.log('Platform Admin migrations applied successfully');
  await sequelize.close();
}

if (process.argv[1] && readFileSync(process.argv[1], 'utf8')) {
  runMigrations().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
