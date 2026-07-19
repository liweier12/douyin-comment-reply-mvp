const config = require('./config');
const { createBrowserSession } = require('./browser');
const { openCommentManagerForVideo } = require('./comments');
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
      const authorMatches = !reply.author || item.author === reply.author;
      const timeMatches = !reply.createdAtText || item.createdAtText === reply.createdAtText;
      const textMatches = reply.matchText && typeof item.text === 'string' && item.text.includes(reply.matchText);
      return idMatches || (authorMatches && timeMatches && textMatches);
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

  if (jobs.length > config.maxRepliesPerRun) {
    throw new Error(
      `Safety limit exceeded: ${jobs.length} replies planned, maximum is ${config.maxRepliesPerRun}.`
    );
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
      await openCommentManagerForVideo(page, videoTitle);

      for (const [jobIndex, job] of videoJobs.entries()) {
        await assertNoRiskSignal(page);
        const ok = await sendSingleReply(page, job);
        if (ok) {
          sent += 1;
          await assertNoRiskSignal(page);
          if (jobIndex < videoJobs.length - 1) {
            await randomWait(config.sendDelayRangeMs[0], config.sendDelayRangeMs[1]);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }

  logger.info(`Finished send run. Sent ${sent}/${jobs.length} planned replies.`);
  return { sent, planned: jobs.length };
}

async function assertNoRiskSignal(page) {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  const signal = config.riskSignals.find((item) => bodyText.includes(item));
  if (signal) {
    throw new Error(`Stopped by safety signal detected on page: ${signal}`);
  }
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

  const commentContainer = await findCommentContainer(page, job.comment);
  if (!commentContainer) {
    logger.warn(`Could not find comment from ${job.comment.author}: ${commentText}`);
    return false;
  }

  const replyButton = await firstAvailable(commentContainer, selectors.replyButton);
  if (!replyButton) {
    logger.warn(`Could not find reply button for comment: ${commentText}`);
    return false;
  }

  await replyButton.click();

  const editor = await firstAvailable(commentContainer, selectors.replyEditor);
  if (!editor) {
    logger.warn('Could not find reply editor after clicking reply.');
    return false;
  }

  await editor.fill(job.replyText).catch(async () => {
    await editor.click();
    await page.keyboard.type(job.replyText, { delay: 40 });
  });

  const sendButton = await firstAvailable(commentContainer, selectors.sendButton);
  if (!sendButton) {
    logger.warn('Could not find send button after filling reply.');
    return false;
  }

  await sendButton.click();
  logger.send(`Sent reply to ${job.comment.commentId}`);
  return true;
}

async function findCommentContainer(page, comment) {
  for (let round = 0; round < 12; round += 1) {
    let locator = page.locator('.container-sXKyMs')
      .filter({ has: page.getByText(comment.author, { exact: true }) })
      .filter({ has: page.getByText(comment.text, { exact: true }) });

    if (comment.createdAtText) {
      locator = locator.filter({
        has: page.getByText(comment.createdAtText, { exact: true })
      });
    }

    const candidate = locator.first();
    if (await candidate.count()) {
      await candidate.scrollIntoViewIfNeeded();
      return candidate;
    }

    await page.mouse.wheel(0, 800);
    await randomWait(700, 1200);
  }

  return null;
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
