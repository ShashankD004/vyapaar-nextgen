import { sequelize } from './database.js';
import migration1 from '../../migrations/20261112000001-create-products-tables.cjs';
import migration2 from '../../migrations/20261116000001-harden-products-table.cjs';

const direction = process.argv[2] === 'undo' ? 'down' : 'up';

async function runStep(mig, queryInterface) {
  try {
    if (direction === 'up') {
      await mig.up(queryInterface, sequelize.constructor);
    } else {
      await mig.down(queryInterface, sequelize.constructor);
    }
  } catch (err) {
    const code = err?.parent?.code || err?.original?.code;
    if (code === 'ER_DUP_KEYNAME' || code === 'ER_DUP_FIELDNAME' || err?.message?.includes('Duplicate')) {
      console.warn('Skipping already-applied schema change:', err.message);
    } else {
      throw err;
    }
  }
}

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    console.log(`Running Products Service migration: ${direction}...`);
    await runStep(migration1, queryInterface);
    await runStep(migration2, queryInterface);
    console.log(`Migration (${direction}) completed successfully.`);
    process.exit(0);
  } catch (err) {
    console.error(`Migration (${direction}) failed:`, err);
    process.exit(1);
  }
}

run();
