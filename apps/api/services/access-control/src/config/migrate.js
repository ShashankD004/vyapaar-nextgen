import { sequelize } from './database.js';
import migration from '../../migrations/20261111000001-create-access-control-tables.cjs';

const isUndo = process.argv.includes('undo');

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    if (isUndo) {
      console.log('Rolling back Access Control Service migration...');
      await migration.down(queryInterface, sequelize.constructor);
      console.log('Access Control Service migration rolled back successfully.');
    } else {
      console.log('Executing Access Control Service migration...');
      await migration.up(queryInterface, sequelize.constructor);
      console.log('Access Control Service migration completed successfully.');
    }
    process.exit(0);
  } catch (err) {
    console.error('Access Control Service migration failed:', err);
    process.exit(1);
  }
}

run();
