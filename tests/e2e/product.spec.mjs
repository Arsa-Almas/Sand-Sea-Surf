import { test, expect, hasNoHorizontalOverflow, clearCart, apiJson, cartJson } from '../support/fixtures.mjs';

const productForm = (page) => page.locator('product-form-component').first();
const addButton = (page) => productForm(page).locator('button[name="add"]').first();
const optionLabel = (page, value) => page.locator('variant-picker .variant-option__button-label').filter({ has: page.locator(`input[value="${value}"]`) }).first();
const pickOption = async (page, value) => {
  const label = optionLabel(page, value);
  await label.scrollIntoViewIfNeeded();
  await label.click({ timeout: 8000 }).catch(() => label.click({ force: true }));
  await expect(label.locator('input')).toBeChecked();
};

test.describe('Product page', () => {
  test.beforeEach(async ({ page }) => { await clearCart(page); });

  test('shows title, price, options, description and info accordions', async ({ page, go }) => {
    const res = await go('/products/st-ives-hoodie');
    expect(res.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'St Ives Cornwall Hoodie' })).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByText('Sand Sea & Surf', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/£\d/).first()).toBeVisible();
    for (const v of ['Green', 'Navy', 'Sand', 'XS', 'S', 'M', 'L', 'XL']) {
      await expect(page.locator('variant-picker').first().getByText(v, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText(/large sun-and-wave arch design/i)).toBeVisible();
    await expect(page.getByText('Size & fit', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Delivery & returns', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'More from Sand Sea & Surf' })).toBeAttached();
  });

  test('selecting a colour and size updates the selected variant in the URL', async ({ page, go }) => {
    await go('/products/st-ives-hoodie');
    const product = await apiJson(page, '/products/st-ives-hoodie.js');
    await pickOption(page, 'Sand');
    await pickOption(page, 'L');
    const expected = product.variants.find((v) => v.option1 === 'Sand' && v.option2 === 'L');
    await expect(page).toHaveURL(new RegExp(`variant=${expected.id}`));
    await expect(page.locator('input[name="id"]').first()).toHaveValue(String(expected.id));
  });

  test('a size that does not exist for a colour is marked unavailable (White hi-tops only come in UK 5-6)', async ({ page, go }) => {
    await go('/products/urban-jacks-platform-hi-top-trainers');
    await pickOption(page, 'White');
    for (const size of ['UK 7', 'UK 8']) {
      await expect(optionLabel(page, size).locator('input')).toHaveAttribute('aria-disabled', 'true');
    }
    for (const size of ['UK 5', 'UK 6']) {
      await expect(optionLabel(page, size).locator('input')).not.toHaveAttribute('aria-disabled', 'true');
    }
  });

  test('quantity cannot go below 1 (minus is disabled at 1)', async ({ page, go }) => {
    await go('/products/st-ives-fleece');
    const qty = productForm(page).locator('input[name="quantity"]').first();
    const minus = productForm(page).getByRole('button', { name: 'Decrease quantity' }).first();
    await expect(qty).toHaveValue('1');
    await expect(minus).toBeDisabled();
    await productForm(page).getByRole('button', { name: 'Increase quantity' }).first().click();
    await expect(qty).toHaveValue('2');
    await expect(minus).toBeEnabled();
    await minus.click();
    await expect(qty).toHaveValue('1');
    await expect(minus).toBeDisabled();
  });

  test('add to cart opens the cart drawer with the chosen variant and updates the count', async ({ page, go }) => {
    await go('/products/st-ives-fleece');
    await pickOption(page, 'Cream');
    await pickOption(page, 'M');
    await addButton(page).click();
    const drawer = page.locator('cart-drawer-component');
    await expect(drawer.getByText('St Ives Fleece').first()).toBeVisible();
    await expect(drawer.getByText(/Cream/).first()).toBeVisible();
    await expect(drawer.getByText(/\bM\b/).first()).toBeVisible();
    await expect(page.locator('.cart-bubble__text-count').first()).toHaveText('1');
    const cart = await cartJson(page);
    expect(cart.item_count).toBe(1);
    expect(cart.items[0].variant_title).toBe('Cream / M');
  });

  test('cannot add more than the available stock', async ({ page, go }) => {
    await go('/products/sand-sea-surf-beanie');
    const qty = productForm(page).locator('input[name="quantity"]').first();
    await qty.fill('11'); // placeholder stock is 10 per variant
    await addButton(page).click();
    const cart = await cartJson(page);
    expect(cart.item_count).toBeLessThanOrEqual(10);
    await expect(page.getByText(/only|can't add|cannot add|available|maximum|in stock/i).first()).toBeVisible();
  });

  test('unknown product returns 404', async ({ go }) => {
    const res = await go('/products/no-such-product');
    expect(res.status()).toBe(404);
  });

  test('product page has no horizontal overflow', async ({ page, go }) => {
    await go('/products/urban-jacks-platform-hi-top-trainers');
    const r = await hasNoHorizontalOverflow(page);
    expect(r.ok, JSON.stringify(r)).toBeTruthy();
  });
});
