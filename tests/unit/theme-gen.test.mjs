// Unit tests for the template generator / validator. Run: npm run test:unit
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSetting, nestingError, normalise, buildTemplate, validate, schemaProblems, loadSchema,
  img, text, button, productCard, listHeader,
} from '../../tools/theme-gen/lib.mjs';
import { reasonsSection, pageBanner, REASONS } from '../../tools/theme-gen/shared-sections.mjs';

describe('checkSetting', () => {
  const range = { type: 'range', min: 16, max: 320, step: 8 };
  test('accepts in-range values on step', () => {
    assert.equal(checkSetting(range, 16), null);
    assert.equal(checkSetting(range, 32), null);
    assert.equal(checkSetting(range, 320), null);
  });
  test('rejects values off step (the footer logo bug: 28 with step 8 from 16)', () => {
    assert.match(checkSetting(range, 28), /not on step 8/);
  });
  test('rejects out-of-range values (the hero padding bug: 120 > 100)', () => {
    assert.match(checkSetting({ type: 'range', min: 0, max: 100, step: 1 }, 120), /outside 0\.\.100/);
    assert.match(checkSetting(range, 8), /outside/);
  });
  test('rejects non-numbers for ranges', () => {
    assert.match(checkSetting(range, '32'), /expected number/);
  });
  test('handles fractional steps', () => {
    const div = { type: 'range', min: 0.5, max: 5, step: 0.5 };
    assert.equal(checkSetting(div, 1), null);
    assert.equal(checkSetting(div, 4.5), null);
    assert.match(checkSetting(div, 1.25), /not on step/);
  });
  test('validates select options (the email signup bug: "bottom" not an option)', () => {
    const sel = { type: 'select', options: [{ value: 'all' }, { value: 'underline' }, { value: 'none' }] };
    assert.equal(checkSetting(sel, 'underline'), null);
    assert.match(checkSetting(sel, 'bottom'), /not in \[all\|underline\|none\]/);
  });
  test('requires booleans for checkboxes', () => {
    assert.equal(checkSetting({ type: 'checkbox' }, false), null);
    assert.match(checkSetting({ type: 'checkbox' }, 'true'), /boolean/);
  });
  test('skips dynamic Liquid sources', () => {
    assert.equal(checkSetting(range, '{{ block.settings.x }}'), null);
    assert.equal(checkSetting({ type: 'select', options: [] }, '{{ closest.product }}'), null);
  });
  test('ignores types it does not constrain', () => {
    assert.equal(checkSetting({ type: 'color' }, '#0F2A3A'), null);
    assert.equal(checkSetting({ type: 'richtext' }, '<p>x</p>'), null);
  });
});

describe('nestingError', () => {
  const group = { blocks: [{ type: '@theme' }, { type: '@app' }, { type: '_divider' }] };
  test('allows public theme blocks via @theme', () => {
    assert.equal(nestingError(group, { type: 'text' }), null);
  });
  test('rejects private blocks not explicitly listed (the _product-list-text bug)', () => {
    assert.match(nestingError(group, { type: '_product-list-text' }), /not allowed/);
  });
  test('allows private blocks that are explicitly listed', () => {
    assert.equal(nestingError(group, { type: '_divider' }), null);
  });
  test('exempts static blocks', () => {
    assert.equal(nestingError({ blocks: [] }, { type: '_product-card', static: true }), null);
  });
  test('rejects anything when parent accepts no blocks', () => {
    assert.match(nestingError({}, { type: 'text' }), /allowed: none/);
  });
});

