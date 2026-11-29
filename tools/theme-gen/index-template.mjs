// Generates templates/index.json (homepage). Run: node tools/theme-gen/index-template.mjs
// Kept as code so the shared product-card / header patterns stay consistent.
import { writeTemplate, img, productCard, listHeader, text, button } from './lib.mjs';
import { reasonsSection } from './shared-sections.mjs';

const sections = {
  hero: {
    type: 'hero',
    blocks: {
      caption: text('<p>St Ives &middot; Cornwall</p>', { type_preset: 'h6', text_color: '#FFFFFF', alignment: 'center' }),
      // Horizon already renders a visually-hidden <h1>{{ shop.name }}</h1> on the homepage, so this is an h2 styled as h1
      heading: text('<h2>Made for the Cornish coast</h2>', { type_preset: 'h1', text_color: '#FFFFFF', alignment: 'center', wrap: 'balance' }),
      sub: text('<p>Cosy fleeces, hoodies and beach-ready footwear, designed in St Ives.</p>', { type_preset: 'paragraph', text_color: '#FFFFFF', alignment: 'center', max_width: 'narrow' }),
      ctas: {
        type: 'group',
        settings: { content_direction: 'row', vertical_on_mobile: false, horizontal_alignment: 'center', gap: 12, width: 'fit-content', width_mobile: 'fill', height: 'fit', 'padding-block-start': 12 },
        blocks: {
          shop_clothing: button('Shop clothing', 'shopify://collections/clothing', { style_class: 'button-custom', custom_button_background: '#FFFFFF', custom_button_text: '#0F2A3A' }),
          shop_footwear: button('Shop footwear', 'shopify://collections/footwear', { style_class: 'button-custom', custom_button_background: 'rgba(0,0,0,0)', custom_button_text: '#FFFFFF' }),
        },
        block_order: ['shop_clothing', 'shop_footwear'],
      },
    },
    block_order: ['caption', 'heading', 'sub', 'ctas'],
    settings: {
      media_type_1: 'image', image_1: img('st-ives-fleece-cream-1'),
      media_type_2: 'image', image_2: img('st-ives-fleece-black-1'),
      stack_media_on_mobile: false,
      custom_mobile_media: true, media_type_1_mobile: 'image', image_1_mobile: img('st-ives-fleece-cream-1'),
      content_direction: 'column',
      horizontal_alignment_flex_direction_column: 'center',
      vertical_alignment_flex_direction_column: 'flex-end',
      gap: 16,
      section_width: 'full-width',
      section_height: 'full-screen',
      toggle_overlay: true, overlay_color: '#0F2A3A99', overlay_style: 'gradient', gradient_direction: 'to top',
      'padding-block-start': 100, 'padding-block-end': 72,
    },
  },

  marquee: {
    type: 'marquee',
    blocks: Object.fromEntries(
      ['Designed in St Ives', 'Cosy coastal layers', 'Beach-ready footwear', 'Independent Cornish shop'].flatMap((t, i) => [
        [`m_text_${i}`, { type: 'text', settings: { text: `<p>${t}</p>`, type_preset: 'h6', width: 'fit-content' } }],
        [`m_icon_${i}`, { type: 'icon', settings: { icon: 'star', width: 12 } }],
      ]),
    ),
    settings: { movement_direction: 'normal', background_color: '{{ settings.color_palette.color2 }}', 'padding-block-start': 16, 'padding-block-end': 16, gap_between_elements: 32 },
  },

  categories: {
    type: 'collection-list',
    blocks: {
      header: {
        type: 'group',
        settings: { content_direction: 'row', vertical_on_mobile: false, horizontal_alignment: 'space-between', vertical_alignment: 'flex-end', align_baseline: true, gap: 12, width: 'fill', height: 'fit', 'padding-block-end': 8 },
        blocks: {
          title: text('<h2>Shop by category</h2>', { type_preset: 'h2', width: 'fit-content' }),
          all: button('Shop all', 'shopify://collections/all', { style_class: 'button-unstyled' }),
        },
        block_order: ['title', 'all'],
      },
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
    block_order: ['header'],
    settings: {
      collection_list: ['hoodies', 'sweatshirts-quarter-zips', 'fleeces', 'footwear', 'hats-accessories'],
      layout_type: 'bento', carousel_on_mobile: true, columns: 3, mobile_columns: '1', mobile_card_size: '60cqw',
      bento_gap: 8, columns_gap: 8, rows_gap: 8, max_collections: 5, icons_style: 'arrow',
      section_width: 'page-width', gap: 24, 'padding-block-start': 80, 'padding-block-end': 40,
    },
  },

  essentials: {
    type: 'product-list',
    blocks: {
      'static-header': listHeader('The essentials', 'Shop all clothing', 'Hoodies, sweatshirts and fleeces with St Ives on the chest.'),
      'static-product-card': productCard(),
    },
    settings: {
      collection: 'clothing', layout_type: 'carousel', carousel_on_mobile: true, max_products: 8, columns: 4,
      mobile_columns: '2', mobile_card_size: '60cqw', columns_gap: 12, rows_gap: 24, icons_style: 'arrow', icons_shape: 'none',
      section_width: 'page-width', gap: 28, 'padding-block-start': 40, 'padding-block-end': 80,
    },
  },

  story: {
    type: 'media-with-content',
    blocks: {
      media: { type: '_media-without-appearance', static: true, settings: { media_type: 'image', image: img('st-ives-hoodie-green-back'), image_position: 'cover' } },
      content: {
        type: '_content-without-appearance', static: true,
        settings: { horizontal_alignment_flex_direction_column: 'flex-start', vertical_alignment_flex_direction_column: 'center', gap: 20 },
        blocks: {
          caption: text('<p>Our story</p>', { type_preset: 'h6' }),
          heading: text('<h2>Born by the harbour in St Ives</h2>', { type_preset: 'h2', wrap: 'balance' }),
          body: text('<p>Sand Sea &amp; Surf is an independent shop in St Ives, Cornwall, selling clothing, footwear, beachwear and fancy dress. Our own-label hoodies, sweatshirts and fleeces are made for salty air, windy harbour walks and cool evenings by the sea.</p>', { type_preset: 'rte', max_width: 'narrow' }),
          cta: button('Discover our hoodies', 'shopify://collections/hoodies', { style_class: 'button-secondary' }),
        },
        block_order: ['caption', 'heading', 'body', 'cta'],
      },
    },
    settings: { media_position: 'left', media_width: 'medium', media_height: '80svh', section_width: 'full-width', extend_media: true, background_color: '{{ settings.color_palette.color2 }}' },
  },

  spotlight: {
    type: 'featured-product',
    blocks: {
      media: { type: '_media-without-appearance', static: true, settings: { media_type: 'image', image: img('st-ives-hoodie-sand-back'), image_position: 'cover' } },
      'featured-product': {
        type: '_featured-product', static: true,
        blocks: {
          'featured-product-title': { type: 'product-title', static: true, settings: { type_preset: 'h3', width: '100%' } },
          'featured-product-price': { type: '_featured-product-price', static: true, settings: { type_preset: 'paragraph' } },
          'featured-product-gallery': { type: '_featured-product-gallery', static: true, settings: { image_ratio: 'portrait' } },
          'featured-product-swatches': { type: 'swatches', static: true, settings: {} },
        },
      },
    },
    settings: { product: 'st-ives-hoodie', layout: 'media-right', background_color: '{{ settings.color_palette.background }}', 'padding-block-start': 80, 'padding-block-end': 80 },
  },

  footwear: {
    type: 'product-list',
    blocks: {
      'static-header': listHeader('Step onto the sand', 'Shop footwear', 'Woven sliders, faux fur buckles and platform hi-tops.'),
      'static-product-card': productCard(),
    },
    settings: {
      collection: 'footwear', layout_type: 'grid', carousel_on_mobile: true, max_products: 3, columns: 3,
      mobile_columns: '2', mobile_card_size: '60cqw', columns_gap: 12, rows_gap: 24, icons_style: 'arrow',
      section_width: 'page-width', gap: 28, 'padding-block-start': 0, 'padding-block-end': 96,
    },
  },

  reasons: reasonsSection(),
};

writeTemplate('templates/index.json', sections);
