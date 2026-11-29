// Shared test fixture: `go(path)` opens a storefront path on the preview theme, and every test fails
// if the theme throws a JavaScript error (third-party Shopify scripts are ignored).
import { test as base, expect } from '@playwright/test';
import { gotoPreview, STORE_URL } from './preview.mjs';

const THIRD_PARTY = /wpm|web-pixels|monorail|trekkie|shop\.app|shopifycloud|importScripts|ResizeObserver loop|Failed to fetch|Load failed|NetworkError|preview-bar/i;

export const test = base.extend({
  jsErrors: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => { if (!THIRD_PARTY.test(`${e.message} ${e.stack || ''}`)) errors.push(e.message); });
    await use(errors);
  },
  go: async ({ page, jsErrors }, use) => {
    await use(async (path) => {
      const res = await gotoPreview(page, path);
      await page.waitForLoadState('load').catch(() => {});
      return res;
    });
    expect(jsErrors, 'theme JavaScript errors').toEqual([]);
  },
});

export { expect, STORE_URL };

/**
 * Storefront request with backoff. Under heavy automated traffic Shopify's bot protection answers with a
 * 429 "Verifying your connection..." JavaScript challenge, which only a real page load passes. So requests
 * are made with fetch() from inside a loaded storefront page (same cookies as a shopper), after making
 * sure one is loaded. Returns { status, ok, contentType, text }.
 */
export async function api(page, method, path, data) {
  if (!page.url().startsWith(STORE_URL)) await gotoPreview(page, '/');
  for (let attempt = 0; ; attempt++) {
    const res = await page.evaluate(async ({ method, path, data }) => {
      const r = await fetch(path, { method, headers: data ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' }, body: data ? JSON.stringify(data) : undefined });
      return { status: r.status, ok: r.ok, contentType: r.headers.get('content-type') || '', text: await r.text() };
    }, { method, path, data });
    const throttled = res.status === 429 || (path.includes('.js') && /text\/html/.test(res.contentType));
    if (!throttled || attempt >= 5) return res;
    await page.waitForTimeout(2000 * 2 ** attempt);
    await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); // lets the browser pass the challenge
  }
}
export const apiJson = async (page, path) => JSON.parse((await api(page, 'GET', path)).text);

/** Adds a variant to the cart via the AJAX API (fast setup for cart tests). */
export async function addToCartApi(page, handle, { quantity = 1, variantIndex = 0 } = {}) {
  const product = await apiJson(page, `/products/${handle}.js`);
  const variant = product.variants.filter((v) => v.available)[variantIndex];
  const res = await api(page, 'POST', '/cart/add.js', { items: [{ id: variant.id, quantity }] });
  expect(res.ok, res.text.slice(0, 200)).toBeTruthy();
  return { product, variant };
}

export async function clearCart(page) {
  await api(page, 'POST', '/cart/clear.js');
}

export const cartJson = (page) => apiJson(page, '/cart.js');

/** Product handles shown in the page's main content (ignores header/search previews). */
export function mainProductHandles(page) {
  return page.locator('main a[href*="/products/"]').evaluateAll((as) => [...new Set(as.map((a) => new URL(a.href).pathname.split('/products/')[1]?.split(/[/?#]/)[0]).filter(Boolean))]);
}

/** True when the page has no horizontal overflow (a common responsive bug). */
export async function hasNoHorizontalOverflow(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    // an element only overflows visibly if no ancestor clips it
    const clipped = (el) => {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (/(hidden|clip|auto|scroll)/.test(s.overflowX) && a.getBoundingClientRect().right <= vw + 2) return true;
      }
      return false;
    };
    const offenders = [...document.querySelectorAll('body *')].filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (s.position === 'fixed' || r.width === 0 || r.right <= vw + 2) return false;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      return !clipped(el);
    });
    return { ok: document.documentElement.scrollWidth <= vw + 2 && offenders.length === 0, scrollWidth: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 5).map((e) => `${e.tagName}.${String(e.className).slice(0, 60)}`) };
  });
}
