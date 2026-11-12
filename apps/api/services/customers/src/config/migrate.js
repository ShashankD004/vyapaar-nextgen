import { sequelize } from './database.js';
import migration from '../../migrations/20261111000002-create-customers-tables.cjs';

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  const isUndo = process.argv.includes('undo');

  try {
    if (isUndo) {
      console.log('Rolling back Customers Service migrations...');
      await migration.down(queryInterface, sequelize.constructor);
      console.log('Rollback completed.');
    } else {
      console.log('Running Customers Service migrations...');
      await migration.up(queryInterface, sequelize.constructor);
      console.log('Migration completed.');
    }
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
