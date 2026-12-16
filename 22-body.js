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
const BODY = '<g fill="#e3edf2" stroke="#a9c3d2" stroke-width="2" stroke-linejoin="round">' + '<path d="M86,116 C74,130 68,172 64,216 C60,258 58,300 58,326 C53,334 53,351 61,355 C70,359 77,351 77,339 C79,324 79,298 81,262 C85,214 91,166 97,126 Z"/><path d="M174,116 C186,130 192,172 196,216 C200,258 202,300 202,326 C207,334 207,351 199,355 C190,359 183,351 183,339 C181,324 181,298 179,262 C175,214 169,166 163,126 Z"/>'
  + '<path d="M94,300 C90,340 88,382 90,420 C91,448 92,466 94,478 C88,486 88,498 97,500 C108,502 117,496 117,486 C117,470 117,448 119,420 C121,382 122,340 124,300 Z"/><path d="M166,300 C170,340 172,382 170,420 C169,448 168,466 166,478 C172,486 172,498 163,500 C152,502 143,496 143,486 C143,470 143,448 141,420 C139,382 138,340 136,300 Z"/>'
  + '<path d="M130,104 C112,104 96,108 86,114 C78,119 74,130 73,144 C72,170 78,196 84,222 C88,240 90,258 90,272 C90,286 92,296 96,302 C100,308 106,310 110,306 C114,302 118,298 122,296 L138,296 C142,298 146,302 150,306 C154,310 160,308 164,302 C168,296 170,286 170,272 C170,258 172,240 176,222 C182,196 188,170 187,144 C186,130 182,119 174,114 C164,108 148,104 130,104 Z"/>'
  + '<path d="M130,16 C114,16 103,31 103,52 C103,69 110,84 120,91 C125,94 135,94 140,91 C150,84 157,69 157,52 C157,31 146,16 130,16 Z"/></g>'
  + '<path d="M117,82 L117,104 C117,112 121,117 128,117 L132,117 C139,117 143,112 143,104 L143,82 Z" fill="#e3edf2" stroke="none"/>'
  + '<g fill="none" stroke="#a9c3d2" stroke-width="1.5" stroke-linecap="round" opacity=".85">'
  + '<path d="M104 124 q26 -8 52 0"/><path d="M98 140 q12 8 24 4"/><path d="M162 140 q-12 8 -24 4"/><path d="M96 158 q13 9 26 5"/><path d="M164 158 q-13 9 -26 5"/><path d="M98 178 q12 8 24 5"/><path d="M162 178 q-12 8 -24 5"/><path d="M102 198 q10 7 20 4"/><path d="M158 198 q-10 7 -20 4"/><path d="M130 142 v78"/><path d="M96 252 q16 10 30 4"/><path d="M164 252 q-16 10 -30 4"/><path d="M106 350 q12 6 22 0"/></g>'
  + '<circle cx="130" cy="238" r="2.6" fill="#a9c3d2"/>';

const ZONES = [
  ['head', '<circle cx="130" cy="52" r="35"/>'],
  ['eye', '<circle cx="138" cy="50" r="6"/>'],
  ['ear', '<ellipse cx="100" cy="56" rx="6" ry="11"/>'],
  ['nose', '<path d="M130 54 l-8 15 h16 z"/>'],
  ['throat', '<rect x="115" y="78" width="30" height="34" rx="10"/>'],
  ['chest', '<rect x="86" y="118" width="88" height="54" rx="18"/>'],
  ['heart', '<circle cx="122" cy="148" r="13"/>'],
  ['breast', '<ellipse cx="108" cy="158" rx="12" ry="9"/><ellipse cx="152" cy="158" rx="12" ry="9"/>'],
  ['upper_abdomen', '<rect x="88" y="174" width="84" height="40" rx="14"/>'],
  ['liver', '<path d="M92 174 h38 a8 8 0 0 1 8 8 v22 h-46 z"/>'],
  ['lower_abdomen', '<rect x="92" y="216" width="76" height="32" rx="12"/>'],
  ['urinary', '<path d="M112 220 q18 -10 36 0 q6 18 -18 32 q-24 -14 -18 -32 z"/>'],
  ['pelvis', '<rect x="90" y="250" width="80" height="30" rx="14"/>'],
  ['upper_limb', '<rect x="55" y="130" width="28" height="180" rx="14"/><rect x="177" y="130" width="28" height="180" rx="14"/>'],
  ['lower_limb', '<rect x="96" y="312" width="30" height="180" rx="15"/><rect x="134" y="312" width="30" height="180" rx="15"/>'],
  ['back', '<rect x="125" y="118" width="10" height="180" rx="5"/>']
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
  svg.setAttribute('viewBox', '0 0 200 400');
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
