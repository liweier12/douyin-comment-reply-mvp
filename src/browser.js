const fs = require('fs');
const config = require('./config');
const { ensureDir } = require('./utils/fs');
const { logger } = require('./utils/logger');

async function createBrowserSession(options = {}) {
  const { chromium } = require('playwright');

  ensureDir(config.browserStateDir);

  const launchOptions = {
    headless: false,
    slowMo: 250,
    ...options.launchOptions
  };

  const browser = await launchBrowser(chromium, launchOptions);

  const contextOptions = {
    viewport: { width: 1366, height: 900 }
  };

  if (fs.existsSync(config.storageStatePath)) {
    contextOptions.storageState = config.storageStatePath;
  }

  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();

  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(60000);

  return { browser, context, page };
}

async function launchBrowser(chromium, launchOptions) {
  try {
    return await chromium.launch(launchOptions);
  } catch (error) {
    if (!config.fallbackBrowserChannel) {
      throw error;
    }

    logger.warn(`Bundled Chromium launch failed. Falling back to system ${config.fallbackBrowserChannel}.`);
    return chromium.launch({
      ...launchOptions,
      channel: config.fallbackBrowserChannel
    });
  }
}

async function saveStorageState(context) {
  ensureDir(config.browserStateDir);
  await context.storageState({ path: config.storageStatePath });
}

module.exports = {
  createBrowserSession,
  saveStorageState
};
