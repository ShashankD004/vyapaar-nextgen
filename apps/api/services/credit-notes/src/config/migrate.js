import { sequelize } from './database.js';
import migration from '../../migrations/20261117000001-create-credit-notes-tables.cjs';

const direction = process.argv[2] === 'undo' ? 'down' : 'up';

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    console.log(`Running Credit Notes Service migration: ${direction}...`);
    if (direction === 'up') {
      await migration.up(queryInterface, sequelize.constructor);
    } else {
      await migration.down(queryInterface, sequelize.constructor);
    }
    console.log(`Migration (${direction}) completed successfully.`);
    process.exit(0);
  } catch (err) {
    console.error(`Migration (${direction}) failed:`, err);
    process.exit(1);
  }
}

run();
