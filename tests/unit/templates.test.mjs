// Regression: every JSON template / section group in the theme is structurally valid and matches
// the Liquid schemas (catches edits made by hand or by the theme editor). Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { themeJsonFiles, validateFile, loadJsonTemplate } from '../../tools/theme-gen/validate.mjs';
import { ROOT } from '../../tools/theme-gen/lib.mjs';

for (const file of themeJsonFiles()) {
  test(`valid: ${path.relative(ROOT, file)}`, () => {
    assert.deepEqual(validateFile(file), []);
  });
}

test('homepage has the designed section order', () => {
  const t = loadJsonTemplate(path.join(ROOT, 'templates/index.json'));
  assert.deepEqual(t.order, ['hero', 'marquee', 'categories', 'essentials', 'story', 'spotlight', 'footwear', 'reasons']);
});

test('no template links social icons to generic network homepages', () => {
  for (const file of themeJsonFiles()) {
    const raw = JSON.stringify(loadJsonTemplate(file));
    assert.doesNotMatch(raw, /"https:\/\/(www\.)?(facebook|instagram|youtube|tiktok|x)\.com\/"/, path.basename(file));
  }
});

test('every shopify://shop_images reference is one of the uploaded product photos', async () => {
  const known = new Set([
    'st-ives-fleece-cream-1', 'st-ives-fleece-cream-2', 'st-ives-fleece-black-1', 'st-ives-fleece-black-2',
    'sss-quarter-zip-black', 'sss-quarter-zip-grey', 'st-ives-hoodie-green-front', 'st-ives-hoodie-green-back',
    'st-ives-hoodie-sand-front', 'st-ives-hoodie-sand-back', 'sss-crew-sweatshirt-black', 'sss-crew-sweatshirt-charcoal',
    'tie-dye-sunset-hoodie', 'tie-dye-blue-hoodie', 'ella-faux-fur-buckle-sliders-black', 'ella-woven-sliders-black',
    'ella-woven-sliders-cream', 'urban-jacks-platform-hi-top-black-1', 'urban-jacks-platform-hi-top-black-2',
    'urban-jacks-platform-hi-top-white-1', 'urban-jacks-platform-hi-top-white-2', 'urban-jacks-platform-hi-top-beige-1',
    'urban-jacks-platform-hi-top-beige-2',
  ]);
  for (const file of themeJsonFiles()) {
    const refs = JSON.stringify(loadJsonTemplate(file)).match(/shopify:\/\/shop_images\/[^"]+/g) || [];
    for (const r of refs) assert.ok(known.has(r.replace('shopify://shop_images/', '').replace(/\.\w+$/, '')), `${path.basename(file)}: ${r}`);
  }
});
