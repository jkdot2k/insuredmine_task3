require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');

// start CPU monitor early
require('./monitor/cpuMonitor');

const uploadRoute = require('./routes/upload');
const policiesRoute = require('./routes/policies');
const schedulerRoute = require('./routes/scheduler');

const app = express();
app.use(express.json());

// connect DB
connectDB(process.env.MONGO_URI);

// register models (ensures schemas are loaded)
require('./models/index');

// routes
app.use('/api/upload', uploadRoute);
app.use('/api/policies', policiesRoute);
app.use('/api/schedule', schedulerRoute);

(async () => {
  // rehydrate scheduled jobs after short delay to allow DB connection
  setTimeout(async () => {
    try {
      await schedulerRoute.rehydratePendingJobs();
    } catch (err) {
      console.error('Error rehydrating scheduled jobs:', err.message);
    }
  }, 1500);
})();

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
