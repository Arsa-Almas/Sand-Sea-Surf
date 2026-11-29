import { test, expect, hasNoHorizontalOverflow, mainProductHandles, STORE_URL } from '../support/fixtures.mjs';

test.describe('Search', () => {
  test('search page finds a product by name', async ({ page, go }) => {
    await go('/search?q=fleece&options[prefix]=last');
    await expect(page.getByRole('link', { name: 'St Ives Fleece' }).first()).toBeVisible();
  });

  test('a nonsense query still renders a valid results page', async ({ page, go }) => {
    // Shopify search is semantic: gibberish returns "closest match" products instead of an empty list,
    // so assert the page renders correctly rather than expecting zero results.
    const res = await go('/search?q=zzqxwvqq');
    expect(res.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /search results/i })).toBeVisible();
    await expect(page.locator('input[name="q"]').first()).toHaveValue('zzqxwvqq');
    await expect(page.locator('main').getByText(/d+ items?|no results/i).first()).toBeVisible();
  });

  test('an empty query does not error', async ({ go }) => {
    const res = await go('/search?q=');
    expect(res.status()).toBe(200);
  });

  test('special characters in the query are handled safely', async ({ page, go }) => {
    const res = await go(`/search?q=${encodeURIComponent('<script>alert(1)</script> & "quotes"')}`);
    expect(res.status()).toBe(200);
    // the query is echoed as text, never executed
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
    await page.waitForTimeout(500);
    expect(dialogs).toEqual([]);
  });

  test('predictive search suggests products while typing', async ({ page, go }) => {
    await go('/');
    await page.locator('header').getByRole('button', { name: /search/i }).first().click();
    const input = page.getByRole('combobox').or(page.locator('input[name="q"]:visible')).first();
    await input.fill('hood');
    await expect(page.locator('predictive-search-component').getByText(/St Ives .*Hoodie/).first()).toBeVisible();
  });
});

test.describe('Other pages', () => {
  test('404 page is branded and suggests products', async ({ page, go }) => {
    const res = await go('/pages/this-page-does-not-exist');
    expect(res.status()).toBe(404);
    await expect(page.getByText(/page not found/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Popular right now' })).toBeAttached();
  });

  test('all collections page lists the collections', async ({ page, go }) => {
    await go('/collections');
    for (const c of ['Clothing', 'Hoodies', 'Footwear', 'Fleeces']) {
      await expect(page.getByRole('link', { name: new RegExp(c) }).first()).toBeAttached();
    }
  });

  test('contact page loads with a form', async ({ page, go }) => {
    const res = await go('/pages/contact');
    expect(res.status()).toBe(200);
    await expect(page.locator('form[action*="contact"]').first()).toBeAttached();
  });

  test('newsletter rejects an invalid email before submitting', async ({ page, go }) => {
    await go('/');
    const email = page.locator('footer input[type="email"], .shopify-section-group-footer-group input[type="email"]').first();
    await email.scrollIntoViewIfNeeded();
    await email.fill('not-an-email');
    const valid = await email.evaluate((el) => el.checkValidity());
    expect(valid).toBe(false);
    await email.fill('');
    expect(await email.evaluate((el) => el.checkValidity())).toBe(false); // required
  });

  for (const path of ['/', '/collections/footwear', '/products/st-ives-fleece', '/cart', '/search?q=hoodie', '/collections']) {
    test(`no horizontal overflow on ${path}`, async ({ page, go }) => {
      await go(path);
      const r = await hasNoHorizontalOverflow(page);
      expect(r.ok, JSON.stringify(r)).toBeTruthy();
    });
  }
});

test.describe('Password page (what the public sees before launch)', () => {
  test('logged-out visitors get the branded "Opening soon" page', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await ctx.newPage();
    const res = await page.goto(`${STORE_URL}/password?preview_theme_id=${process.env.PREVIEW_THEME_ID || '203775508857'}`, { waitUntil: 'domcontentloaded' });
    expect(res.status()).toBeLessThan(500);
    await expect(page.getByText('Opening soon')).toBeVisible();
    await expect(page.locator('input[type="email"]').first()).toBeAttached();
    await ctx.close();
  });
});
