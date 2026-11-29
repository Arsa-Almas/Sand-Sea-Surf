// Screenshots storefront pages of the preview theme at several viewports (clean, logged-out browser).
// Usage: STORE_PASSWORD=... node tools/shots.mjs <outDir> <path> [path...]   (env VIEWPORTS="1440x900,390x844")
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { enterPreview, gotoPreview } from '../tests/support/preview.mjs';

const [outDir, ...paths] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const viewports = (process.env.VIEWPORTS || '1440x900,390x844').split(',').map((v) => v.split('x').map(Number));
const full = process.env.FULL === '1';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [w, h] of viewports) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterPreview(page, '/');
  for (const p of paths) {
    const res = await gotoPreview(page, p);
    await page.waitForTimeout(2500);
    // trigger lazy content
    const name = `${p.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home'}-${w}.png`;
    if (full) {
      // capture successive viewports (Horizon's layout defeats fullPage screenshots)
      // Horizon scrolls .page-wrapper on desktop (>=990px) and the document below that
      const scroller = `(() => { const w = document.querySelector('.page-wrapper'); return w && w.scrollHeight > w.clientHeight + 10 ? w : document.scrollingElement; })()`;
      const height = await page.evaluate(`${scroller}.scrollHeight`);
      let i = 0;
      for (let y = 0; y < height && i < 14; y += h - 60, i++) {
        await page.evaluate(`${scroller}.scrollTo(0, ${y})`);
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(outDir, name.replace('.png', `-${i}.png`)) });
      }
    } else {
      await page.screenshot({ path: path.join(outDir, name) });
    }
    console.log(`${res?.status()} ${p} @${w} -> ${name}${errors.length ? ' JS errors: ' + errors.join(' | ') : ''}`);
    errors.length = 0;
  }
  await ctx.close();
}
await browser.close();
