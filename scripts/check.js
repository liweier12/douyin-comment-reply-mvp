const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { logger } = require('../src/utils/logger');

const root = path.resolve(__dirname, '..');
const jsDirs = ['src', 'scripts'];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return walk(fullPath);
    }
    return entry.isFile() && entry.name.endsWith('.js') ? [fullPath] : [];
  });
}

async function main() {
  const files = jsDirs.flatMap((dir) => walk(path.join(root, dir)));
  const failures = [];

  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], {
      cwd: root,
      encoding: 'utf8'
    });

    if (result.status !== 0) {
      failures.push({ file, error: result.stderr || result.stdout });
    }
  }

  if (failures.length) {
    for (const failure of failures) {
      logger.error(`${failure.file}\n${failure.error}`);
    }
    throw new Error(`${failures.length} JavaScript file(s) failed syntax check.`);
  }

  logger.info(`Checked ${files.length} JavaScript files successfully.`);
}

main().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
