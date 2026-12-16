// MedLens — home screen.
// One place that lists every section the app has, one search box that looks in the drug
// guide, the ICD-10 codes and the test catalogue at the same time, the last few things
// opened, and pinned favourites. Nothing here invents a value: every line comes from the
// same data the individual sections use.
import { el, esc, toast } from './6-core.js';
import { loadDrugs, searchDrugs, drugCount, loadICD, searchICD, icdCount } from './10-search.js';
import { loadTests, searchTests, testCount, isLab } from './16-tests.js';
import { icon } from './25-icons.js';
import { lang } from './24-i18n.js';
import { loadBody, bodyMeta } from './22-body.js';

const RECENT_KEY = 'medlens:recent.v1';
const FAV_KEY = 'medlens:favs.v1';
const RECENT_MAX = 8;

function readJSON(k, fallback) {
  try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fallback : v; }
  catch (e) { return fallback; }
}
function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* ---------- recents ---------- */
export function listRecent() { return readJSON(RECENT_KEY, []); }
export function addRecent(item) {
  if (!item || !item.label) return;
  const list = listRecent().filter(x => !(x.type === item.type && x.key === item.key));
  list.unshift({ type: item.type, key: item.key, label: item.label, sub: item.sub || '', at: Date.now() });
  writeJSON(RECENT_KEY, list.slice(0, RECENT_MAX));
}

/* ---------- favourites ---------- */
export function listFavs() { return readJSON(FAV_KEY, []); }
export const isFav = (type, key) => listFavs().some(f => f.type === type && f.key === key);
export const favsOf = type => listFavs().filter(f => f.type === type);
export function toggleFav(item) {
  const list = listFavs();
  const i = list.findIndex(f => f.type === item.type && f.key === item.key);
  if (i >= 0) { list.splice(i, 1); writeJSON(FAV_KEY, list); return false; }
  list.unshift({ type: item.type, key: item.key, label: item.label, sub: item.sub || '', at: Date.now() });
  writeJSON(FAV_KEY, list.slice(0, 80));
  return true;
}

export function favStar(item) {
  const on = isFav(item.type, item.key);
  const b = el('button', {
    class: 'star' + (on ? ' on' : ''), type: 'button',
    title: on ? 'Unpin from favourites' : 'Pin to favourites',
    'aria-label': (on ? 'Unpin ' : 'Pin ') + item.label,
  }, on ? '★' : '☆');
  b.addEventListener('click', e => {
    e.stopPropagation();
    const now = toggleFav(item);
    b.textContent = now ? '★' : '☆';
    b.classList.toggle('on', now);
    toast(now ? 'Pinned to favourites' : 'Removed from favourites');
  });
  return b;
}

/* A pinned list, used at the top of a section when its search box is empty. */
export function favsCard(type, openIn, title) {
  const list = favsOf(type);
  if (!list.length) return null;
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: title }), el('span', { class: 'hint', text: list.length + (list.length === 1 ? ' pinned' : ' pinned') })));
  for (const f of list) card.append(favRow(f, openIn));
  return card;
}

function favRow(f, openIn) {
  const row = el('div', { class: 'row-item', style: 'cursor:pointer' });
  const main = el('div', { class: 'row-main', 'data-no-i18n': '1' });
  main.append(el('div', { class: 't', text: f.label }));
  if (f.sub) main.append(el('div', { class: 's', text: f.sub }));
  row.append(main);
  row.append(favStar(f));
  if (openIn) row.addEventListener('click', () => openIn(f.type, f.key));
  return row;
}

