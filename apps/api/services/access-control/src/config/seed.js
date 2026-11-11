import { sequelize } from './database.js';
import seeder from '../../seeders/20261111000001-seed-permissions-and-system-roles.cjs';

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    console.log('Seeding Access Control permissions and system roles...');
    await seeder.up(queryInterface, sequelize.constructor);
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

run();
