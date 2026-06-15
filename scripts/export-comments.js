const config = require('../src/config');
const { parseArgs, requireKeyword } = require('../src/cli');
const { exportUnrepliedComments } = require('../src/comments');
const { logger } = require('../src/utils/logger');

async function main() {
  const args = parseArgs();
  const keyword = requireKeyword(args);
  await exportUnrepliedComments({
    keyword,
    maxComments: args.maxComments || config.defaultMaxComments
  });
}

main().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
