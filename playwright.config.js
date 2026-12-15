// Dev-only test config. Run: npm install && npx playwright install chromium && npx playwright test
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 1,                       // software WebGL occasionally crashes a browser context
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:8130',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'node tests/serve.js 8130', port: 8130, reuseExistingServer: true },
});
