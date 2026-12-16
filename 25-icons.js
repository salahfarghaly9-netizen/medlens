// MedLens — one icon set, drawn for this app.
// Every glyph is a 24×24 stroke icon on the same grid, the same stroke width and the same
// round joins, so the menu, the home cards and the tab bar read as one family instead of a
// mix of emoji. Colour comes from currentColor.
const P = {
  home: '<path d="M3.6 10.6 12 3.6l8.4 7"/><path d="M5.6 9.6V19a1.6 1.6 0 0 0 1.6 1.6h2.9v-5.2h3.8v5.2h2.9A1.6 1.6 0 0 0 18.4 19V9.6"/>',
  doc: '<path d="M8 3.2h5.6L18.8 8v12.2a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4.2a1 1 0 0 1 1-1Z"/><path d="M13.4 3.4V8h4.8"/><path d="M9.4 12h6M9.4 15.4h4"/>',
  flask: '<path d="M9.4 3h5.2"/><path d="M10.4 3v5.1L6.2 17a2.2 2.2 0 0 0 2 3.2h7.6a2.2 2.2 0 0 0 2-3.2L13.6 8.1V3"/><path d="M7.9 14.6h8.2"/>',
  scan: '<path d="M4 8.4V6a2 2 0 0 1 2-2h2.4M15.6 4H18a2 2 0 0 1 2 2v2.4M20 15.6V18a2 2 0 0 1-2 2h-2.4M8.4 20H6a2 2 0 0 1-2-2v-2.4"/><path d="M7.6 12h2.2l1.5-3 2.1 6 1.4-3h1.6"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.2"/><path d="M15.4 15.4 20 20"/>',
  tag: '<path d="M11.4 3.6H19a1.4 1.4 0 0 1 1.4 1.4v7.6a2 2 0 0 1-.6 1.4l-6.4 6.4a2 2 0 0 1-2.8 0l-6-6a2 2 0 0 1 0-2.8l6.4-6.4a2 2 0 0 1 1.4-.6Z"/><circle cx="16.2" cy="7.8" r="1.3"/>',
  body: '<circle cx="12" cy="4.8" r="2.4"/><path d="M12 7.4v7.2"/><path d="M6.6 10.2 12 8.6l5.4 1.6"/><path d="M12 14.6 9.2 21M12 14.6 14.8 21"/>',
  syringe: '<path d="M15.6 4.4 19.6 8.4"/><path d="M17.2 6.8 9.4 14.6l-3 1 1-3 7.8-7.8Z"/><path d="M8.4 15.6 4.4 19.6"/><path d="M11.2 9.6l3.2 3.2"/>',
  chart: '<path d="M4.4 19.6h15.2"/><path d="M7.4 19.6v-6.2M12 19.6V7.4M16.6 19.6v-8.6"/>',
  pill: '<rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-45 12 12)"/><path d="M8.8 8.8l6.4 6.4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  install: '<path d="M12 3.6v10.2"/><path d="M8.2 10.4 12 14.2l3.8-3.8"/><path d="M4.8 16.4v2.2a1.6 1.6 0 0 0 1.6 1.6h11.2a1.6 1.6 0 0 0 1.6-1.6v-2.2"/>',
  info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.4"/><circle cx="12" cy="8" r=".9" fill="currentColor" stroke="none"/>',
  star: '<path d="m12 3.8 2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5 2.7 1-5.6-4-4 5.5-.8Z"/>',
  globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.2 2.4 3.4 5.4 3.4 8.4s-1.2 6-3.4 8.4c-2.2-2.4-3.4-5.4-3.4-8.4s1.2-6 3.4-8.4Z"/>',
  moon: '<path d="M20 13.4A8.2 8.2 0 0 1 10.6 4a8.4 8.4 0 1 0 9.4 9.4Z"/>',
  type: '<path d="M5 7V5.2h14V7"/><path d="M12 5.2v13.6"/><path d="M9 18.8h6"/>',
  trash: '<path d="M4.6 7h14.8"/><path d="M9.6 7V5.4a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1V7"/><path d="M6.6 7l.9 12a1.6 1.6 0 0 0 1.6 1.5h5.8a1.6 1.6 0 0 0 1.6-1.5L17.4 7"/>',
  key: '<circle cx="8.4" cy="12" r="3.6"/><path d="M12 12h8.4"/><path d="M17.4 12v3.2"/><path d="M20.4 12v2.2"/>',
};

export function icon(name, cls) {
  const body = P[name];
  if (!body) return '';
  return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
}

/* Fill every element that asked for an icon by name. */
export function fillIcons(root) {
  for (const node of (root || document).querySelectorAll('[data-icon]')) {
    const name = node.getAttribute('data-icon');
    if (!name || node.dataset.iconDone === '1') continue;
    node.innerHTML = icon(name);
    node.dataset.iconDone = '1';
  }
}
