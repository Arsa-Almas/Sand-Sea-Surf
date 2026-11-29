// Shared helpers for generating Horizon JSON templates.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const HEADER_COMMENT = `/*
 * ------------------------------------------------------------
 * IMPORTANT: The contents of this file are auto-generated.
 *
 * This file may be updated by the Shopify admin theme editor
 * or related systems. Please exercise caution as any changes
 * made to this file may be overwritten.
 * ------------------------------------------------------------
 */
`;

/** Reference an image uploaded to Content > Files. */
export const img = (name, ext = 'jpg') => `shopify://shop_images/${name}.${ext}`;

/** Adds block_order (insertion order) to any blocks map that lacks it, recursively. Static blocks are excluded from block_order. */
export function normalise(node) {
  if (!node || typeof node !== 'object') return node;
  if (node.blocks && typeof node.blocks === 'object') {
    for (const b of Object.values(node.blocks)) normalise(b);
    if (!node.block_order) node.block_order = Object.entries(node.blocks).filter(([, b]) => !b.static).map(([k]) => k);
  }
  if (node.blocks === undefined && node.type && !node.static) node.blocks = {};
  if (node.settings === undefined) node.settings = {};
  return node;
}

/** Builds a template object from an ordered map of sections and validates basic invariants. */
export function buildTemplate(sections) {
  const out = { sections: {}, order: [] };
  for (const [id, s] of Object.entries(sections)) {
    if (!s.type) throw new Error(`section ${id} has no type`);
    out.sections[id] = normalise(structuredClone(s));
    if (!s.disabled) out.order.push(id);
  }
  validate(out);
  return out;
}

/** Throws if a block_order references a missing block or a block id is reused within one parent. */
export function validate(tpl) {
  const walk = (node, where) => {
    if (!node.blocks) return;
    for (const id of node.block_order || []) {
      if (!node.blocks[id]) throw new Error(`${where}: block_order references missing block "${id}"`);
      if (node.blocks[id].static) throw new Error(`${where}: static block "${id}" must not be in block_order`);
    }
    if (new Set(node.block_order || []).size !== (node.block_order || []).length) throw new Error(`${where}: duplicate ids in block_order`);
    for (const [id, b] of Object.entries(node.blocks)) {
      if (!b.type) throw new Error(`${where}/${id}: block has no type`);
      walk(b, `${where}/${id}`);
    }
  };
  for (const id of tpl.order) if (!tpl.sections[id]) throw new Error(`order references missing section "${id}"`);
  for (const [id, s] of Object.entries(tpl.sections)) walk(s, id);
  return true;
}

const schemaCache = new Map();
/** Reads the {% schema %} of sections/<type>.liquid or blocks/<type>.liquid. Returns null if not found. */
export function loadSchema(kind, type) {
  const key = `${kind}/${type}`;
  if (schemaCache.has(key)) return schemaCache.get(key);
  const file = path.join(ROOT, kind, `${type}.liquid`);
  let schema = null;
  if (fs.existsSync(file)) {
    const m = fs.readFileSync(file, 'utf8').match(/{%-?\s*schema\s*-?%}([\s\S]*?){%-?\s*endschema\s*-?%}/);
    if (m) schema = JSON.parse(m[1]);
  }
  schemaCache.set(key, schema);
  return schema;
}

/** Validates one value against a schema setting definition. Returns an error string or null. */
export function checkSetting(def, value) {
  if (typeof value === 'string' && value.includes('{{')) return null; // dynamic source, resolved by Shopify
  if (def.type === 'range') {
    if (typeof value !== 'number') return `expected number, got ${JSON.stringify(value)}`;
    if (value < def.min || value > def.max) return `${value} outside ${def.min}..${def.max}`;
    const step = def.step ?? 1;
    if (Math.abs(((value - def.min) / step) - Math.round((value - def.min) / step)) > 1e-9) return `${value} not on step ${step} from ${def.min}`;
  }
  if (def.type === 'select' || def.type === 'radio') {
    const opts = (def.options || []).map((o) => o.value);
    if (!opts.includes(value)) return `${JSON.stringify(value)} not in [${opts.join('|')}]`;
  }
  if (def.type === 'checkbox' && typeof value !== 'boolean') return `expected boolean`;
  return null;
}

