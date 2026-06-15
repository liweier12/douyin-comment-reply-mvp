const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');
const config = require('./config');
const { createBrowserSession, saveStorageState } = require('./browser');
const { logger } = require('./utils/logger');

async function login() {
  const { browser, context, page } = await createBrowserSession();

  try {
    logger.info('Opening Douyin creator center. Complete login manually in the browser.');
    await page.goto(config.creatorCenterUrl, { waitUntil: 'domcontentloaded' });

    const rl = readline.createInterface({ input, output });
    await rl.question('After login is complete, press Enter here to save browser state...');
    rl.close();

    await saveStorageState(context);
    logger.info(`Saved login state to ${config.storageStatePath}`);
  } finally {
    await browser.close();
  }
}

module.exports = {
  login
};
