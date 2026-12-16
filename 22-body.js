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

// Shapes are drawn once, in a 200 x 400 box. The body itself is the "skin" hotspot; the named
// regions sit on top of it and are invisible until hovered or chosen.
const BODY = '<circle cx="100" cy="40" r="27"/><rect x="91" y="64" width="18" height="22" rx="8"/>'
  + '<path d="M78 86 h44 a16 16 0 0 1 16 16 v72 a14 14 0 0 1 -14 14 h-48 a14 14 0 0 1 -14 -14 v-72 a16 16 0 0 1 16 -16 z"/>'
  + '<path d="M52 96 a10 10 0 0 1 20 0 v92 a10 10 0 0 1 -20 0 z"/>'
  + '<path d="M128 96 a10 10 0 0 1 20 0 v92 a10 10 0 0 1 -20 0 z"/>'
  + '<path d="M78 190 h20 v150 a10 10 0 0 1 -20 0 z"/>'
  + '<path d="M102 190 h20 v150 a10 10 0 0 1 -20 0 z"/>';

const ZONES = [
  ['head', '<circle cx="100" cy="40" r="27"/>'],
  ['eye', '<circle cx="112" cy="38" r="6"/>'],
  ['ear', '<ellipse cx="72" cy="44" rx="5" ry="10"/>'],
  ['nose', '<path d="M100 44 l-7 13 h14 z"/>'],
  ['throat', '<rect x="91" y="66" width="18" height="20" rx="6"/>'],
  ['chest', '<rect x="64" y="88" width="72" height="44" rx="14"/>'],
  ['heart', '<circle cx="100" cy="106" r="12"/>'],
  ['breast', '<ellipse cx="79" cy="118" rx="9" ry="7"/><ellipse cx="121" cy="118" rx="9" ry="7"/>'],
  ['upper_abdomen', '<rect x="64" y="134" width="72" height="28" rx="10"/>'],
  ['liver', '<path d="M104 134 h26 a8 8 0 0 1 8 8 v14 h-34 z"/>'],
  ['lower_abdomen', '<rect x="66" y="166" width="68" height="22" rx="9"/>'],
  ['urinary', '<path d="M88 172 q12 -8 24 0 q4 14 -12 24 q-16 -10 -12 -24 z"/>'],
  ['pelvis', '<rect x="68" y="186" width="64" height="18" rx="9"/>'],
  ['upper_limb', '<rect x="52" y="96" width="20" height="92" rx="10"/><rect x="128" y="96" width="20" height="92" rx="10"/>'],
  ['lower_limb', '<rect x="78" y="190" width="20" height="150" rx="10"/><rect x="102" y="190" width="20" height="150" rx="10"/>'],
  ['back', '<rect x="95" y="88" width="10" height="120" rx="5"/>']
];

export function initBodyView(host) {
  host.textContent = '';
  const meta = bodyMeta();

  host.append(el('div', { class: 'dose-warn', dir: 'rtl', text: meta.note || '' }));

  const head = el('div', { class: 'rg-head' },
    el('h2', { class: 'with-ico', dir: 'rtl' }, 'خريطة الجسم'),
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
    g.setAttribute('aria-label', (reg ? reg.ar + ' (' + reg.en + ')' : id) + ': ' + (reg ? reg.codes.length : 0) + ' codes');
    const tmp = document.createElementNS(svgNS, 'g');
    tmp.innerHTML = shapes;
    while (tmp.firstChild) g.append(tmp.firstChild);
    svg.append(g);
  };
  mkZone('skin', BODY, 'bm-body');
  for (const [id, shapes] of ZONES) mkZone(id, shapes, '');
  fig.append(svg);
  wrap.append(fig);

  const grid = el('div', { class: 'bm-grid', dir: 'rtl' });
  wrap.append(grid);
  host.append(wrap);

  const panel = el('div', { class: 'bm-panel', dir: 'rtl' });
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
        el('div', { class: 'bm-title', text: reg.ar }),
        el('div', { class: 'bm-sub', dir: 'ltr', text: reg.en })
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
      el('b', { text: reg.ar }),
      el('span', { text: String(reg.codes.length) })
    ));
  }

  host.append(el('div', { class: 'callout info tiny rg-note', dir: 'rtl' },
    el('div', { text: meta.mapping || '' }),
    el('div', { style: 'margin-top:6px', dir: 'ltr', text: meta.codesSource || '' }),
    el('div', { style: 'margin-top:6px', dir: 'rtl', text: 'هذه الشاشة عرض تشريحي سريع لمجموعة الأكواد، وليست جهة ترميز. الكود يُتحقق منه قبل استخدامه.' })
  ));
}
