const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(rootDir, 'comments-output');
const browserStateDir = path.join(rootDir, 'browser-state');

module.exports = {
  rootDir,
  creatorCenterUrl: 'https://creator.douyin.com/',
  outputDir,
  browserStateDir,
  storageStatePath: path.join(browserStateDir, 'storage-state.json'),
  unrepliedCommentsPath: path.join(outputDir, 'unreplied-comments.json'),
  replyPlanPath: path.join(outputDir, 'auto-reply-plan.json'),
  defaultMaxComments: 50,
  fallbackBrowserChannel: 'chrome',
  navigationWaitMs: 3000,
  scrollPauseMs: 1800,
  sendDelayRangeMs: [8000, 20000]
};
