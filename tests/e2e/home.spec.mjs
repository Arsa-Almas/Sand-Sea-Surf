import { test, expect, hasNoHorizontalOverflow } from '../support/fixtures.mjs';

test.describe('Homepage', () => {
  test('renders every designed section with real content', async ({ page, go }) => {
    const res = await go('/');
    expect(res.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 2, name: 'Made for the Cornish coast' })).toBeVisible();
    // Horizon renders the shop name as the (visually hidden) h1 on the homepage
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sand Sea and Surf');
    await expect(page.getByRole('link', { name: 'Shop clothing' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Shop footwear' })).toBeVisible();
    for (const h of ['Shop by category', 'The essentials', 'Born by the harbour in St Ives', 'Step onto the sand']) {
      await expect(page.getByRole('heading', { name: h })).toBeAttached();
    }
    // product lists are populated with real products, not theme placeholders
    await expect(page.getByText('Product title', { exact: true })).toHaveCount(0);
    await expect(page.getByText('St Ives Fleece').first()).toBeAttached();
    await expect(page.getByText('Ella Woven Sliders').first()).toBeAttached();
    // category tiles link to the five collections
    for (const handle of ['hoodies', 'sweatshirts-quarter-zips', 'fleeces', 'footwear', 'hats-accessories']) {
      await expect(page.locator(`a[href*="/collections/${handle}"]`).first()).toBeAttached();
    }
  });

  test('has exactly one h1 and every content image has alt text', async ({ page, go }) => {
    await go('/');
    await expect(page.locator('h1')).toHaveCount(1);
    const missingAlt = await page.$$eval('main img', (imgs) => imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.src));
    expect(missingAlt).toEqual([]);
  });

  test('has no horizontal overflow', async ({ page, go }) => {
    await go('/');
    const r = await hasNoHorizontalOverflow(page);
    expect(r.ok, JSON.stringify(r)).toBeTruthy();
  });

  test('announcement bar rotates through brand messages', async ({ page, go }) => {
    await go('/');
    const bar = page.locator('.shopify-section-group-header-group').first();
    await expect(bar.getByText('Designed in St Ives, Cornwall', { exact: false }).first()).toBeAttached();
    await expect(bar.getByText('New in: the St Ives Fleece', { exact: false }).first()).toBeAttached();
  });

  test('footer shows menus, newsletter and no placeholder social links', async ({ page, go }) => {
    await go('/');
    const footer = page.locator('footer, .shopify-section-group-footer-group').first();
    await expect(page.getByText('Join the Sand Sea & Surf crew')).toBeAttached();
    await expect(page.locator('a[href="https://www.facebook.com/"], a[href="https://www.instagram.com/"]')).toHaveCount(0);
    await expect(footer).toBeAttached();
  });

  test('skip link is the first focusable element', async ({ page, go, browserName }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard navigation checked on desktop');
    await go('/');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.textContent?.trim());
    expect(focused).toMatch(/skip to content/i);
  });
});
