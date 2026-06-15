const { runReplies } = require('../src/reply-runner');
const { logger } = require('../src/utils/logger');

runReplies({ confirm: false }).catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
