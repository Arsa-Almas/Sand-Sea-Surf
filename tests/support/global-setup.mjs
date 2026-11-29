// Passes the storefront password page once and saves the session for all tests.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { enterPreview } from './preview.mjs';

export default async function globalSetup() {
  if (!process.env.STORE_PASSWORD) {
    throw new Error('Set STORE_PASSWORD (the storefront password from Online Store > Preferences) to run e2e tests.');
  }
  const out = path.resolve('tests/.auth/state.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext();
  const page = await context.newPage();
  await enterPreview(page, '/');
  const html = await page.content();
  if (/id="password"|template-password/.test(html) && !/shopify-section.*hero/.test(html)) {
    throw new Error('Still on the password page after entering STORE_PASSWORD; check the password.');
  }
  await context.storageState({ path: out });
  await browser.close();
}
