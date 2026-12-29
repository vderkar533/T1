const cron = require('node-cron');
const env = require('../config/env');
const logger = require('../utils/logger');
const slaService = require('../services/slaService');

function startCronJobs() {
  // Execute an immediate scan on server startup to handle events that matured during restart
  setTimeout(async () => {
    try {
      const count = await slaService.processSlaWarningsAndBreaches();
      logger.info(`Initial SLA startup check processed ${count} candidate ticket(s)`);
    } catch (err) {
      logger.error('Error during initial SLA startup check:', err);
    }
  }, 2000);

  cron.schedule(env.cron.sla, async () => {
    try {
      const count = await slaService.processSlaWarningsAndBreaches();
      logger.info(`SLA cron processed ${count} ticket(s)`);
    } catch (error) {
      logger.error(error);
    }
  });

  cron.schedule(env.cron.autoClose, async () => {
    try {
      const count = await slaService.autoCloseResolvedTickets();
      logger.info(`Auto-close cron closed ${count} ticket(s)`);
    } catch (error) {
      logger.error(error);
    }
  });
}

module.exports = { startCronJobs };
