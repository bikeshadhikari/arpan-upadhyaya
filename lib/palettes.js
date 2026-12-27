// Colour palettes. Each has a light and a dark version; the tokens live in
// public/assets/css/site.css under [data-palette=<id>]. `meta` is the browser bar colour.
export const PALETTES = {
  earth: { label: 'Earth & Copper (warm beige, espresso, copper)', meta: { light: '#F3EDE3', dark: '#15120F' } },
  indigo: { label: 'Indigo & Marigold (monsoon slate, Dhaka indigo, marigold)', meta: { light: '#ECEFF2', dark: '#0D1220' } },
};
export const PALETTE_OPTIONS = Object.entries(PALETTES).map(([id, p]) => [id, p.label]);
export const paletteId = (id) => (PALETTES[id] ? id : 'earth');

// Settings keys for the footer image of each palette and theme, e.g. footerArt_indigo_dark.
export const footerArtKey = (id, theme) => `footerArt_${id}_${theme}`;
