const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(rootDir, 'comments-output');
const browserStateDir = path.join(rootDir, 'browser-state');

module.exports = {
  rootDir,
  creatorCenterUrl: 'https://creator.douyin.com/',
  commentManagerUrl: 'https://creator.douyin.com/creator-micro/interactive/comment',
  outputDir,
  browserStateDir,
  storageStatePath: path.join(browserStateDir, 'storage-state.json'),
  unrepliedCommentsPath: path.join(outputDir, 'unreplied-comments.json'),
  replyPlanPath: path.join(outputDir, 'auto-reply-plan.json'),
  latestMonitorStatePath: path.join(outputDir, 'latest-monitor-state.json'),
  latestMonitorReportPath: path.join(outputDir, 'latest-monitor-report.json'),
  latestMonitorLogPath: path.join(outputDir, 'latest-monitor-log.jsonl'),
  latestMonitorLockPath: path.join(outputDir, 'latest-monitor.lock'),
  defaultMaxComments: 50,
  workPickerMaxScrolls: 12,
  fallbackBrowserChannel: 'chrome',
  navigationWaitMs: 3000,
  scrollPauseMs: 1800,
  sendDelayRangeMs: [30000, 90000],
  maxRepliesPerRun: 10,
  riskSignals: [
    '操作频繁',
    '请稍后再试',
    '发送失败',
    '账号异常',
    '风险提示',
    '安全验证'
  ]
};
