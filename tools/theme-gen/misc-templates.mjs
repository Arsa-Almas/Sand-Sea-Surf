// Generates cart.json and 404.json (keeps Horizon's main sections, restyles the product strips).
// Run: node tools/theme-gen/misc-templates.mjs
import fs from 'node:fs';
import path from 'node:path';
import { writeTemplate, productCard, listHeader, text, img, ROOT } from './lib.mjs';
import { reasonsSection } from './shared-sections.mjs';

const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));

const strip = (title, link, subtitle, collection = 'clothing') => ({
  type: 'product-list',
  blocks: { 'static-header': listHeader(title, link, subtitle), 'static-product-card': productCard() },
  settings: {
    collection, layout_type: 'carousel', carousel_on_mobile: true, max_products: 8, columns: 4, mobile_columns: '2',
    mobile_card_size: '60cqw', columns_gap: 12, rows_gap: 24, icons_style: 'arrow', section_width: 'page-width', gap: 24,
    'padding-block-start': 48, 'padding-block-end': 80,
  },
});

const cart = read('templates/cart.json');
writeTemplate('templates/cart.json', {
  'cart-section': cart.sections['cart-section'],
  product_list: strip('Complete your coastal look', 'Shop all', 'Cosy layers to pair with your picks.'),
  reasons: reasonsSection(),
});

// Password page: what the public sees until launch.
writeTemplate('templates/password.json', {
  main: {
    type: 'password',
    blocks: {
      card: {
        type: 'group',
        settings: {
          content_direction: 'column', horizontal_alignment_flex_direction_column: 'center', vertical_alignment_flex_direction_column: 'center',
          gap: 16, width: 'custom', custom_width: 50, width_mobile: 'fill', height: 'fit', background_color: '#0F2A3AD9',
          'padding-block-start': 56, 'padding-block-end': 56, 'padding-inline-start': 40, 'padding-inline-end': 40,
        },
        blocks: {
          logo: { type: 'logo', settings: { font: 'heading', unit: 'pixel', pixel_height: 32, text_color: '#FFFFFF' } },
          caption: text('<p>St Ives &middot; Cornwall</p>', { type_preset: 'h6', alignment: 'center', text_color: '#FFFFFF' }),
          heading: text('<h1>Opening soon</h1>', { type_preset: 'h2', alignment: 'center', text_color: '#FFFFFF' }),
          body: text('<p>Our online shop is almost ready. Leave your email and we will let you know the moment we open.</p>', { type_preset: 'paragraph', alignment: 'center', max_width: 'narrow', text_color: '#FFFFFF' }),
          signup: {
            type: 'email-signup',
            settings: { width: 'fill', border_style: 'underline', input_style: 'default', border_width: 1, border_radius: 0, input_type_preset: 'paragraph', style_class: 'button-unstyled', display_type: 'arrow', label: 'Notify me', integrated_button: true, button_type_preset: 'paragraph' },
          },
        },
        block_order: ['logo', 'caption', 'heading', 'body', 'signup'],
      },
    },
    settings: {
      content_direction: 'column', horizontal_alignment_flex_direction_column: 'center', vertical_alignment_flex_direction_column: 'center',
      gap: 12, section_width: 'full-width', background_media: 'image', background_image: img('st-ives-fleece-cream-1'),
      background_image_position: 'cover', background_color: '{{ settings.color_palette.foreground }}',
      'padding-block-start': 100, 'padding-block-end': 100,
    },
  },
}, { layout: 'password' });

const notFound = read('templates/404.json');
writeTemplate('templates/404.json', {
  main: notFound.sections.main,
  product_list: strip('Popular right now', 'Shop all clothing', 'This page has drifted out to sea. Try one of these instead.'),
});
