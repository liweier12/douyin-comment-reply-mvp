const { monitorLatestComments } = require('../src/monitor');
const { logger } = require('../src/utils/logger');

monitorLatestComments().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
