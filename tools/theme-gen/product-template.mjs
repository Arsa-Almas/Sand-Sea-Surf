// Generates templates/product.json. Run: node tools/theme-gen/product-template.mjs
import { writeTemplate, text, productCard, listHeader } from './lib.mjs';
import { reasonsSection } from './shared-sections.mjs';

const trust = (icon, label) => ({
  type: 'group',
  settings: { content_direction: 'row', vertical_on_mobile: false, vertical_alignment: 'center', gap: 10, width: 'fill', width_mobile: 'fill', height: 'fit' },
  blocks: {
    icon: { type: 'icon', settings: { icon, width: 20 } },
    label: text(`<p>${label}</p>`, { type_preset: 'paragraph', width: 'fit-content' }),
  },
  block_order: ['icon', 'label'],
});

const accordionRow = (heading, html, icon = 'none') => ({
  type: '_accordion-row',
  settings: { heading, open_by_default: false, icon },
  blocks: { body: text(html, { type_preset: 'rte' }) },
  block_order: ['body'],
});

const sections = {
  main: {
    type: 'product-information',
    blocks: {
      'media-gallery': {
        type: '_product-media-gallery', static: true,
        settings: {
          media_presentation: 'grid', media_columns: 'two', image_gap: 4, large_first_image: true,
          icons_style: 'arrow', slideshow_controls_style: 'thumbnails', slideshow_mobile_controls_style: 'dots',
          thumbnail_position: 'bottom', thumbnail_width: 56, aspect_ratio: '1/1.25', constrain_to_viewport: false,
          media_fit: 'cover', media_radius: 0, extend_media: false, zoom: true, video_loop: false, hide_variants: false,
        },
      },
      'product-details': {
        type: '_product-details', static: true,
        settings: { width: 'fill', width_mobile: 'fill', height: 'fit', details_position: 'flex-start', gap: 24, sticky_details_desktop: true },
        blocks: {
          header: {
            type: 'group',
            settings: { content_direction: 'column', gap: 10, width: 'fill', width_mobile: 'fill', height: 'fit', 'padding-block-start': 12 },
            blocks: {
              vendor: text('<p>{{ closest.product.vendor }}</p>', { type_preset: 'h6' }),
              title: text('<h1>{{ closest.product.title }}</h1>', { type_preset: 'h3', wrap: 'balance' }),
              price: { type: 'price', settings: { show_sale_price_first: true, show_installments: true, show_tax_info: true, type_preset: 'h5', width: '100%' } },
            },
            block_order: ['vendor', 'title', 'price'],
          },
          divider: { type: '_divider', settings: { thickness: 1, divider_color: '{{ settings.color_palette.color2 }}', width_percent: 100 } },
          variants: { type: 'variant-picker', settings: { variant_style: 'buttons', show_swatches: false, variant_style_class: 'default', selected_variant_style_class: 'default' } },
          inventory: { type: 'product-inventory', settings: { inventory_threshold: 5, show_inventory_quantity: true } },
          buy: {
            type: 'buy-buttons',
            settings: { stacking: true, show_pickup_availability: false, gift_card_form: true },
            blocks: {
              quantity: { type: 'quantity', static: true, settings: { input_style: 'default' } },
              'add-to-cart': { type: 'add-to-cart', static: true, settings: { style_class: 'button' } },
              'accelerated-checkout': { type: 'accelerated-checkout', static: true, settings: {} },
            },
          },
          trust: {
            type: 'group',
            settings: { content_direction: 'column', gap: 10, width: 'fill', width_mobile: 'fill', height: 'fit', 'padding-block-start': 4 },
            blocks: {
              t1: trust('map_pin', 'Designed in St Ives, Cornwall'),
              t2: trust('lock', 'Secure checkout'),
            },
            block_order: ['t1', 't2'],
          },
          description: { type: 'product-description', settings: { text: '{{ closest.product.description }}', width: '100%', type_preset: 'rte' } },
          info: {
            type: 'accordion',
            settings: { icon: 'plus', dividers: true, divider_color: '{{ settings.color_palette.color2 }}', type_preset: 'h6' },
            blocks: {
              size: accordionRow('Size & fit', '<p>Clothing comes in sizes XS to XXL (see the size options above for this item). Footwear is in UK sizes. Not sure which size to choose? <a href="/pages/contact">Get in touch</a> and we will help.</p>', 'ruler'),
              delivery: accordionRow('Delivery & returns', '<p>Delivery options and costs are shown at checkout. For returns and exchanges, please see our <a href="/policies/refund-policy">returns policy</a>.</p>', 'truck'),
            },
            block_order: ['size', 'delivery'],
          },
        },
        block_order: ['header', 'divider', 'variants', 'inventory', 'buy', 'trust', 'description', 'info'],
      },
    },
    settings: {
      content_width: 'content-center-aligned', desktop_media_position: 'left', equal_columns: false, limit_details_width: true,
      gap: 48, enable_sticky_add_to_cart: true, background_color: '{{ settings.color_palette.background }}',
      'padding-block-start': 24, 'padding-block-end': 64,
    },
  },

  // Shopify's "related" recommendations are empty until it has indexed the catalogue / seen sales,
  // so use a dependable product list. Swap to a product-recommendations section once it returns results.
  more: {
    type: 'product-list',
    blocks: {
      'static-header': listHeader('More from Sand Sea & Surf', 'Shop all', 'Layers, footwear and accessories from St Ives.'),
      'static-product-card': productCard(),
    },
    settings: {
      collection: 'all', layout_type: 'carousel', carousel_on_mobile: true, max_products: 10, columns: 4,
      mobile_columns: '2', mobile_card_size: '60cqw', columns_gap: 12, rows_gap: 24, icons_style: 'arrow',
      section_width: 'page-width', gap: 24, 'padding-block-start': 48, 'padding-block-end': 80,
    },
  },

  reasons: reasonsSection(),
};

writeTemplate('templates/product.json', sections);
