import { test, expect, hasNoHorizontalOverflow, mainProductHandles } from '../support/fixtures.mjs';

// collection handle -> exact product titles expected (catalogue as imported)
const COLLECTIONS = {
  clothing: ['St Ives Fleece', 'Sand Sea & Surf Quarter Zip', 'St Ives Cornwall Hoodie', 'Sand Sea & Surf Crew Neck Sweatshirt', 'St Ives Tie Dye Sunset Hoodie', 'St Ives Tie Dye Blue Hoodie'],
  hoodies: ['St Ives Cornwall Hoodie', 'St Ives Tie Dye Sunset Hoodie', 'St Ives Tie Dye Blue Hoodie'],
  'sweatshirts-quarter-zips': ['Sand Sea & Surf Quarter Zip', 'Sand Sea & Surf Crew Neck Sweatshirt'],
  fleeces: ['St Ives Fleece'],
  footwear: ['Ella Faux Fur Buckle Sliders', 'Ella Woven Sliders', 'Urban Jacks Platform Hi-Top Trainers'],
  'hats-accessories': ['Sand Sea & Surf Beanie'],
};


test.describe('Collection pages', () => {
  for (const [handle, titles] of Object.entries(COLLECTIONS)) {
    test(`${handle} lists exactly its products`, async ({ page, go }) => {
      const res = await go(`/collections/${handle}`);
      expect(res.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      for (const t of titles) await expect(page.locator('main').getByRole('link', { name: t }).first()).toBeAttached();
      const shown = await mainProductHandles(page);
      expect(shown.length, `products on ${handle}: ${shown}`).toBe(titles.length);
    });
  }

  test('Shop All excludes the draft example products', async ({ page, go }) => {
    await go('/collections/all');
    await expect(page.getByText('Example product')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'St Ives Fleece' }).first()).toBeAttached();
  });

  test('banner shows the collection title and description', async ({ page, go }) => {
    await go('/collections/clothing');
    await expect(page.getByRole('heading', { level: 1, name: 'Clothing' })).toBeVisible();
    await expect(page.getByText(/hoodies, sweatshirts, quarter zips and fleeces/i)).toBeVisible();
  });

  test('sorting by title A-Z orders the products alphabetically', async ({ page, go }) => {
    await go('/collections/clothing?sort_by=title-ascending');
    const handles = await mainProductHandles(page);
    expect(handles.length).toBe(6);
    expect(handles[0]).toBe('sand-sea-surf-crew-neck-sweatshirt');
  });

  test('a filter that matches nothing shows an empty state, not an error', async ({ page, go }) => {
    const res = await go('/collections/clothing?filter.v.price.gte=9999');
    expect(res.status()).toBe(200);
    expect(await mainProductHandles(page)).toEqual([]);
    await expect(page.getByText('No products found.')).toBeVisible();
    await expect(page.getByRole('link', { name: /clear all filters/i }).first()).toBeVisible();
  });

  test('unknown collection returns 404', async ({ page, go }) => {
    const res = await go('/collections/not-a-real-collection');
    expect(res.status()).toBe(404);
  });

  test('collection page has no horizontal overflow', async ({ page, go }) => {
    await go('/collections/clothing');
    const r = await hasNoHorizontalOverflow(page);
    expect(r.ok, JSON.stringify(r)).toBeTruthy();
  });
});
