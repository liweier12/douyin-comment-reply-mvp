const crypto = require('crypto');
const fs = require('fs');
const config = require('./config');
const { createBrowserSession } = require('./browser');
const { ensureDir, exists, readJson, writeJson } = require('./utils/fs');
const { wait } = require('./utils/delay');
const { logger } = require('./utils/logger');

const COMMENT_ROW_SELECTOR = '.container-sXKyMs';
const AUTHOR_SELECTOR = '[class^="username-"]';
const TEXT_SELECTOR = '[class^="comment-content-text-"]';
const TIME_SELECTOR = '[class^="time-"]';

async function monitorLatestComments() {
  ensureDir(config.outputDir);
  const releaseLock = acquireLock();

  try {
    const snapshot = await readLatestSnapshot();
    const previous = exists(config.latestMonitorStatePath)
      ? readJson(config.latestMonitorStatePath)
      : null;

    const videoChanged = !previous || previous.videoTitle !== snapshot.videoTitle;
    const seen = new Set(videoChanged ? [] : previous.seenFingerprints || []);
    const newComments = videoChanged
      ? []
      : snapshot.comments.filter((comment) => !seen.has(comment.fingerprint));

    for (const comment of snapshot.comments) {
      seen.add(comment.fingerprint);
    }

    const checkedAt = new Date().toISOString();
    const state = {
      videoTitle: snapshot.videoTitle,
      publishedAtText: snapshot.publishedAtText,
      checkedAt,
      seenFingerprints: Array.from(seen).slice(-1000)
    };

    const report = {
      status: videoChanged ? 'baseline' : newComments.length ? 'new-comments' : 'no-change',
      videoChanged,
      videoTitle: snapshot.videoTitle,
      publishedAtText: snapshot.publishedAtText,
      checkedAt,
      scannedCount: snapshot.comments.length,
      newCount: newComments.length,
      newComments
    };

    writeJson(config.latestMonitorStatePath, state);
    writeJson(config.latestMonitorReportPath, report);
    fs.appendFileSync(
      config.latestMonitorLogPath,
      `${JSON.stringify(report)}\n`,
      'utf8'
    );

    logger.info(`Latest video: ${snapshot.videoTitle}`);
    logger.info(`Monitor status: ${report.status}; new comments: ${report.newCount}`);
    console.log(`MONITOR_REPORT=${JSON.stringify(report)}`);
    return report;
  } finally {
    releaseLock();
  }
}

async function readLatestSnapshot(maxComments = config.defaultMaxComments) {
  const { browser, page } = await createBrowserSession({
    launchOptions: { headless: true }
  });

  try {
    await page.goto(config.commentManagerUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await wait(config.navigationWaitMs);

    const published = page.getByText(/^发布于\d{4}年\d{2}月\d{2}日/).first();
    await published.waitFor({ state: 'visible', timeout: 15000 });
    const publishedAtText = (await published.innerText()).trim();
    const videoTitle = (
      await published.locator('xpath=preceding-sibling::*[1]').innerText()
    ).trim();

    if (!videoTitle) {
      throw new Error('Could not determine the latest published video title.');
    }

    const comments = [];
    const found = new Set();
    let stableRounds = 0;

    while (comments.length < maxComments && stableRounds < 3) {
      const rows = page.locator(COMMENT_ROW_SELECTOR);
      const before = comments.length;
      const count = await rows.count();

      for (let index = 0; index < count && comments.length < maxComments; index += 1) {
        const row = rows.nth(index);
        const comment = await readComment(row, videoTitle);
        if (!comment || found.has(comment.fingerprint)) {
          continue;
        }

        found.add(comment.fingerprint);
        comments.push(comment);
      }

      stableRounds = comments.length === before ? stableRounds + 1 : 0;
      await page.mouse.wheel(0, 800);
      await wait(config.scrollPauseMs);
    }

    return { videoTitle, publishedAtText, comments };
  } finally {
    await browser.close();
  }
}

async function readComment(row, videoTitle) {
  const author = await readText(row, AUTHOR_SELECTOR);
  const text = await readText(row, TEXT_SELECTOR);
  const createdAtText = await readText(row, TIME_SELECTOR);

  if (!author || !text || author.includes('作者')) {
    return null;
  }

  const fingerprint = crypto
    .createHash('sha256')
    .update(`${videoTitle}|${author}|${text}`)
    .digest('hex')
    .slice(0, 20);

  return { fingerprint, author, text, createdAtText };
}

async function readText(scope, selector) {
  const locator = scope.locator(selector).first();
  if (await locator.count() === 0) {
    return '';
  }
  return (await locator.innerText().catch(() => '')).trim();
}

function acquireLock() {
  const staleAfterMs = 30 * 60 * 1000;

  if (exists(config.latestMonitorLockPath)) {
    const ageMs = Date.now() - fs.statSync(config.latestMonitorLockPath).mtimeMs;
    if (ageMs < staleAfterMs) {
      throw new Error('Latest comment monitor is already running.');
    }
    fs.unlinkSync(config.latestMonitorLockPath);
  }

  fs.writeFileSync(config.latestMonitorLockPath, String(process.pid), {
    encoding: 'utf8',
    flag: 'wx'
  });

  return () => {
    if (exists(config.latestMonitorLockPath)) {
      fs.unlinkSync(config.latestMonitorLockPath);
    }
  };
}

module.exports = {
  monitorLatestComments,
  readLatestSnapshot
};
