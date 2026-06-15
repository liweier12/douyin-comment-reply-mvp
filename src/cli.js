function parseArgs(argv = process.argv.slice(2)) {
  const args = {
    keyword: '',
    maxComments: undefined,
    confirm: false,
    dryRun: true,
    help: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === '--keyword' || token === '-k') {
      args.keyword = argv[index + 1] || '';
      index += 1;
      continue;
    }

    if (token.startsWith('--keyword=')) {
      args.keyword = token.slice('--keyword='.length);
      continue;
    }

    if (token === '--max-comments') {
      args.maxComments = Number.parseInt(argv[index + 1], 10);
      index += 1;
      continue;
    }

    if (token.startsWith('--max-comments=')) {
      args.maxComments = Number.parseInt(token.slice('--max-comments='.length), 10);
      continue;
    }

    if (token === '--confirm') {
      args.confirm = true;
      args.dryRun = false;
      continue;
    }

    if (token === '--dry-run') {
      args.dryRun = true;
      continue;
    }

    if (token === '--help' || token === '-h') {
      args.help = true;
    }
  }

  if (!Number.isFinite(args.maxComments) || args.maxComments <= 0) {
    args.maxComments = undefined;
  }

  return args;
}

function requireKeyword(args) {
  if (!args.keyword || !args.keyword.trim()) {
    throw new Error('Missing required --keyword "视频标题关键词".');
  }

  return args.keyword.trim();
}

module.exports = {
  parseArgs,
  requireKeyword
};
