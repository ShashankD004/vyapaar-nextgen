import { createApp } from './app.js';
import { sequelize } from './models/index.js';

const port = Number(process.env.ANALYTICS_SERVICE_PORT || process.env.PORT || 4016);
sequelize.authenticate().then(() => {
  createApp().listen(port, () => console.log(`Analytics service listening on ${port}`));
}).catch((err) => { console.error(err); process.exit(1); });
