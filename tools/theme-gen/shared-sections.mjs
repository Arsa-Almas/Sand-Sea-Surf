// Sections reused across several templates.
import { text } from './lib.mjs';

export const REASONS = [
  ['map_pin', 'Designed in St Ives', 'Own-label clothing from our shop in Cornwall.'],
  ['shirt', 'Sizes XS to XXL', 'Relaxed, roomy fits for every body.'],
  ['lock', 'Secure checkout', 'Pay safely with trusted payment providers.'],
  ['chat_bubble', 'Real people, real help', 'Questions about sizing? Just get in touch.'],
];

/** Navy strip of four icon + title + text "reasons to shop". */
export function reasonsSection(items = REASONS) {
  return {
    type: 'section',
    blocks: Object.fromEntries(items.map(([icon, title, body], i) => [`reason_${i}`, {
      type: 'group',
      settings: { content_direction: 'column', horizontal_alignment_flex_direction_column: 'center', gap: 10, width: 'fill', width_mobile: 'fill', height: 'fit' },
      blocks: {
        icon: { type: 'icon', settings: { icon, width: 28 } },
        title: text(`<p>${title}</p>`, { type_preset: 'h6', alignment: 'center' }),
        body: text(`<p>${body}</p>`, { type_preset: 'paragraph', alignment: 'center', max_width: 'narrow' }),
      },
      block_order: ['icon', 'title', 'body'],
    }])),
    settings: {
      content_direction: 'row', vertical_on_mobile: true, horizontal_alignment: 'space-between', vertical_alignment: 'flex-start',
      gap: 32, section_width: 'page-width', background_color: '{{ settings.color_palette.foreground }}',
      'padding-block-start': 64, 'padding-block-end': 64,
    },
  };
}

/** Collection/search banner: centred title + description on sand. */
export function pageBanner(titleLiquid, descLiquid) {
  return {
    type: 'section',
    blocks: {
      caption: text('<p>Sand Sea &amp; Surf &middot; St Ives</p>', { type_preset: 'h6', alignment: 'center' }),
      title: text(`<h1>${titleLiquid}</h1>`, { type_preset: 'h1', alignment: 'center', wrap: 'balance' }),
      ...(descLiquid ? { desc: text(descLiquid, { type_preset: 'rte', alignment: 'center', max_width: 'narrow' }) } : {}),
    },
    settings: {
      content_direction: 'column', horizontal_alignment_flex_direction_column: 'center', vertical_alignment_flex_direction_column: 'center',
      gap: 16, section_width: 'page-width', background_color: '{{ settings.color_palette.color2 }}',
      'padding-block-start': 64, 'padding-block-end': 56,
    },
  };
}
