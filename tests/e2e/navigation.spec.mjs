import { test, expect, api } from '../support/fixtures.mjs';

const MENU = [
  ['Shop All', /\/collections\/all/],
  ['Clothing', /\/collections\/clothing/],
  ['Footwear', /\/collections\/footwear/],
  ['Hats & Accessories', /\/collections\/hats-accessories/],
];

test.describe('Header navigation', () => {
  test('desktop menu links point at the right collections and load', async ({ page, go }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop menu only shows on wide screens');
    await go('/');
    const nav = page.getByRole('navigation').first();
    for (const [label, href] of MENU) {
      const link = nav.getByRole('link', { name: label, exact: true }).first();
      await expect(link).toHaveAttribute('href', href);
    }
    // every linked page actually responds
    for (const path of ['/collections/all', '/collections/clothing', '/collections/footwear', '/collections/hats-accessories', '/collections/hoodies', '/collections/sweatshirts-quarter-zips', '/collections/fleeces', '/pages/contact']) {
      const r = await api(page, 'GET', path);
      expect(r.status, path).toBe(200);
    }
  });

  test('Clothing dropdown reveals the three sub-collections', async ({ page, go }, info) => {
    test.skip(info.project.name !== 'desktop', 'hover menus are desktop only');
    await go('/');
    await page.getByRole('navigation').first().getByRole('link', { name: 'Clothing', exact: true }).first().hover();
    for (const sub of ['Hoodies', 'Sweatshirts & Quarter Zips', 'Fleeces']) {
      await expect(page.getByRole('link', { name: sub }).first()).toBeVisible();
    }
  });

  test('mobile drawer opens, expands Clothing and navigates to Hoodies', async ({ page, go }, info) => {
    test.skip(info.project.name === 'desktop', 'drawer menu is for small screens');
    await go('/');
    await page.getByRole('button', { name: 'Menu' }).or(page.locator('header-drawer summary')).first().click();
    const drawer = page.locator('header-drawer');
    await expect(drawer.getByRole('link', { name: 'Footwear' }).first()).toBeVisible();
    // Clothing is an accordion with children
    const clothing = drawer.locator('summary, button').filter({ hasText: /^\s*Clothing\s*$/ }).first();
    if (await clothing.isVisible()) await clothing.click();
    const hoodies = drawer.getByRole('link', { name: 'Hoodies' }).first();
    await expect(hoodies).toBeVisible();
    await hoodies.click();
    await expect(page).toHaveURL(/\/collections\/hoodies/);
    await expect(page.getByRole('heading', { level: 1, name: 'Hoodies' })).toBeVisible();
  });

  test('logo returns to the homepage', async ({ page, go }) => {
    await go('/collections/footwear');
    await page.locator('a.header-logo').first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Made for the Cornish coast' })).toBeVisible();
  });
});
