// Shared helpers to open the development theme preview in a clean (logged-out) browser.
// Config via env: STORE_URL, PREVIEW_THEME_ID, STORE_PASSWORD (storefront password; never commit it).
export const STORE_URL = process.env.STORE_URL || 'https://r5vukc-gt.myshopify.com';
export const PREVIEW_THEME_ID = process.env.PREVIEW_THEME_ID || '203775508857';

/** page.goto with a longer timeout and one retry (the storefront is occasionally slow to respond). */
export async function robustGoto(page, url, opts = {}) {
  try {
    return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000, ...opts });
  } catch (e) {
    if (!/Timeout|net::/.test(e.message)) throw e;
    return page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000, ...opts });
  }
}

/** Passes the storefront password page (if shown) and pins the preview theme for this browser context. */
export async function enterPreview(page, path = '/') {
  const pw = process.env.STORE_PASSWORD;
  await robustGoto(page, `${STORE_URL}/password`);
  const input = page.locator('input[type="password"]');
  if (pw && (await input.count())) {
    // Horizon hides the form behind a toggle on the password page
    if (!(await input.first().isVisible())) {
      const toggle = page.getByRole('button', { name: /password|enter/i }).first();
      if (await toggle.count()) await toggle.click();
    }
    await input.first().fill(pw);
    await input.first().press('Enter');
    await page.waitForLoadState('domcontentloaded');
  }
  return gotoPreview(page, path);
}

/** Navigates to a storefront path on the preview theme. */
export async function gotoPreview(page, path = '/') {
  const url = new URL(path, STORE_URL);
  url.searchParams.set('preview_theme_id', PREVIEW_THEME_ID);
  const res = await robustGoto(page, url.toString());
  // Shopify shows a preview bar in an iframe; hide it so it doesn't cover the page in screenshots
  await page.addStyleTag({ content: '#preview-bar-iframe, #PBarNextFrameWrapper { display: none !important; }' }).catch(() => {});
  await acceptCookies(page);
  return res;
}

/** Accepts Shopify's cookie consent banner if it is showing. */
export async function acceptCookies(page) {
  const accept = page.locator('#shopify-pc__banner__btn-accept, button:has-text("Accept")').first();
  try {
    await accept.waitFor({ state: 'visible', timeout: 2500 });
    await accept.click();
  } catch { /* no banner */ }
}
