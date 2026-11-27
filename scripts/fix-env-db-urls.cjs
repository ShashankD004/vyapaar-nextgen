/**
 * Module 24 — System Integration
 * Updates all env.js files: replaces PostgreSQL default DB URLs with MySQL equivalents.
 * Run with: node scripts/fix-env-db-urls.cjs
 */

const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'apps', 'api', 'services');
const services = fs.readdirSync(servicesDir).filter(name =>
  fs.statSync(path.join(servicesDir, name)).isDirectory()
);

let updated = 0;
let skipped = 0;

for (const svc of services) {
  const envFile = path.join(servicesDir, svc, 'src', 'config', 'env.js');
  if (!fs.existsSync(envFile)) { skipped++; continue; }

  let content = fs.readFileSync(envFile, 'utf8');
  const original = content;

  // Pattern 1: template literal with POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_PORT / POSTGRES_DB
  content = content.replace(
    /`postgresql:\/\/\$\{process\.env\.POSTGRES_USER[^`]+`/g,
    "'mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen'"
  );

  // Pattern 2: plain single-quoted postgresql:// URLs
  content = content.replace(
    /'postgresql:\/\/[^']+'/g,
    "'mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen'"
  );

  // Pattern 3: double-quoted postgresql:// URLs
  content = content.replace(
    /"postgresql:\/\/[^"]+"/g,
    '"mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen"'
  );

  if (content !== original) {
    fs.writeFileSync(envFile, content, 'utf8');
    console.log(`[UPDATED] ${svc}`);
    updated++;
  } else {
    console.log(`[SKIP]    ${svc} — no postgresql:// found`);
    skipped++;
  }
}

console.log(`\nDone. Updated: ${updated}, Skipped: ${skipped}`);