/**
 * Whether a parent schema accepts a child block. Static blocks are rendered explicitly by the parent's
 * Liquid (content_for 'block'), so they're exempt. Otherwise the type must be listed, or the parent must
 * accept "@theme" and the type must be public (theme blocks starting with "_" are private).
 */
export function nestingError(parentSchema, child) {
  if (child.static) return null;
  const allowed = (parentSchema.blocks || []).map((b) => b.type);
  if (allowed.includes(child.type)) return null;
  if (allowed.includes('@theme') && !child.type.startsWith('_')) return null;
  return `block type "${child.type}" is not allowed here (allowed: ${allowed.join(', ') || 'none'})`;
}

/** Checks every section/block's settings against its Liquid schema. Returns a list of problems. */
export function schemaProblems(tpl) {
  const problems = [];
  const checkNode = (node, kind, where) => {
    const schema = loadSchema(kind, node.type);
    if (!schema) { problems.push(`${where}: no schema for ${kind}/${node.type}`); return; }
    const defs = new Map((schema.settings || []).filter((s) => s.id).map((s) => [s.id, s]));
    for (const [k, v] of Object.entries(node.settings || {})) {
      const def = defs.get(k);
      if (!def) { problems.push(`${where}: unknown setting "${k}" for ${node.type}`); continue; }
      const err = checkSetting(def, v);
      if (err) problems.push(`${where}.${k}: ${err}`);
    }
    for (const [id, b] of Object.entries(node.blocks || {})) {
      const err = nestingError(schema, b);
      if (err) problems.push(`${where}/${id}: ${err}`);
      checkNode(b, 'blocks', `${where}/${id}`);
    }
  };
  for (const [id, s] of Object.entries(tpl.sections)) checkNode(s, 'sections', id);
  return problems;
}

export function writeTemplate(rel, sections, extra = {}) {
  const tpl = { ...extra, ...buildTemplate(sections) };
  const problems = schemaProblems(tpl);
  if (problems.length) throw new Error(`${rel} has ${problems.length} schema problem(s):\n  ` + problems.join('\n  '));
  fs.writeFileSync(path.join(ROOT, rel), HEADER_COMMENT + JSON.stringify(tpl, null, 2) + '\n');
  console.log(`wrote ${rel} (${tpl.order.length} sections)`);
  return tpl;
}

export const text = (html, settings = {}) => ({ type: 'text', settings: { text: html, width: '100%', ...settings } });

export const button = (label, link, settings = {}) => ({ type: 'button', settings: { label, link, style_class: 'button', width: 'fit-content', width_mobile: 'fit-content', ...settings } });

/** Product card used by product lists and the collection grid. */
export function productCard({ ratio = 'portrait' } = {}) {
  return {
    type: '_product-card', static: true,
    settings: { product_card_gap: 6 },
    blocks: {
      gallery: { type: '_product-card-gallery', settings: { image_ratio: ratio } },
      title: { type: 'product-title', settings: { type_preset: 'paragraph', width: '100%', 'padding-block-start': 6 } },
      price: { type: 'price', settings: { type_preset: 'paragraph', text_color: '{{ settings.color_palette.color1 }}', width: '100%' } },
    },
    block_order: ['gallery', 'title', 'price'],
  };
}

/** Static header for product-list sections: title + optional subtitle on the left, link on the right. */
export function listHeader(title, linkLabel, subtitle) {
  const blocks = {
    titles: {
      type: 'group',
      settings: { content_direction: 'column', gap: 8, width: 'fit-content', width_mobile: 'fill', height: 'fit' },
      blocks: {
        heading: { type: 'text', settings: { text: `<h2>${title}</h2>`, type_preset: 'h2', width: 'fit-content' } },
        ...(subtitle ? { sub: { type: 'text', settings: { text: `<p>${subtitle}</p>`, type_preset: 'paragraph', width: 'fit-content' } } } : {}),
      },
    },
    link: { type: '_product-list-button', settings: { label: linkLabel, style_class: 'button-unstyled', width: 'fit-content' } },
  };
  return {
    type: '_product-list-content', static: true,
    settings: { content_direction: 'row', vertical_on_mobile: false, horizontal_alignment: 'space-between', vertical_alignment: 'flex-end', align_baseline: true, gap: 12, width: 'fill', height: 'fit' },
    blocks,
    block_order: ['titles', 'link'],
  };
}
