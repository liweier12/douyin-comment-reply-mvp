const config = require('./config');
const { createBrowserSession } = require('./browser');
const { findVideoByKeyword, openComments } = require('./comments');
const { selectors } = require('./selectors');
const { loadReplyPlan } = require('./reply-plan');
const { readJson, exists } = require('./utils/fs');
const { randomWait } = require('./utils/delay');
const { logger } = require('./utils/logger');

function loadExportedComments() {
  if (!exists(config.unrepliedCommentsPath)) {
    throw new Error(`Exported comments not found: ${config.unrepliedCommentsPath}`);
  }

  const comments = readJson(config.unrepliedCommentsPath);
  if (!Array.isArray(comments)) {
    throw new Error('unreplied-comments.json must be a JSON array.');
  }

  return comments;
}

function matchPlanToComments(plan, comments) {
  return plan.map((reply) => {
    const comment = comments.find((item) => {
      const idMatches = reply.commentId && item.commentId === reply.commentId;
      const textMatches = reply.matchText && typeof item.text === 'string' && item.text.includes(reply.matchText);
      return idMatches || textMatches;
    });

    return {
      ...reply,
      comment
    };
  });
}

async function runReplies({ confirm = false } = {}) {
  const plan = loadReplyPlan();
  const comments = loadExportedComments();
  const jobs = matchPlanToComments(plan, comments);

  if (!confirm) {
    logger.dryRun(`Loaded ${jobs.length} planned replies. No browser clicks will be performed.`);
    for (const [index, job] of jobs.entries()) {
      const target = job.comment
        ? `${job.comment.author}: ${job.comment.text}`
        : `unmatched plan item (${job.commentId || job.matchText})`;
      logger.dryRun(`#${index + 1} target=${target}`);
      logger.dryRun(`#${index + 1} reply=${job.replyText}`);
    }
    return { sent: 0, planned: jobs.length };
  }

  logger.warn('Confirm mode enabled. The script will attempt real replies.');
  const { browser, page } = await createBrowserSession();
  let sent = 0;

  try {
    const matchedJobs = [];
    for (const [index, job] of jobs.entries()) {
      if (job.comment) {
        matchedJobs.push(job);
      } else {
        logger.warn(`Skipping unmatched reply plan item #${index + 1}.`);
      }
    }

    const jobsByVideo = groupJobsByVideo(matchedJobs);

    for (const [videoTitle, videoJobs] of jobsByVideo.entries()) {
      await page.goto(config.creatorCenterUrl, { waitUntil: 'domcontentloaded' });
      await findVideoByKeyword(page, videoTitle);
      await openComments(page);

      for (const job of videoJobs) {
        const ok = await sendSingleReply(page, job);
        if (ok) {
          sent += 1;
          await randomWait(config.sendDelayRangeMs[0], config.sendDelayRangeMs[1]);
        }
      }
    }
  } finally {
    await browser.close();
  }

  logger.info(`Finished send run. Sent ${sent}/${jobs.length} planned replies.`);
  return { sent, planned: jobs.length };
}

function groupJobsByVideo(jobs) {
  const groups = new Map();

  for (const job of jobs) {
    const videoTitle = job.comment.videoTitle || '';
    if (!videoTitle) {
      logger.warn(`Skipping ${job.comment.commentId}; exported comment has no videoTitle.`);
      continue;
    }

    if (!groups.has(videoTitle)) {
      groups.set(videoTitle, []);
    }
    groups.get(videoTitle).push(job);
  }

  return groups;
}

async function sendSingleReply(page, job) {
  const commentText = job.comment.text;
  logger.send(`Looking for comment ${job.comment.commentId}: ${commentText}`);

  const comment = page.locator(`text=${JSON.stringify(commentText)}`).first();
  try {
    await comment.waitFor({ state: 'visible', timeout: 8000 });
  } catch (error) {
    logger.warn(`Could not find comment text on current page: ${commentText}`);
    return false;
  }

  const commentContainer = page.locator(selectors.commentItems.join(','), { hasText: commentText }).first();
  const replyButton = await firstAvailable(commentContainer, selectors.replyButton);
  if (!replyButton) {
    logger.warn(`Could not find reply button for comment: ${commentText}`);
    return false;
  }

  await replyButton.click();

  const editor = await firstAvailable(page, selectors.replyEditor);
  if (!editor) {
    logger.warn('Could not find reply editor after clicking reply.');
    return false;
  }

  await editor.fill(job.replyText).catch(async () => {
    await editor.click();
    await page.keyboard.type(job.replyText, { delay: 40 });
  });

  const sendButton = await firstAvailable(page, selectors.sendButton);
  if (!sendButton) {
    logger.warn('Could not find send button after filling reply.');
    return false;
  }

  await sendButton.click();
  logger.send(`Sent reply to ${job.comment.commentId}`);
  return true;
}

async function firstAvailable(scope, selectorList) {
  for (const selector of selectorList) {
    const locator = scope.locator(selector).first();
    try {
      await locator.waitFor({ state: 'visible', timeout: 3000 });
      return locator;
    } catch (error) {
      // Try next selector.
    }
  }

  return null;
}

module.exports = {
  runReplies,
  matchPlanToComments,
  groupJobsByVideo
};
