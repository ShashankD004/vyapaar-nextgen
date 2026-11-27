/**
 * Vyapaar NextGEN — Docker Compose MySQL Migration (Module 24)
 * ============================================================
 * Updates docker-compose.yml: replaces postgresql:// DB URLs with mysql:// ones.
 * Run: node scripts/fix-docker-compose-db-urls.cjs
 */

'use strict';

const fs = require('fs');
const path = require('path');

const composeFile = path.join(__dirname, '..', 'docker-compose.yml');
let content = fs.readFileSync(composeFile, 'utf8');
const original = content;

// Replace all postgresql:// connection strings in docker-compose with mysql://
// Pattern: postgresql://${POSTGRES_USER:-vyapaar}:${POSTGRES_PASSWORD:-...}@postgres:5432/${POSTGRES_DB:-vyapaar_nextgen}
// Replacement: mysql://${MYSQL_USER:-root}:${MYSQL_PASSWORD}@mysql:3306/${MYSQL_DATABASE:-vyapaar_nextgen}
content = content.replace(
  /postgresql:\/\/\$\{POSTGRES_USER:-[^}]+\}:\$\{POSTGRES_PASSWORD:-[^}]+\}@postgres:5432\/\$\{POSTGRES_DB:-([^}]+)\}/g,
  'mysql://${MYSQL_USER:-root}:${MYSQL_PASSWORD}@mysql:3306/${MYSQL_DATABASE:-$1}'
);

if (content !== original) {
  fs.writeFileSync(composeFile, content, 'utf8');
  console.log('[UPDATED] docker-compose.yml — all postgresql:// DB URLs replaced with mysql://');
} else {
  console.log('[SKIP] docker-compose.yml — no changes needed');
}
