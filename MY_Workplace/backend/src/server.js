const env = require('./config/env');
const app = require('./app');
const { assertDbConnection } = require('./config/db');
const { startCronJobs } = require('./cron/slaCron');
const logger = require('./utils/logger');

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

async function start() {
  try {
    await assertDbConnection();
  } catch (err) {
    logger.warn('Initial SQL Server connection warning (will retry on next request):', err.message);
  }

  app.listen(env.port, () => {
    logger.info(`HR Ticketing API running on port ${env.port}`);
  });

  try {
    startCronJobs();
  } catch (err) {
    logger.error('Failed to start SLA cron jobs:', err);
  }
}

start().catch((error) => {
  logger.error('Startup error:', error);
});