describe('normalise / buildTemplate / validate', () => {
  test('adds block_order in insertion order, excluding static blocks', () => {
    const n = normalise({ type: 'x', blocks: { s: { type: 'a', static: true }, b1: { type: 'b' }, b2: { type: 'c' } } });
    assert.deepEqual(n.block_order, ['b1', 'b2']);
    assert.deepEqual(n.blocks.b1.blocks, {});
    assert.deepEqual(n.blocks.b1.settings, {});
  });
  test('keeps an explicit block_order', () => {
    const n = normalise({ type: 'x', blocks: { a: { type: 'a' }, b: { type: 'b' } }, block_order: ['b', 'a'] });
    assert.deepEqual(n.block_order, ['b', 'a']);
  });
  test('buildTemplate preserves section order and skips disabled sections', () => {
    const t = buildTemplate({ one: { type: 'section' }, two: { type: 'section', disabled: true }, three: { type: 'section' } });
    assert.deepEqual(t.order, ['one', 'three']);
    assert.ok(t.sections.two);
  });
  test('buildTemplate does not mutate its input', () => {
    const input = { a: { type: 'section', blocks: { x: { type: 'text' } } } };
    buildTemplate(input);
    assert.equal(input.a.block_order, undefined);
  });
  test('buildTemplate rejects sections without a type', () => {
    assert.throws(() => buildTemplate({ a: {} }), /has no type/);
  });
  test('validate rejects block_order referencing a missing block', () => {
    assert.throws(() => validate({ order: ['s'], sections: { s: { type: 'x', blocks: {}, block_order: ['ghost'] } } }), /missing block "ghost"/);
  });
  test('validate rejects static blocks in block_order', () => {
    assert.throws(() => validate({ order: ['s'], sections: { s: { type: 'x', blocks: { a: { type: 'y', static: true } }, block_order: ['a'] } } }), /static block/);
  });
  test('validate rejects duplicate ids in block_order', () => {
    assert.throws(() => validate({ order: ['s'], sections: { s: { type: 'x', blocks: { a: { type: 'y' } }, block_order: ['a', 'a'] } } }), /duplicate/);
  });
  test('validate rejects order referencing a missing section', () => {
    assert.throws(() => validate({ order: ['nope'], sections: {} }), /missing section/);
  });
});

describe('schemaProblems against real Horizon schemas', () => {
  test('loadSchema reads section and block schemas, returns null for unknown types', () => {
    assert.ok(loadSchema('sections', 'hero').settings.length > 10);
    assert.ok(loadSchema('blocks', 'text'));
    assert.equal(loadSchema('blocks', 'definitely-not-a-block'), null);
  });
  test('flags unknown settings and unknown block types', () => {
    const tpl = buildTemplate({ s: { type: 'section', settings: { not_a_setting: 1 }, blocks: { b: { type: 'nope-block' } } } });
    const p = schemaProblems(tpl);
    assert.ok(p.some((x) => /unknown setting "not_a_setting"/.test(x)));
    assert.ok(p.some((x) => /no schema for blocks\/nope-block/.test(x)));
  });
  test('a clean template has no problems', () => {
    const tpl = buildTemplate({ s: { type: 'section', settings: { gap: 12 }, blocks: { t: text('<p>Hi</p>') } } });
    assert.deepEqual(schemaProblems(tpl), []);
  });
});

describe('builders', () => {
  test('img references Shopify Files', () => {
    assert.equal(img('a-b'), 'shopify://shop_images/a-b.jpg');
    assert.equal(img('logo', 'png'), 'shopify://shop_images/logo.png');
  });
  test('text/button produce valid blocks', () => {
    const tpl = buildTemplate({ s: { type: 'section', blocks: { t: text('<p>x</p>', { type_preset: 'h2' }), b: button('Go', 'shopify://collections/all') } } });
    assert.deepEqual(schemaProblems(tpl), []);
    assert.equal(tpl.sections.s.blocks.b.settings.label, 'Go');
  });
  test('productCard and listHeader are valid inside a product-list', () => {
    const tpl = buildTemplate({ pl: { type: 'product-list', settings: { collection: 'all' }, blocks: { 'static-header': listHeader('T', 'All', 'Sub'), 'static-product-card': productCard() } } });
    assert.deepEqual(schemaProblems(tpl), []);
    assert.deepEqual(tpl.sections.pl.block_order, []);
  });
  test('listHeader omits the subtitle block when none given', () => {
    assert.equal(listHeader('T', 'All').blocks.titles.blocks.sub, undefined);
  });
  test('reasonsSection renders one group per reason and is schema-valid', () => {
    const s = reasonsSection();
    assert.equal(Object.keys(s.blocks).length, REASONS.length);
    assert.deepEqual(schemaProblems(buildTemplate({ r: s })), []);
  });
  test('pageBanner includes description only when provided', () => {
    assert.ok(pageBanner('T', '<p>d</p>').blocks.desc);
    assert.equal(pageBanner('T').blocks.desc, undefined);
    assert.deepEqual(schemaProblems(buildTemplate({ b: pageBanner('T', 'd') })), []);
  });
});
