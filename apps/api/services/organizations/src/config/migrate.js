import { sequelize } from './database.js';
import migration from '../../migrations/20261108000001-create-organizations-tables.cjs';

const isUndo = process.argv.includes('undo');

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    if (isUndo) {
      console.log('Rolling back Organizations Service migration...');
      await migration.down(queryInterface, sequelize.constructor);
      console.log('Organizations Service migration rolled back successfully.');
    } else {
      console.log('Executing Organizations Service migration...');
      await migration.up(queryInterface, sequelize.constructor);
      console.log('Organizations Service migration completed successfully.');
    }
    process.exit(0);
  } catch (err) {
    console.error('Organizations Service migration failed:', err);
    process.exit(1);
  }
}

run();