/* ---------- the section list ---------- */
export const SECTIONS = [
  {
    group: 'Read & search',
    items: [
      { go: 'read', ico: 'doc', title: 'Read a prescription', sub: 'Handwritten or printed — the app works out which' },
      { go: 'labs', ico: 'flask', title: 'Read a lab report', sub: 'Photograph the results page' },
      { go: 'img', ico: 'scan', title: 'Read an imaging report', sub: 'CT, MRI, ultrasound and X-ray reports' },
      { go: 'search', ico: 'search', title: 'Tests & imaging', sub: 'ICD-10-PCS names and LOINC lab tests' },
      { go: 'icd', ico: 'tag', title: 'ICD-10 codes', sub: 'Arabic, Egyptian Arabic, English or a code' },
      { go: 'body', ico: 'body', title: 'Body map', sub: 'Tap a region, see its ICD-10-CM codes' },
    ],
  },
  {
    group: 'Reference',
    items: [
      { go: 'doses', ico: 'syringe', title: 'Dose check', sub: 'Paediatric and renal, with the working shown' },
      { go: 'ranges', ico: 'chart', title: 'Lab reference ranges', sub: 'Unit, age band and source on every row' },
      { go: 'drugs', ico: 'pill', title: 'Egyptian drug guide', sub: '27,617 products, approximate prices' },
    ],
  },
  {
    group: 'App',
    items: [
      { go: 'settings', ico: 'gear', title: 'Settings', sub: 'Model, key, sources and licences' },
      { go: 'settings', focus: 'install', ico: 'install', title: 'Install the app', sub: 'Add it to your home screen' },
      { go: 'settings', focus: 'about-app', ico: 'info', title: 'About & privacy', sub: 'What is sent where, and what is kept' },
    ],
  },
];

const counts = { drug: 0, icd: 0, test: 0, body: 0, bodyRegions: 0 };
let started = false;

