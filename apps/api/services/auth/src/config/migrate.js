import { sequelize } from './database.js';
import migration1 from '../../migrations/20261103000001-create-auth-tables.cjs';
import migration2 from '../../migrations/20261203000001-add-google-oauth-columns.cjs';

const migrations = [migration1, migration2];
const isUndo = process.argv.includes('undo');

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    if (isUndo) {
      console.log('Rolling back Auth Service migrations...');
      for (const m of [...migrations].reverse()) {
        await m.down(queryInterface, sequelize.constructor);
      }
      console.log('Auth Service migrations rolled back successfully.');
    } else {
      console.log('Executing Auth Service migrations...');
      for (const m of migrations) {
        await m.up(queryInterface, sequelize.constructor);
      }
      console.log('Auth Service migrations completed successfully.');
    }
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();

