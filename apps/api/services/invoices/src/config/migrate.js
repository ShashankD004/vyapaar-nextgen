import { sequelize } from './database.js';
import m1 from '../../migrations/20261112000002-create-invoices-tables.cjs';
import m2 from '../../migrations/20261112000003-enhance-invoice-numbering-config.cjs';

const migrations = [m1, m2];
const direction = process.argv[2] === 'undo' ? 'down' : 'up';

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    console.log(`Running Invoices Service migrations: ${direction}...`);
    if (direction === 'up') {
      for (const mig of migrations) {
        await mig.up(queryInterface, sequelize.constructor);
      }
    } else {
      for (const mig of [...migrations].reverse()) {
        await mig.down(queryInterface, sequelize.constructor);
      }
    }
    console.log(`Migrations (${direction}) completed successfully.`);
    process.exit(0);
  } catch (err) {
    console.error(`Migrations (${direction}) failed:`, err);
    process.exit(1);
  }
}

run();
