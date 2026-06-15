module.exports = {
  timeout: 120000,
  use: {
    browserName: 'chromium',
    headless: false,
    viewport: { width: 1366, height: 900 },
    actionTimeout: 30000,
    navigationTimeout: 60000,
    launchOptions: {
      slowMo: 250
    }
  }
};
