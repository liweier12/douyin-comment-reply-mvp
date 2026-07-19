const config = require('../src/config');
const { parseArgs } = require('../src/cli');
const { createBrowserSession } = require('../src/browser');
const { openCommentManagerForVideo } = require('../src/comments');
const { readJson, exists } = require('../src/utils/fs');
const { logger } = require('../src/utils/logger');

async function main() {
  const args = parseArgs();
  if (!args.confirm) {
    logger.warn('Refusing to publish guide comment without --confirm.');
    process.exitCode = 2;
    return;
  }

  const planPath = `${config.outputDir}\\creator-comment-plan.json`;
  if (!exists(planPath)) {
    throw new Error(`Guide comment plan not found: ${planPath}`);
  }

  const plan = readJson(planPath);
  if (!plan.videoTitle || !plan.commentText) {
    throw new Error('Guide comment plan needs videoTitle and commentText.');
  }

  const { browser, page } = await createBrowserSession();
  try {
    await openCommentManagerForVideo(page, plan.videoTitle);

    const editor = page
      .locator('[contenteditable="true"][placeholder="有爱评论，说点好听的~"]')
      .first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });
    await editor.fill(plan.commentText);

    const composer = editor.locator(
      'xpath=ancestor::div[contains(@class, "content-wWJcbN")][1]'
    );
    const sendButton = composer.getByText('发送', { exact: true }).last();
    await sendButton.waitFor({ state: 'visible', timeout: 5000 });
    await sendButton.click();
    await page.waitForTimeout(5000);

    logger.send('Published the confirmed guide comment.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  logger.error(error.stack || error.message);
  process.exitCode = 1;
});
