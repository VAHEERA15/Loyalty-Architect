require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { initDb } = require('./database/db');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Init DB first, then register routes + start server
initDb().then(() => {
  app.use('/api/auth',     require('./routes/auth'));
  app.use('/api/programs', require('./routes/programs'));
  app.use('/api/programs/:programId/rules',      require('./routes/rules'));
  app.use('/api/programs/:programId/tiers',      require('./routes/tiers'));
  app.use('/api/programs/:programId/rewards',    require('./routes/rewards'));
  app.use('/api/programs/:programId/campaigns',  require('./routes/campaigns'));
  app.use('/api/programs/:programId/customers',  require('./routes/customers'));
  app.use('/api/programs/:programId/simulation', require('./routes/simulation'));
  app.use('/api/programs/:programId/analytics',  require('./routes/analytics'));
  app.use('/api/programs/:programId/reports',    require('./routes/reports'));
  app.use('/api/admin',    require('./routes/admin'));

  app.listen(PORT, () => {
    console.log(`\n🚀 Loyalty Architect API  →  http://localhost:${PORT}`);
    console.log(`📦 Database: sql.js (no native compilation needed)\n`);
  });
}).catch(err => {
  console.error('Failed to initialise database:', err);
  process.exit(1);
});
