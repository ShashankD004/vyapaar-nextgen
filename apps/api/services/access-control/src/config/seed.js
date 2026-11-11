import { sequelize } from './database.js';
import { seedPermissionsAndRoles } from './seed-fn.js';

async function run() {
  try {
    console.log('Seeding Access Control permissions and system roles...');
    await sequelize.authenticate();
    await seedPermissionsAndRoles();
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

run();
