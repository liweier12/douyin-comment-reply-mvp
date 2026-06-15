const { parseArgs } = require('../src/cli');
const { runReplies } = require('../src/reply-runner');
const { logger } = require('../src/utils/logger');

async function main() {
  const args = parseArgs();

  if (!args.confirm) {
    logger.warn('Refusing to send replies without --confirm. Run npm run dry-run to preview safely.');
    process.exitCode = 2;
    return;
  }

  await runReplies({ confirm: true });
}

main().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
