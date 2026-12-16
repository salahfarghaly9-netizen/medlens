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
const BM_SKIN = 'M243,0 L272,2 L298,12 L314,20 L322,33 L329,38 L324,46 L329,70 L328,87 L344,117 L332,125 L334,145 L330,150 L328,166 L318,171 L297,173 L289,188 L349,219 L393,232 L405,243 L415,260 L427,312 L426,347 L436,404 L438,456 L448,500 L452,599 L458,641 L460,648 L484,680 L500,725 L498,729 L490,728 L471,702 L457,767 L448,769 L440,775 L435,768 L428,769 L425,762 L417,757 L404,701 L404,684 L414,635 L379,529 L376,505 L378,465 L369,401 L365,445 L359,474 L354,555 L369,626 L368,675 L374,733 L373,787 L367,834 L351,895 L348,932 L340,959 L340,1085 L319,1157 L311,1200 L313,1232 L322,1248 L344,1268 L350,1283 L344,1292 L338,1292 L333,1298 L304,1297 L298,1301 L281,1300 L268,1290 L266,1265 L261,1256 L264,1211 L271,1190 L271,1159 L261,1067 L261,1040 L272,961 L272,933 L257,825 L250,724 L242,827 L227,934 L228,964 L238,1037 L238,1072 L232,1108 L228,1186 L235,1210 L239,1255 L233,1268 L233,1287 L216,1301 L201,1301 L196,1297 L169,1299 L161,1292 L154,1291 L150,1284 L154,1270 L176,1250 L189,1225 L184,1173 L165,1110 L158,1076 L160,967 L151,928 L148,892 L133,837 L126,783 L126,718 L132,667 L130,629 L136,591 L146,554 L141,476 L134,440 L131,402 L121,473 L121,527 L85,636 L95,680 L96,699 L83,756 L75,761 L71,769 L65,768 L60,775 L54,773 L52,769 L45,769 L41,763 L34,719 L28,703 L10,728 L0,727 L6,703 L17,679 L42,645 L48,595 L51,507 L62,454 L64,401 L73,353 L73,309 L81,271 L89,251 L105,233 L136,225 L166,207 L186,201 L202,186 L209,169 L212,146 L206,142 L201,144 L195,135 L186,130 L182,120 L179,117 L175,118 L177,104 L173,100 L173,94 L176,88 L176,69 L187,37 L196,24 L221,7 L242,1 Z';
const BODY = '<image class="bm-photo" x="0" y="0" width="501" height="1302" preserveAspectRatio="xMidYMid meet" href="body-figure.png"/>'
  + '<path class="bm-skin" d="' + BM_SKIN + '"/>';

const ZONES = [
  ['head', '<ellipse cx="262" cy="95" rx="90" ry="92"/>'],
  ['eye', '<circle cx="312" cy="86" r="17"/>'],
  ['ear', '<ellipse cx="230" cy="96" rx="15" ry="22"/>'],
  ['nose', '<path d="M322 96 L346 118 L318 124 Z"/>'],
  ['throat', '<rect x="246" y="180" width="78" height="66" rx="26"/>'],
  ['chest', '<rect x="116" y="236" width="292" height="152" rx="60"/>'],
  ['heart', '<circle cx="330" cy="302" r="32"/>'],
  ['breast', '<ellipse cx="185" cy="342" rx="34" ry="28"/><ellipse cx="325" cy="342" rx="34" ry="28"/>'],
  ['upper_abdomen', '<rect x="146" y="380" width="230" height="96" rx="40"/>'],
  ['liver', '<rect x="146" y="380" width="134" height="88" rx="30"/>'],
  ['lower_abdomen', '<rect x="156" y="476" width="210" height="124" rx="48"/>'],
  ['urinary', '<rect x="190" y="486" width="140" height="140" rx="50"/>'],
  ['pelvis', '<rect x="148" y="598" width="230" height="130" rx="52"/>'],
  ['upper_limb', '<rect x="20" y="250" width="140" height="560" rx="60"/><rect x="342" y="250" width="140" height="560" rx="60"/>'],
  ['lower_limb', '<rect x="110" y="745" width="150" height="545" rx="70"/><rect x="242" y="745" width="150" height="545" rx="70"/>'],
  ['back', '<rect x="232" y="250" width="48" height="450" rx="24"/>']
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
  svg.setAttribute('viewBox', '0 0 501 1302');
  svg.setAttribute('class', 'bm-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Body map');
  const defs = document.createElementNS(svgNS, 'defs');
  const cp = document.createElementNS(svgNS, 'clipPath');
  cp.setAttribute('id', 'bm-clip');
  const cpp = document.createElementNS(svgNS, 'path');
  cpp.setAttribute('d', BM_SKIN);
  cp.append(cpp);
  defs.append(cp);
  svg.append(defs);

  const mkZone = (id, shapes, extraClass) => {
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'bm-zone' + (extraClass ? ' ' + extraClass : ''));
    g.setAttribute('data-region', id);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    if (extraClass !== 'bm-body') g.setAttribute('clip-path', 'url(#bm-clip)');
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
  fig.append(el('div', { class: 'bm-credit', dir: 'ltr', text: 'Body illustration: Servier Medical Art (smart.servier.com), CC BY 4.0' }));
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
