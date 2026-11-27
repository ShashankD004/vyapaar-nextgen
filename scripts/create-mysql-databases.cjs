/**
 * Vyapaar NextGEN — MySQL Database Creation Script (Module 24)
 * =============================================================
 * Creates the vyapaar_nextgen database (and optional per-service databases).
 * Run from the project root: node scripts/create-mysql-databases.cjs
 *
 * IMPORTANT: This script creates databases. It does NOT drop or truncate anything.
 * Requires DATABASE_URL in .env with sufficient CREATE DATABASE privileges.
 */

'use strict';

const path = require('path');

try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch { /* ignore */ }

const dbUrl = process.env.DATABASE_URL || process.env.AUTH_DATABASE_URL;

if (!dbUrl || (!dbUrl.startsWith('mysql://') && !dbUrl.startsWith('mysql2://'))) {
  console.error('[ERROR] DATABASE_URL not set or not a MySQL URL. Check your .env file.');
  process.exit(1);
}

let mysql2;
try {
  mysql2 = require('mysql2/promise');
} catch {
  console.error('[ERROR] mysql2 package not found. Run: npm install');
  process.exit(1);
}

const parsedUrl = new URL(dbUrl);

// All databases needed by Vyapaar NextGEN services
// Using a single shared database; individual tables are prefixed by service ownership.
const databases = [
  'vyapaar_nextgen'
];

(async () => {
  let connection;
  try {
    // Connect WITHOUT specifying database (to create them)
    connection = await mysql2.createConnection({
      host: parsedUrl.hostname,
      port: parseInt(parsedUrl.port || '3306', 10),
      user: parsedUrl.username,
      password: parsedUrl.password,
      connectTimeout: 10000
    });

    console.log('\n[Vyapaar NextGEN] MySQL Database Creation');
    console.log('==========================================');

    for (const db of databases) {
      await connection.execute(
        `CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      console.log(`  ✅  Database created (or already exists): ${db}`);
    }

    console.log('\n[DONE] All databases are ready.\n');
    console.log('Next step: run migrations for each service:');
    console.log('  npm run migrate:auth');
    console.log('  npm run migrate:organizations');
    console.log('  ... (see package.json scripts)\n');

  } catch (err) {
    console.error('\n❌  Database creation FAILED:', err.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
})();
