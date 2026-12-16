// MedLens — body map.
// The ICD-10-CM code set is organised by chapter, not by anatomy. Putting a code on a body region
// is our own arrangement, and a code that belongs to more than one region appears in each of them.
// Every code in 22-body.json is copied from the app's ICD-10-CM data file; nothing is invented to
// fill a region.

let data = null, ready = null;

export function loadBody() {
  if (ready) return ready;
  ready = (async () => {
    data = await fetch('22-body.json').then(r => r.json());
    return (data.regions || []).length;
  })();
  return ready;
}

export const bodyMeta = () => (data && data.meta) || {};
export const bodyRegions = () => (data && data.regions) || [];
export const findRegion = id => bodyRegions().find(r => r.id === id) || null;

const el = (tag, attrs, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
};

// The figure is drawn once in a 260 x 520 box: tapered limbs, a torso with chest and abdominal
// contours, and a neck that fills into the shoulders. It is a schematic body, not a medical
// illustration.
const BODY = '<g fill="#e3edf2" stroke="#a9c3d2" stroke-width="2" stroke-linejoin="round">' + '<path d="M101,296 C93,330 91,364 92,396 C94,428 96,452 97,466 C92,476 91,490 93,502 C101,506 112,505 117,498 C117,488 116,470 117,452 C119,428 120,396 122,364 Z"/><path d="M159,296 C167,330 169,364 168,396 C166,428 164,452 163,466 C168,476 169,490 167,502 C159,506 148,505 143,498 C143,488 144,470 143,452 C141,428 140,396 138,364 Z"/>' + '<path d="M85,133 C72,146 66,178 61,214 C57,252 55,292 54,320 C53,336 51,348 52,357 C58,361 67,361 74,355 C76,345 76,333 77,319 C78,297 81,259 86,215 C92,177 98,147 101,130 Z"/><path d="M175,133 C188,146 194,178 199,214 C203,252 205,292 206,320 C207,336 209,348 208,357 C202,361 193,361 186,355 C184,345 184,333 183,319 C182,297 179,259 174,215 C168,177 162,147 159,130 Z"/>' + '<path d="M114,82 L114,112 C114,118 118,122 124,122 L136,122 C142,122 146,118 146,112 L146,82 Z" stroke="none"/>' + '<path d="M114,114 C100,118 90,124 85,133 C80,141 78,153 78,167 C78,190 84,212 89,234 C91,248 93,264 93,280 C93,294 95,308 100,315 C106,322 118,324 130,324 C142,324 154,322 160,315 C165,308 167,294 167,280 C167,264 169,248 171,234 C176,212 182,190 182,166 C182,153 180,141 175,133 C170,124 160,118 146,114 Z"/>' + '<path d="M130,14 C113,14 102,30 102,52 C102,70 110,86 121,93 C126,96 134,96 139,93 C150,86 158,70 158,52 C158,30 147,14 130,14 Z"/></g>' + '<g fill="none" stroke="#a9c3d2" stroke-width="1.5" stroke-linecap="round" opacity=".8">' + '<path d="M110 132 q20 8 40 0"/><path d="M104 150 q26 12 52 0"/><path d="M101 186 q13 9 28 5"/><path d="M159 186 q-13 9 -28 5"/><path d="M103 208 q12 8 26 4"/><path d="M157 208 q-12 8 -26 4"/><path d="M130 152 v82"/><path d="M100 268 q16 10 30 4"/><path d="M160 268 q-16 10 -30 4"/><path d="M96 372 q11 6 21 0"/><path d="M164 372 q-11 6 -21 0"/></g>' + '<circle cx="130" cy="242" r="2.4" fill="#a9c3d2"/>';

const ZONES = [
  ['head', '<ellipse cx="130" cy="54" rx="27" ry="37"/>'],
  ['eye', '<circle cx="140" cy="50" r="5"/>'],
  ['ear', '<ellipse cx="106" cy="56" rx="4.5" ry="9"/><ellipse cx="154" cy="56" rx="4.5" ry="9"/>'],
  ['nose', '<path d="M130 52 l-7 14 h14 z"/>'],
  ['throat', '<rect x="117" y="80" width="26" height="32" rx="9"/>'],
  ['chest', '<path d="M96 128 q34 -7 68 0 l-5 42 q-29 5 -58 0 z"/>'],
  ['heart', '<circle cx="121" cy="150" r="12"/>'],
  ['breast', '<ellipse cx="110" cy="160" rx="11" ry="9"/><ellipse cx="150" cy="160" rx="11" ry="9"/>'],
  ['upper_abdomen', '<rect x="97" y="176" width="66" height="36" rx="12"/>'],
  ['liver', '<path d="M96 176 h36 a8 8 0 0 1 8 8 v22 h-44 z"/>'],
  ['lower_abdomen', '<rect x="100" y="214" width="60" height="32" rx="12"/>'],
  ['urinary', '<path d="M114 218 q16 -9 32 0 q5 17 -16 30 q-21 -13 -16 -30 z"/>'],
  ['pelvis', '<rect x="99" y="248" width="62" height="28" rx="13"/>'],
  ['upper_limb', '<rect x="60" y="132" width="26" height="176" rx="13"/><rect x="174" y="132" width="26" height="176" rx="13"/>'],
  ['lower_limb', '<rect x="98" y="314" width="24" height="180" rx="12"/><rect x="138" y="314" width="24" height="180" rx="12"/>'],
  ['back', '<rect x="125" y="126" width="10" height="180" rx="5"/>']
];