/* ---------- the home screen ---------- */
export function renderHome(host, ctx) {
  host.innerHTML = '';
  const q = el('input', { type: 'search', id: 'home-q', placeholder: 'A drug, a code like J18, or a test name', autocomplete: 'off' });
  const res = el('div', { id: 'home-res' });

  const search = el('div', { class: 'card hm-search' });
  search.append(el('div', { class: 'card-title' },
    el('h2', { style: 'font-size:16.5px', text: 'Search everything' }),
    el('span', { class: 'hint', id: 'home-hint', text: 'Drugs · ICD-10 · tests' })));
  const bar = el('div', { class: 'searchbar' });
  bar.append(el('span', { class: 'si', text: '🔍' }), q);
  search.append(bar);
  search.append(res);
  host.append(search);

  const favs = listFavs();
  if (favs.length) {
    const card = el('div', { class: 'card' });
    card.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'Favourites' }), el('span', { class: 'hint', text: favs.length + ' pinned' })));
    for (const f of favs.slice(0, 12)) card.append(favRow(f, ctx.openIn));
    host.append(card);
  }

  const recents = listRecent();
  if (recents.length) {
    const card = el('div', { class: 'card' });
    card.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'Recent' }), el('span', { class: 'hint', text: 'Last ' + recents.length })));
    for (const r of recents) {
      const row = el('div', { class: 'row-item', style: 'cursor:pointer' });
      const isSection = r.type === 'section';
      const sec = isSection ? SECTIONS.flatMap(g => g.items).find(s => s.go === r.key) : null;
      const main = el('div', isSection ? { class: 'row-main' } : { class: 'row-main', 'data-no-i18n': '1' });
      main.append(el('div', { class: 't', text: sec ? sec.title : r.label }));
      if (sec ? sec.sub : r.sub) main.append(el('div', { class: 's', text: sec ? sec.sub : r.sub }));
      row.append(main);
      row.append(el('span', { class: 'hm-badge ' + r.type, text: badgeOf(r.type) }));
      row.addEventListener('click', () => openRecent(r, ctx));
      card.append(row);
    }
    host.append(card);
  }

  for (const g of SECTIONS) {
    const card = el('div', { class: 'card' });
    card.append(el('div', { class: 'hm-group' }, el('h3', { text: g.group })));
    const grid = el('div', { class: 'hm-grid' });
    for (const s of g.items) {
      const b = el('button', { class: 'hm-card', type: 'button', 'data-go': s.go });
      b.append(el('span', { class: 'hm-ic', html: icon(s.ico) }));
      const txt = el('span', { style: 'min-width:0' });
      txt.append(el('div', { class: 'hm-t', text: s.title }));
      txt.append(el('div', { class: 'hm-s', text: s.sub }));
      b.append(txt);
      const n = countFor(s.go);
      if (n) b.append(el('span', { class: 'hm-n', text: n }));
      b.addEventListener('click', () => {
        addRecent({ type: 'section', key: s.go, label: s.title, sub: s.sub });
        ctx.go(s.go);
        if (s.focus) setTimeout(() => { const t = document.getElementById(s.focus); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 160);
      });
      grid.append(b);
    }
    card.append(grid);
    host.append(card);
  }

  const dev = el('div', { class: 'hm-dev', dir: 'ltr' });
  dev.append(el('div', {}, 'Developer: ', el('strong', { text: 'Salah Farghaly' }), ' · ', el('a', { href: 'https://www.linkedin.com/in/salah-farghaly-5a0a9b147', target: '_blank', rel: 'noopener', text: 'LinkedIn' })));
  dev.append(el('div', {}, 'MedLens™ · 2026 · All rights reserved'));
  host.append(dev);

  const paintCounts = () => {
    const hint = document.getElementById('home-hint');
    if (!hint) return;
    const ar = lang() === 'ar';
    const bits = [];
    if (counts.drug) bits.push(counts.drug.toLocaleString('en-US') + (ar ? ' دوا' : ' drugs'));
    if (counts.icd) bits.push(counts.icd.toLocaleString('en-US') + (ar ? ' كود' : ' codes'));
    if (counts.test) bits.push(counts.test.toLocaleString('en-US') + (ar ? ' تحليل' : ' tests'));
    hint.textContent = bits.length ? bits.join(' · ') : (ar ? 'أدوية · أكواد · تحاليل' : 'Drugs · ICD-10 · tests');
    /* the body card carries its own real figures, taken from 22-body.json */
    const bodyCard = host.querySelector('.hm-card[data-go="body"]');
    if (bodyCard && counts.body) {
      const sub = bodyCard.querySelector('.hm-s');
      if (sub) sub.textContent = counts.bodyRegions + ' regions · ' + counts.body + ' codes — tap a region';
    }
    for (const b of host.querySelectorAll('.hm-card')) {
      const s = SECTIONS.flatMap(x => x.items).find(x => x.go === b.dataset.go);
      const n = s ? countFor(s.go) : '';
      const badge = b.querySelector('.hm-n');
      if (n && !badge) b.append(el('span', { class: 'hm-n', text: n }));
      else if (n && badge) badge.textContent = n;
    }
  };

  const runSearch = () => {
    const query = q.value.trim();
    res.innerHTML = '';
    if (query.length < 2) return;
    const groups = [];
    if (counts.drug) groups.push(['drug', 'Drug guide', searchDrugs(query, 6)]);
    if (counts.icd) groups.push(['icd', 'ICD-10', searchICD(query, 6)]);
    if (counts.test) groups.push(['test', 'Tests & imaging', searchTests(query, 'All', 6)]);
    if (!groups.length) { res.append(el('div', { class: 'tiny', style: 'margin-top:10px', text: 'Loading the catalogue…' })); return; }
    let total = 0;
    for (const [type, title, rows] of groups) {
      if (!rows.length) continue;
      total += rows.length;
      res.append(el('div', { class: 'hm-sec' }, el('span', { text: title }), el('span', { class: 'hm-badge ' + type, text: rows.length })));
      for (const r of rows) res.append(resultRow(type, r, ctx));
    }
    if (!total) res.append(el('div', { class: 'empty', style: 'padding:16px 6px', text: 'Nothing matches “' + query + '”. Try part of a drug name, a code such as J18, or a test name.' }));
  };

  let t;
  q.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { ensureData(paintCounts, runSearch); runSearch(); }, 150);
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { ensureData(paintCounts, runSearch); runSearch(); } });

  ensureData(paintCounts, runSearch);
}

function countFor(go) {
  if (go === 'drugs') return counts.drug ? counts.drug.toLocaleString('en-US') : '';
  if (go === 'icd') return counts.icd ? counts.icd.toLocaleString('en-US') : '';
  if (go === 'body') return counts.body ? counts.body.toLocaleString('en-US') : '';
  if (go === 'search') return counts.test ? counts.test.toLocaleString('en-US') : '';
  return '';
}

function badgeOf(type) {
  return type === 'drug' ? 'Drug' : type === 'icd' ? 'ICD-10' : type === 'test' ? 'Test' : type === 'section' ? 'Section' : '';
}

/* Load the three catalogues once, in the background, so the menu paints first and the
   counts fill in when the data is ready. Each one repaints as it lands. */
