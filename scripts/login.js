const { login } = require('../src/login');
const { logger } = require('../src/utils/logger');

login().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
