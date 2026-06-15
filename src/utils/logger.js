function log(level, message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level}] ${message}`);
}

const logger = {
  info(message) {
    log('INFO', message);
  },
  warn(message) {
    log('WARN', message);
  },
  dryRun(message) {
    log('DRY-RUN', message);
  },
  send(message) {
    log('SEND', message);
  },
  error(message) {
    log('ERROR', message);
  }
};

module.exports = {
  logger
};