function ensureData(paintCounts, runSearch) {
  if (started) { paintCounts(); return; }
  started = true;
  const done = () => { try { paintCounts(); runSearch(); } catch (e) {} };
  loadICD().then(n => { counts.icd = n; done(); }).catch(() => {});
  loadTests().then(n => { counts.test = n; done(); }).catch(() => {});
  loadDrugs().then(n => { counts.drug = n; done(); }).catch(() => {});
  loadBody().then(() => { const m = bodyMeta(); counts.body = m.codeCount || 0; counts.bodyRegions = m.regionCount || 0; done(); }).catch(() => {});
}

function resultRow(type, r, ctx) {
  const wrap = el('div', { class: 'hm-hit' });
  const row = el('div', { class: 'row-item', style: 'cursor:pointer' });
  const main = el('div', { class: 'row-main', 'data-no-i18n': '1' });
  if (type === 'icd') {
    main.append(el('div', { class: 't', text: r.ar || r.title }));
    main.append(el('div', { class: 's', text: r.ar ? r.code + ' · ' + r.title : r.code }));
  } else if (type === 'drug') {
    main.append(el('div', { class: 't en', text: r.en }));
    const sub = [r.ar, r.ing].filter(Boolean).join(' · ');
    if (sub) main.append(el('div', { class: 's', text: sub }));
  } else {
    main.append(el('div', { class: 't en', text: r.en }));
    const bits = [r.mod, r.body].filter(Boolean).join(' · ');
    if (bits) main.append(el('div', { class: 's', text: bits }));
  }
  row.append(el('span', { class: 'hm-badge ' + type, text: badgeOf(type) }));
  row.append(main);
  row.append(favStar(itemOf(type, r)));
  const detail = el('div', { class: 'hm-detail', hidden: 'hidden' });
  row.addEventListener('click', () => {
    const open = detail.hidden;
    detail.hidden = !open;
    if (open) {
      if (!detail.dataset.built) { buildDetail(detail, type, r, ctx); detail.dataset.built = '1'; }
      addRecent(itemOf(type, r));
    }
  });
  wrap.append(row, detail);
  return wrap;
}

function itemOf(type, r) {
  if (type === 'drug') return { type, key: r.en, label: r.en, sub: r.ar || r.ing || '' };
  if (type === 'icd') return { type, key: r.code, label: r.code, sub: r.ar || r.title || '' };
  return { type, key: r.code || r.en, label: r.en, sub: [r.mod, r.body].filter(Boolean).join(' · ') };
}

function buildDetail(host, type, r, ctx) {
  if (type === 'drug') {
    const kv = (k, v) => { if (v) host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: k }), el('span', { class: 'v', text: v }))); };
    kv('Arabic name', r.ar);
    kv('Active ingredient', r.ing);
    kv('Company', r.mf);
    kv('Class', r.cls);
    kv('Barcode', r.barcode);
    kv('Price', r.price != null ? '≈ EGP ' + r.price + ' (dataset price, check the pack)' : 'not in the dataset');
    const b = el('button', { class: 'btn btn-ghost', type: 'button', style: 'margin-top:8px', text: 'Open in the drug guide' });
    b.addEventListener('click', () => ctx.openIn('drug', r.en));
    host.append(b);
  } else if (type === 'icd') {
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Code' }), el('span', { class: 'v', text: r.code })));
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'English' }), el('span', { class: 'v', text: r.title })));
    if (r.ar) host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Arabic' }), el('span', { class: 'v', text: r.ar })));
    const b = el('button', { class: 'btn btn-ghost', type: 'button', style: 'margin-top:8px', text: 'Open in ICD-10' });
    b.addEventListener('click', () => ctx.openIn('icd', r.code));
    host.append(b);
  } else {
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Code' }), el('span', { class: 'v', text: r.code })));
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Name' }), el('span', { class: 'v', text: r.en })));
    if (r.ar) host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Arabic' }), el('span', { class: 'v', text: r.ar })));
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Modality' }), el('span', { class: 'v', text: [r.mod, r.body].filter(Boolean).join(' · ') })));
    host.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Source' }), el('span', { class: 'v', text: isLab(r) ? 'LOINC' : 'ICD-10-PCS' })));
    const b = el('button', { class: 'btn btn-ghost', type: 'button', style: 'margin-top:8px', text: 'Open in tests' });
    b.addEventListener('click', () => ctx.openIn('test', r.en));
    host.append(b);
  }
}

function openRecent(r, ctx) {
  if (r.type === 'section') return ctx.go(r.key);
  return ctx.openIn(r.type, r.type === 'icd' ? r.key : r.label);
}
