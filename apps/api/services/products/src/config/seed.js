import { sequelize } from './database.js';
import '../models/index.js';
import { seedSystemDefaults } from './seed-fn.js';

async function runSeed() {
  try {
    await sequelize.authenticate();
    await seedSystemDefaults();
    console.log('Products Service system defaults seeded successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Products Service seeding failed:', err);
    process.exit(1);
  }
}

runSeed();
