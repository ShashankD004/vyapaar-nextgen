/**
 * Vyapaar NextGEN — MySQL Connectivity Test (Module 24)
 * ======================================================
 * Verifies that the application can reach MySQL at the configured URL.
 * Run from the project root: node scripts/test-mysql-connection.cjs
 *
 * This script is non-destructive. It only executes SELECT 1.
 * It reads the DATABASE_URL from .env (or the environment).
 * The MySQL password is NEVER printed or logged.
 */

'use strict';

const path = require('path');

// Load root .env (password lives there, never committed)
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch {
  // dotenv may not be in root node_modules; try service dotenv
}

const dbUrl = process.env.DATABASE_URL || process.env.AUTH_DATABASE_URL;

if (!dbUrl) {
  console.error('[ERROR] No DATABASE_URL found in environment.');
  console.error('        Create a .env file at the project root with DATABASE_URL=mysql://...');
  process.exit(1);
}

if (!dbUrl.startsWith('mysql://') && !dbUrl.startsWith('mysql2://')) {
  console.error(`[ERROR] DATABASE_URL does not start with mysql:// or mysql2://`);
  console.error('        Current value starts with:', dbUrl.slice(0, 20) + '...');
  process.exit(1);
}

// Parse URL without exposing password
let parsedUrl;
try {
  parsedUrl = new URL(dbUrl);
} catch {
  console.error('[ERROR] DATABASE_URL is not a valid URL.');
  process.exit(1);
}

console.log('\n[Vyapaar NextGEN] MySQL Connectivity Test');
console.log('==========================================');
console.log('  Host    :', parsedUrl.hostname);
console.log('  Port    :', parsedUrl.port || 3306);
console.log('  Database:', parsedUrl.pathname.replace('/', ''));
console.log('  User    :', parsedUrl.username);
console.log('  Password: [REDACTED]');
console.log('');

let mysql2;
try {
  mysql2 = require('mysql2/promise');
} catch {
  console.error('[ERROR] mysql2 package not found. Run: npm install in the project root.');
  process.exit(1);
}

(async () => {
  let connection;
  try {
    connection = await mysql2.createConnection({
      host: parsedUrl.hostname,
      port: parseInt(parsedUrl.port || '3306', 10),
      user: parsedUrl.username,
      password: parsedUrl.password,
      database: parsedUrl.pathname.replace('/', '') || undefined,
      connectTimeout: 10000
    });

    const [rows] = await connection.execute('SELECT 1 AS connectivity_ok');
    const ok = rows[0]?.connectivity_ok === 1;

    if (ok) {
      console.log('✅  Connection SUCCESSFUL — MySQL is reachable and responsive.');
    } else {
      console.error('❌  Connection returned unexpected result.');
      process.exit(1);
    }

    // Check MySQL version
    const [versionRows] = await connection.execute('SELECT VERSION() AS version');
    console.log('    MySQL version:', versionRows[0]?.version);

    // Check target database exists
    const dbName = parsedUrl.pathname.replace('/', '');
    if (dbName) {
      const [dbRows] = await connection.execute(
        'SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?',
        [dbName]
      );
      if (dbRows.length > 0) {
        console.log(`    Database '${dbName}': EXISTS`);
      } else {
        console.warn(`⚠️   Database '${dbName}' does NOT exist yet.`);
        console.warn('    Run: node scripts/create-mysql-databases.cjs');
      }
    }

    console.log('\n[PASS] MySQL connectivity test passed.\n');
  } catch (err) {
    console.error('\n❌  Connection FAILED:', err.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Confirm MySQL is running: mysql --host=localhost --port=3306 --user=root -p');
    console.error('  2. Check DATABASE_URL in your .env file (password must not contain special chars unescaped).');
    console.error('  3. Ensure MySQL user has sufficient privileges.');
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
})();
