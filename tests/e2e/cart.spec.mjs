import { test, expect, addToCartApi, clearCart, cartJson } from '../support/fixtures.mjs';

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => { await clearCart(page); });

  test('empty cart shows an empty state and the upsell carousel', async ({ page, go }) => {
    await go('/cart');
    await expect(page.getByText('Your cart is empty')).toBeVisible();
    await expect(page.getByRole('link', { name: /continue shopping/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Complete your coastal look' })).toBeAttached();
  });

  test('cart page lists items with correct totals and a checkout button', async ({ page, go }) => {
    const { variant } = await addToCartApi(page, 'st-ives-hoodie', { quantity: 2 });
    await go('/cart');
    await expect(page.getByRole('link', { name: 'St Ives Cornwall Hoodie' }).first()).toBeVisible();
    await expect(page.locator('input[name="updates[]"], input[name^="updates"]').first()).toHaveValue('2');
    await expect(page.getByRole('button', { name: /check ?out/i }).first()).toBeVisible();
    const cart = await cartJson(page);
    expect(cart.item_count).toBe(2);
    expect(cart.items[0].id).toBe(variant.id);
  });

  test('increasing quantity in the cart updates the cart', async ({ page, go }) => {
    await addToCartApi(page, 'sand-sea-surf-quarter-zip');
    await go('/cart');
    await page.getByRole('button', { name: 'Increase quantity' }).first().click();
    await expect.poll(async () => (await cartJson(page)).item_count, { timeout: 15000 }).toBe(2);
  });

  test('removing the only item empties the cart', async ({ page, go }) => {
    await addToCartApi(page, 'ella-woven-sliders');
    await go('/cart');
    await page.getByRole('button', { name: /remove/i }).first().click();
    await expect.poll(async () => (await cartJson(page)).item_count, { timeout: 15000 }).toBe(0);
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });

  test('multiple different products are all listed', async ({ page, go }) => {
    await addToCartApi(page, 'st-ives-fleece');
    await addToCartApi(page, 'ella-faux-fur-buckle-sliders');
    await addToCartApi(page, 'sand-sea-surf-beanie');
    await go('/cart');
    for (const t of ['St Ives Fleece', 'Ella Faux Fur Buckle Sliders', 'Sand Sea & Surf Beanie']) {
      await expect(page.getByRole('link', { name: t }).first()).toBeVisible();
    }
    expect((await cartJson(page)).item_count).toBe(3);
  });

  test('cart drawer opens from the header icon and shows items', async ({ page, go }) => {
    await addToCartApi(page, 'st-ives-fleece');
    await go('/');
    await page.locator('header').getByRole('button', { name: /cart/i }).or(page.locator('header a[href*="/cart"]')).first().click();
    await expect(page.locator('cart-drawer-component').getByText('St Ives Fleece').first()).toBeVisible();
  });
});