export function initBodyView(host) {
  host.textContent = '';
  const meta = bodyMeta();

  host.append(el('div', { class: 'dose-warn', dir: 'ltr', text: meta.note_en || meta.note || '' }));

  const head = el('div', { class: 'rg-head' },
    el('h2', { class: 'with-ico', dir: 'ltr' }, 'Body map'),
    el('span', { class: 'hint', text: (meta.regionCount || 0) + ' regions · ' + (meta.codeCount || 0) + ' codes' })
  );
  host.append(head);

  const wrap = el('div', { class: 'bm-wrap' });

  const fig = el('div', { class: 'bm-figure' });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 260 520');
  svg.setAttribute('class', 'bm-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Body map');
  const mkZone = (id, shapes, extraClass) => {
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'bm-zone' + (extraClass ? ' ' + extraClass : ''));
    g.setAttribute('data-region', id);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    const reg = findRegion(id);
    g.setAttribute('aria-label', (reg ? reg.en : id) + ': ' + (reg ? reg.codes.length : 0) + ' codes');
    const tmp = document.createElementNS(svgNS, 'g');
    tmp.innerHTML = shapes;
    while (tmp.firstChild) g.append(tmp.firstChild);
    svg.append(g);
  };
  mkZone('skin', BODY, 'bm-body');
  for (const [id, shapes] of ZONES) mkZone(id, shapes, '');
  fig.append(svg);
  wrap.append(fig);

  const grid = el('div', { class: 'bm-grid', dir: 'ltr' });
  wrap.append(grid);
  host.append(wrap);

  const panel = el('div', { class: 'bm-panel', dir: 'ltr' });
  host.append(panel);

  let current = null;

  function open(id) {
    const reg = findRegion(id);
    if (!reg) return;
    current = id;
    for (const g of svg.querySelectorAll('.bm-zone')) g.classList.toggle('is-on', g.dataset.region === id);
    for (const b of grid.querySelectorAll('.bm-chip')) b.classList.toggle('is-on', b.dataset.region === id);
    panel.textContent = '';
    panel.append(el('div', { class: 'bm-panel-head' },
      el('div', {},
        el('div', { class: 'bm-title', text: reg.en })
      ),
      el('span', { class: 'bm-count', text: reg.codes.length + ' codes' })
    ));
    const list = el('div', { class: 'bm-codes' });
    for (const c of reg.codes) {
      list.append(el('div', { class: 'bm-code' },
        el('b', { dir: 'ltr', text: c.code }),
        el('span', { dir: 'ltr', text: c.desc })
      ));
    }
    panel.append(list);
    panel.append(el('div', { class: 'rg-src', dir: 'ltr', style: 'text-align:left', text: 'Codes: ICD-10-CM, CMS code set, as shipped in this app. Region mapping is ours, not CMS\'s.' }));
    if (window.matchMedia('(max-width: 720px)').matches) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  for (const g of svg.querySelectorAll('.bm-zone')) {
    g.addEventListener('click', () => open(g.dataset.region));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g.dataset.region); } });
  }
  for (const reg of bodyRegions()) {
    grid.append(el('button', { class: 'bm-chip', type: 'button', 'data-region': reg.id, onclick: () => open(reg.id) },
      el('b', { text: reg.en }),
      el('span', { text: String(reg.codes.length) })
    ));
  }

  host.append(el('div', { class: 'callout info tiny rg-note', dir: 'ltr' },
    el('div', { text: meta.mapping_en || '' }),
    el('div', { style: 'margin-top:6px', text: meta.figure_note_en || '' }),
    el('div', { style: 'margin-top:6px', text: meta.codesSource || '' }),
    el('div', { style: 'margin-top:6px', text: meta.disclaimer_en || '' })
  ));
}
