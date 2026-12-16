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

// The figure is drawn once in a 220 x 470 box: limbs as outlined tubes, the torso and head as
// filled paths, and light contour lines. It is a schematic body, not a medical illustration.
const LIMBS = '<path d="M74 108 C63 120 57 146 55 176 C53 204 54 230 57 250"/>'
  + '<path d="M146 108 C157 120 163 146 165 176 C167 204 166 230 163 250"/>'
  + '<path d="M94 248 C92 286 92 326 94 364 C95 394 96 414 97 428"/>'
  + '<path d="M126 248 C128 286 128 326 126 364 C125 394 124 414 123 428"/>';

const BODY = '<g fill="none" stroke-linecap="round" stroke="#b6ccd8" stroke-width="25">'
  + '<path d="M74 108 C63 120 57 146 55 176 C53 204 54 230 57 250"/>'
  + '<path d="M146 108 C157 120 163 146 165 176 C167 204 166 230 163 250"/>'
  + '<path d="M94 248 C92 286 92 326 94 364 C95 394 96 414 97 428"/>'
  + '<path d="M126 248 C128 286 128 326 126 364 C125 394 124 414 123 428"/></g>'
  + '<g fill="none" stroke-linecap="round" stroke="#e3edf2" stroke-width="22.6">'
  + '<path d="M74 108 C63 120 57 146 55 176 C53 204 54 230 57 250"/>'
  + '<path d="M146 108 C157 120 163 146 165 176 C167 204 166 230 163 250"/>'
  + '<path d="M94 248 C92 286 92 326 94 364 C95 394 96 414 97 428"/>'
  + '<path d="M126 248 C128 286 128 326 126 364 C125 394 124 414 123 428"/></g>'
  + '<g fill="#e3edf2" stroke="#b6ccd8" stroke-width="1.6" stroke-linejoin="round">'
  + '<path d="M110 92 C98 92 86 96 78 101 C69 106 66 117 65 131 C64 153 68 175 72 195 C75 209 76 222 76 234 C76 242 78 248 82 252 C86 256 92 258 96 258 C100 258 104 254 108 250 L112 250 C116 254 120 258 124 258 C128 258 134 256 138 252 C142 248 144 242 144 234 C144 222 145 209 148 195 C152 175 156 153 155 131 C154 117 151 106 142 101 C134 96 122 92 110 92 Z"/>'
  + '<rect x="101" y="68" width="18" height="28" rx="9"/>'
  + '<path d="M110 14 C96 14 85 27 85 45 C85 61 92 73 102 79 C106 81 114 81 118 79 C128 73 135 61 135 45 C135 27 124 14 110 14 Z"/>'
  + '<ellipse cx="84" cy="48" rx="4" ry="8"/><ellipse cx="136" cy="48" rx="4" ry="8"/>'
  + '<ellipse cx="57" cy="260" rx="9" ry="11"/><ellipse cx="163" cy="260" rx="9" ry="11"/>'
  + '<ellipse cx="92" cy="438" rx="13" ry="8"/><ellipse cx="128" cy="438" rx="13" ry="8"/></g>'
  + '<g fill="none" stroke="#b6ccd8" stroke-width="1.2" stroke-linecap="round" opacity=".9">'
  + '<path d="M92 112 q18 -6 36 0"/><path d="M86 126 q10 6 18 3"/><path d="M134 126 q-10 6 -18 3"/>'
  + '<path d="M84 142 q12 8 24 4"/><path d="M136 142 q-12 8 -24 4"/><path d="M86 158 q11 8 22 4"/>'
  + '<path d="M134 158 q-11 8 -22 4"/><path d="M88 176 q10 7 20 3"/><path d="M132 176 q-10 7 -20 3"/>'
  + '<path d="M110 128 v54"/><path d="M82 232 q12 8 26 4"/><path d="M138 232 q-12 8 -26 4"/>'
  + '<ellipse cx="92" cy="352" rx="6" ry="5"/><ellipse cx="128" cy="352" rx="6" ry="5"/>'
  + '<path d="M88 414 q7 5 13 0"/><path d="M119 414 q7 5 13 0"/>'
  + '<path d="M59 188 q7 5 0 9"/><path d="M161 188 q-7 5 0 9"/></g>'
  + '<circle cx="110" cy="218" r="2.3" fill="#b6ccd8"/>';

const ZONES = [
  ['head', '<circle cx="110" cy="46" r="31"/>'],
  ['eye', '<circle cx="118" cy="44" r="5.5"/>'],
  ['ear', '<ellipse cx="84" cy="48" rx="6" ry="10"/>'],
  ['nose', '<path d="M110 48 l-7 13 h14 z"/>'],
  ['throat', '<rect x="100" y="66" width="20" height="30" rx="8"/>'],
  ['chest', '<rect x="76" y="100" width="68" height="46" rx="16"/>'],
  ['heart', '<circle cx="104" cy="126" r="12"/>'],
  ['breast', '<ellipse cx="93" cy="134" rx="11" ry="8"/><ellipse cx="127" cy="134" rx="11" ry="8"/>'],
  ['upper_abdomen', '<rect x="78" y="146" width="64" height="34" rx="12"/>'],
  ['liver', '<path d="M80 146 h32 a6 6 0 0 1 6 6 v18 h-38 z"/>'],
  ['lower_abdomen', '<rect x="80" y="182" width="60" height="28" rx="11"/>'],
  ['urinary', '<path d="M96 186 q14 -8 28 0 q5 16 -14 28 q-19 -12 -14 -28 z"/>'],
  ['pelvis', '<rect x="78" y="212" width="64" height="26" rx="12"/>'],
  ['upper_limb', '<rect x="49" y="112" width="24" height="140" rx="12"/><rect x="147" y="112" width="24" height="140" rx="12"/>'],
  ['lower_limb', '<rect x="81" y="252" width="26" height="178" rx="13"/><rect x="113" y="252" width="26" height="178" rx="13"/>'],
  ['back', '<rect x="106" y="100" width="9" height="150" rx="4.5"/>']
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
