const crypto = require('crypto');
const config = require('./config');
const { createBrowserSession } = require('./browser');
const { selectors, withKeyword } = require('./selectors');
const { ensureDir, writeJson } = require('./utils/fs');
const { wait } = require('./utils/delay');
const { logger } = require('./utils/logger');

async function firstVisible(pageOrLocator, selectorList, options = {}) {
  for (const selector of selectorList) {
    const locator = pageOrLocator.locator(selector).first();
    try {
      await locator.waitFor({ state: 'visible', timeout: options.timeout || 3000 });
      return locator;
    } catch (error) {
      // Try the next selector. Douyin changes class names frequently.
    }
  }

  return null;
}

async function findVideoByKeyword(page, keyword) {
  logger.info(`Looking for a video title containing: ${keyword}`);

  const searchInput = await firstVisible(page, selectors.videoSearchInput, { timeout: 2500 });
  if (searchInput) {
    await searchInput.fill(keyword);
    await page.keyboard.press('Enter');
    await wait(config.navigationWaitMs);
  }

  for (const rawSelector of selectors.videoTitleCandidates) {
    const selector = withKeyword(rawSelector, keyword);
    const candidate = page.locator(selector).first();
    try {
      await candidate.waitFor({ state: 'visible', timeout: 6000 });
      await candidate.click();
      await wait(config.navigationWaitMs);
      logger.info('Opened matching video candidate.');
      return;
    } catch (error) {
      // Continue through fallback selectors.
    }
  }

  throw new Error(`Could not find a visible video matching keyword: ${keyword}`);
}

async function openComments(page) {
  const entry = await firstVisible(page, selectors.commentEntry, { timeout: 5000 });
  if (!entry) {
    logger.warn('Could not find an obvious comment entry. If comments are already visible, continuing.');
    return;
  }

  await entry.click();
  await wait(config.navigationWaitMs);
}

async function collectCommentFromItem(item, videoTitle, index) {
  const fullText = (await item.innerText().catch(() => '')).trim();
  if (!fullText) {
    return null;
  }

  const hasReplyHint = selectors.repliedHints.some((hint) => fullText.includes(hint));
  if (hasReplyHint) {
    return null;
  }

  const author = await readFirstInnerText(item, selectors.authorInComment);
  const text = await readFirstInnerText(item, selectors.textInComment);
  const createdAtText = await readFirstInnerText(item, selectors.timeInComment);
  const contentText = text || fullText;
  const commentId = await item.getAttribute('data-id')
    || await item.getAttribute('data-comment-id')
    || stableCommentId(videoTitle, author, contentText, index);

  return {
    commentId,
    videoTitle,
    author: author || 'unknown',
    text: contentText,
    createdAtText: createdAtText || '',
    replyStatus: 'unreplied'
  };
}

async function readFirstInnerText(scope, selectorList) {
  for (const selector of selectorList) {
    const locator = scope.locator(selector).first();
    try {
      if (await locator.count()) {
        const text = (await locator.innerText({ timeout: 1000 })).trim();
        if (text) {
          return text;
        }
      }
    } catch (error) {
      // Keep fallback extraction quiet.
    }
  }

  return '';
}

function stableCommentId(videoTitle, author, text, index) {
  const hash = crypto
    .createHash('sha1')
    .update(`${videoTitle}|${author}|${text}|${index}`)
    .digest('hex')
    .slice(0, 12);

  return `comment-${hash}`;
}

async function exportUnrepliedComments({ keyword, maxComments = config.defaultMaxComments }) {
  ensureDir(config.outputDir);

  const { browser, page } = await createBrowserSession();

  try {
    await page.goto(config.creatorCenterUrl, { waitUntil: 'domcontentloaded' });
    await wait(config.navigationWaitMs);

    await findVideoByKeyword(page, keyword);
    await openComments(page);

    const videoTitle = keyword;
    const comments = [];
    const seen = new Set();
    let stableRounds = 0;

    while (comments.length < maxComments && stableRounds < 3) {
      const itemLocator = page.locator(selectors.commentItems.join(','));
      const count = await itemLocator.count();
      const before = comments.length;

      for (let index = 0; index < count && comments.length < maxComments; index += 1) {
        const item = itemLocator.nth(index);
        const comment = await collectCommentFromItem(item, videoTitle, index);
        if (!comment || seen.has(comment.commentId)) {
          continue;
        }

        seen.add(comment.commentId);
        comments.push(comment);
      }

      stableRounds = comments.length === before ? stableRounds + 1 : 0;
      await page.mouse.wheel(0, 800);
      await wait(config.scrollPauseMs);
    }

    writeJson(config.unrepliedCommentsPath, comments);
    logger.info(`Exported ${comments.length} comments to ${config.unrepliedCommentsPath}`);
    return comments;
  } finally {
    await browser.close();
  }
}

module.exports = {
  exportUnrepliedComments,
  findVideoByKeyword,
  openComments
};
