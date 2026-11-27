import { createApp } from './app.js';
import { env } from './config/env.js';
import { sequelize } from './models/index.js';

async function start() {
  await sequelize.authenticate();
  const app = createApp();
  app.listen(env.port, () => console.log(`Imports service listening on ${env.port}`));
}
start().catch((err) => { console.error(err); process.exit(1); });
