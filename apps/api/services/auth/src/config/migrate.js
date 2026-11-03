import { sequelize } from './database.js';
import migration from '../../migrations/20261103000001-create-auth-tables.cjs';

const isUndo = process.argv.includes('undo');

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    if (isUndo) {
      console.log('Rolling back Auth Service migration...');
      await migration.down(queryInterface, sequelize.constructor);
      console.log('Auth Service migration rolled back successfully.');
    } else {
      console.log('Executing Auth Service migration...');
      await migration.up(queryInterface, sequelize.constructor);
      console.log('Auth Service migration completed successfully.');
    }
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();

