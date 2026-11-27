import { createApp } from './app.js';
import { sequelize } from './models/index.js';

const port = Number(process.env.FORECASTING_SERVICE_PORT || process.env.PORT || 4019);
sequelize.authenticate().then(() => {
  createApp().listen(port, () => console.log(`Forecasting service listening on ${port}`));
}).catch((err) => { console.error(err); process.exit(1); });
