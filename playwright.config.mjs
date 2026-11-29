// End-to-end tests against the development theme preview on the real store.
// Requires STORE_PASSWORD (storefront password) in the environment; optional PREVIEW_THEME_ID / STORE_URL.
// Run: STORE_PASSWORD=... npx playwright test
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 1,
  workers: 1, // the storefront rate-limits parallel bursts (429)
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './tests/support/global-setup.mjs',
  use: {
    channel: 'chrome', // Playwright's bundled Chromium renders blank pages on this machine
    storageState: 'tests/.auth/state.json',
    locale: 'en-GB',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    navigationTimeout: 60_000,
    actionTimeout: 20_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
});
