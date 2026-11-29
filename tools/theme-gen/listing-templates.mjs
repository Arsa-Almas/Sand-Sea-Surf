// Generates collection.json, search.json and list-collections.json.
// Run: node tools/theme-gen/listing-templates.mjs
import fs from 'node:fs';
import path from 'node:path';
import { writeTemplate, text, productCard, ROOT } from './lib.mjs';
import { pageBanner } from './shared-sections.mjs';

const filters = {
  type: 'filters', static: true,
  settings: {
    enable_filtering: true, filter_style: 'horizontal', filter_width: 'centered', text_label_case: 'default',
    show_swatch_label: true, show_filter_label: true, enable_sorting: true, enable_grid_density: true,
    facets_margin_bottom: 24, facets_margin_right: 24,
  },
};

const grid = (extra = {}) => ({
  layout_type: 'grid', product_card_size: 'large', mobile_product_card_size: 'small', enable_infinite_scroll: true,
  products_per_page: 24, product_grid_width: 'centered', full_width_on_mobile: false,
  columns_gap_horizontal: 12, columns_gap_vertical: 32, 'padding-block-start': 24, 'padding-block-end': 80, ...extra,
});

writeTemplate('templates/collection.json', {
  banner: pageBanner('{{ closest.collection.title }}', '{{ closest.collection.description }}'),
  main: {
    type: 'main-collection',
    blocks: { filters, 'product-card': { ...productCard(), static: true } },
    settings: grid(),
  },
});

// keep Horizon's existing search header section as-is
const existingSearch = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/search.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
writeTemplate('templates/search.json', {
  search: existingSearch.sections.search,
  main: {
    type: 'search-results',
    blocks: { filters, 'product-card': { ...productCard(), static: true } },
    settings: grid({ 'padding-block-start': 8 }),
  },
});

writeTemplate('templates/list-collections.json', {
  banner: pageBanner('Shop all collections', '<p>Clothing, footwear and accessories from our shop in St Ives, Cornwall.</p>'),
  main: {
    type: 'main-collection-list',
    blocks: {
      'static-collection-card': {
        type: '_collection-card', static: true,
        settings: { placement: 'below_image', horizontal_alignment: 'flex-start', vertical_alignment: 'flex-end', collection_card_gap: 4 },
        blocks: {
          title: { type: 'collection-title', settings: { type_preset: 'h4', width: '100%' } },
          cta: text('<p>Shop now &rarr;</p>', { type_preset: 'h6' }),
        },
        block_order: ['title', 'cta'],
      },
    },
    settings: { layout_type: 'grid', columns: 3, mobile_columns: '1', columns_gap: 12, rows_gap: 32, max_collections: 16, section_width: 'page-width', gap: 24, 'padding-block-start': 48, 'padding-block-end': 80 },
  },
});
