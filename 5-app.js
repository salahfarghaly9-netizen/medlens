// MedLens — app shell
import { $, $$, el, esc, toast, store, copyText, fileToImage, fmtDate } from './6-core.js';
import { key, model, testKey, listModels, vision, routeName, DEFAULT_MODEL } from './7-gemini.js';
import { PROMPTS } from './8-prompts.js';
import { loadICD, loadDrugs, searchICD, searchDrugs, icdCount, drugCount, drugMeta, drugGroups, groupDrugs } from './10-search.js';
import { renderRx, renderLabs, renderImg } from './9-render.js';
import { ingredientsOf, lookupIngredient, dailymedUrl, fmtLabelDate, LABEL_SOURCE } from './15-label.js';
import { loadTests, searchTests, testMeta, testCount, TEST_FILTERS, countBySource } from './16-tests.js';
import { canScan, scanBarcode } from './19-barcode.js';
import { loadDoses, doseMeta, doseRows, findDose, calculate } from './20-dose.js';
import { initRangesView, loadRanges } from './21-ranges.js';
import { initBodyView, loadBody } from './22-body.js';
import { renderHome, addRecent, favStar, favsCard } from './23-home.js';
import { initPrefs, setLang, lang, setTheme, currentTheme, setSize, currentSize, translateDom } from './24-i18n.js';
import { icon, fillIcons } from './25-icons.js';
import { visualLines, wordsFromOcr } from './17-labs.js';

const OCR = {
  rx:   { title: 'Document', icon: '📄', hint: 'Prescription, lab report or imaging report — the app works out which', render: renderRx, placeholder: 'e.g. Augmentin 1g — one tablet every 12 hours' },
  labs: { title: 'Labs', icon: '🧪', hint: 'Photograph the full results page', render: renderLabs, placeholder: '' },
  img:  { title: 'Imaging', icon: '🩻', hint: 'Photograph the printed report', render: renderImg, placeholder: '' },
};
const state = { rx: {}, labs: {}, img: {} };
/* الموبايل: «من المعرض» هي الأساس. اللصق بيظهر بس لو المتصفح بيسمح بيه */
const TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const ICONS = {
  rx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  labs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5l4 9a3 3 0 0 1-2.7 4.3H7.7A3 3 0 0 1 5 17l4-9V3Z"/><path d="M6.5 15h11"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h2l1.5-3 2 6L14 12h3"/></svg>',
  icd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  drugs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/></svg>',
  tests: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M4 17h10"/><circle cx="19" cy="17" r="2.2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.1-1.6a1 1 0 0 1 .8-.4h5.8a1 1 0 0 1 .8.4L16.8 6h1.7A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5Z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
};


/* ---------- tabs ---------- */
/* Three tabs now: Read, Search, Drugs. Read owns all document reading; Search owns the test
   catalogue and ICD-10 behind a segmented switch; Drugs is unchanged. */
const TAB_VIEW = { home: 'home', read: 'rx', search: 'tests', drugs: 'drugs', doses: 'doses', ranges: 'ranges' };
const SEARCH_PANES = ['tests', 'icd', 'body'];

function showView(id) {
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + id));
  const sw = $('#search-switch');
  if (sw) sw.hidden = SEARCH_PANES.indexOf(id) === -1;
  $$('.seg-btn').forEach(b => b.classList.toggle('is-active', b.dataset.pane === id));
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (id === 'icd') initIcd();
  if (id === 'drugs') initDrugs();
  if (id === 'tests') initTests();
  if (id === 'doses') initDoses();
  if (id === 'ranges') initRanges();
  if (id === 'body') initBody();
  if (id === 'settings') renderSettings();
  if (id === 'home') { renderHome($('#view-home'), HOME_CTX); fillIcons($('#view-home')); }
}

function setView(name) {
  const target = TAB_VIEW[name] || name;
  showView(target);
  const activeTab = name === 'body' ? 'search' : name;
  $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.view === activeTab));
  if (OCR[name]) store.set('last_ocr', name);
}

$$('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
$$('.seg-btn').forEach(b => b.addEventListener('click', () => showView(b.dataset.pane)));

/* ---------- menu ---------- */
const menuPanel = $('#menu-panel');
function openMenu(open) {
  if (!menuPanel) return;
  menuPanel.hidden = !open;
  $('#btn-menu')?.setAttribute('aria-expanded', open ? 'true' : 'false');
  document.body.classList.toggle('menu-open', !!open);
}
$('#btn-menu')?.addEventListener('click', () => openMenu(menuPanel.hidden));
$('#menu-close')?.addEventListener('click', () => openMenu(false));
menuPanel?.addEventListener('click', e => { if (e.target === menuPanel) openMenu(false); });
$$('.menu-item').forEach(b => b.addEventListener('click', () => {
  const go = b.dataset.go;
  const focus = b.dataset.focus;
  openMenu(false);
  if (go) setView(go);
  if (focus) setTimeout(() => { const t = document.getElementById(focus); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 120);
}));
document.addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });

/* ---------- saved reads: the same photo is never sent twice ---------- */
const READ_CACHE_KEY = 'medlens.reads.v1';
const READ_CACHE_MAX = 30;

function readCacheAll() {
  try { const v = store.get(READ_CACHE_KEY, {}); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function readCacheGet(hash) {
  const all = readCacheAll();
  return all[hash] || null;
}
function readCachePut(hash, json, raw) {
  const all = readCacheAll();
  all[hash] = { json, raw: String(raw || '').slice(0, 4000), at: Date.now() };
  const keys = Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
  for (const k of keys.slice(READ_CACHE_MAX)) delete all[k];
  try { store.set(READ_CACHE_KEY, all); } catch (e) { /* full: keep the newest few */ }
}
async function imageHash(b64) {
  try {
    const bin = atob(String(b64 || ''));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const d = await crypto.subtle.digest('SHA-256', u8);
    return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  } catch (e) { return ''; }
}

/* ---------- what did the model just read? ---------- */
function detectKind(j) {
  if (!j) return 'rx';
  if (Array.isArray(j.items) && j.items.length) return 'rx';
  if (Array.isArray(j.results) && j.results.length) return 'labs';
  if (j.findings || j.impression) return 'img';
  const t = String(j.doc_type || '').toLowerCase();
  if (t.indexOf('lab') === 0) return 'labs';
  if (t.indexOf('imag') === 0 || t.indexOf('radio') === 0) return 'img';
  if (t.indexOf('presc') === 0) return 'rx';
  return 'rx';
}

function detectKindFromText(txt) {
  const s = String(txt || '').toLowerCase();
  const lab = /\b(haemoglobin|hemoglobin|creatinine|platelet|wbc|rbc|hba1c|urea|sodium|potassium|reference range|ref\.? range|mg\/dl|mmol\/l|g\/dl|iu\/l|u\/l|cells\/)/.test(s);
  const img = /\b(impression|findings|radiograph|x-ray|ultrasound|ct scan|mri|chest|opacity|consolidation|effusion|mediastinum)/.test(s);
  if (lab && !img) return 'labs';
  if (img && !lab) return 'img';
  if (lab && img) return /\b(impression|findings)\b/.test(s) ? 'img' : 'labs';
  return 'rx';
}

const KIND_LABEL = { rx: 'Prescription', labs: 'Lab report', img: 'Imaging report', text: 'Text only' };

/* The fast model answers in about a minute; the slow one takes two. So the fast one goes first
   and the slow one is only asked when the first answer is thin. */
const SECOND_PASS_MODEL = 'gemini-4-hydrogen';

function thinRead(kind, j) {
  if (!j) return true;
  if (kind === 'rx') {
    const items = Array.isArray(j.items) ? j.items : [];
    if (!items.length) return true;
    return items.some(it => !String(it.written_name || '').trim() || /unclear|partial/i.test(String(it.confidence || '')));
  }
  if (kind === 'labs') {
    const rows = Array.isArray(j.results) ? j.results : [];
    if (rows.length < 2) return true;
    return rows.some(r => !String(r.value || '').trim());
  }
  return !String(j.findings || j.impression || '').trim();
}

function readScore(kind, j) {
  if (!j) return 0;
  if (kind === 'rx') return (Array.isArray(j.items) ? j.items : []).filter(it => String(it.written_name || '').trim()).length;
  if (kind === 'labs') return (Array.isArray(j.results) ? j.results : []).filter(r => String(r.value || '').trim()).length;
  return String(j.findings || '').length + String(j.impression || '').length;
}

/* ---------- OCR views ---------- */
function buildOcr(kind) {
  const host = $('#view-' + kind);
  const cfg = OCR[kind];
  host.innerHTML = '';

  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' },
    el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS[kind]}</span> ${esc(cfg.title)}` }),
    el('span', { class: 'hint', text: cfg.hint })));

  const noKey = el('div', { class: 'callout info', id: 'nokey-' + kind, html: 'Reads run on the app server — nothing to set up. Pick an image or take a photo.' });
  if (!key.get()) card.append(noKey);
  noKey.querySelector('[data-go]')?.addEventListener('click', e => { e.preventDefault(); setView('settings'); });

  const up = el('div', { class: 'uploader', id: 'up-' + kind },
    el('div', { class: 'big', html: ICONS.cam }),
    el('strong', { text: 'Take or choose an image' }),
    el('span', { text: 'JPG or PNG — the read goes to the app server and comes back here. "Local read — printed text" runs on your device and nothing leaves it. ' + (TOUCH ? 'Pick straight from your gallery.' : 'Choose a file from your computer.') }));

  const camInput = el('input', { type: 'file', accept: 'image/*', capture: 'environment' });
  const galInput = el('input', { type: 'file', accept: 'image/*' });
  const btnCam = el('button', { class: 'btn ' + (TOUCH ? 'btn-ghost' : 'btn-primary'), type: 'button' }, 'Open camera');
  const btnGal = el('button', { class: 'btn ' + (TOUCH ? 'btn-primary' : 'btn-ghost'), type: 'button' }, 'From gallery');
  camInput.addEventListener('change', () => pick(kind, camInput.files?.[0]));
  galInput.addEventListener('change', () => pick(kind, galInput.files?.[0]));
  btnCam.addEventListener('click', () => camInput.click());
  btnGal.addEventListener('click', () => galInput.click());
  up.append(camInput, galInput);
  const btnOrder = TOUCH ? [btnGal, btnCam] : [btnCam, btnGal];
  card.append(up, el('div', { class: 'btn-row' }, ...btnOrder));
  card.append(el('div', { class: 'tiny', style: 'margin-top:8px;text-align:center', text: 'Trial version: a limited number of server reads per day, so a read may not go through when the limit is reached. The on-device read has no limit.' }));
  host.append(card);

  const out = el('div', { id: 'out-' + kind });
  host.append(out);

  const prev = store.get('last_' + kind);
  if (prev?.data) { state[kind].data = prev.data; cfg.render(out, prev.data); }
}

async function pick(kind, file, opts = {}) {
  if (!file) return;
  const host = $('#view-' + kind);
  const out = $('#out-' + kind);
  out.innerHTML = '';
  let img;
  try {
    out.append(el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'Preparing the image…'));
    img = await fileToImage(file);
  } catch (e) { out.innerHTML = ''; out.append(el('div', { class: 'callout bad', text: e.message })); return; }
  state[kind].image = img;
  out.innerHTML = '';

  const pv = el('div', { class: 'card tight' });
  const box = el('div', { class: 'preview' });
  box.append(el('img', { src: img.dataUrl, alt: 'Preview' }));
  const x = el('button', { class: 'x', type: 'button', 'aria-label': 'Remove', text: '✕' });
  x.addEventListener('click', () => { state[kind].image = null; pick(kind, null); out.innerHTML = ''; });
  box.append(x);
  pv.append(box);
  const go = el('button', { class: 'btn btn-primary btn-block', type: 'button', style: 'margin-top:12px' }, kind === 'rx' ? 'Read the document' : 'Read ' + OCR[kind].title);
  go.addEventListener('click', () => run(kind, go));
  pv.append(go);
  const local = el('button', { class: 'btn btn-ghost btn-block', type: 'button', style: 'margin-top:8px' }, 'Local read — printed text');
  local.addEventListener('click', () => runLocal(kind, local));
  pv.append(local);
  pv.append(el('div', { class: 'tiny', style: 'margin-top:6px;text-align:center', text: 'Runs on this device for printed text only — no network, nothing leaves the device.' }));
  out.append(pv);
  /* الصورة جت من برّه (لصق أو سحب أو مشاركة): نبدأ القراية على طول */
  if (opts.auto) {
    setTimeout(() => {
      go.click();
    }, 80);
  }
}

/* صورة الموبايل بتبقى ضخمة بلا فايدة: بنصغّرها لـ1600px وJPEG 0.85 قبل الرفع */
const UPLOAD_MAX_SIDE = 1600;
const UPLOAD_QUALITY = 0.85;
const kbOf = b64 => Math.round((String(b64 || '').length * 3 / 4) / 1024);

function shrinkForUpload(img) {
  return new Promise(resolve => {
    const fallback = () => resolve({ imageBase64: img.base64, mimeType: img.mimeType, note: kbOf(img.base64) + ' KB' });
    if (!img || !img.dataUrl) return fallback();
    const im = new Image();
    im.onload = () => {
      const w = im.naturalWidth || 0, h = im.naturalHeight || 0;
      if (!w || !h) return fallback();
      const scale = Math.min(1, UPLOAD_MAX_SIDE / Math.max(w, h));
      if (scale >= 1) return fallback();
      const cw = Math.round(w * scale), ch = Math.round(h * scale);
      try {
        const c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(im, 0, 0, cw, ch);
        const b64 = c.toDataURL('image/jpeg', UPLOAD_QUALITY).replace(/^data:[^,]+,/, '');
        resolve({ imageBase64: b64, mimeType: 'image/jpeg', note: cw + '\u00d7' + ch + ' JPEG \u00b7 ' + kbOf(b64) + ' KB (from ' + w + '\u00d7' + h + ')' });
      } catch (e) { fallback(); }
    };
    im.onerror = () => fallback();
    im.src = img.dataUrl;
  });
}

async function run(kind, btn) {
  const out = $('#out-' + kind);
  const img = state[kind].image;
  if (!img) return;
  btn.disabled = true;
  /* عدّاد وقت حقيقي: القراية بالخط بالإيد ممكن توصل دقيقة، فالزرار مايبقاش شكله واقف */
  const secEl = el('span', { style: 'margin-inline-start:8px;font-variant-numeric:tabular-nums;opacity:.85' }, '0s');
  const loader = el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'Reading the image…', secEl);
  let secs = 0;
  const tick = setInterval(() => {
    secs += 1;
    secEl.textContent = secs + 's' + (secs >= 20 ? ' — handwriting takes longer, hang on' : '');
  }, 1000);
  out.querySelector('.preview')?.append(loader);
  try {
    const payload = await shrinkForUpload(img);
    const hash = await imageHash(payload.imageBase64);
    const saved = hash ? readCacheGet(hash) : null;
    let res;
    const prompt = kind === 'rx' ? PROMPTS.auto : PROMPTS[kind];
    let rescued = false;
    if (saved && saved.json) {
      res = { json: saved.json, raw: saved.raw || '', route: 'cache', sent: payload };
    } else {
      res = await vision({ imageBase64: payload.imageBase64, mimeType: payload.mimeType, prompt });
      const got0 = kind === 'rx' ? detectKind(res.json) : kind;
      if (thinRead(got0, res.json)) {
        /* the fast answer was thin: ask the slow model once, and keep it only if it is better */
        try {
          secEl.textContent = 'second pass…';
          const slow = await vision({ imageBase64: payload.imageBase64, mimeType: payload.mimeType, prompt, modelId: SECOND_PASS_MODEL });
          const got1 = kind === 'rx' ? detectKind(slow.json) : kind;
          if (readScore(got1, slow.json) > readScore(got0, res.json)) {
            res = slow;
            rescued = true;
          }
        } catch (e) { /* the first answer stands */ }
      }
      if (hash && res && res.json) readCachePut(hash, res.json, res.raw);
    }
    res.sent = payload;
    clearInterval(tick);
    loader.remove();
    state[kind].data = res.json;
    store.set('last_' + kind, { data: res.json, at: Date.now() });
    const known = ['items', 'results', 'findings', 'impression', 'raw_text'].some(k => k in res.json);
    const got = kind === 'rx' ? detectKind(res.json) : kind;
    state[got] = state[got] || {};
    state[got].data = res.json;
    if (!known) {
      out.append(el('div', { class: 'callout warn', text: 'The reply came back in an unexpected shape — raw read:' }));
      out.append(el('pre', { class: 'raw', style: 'white-space:pre-wrap;font-size:12.5px;background:#f8fafc;padding:10px;border-radius:10px', text: res.raw }));
    } else {
      OCR[got].render(out, res.json);
      const chip = 'Read as ' + KIND_LABEL[got]
        + (rescued ? ' · second pass with Gemini 4 Hydrogen' : '')
        + (res.route === 'cache' ? ' · saved on this device, not sent again' : '');
      out.insertBefore(el('div', { class: 'detect-chip' }, el('span', { class: 'dot' }), chip), out.firstChild);
    }
    addRouteDetails(out, res);
    toast('Read complete');
  } catch (e) {
    clearInterval(tick);
    loader.remove();
    const viaServer = e.route === 'worker';
    /* السيرفر ماردش في الوقت: بنقرا على الجهاز على طول بدل ما نعرض خطأ ونخلي المستخدم يضغط تاني */
    if (viaServer) {
      btn.disabled = false;
      /* التنبيه بيتحط بعد ما القراية على الجهاز تخلص، لأنها بتفضّي المخرجات وتمسحه */
      const quota = e && (e.status === 429 || /quota|limit|exceed/i.test(String(e.message || '')));
      const why = quota
        ? 'The free server reads for today are used up, so this was read on the device instead.'
        : (e && e.offline)
          ? 'You are offline, so this was read on the device instead.'
          : 'The app server did not answer in time, so this was read on the device instead.';
      const tail = kind === 'rx'
        ? ' Handwriting reads poorly this way, so check every line against the prescription.'
        : ' Check the numbers against the original report.';
      const note = el('div', { class: 'callout warn', style: 'margin:0 0 10px', text: why + tail });
      runLocal(kind, btn).catch(() => {}).finally(() => { if (!out.contains(note)) out.prepend(note); });
      return;
    }
    const hint = viaServer
      ? 'Try again in a moment, or use "Local read — printed text".'
      : 'Try again; if it keeps failing, open Settings.';
    const title = viaServer ? 'Could not read the image from the app server.' : 'Could not read the image.';
    const failCard = el('div', { class: 'callout bad', html: '<b>' + title + '</b><br>' + hint });
    addTechDetails(failCard, e);
    out.append(failCard);
    out.append(el('div', { class: 'btn-row' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => run(kind, btn) }, 'Try again')));
  } finally { clearInterval(tick); btn.disabled = false; }
}


/* ---------- no-key path: Tesseract.js, printed text only ---------- */
/* محرك القراية وملفاته بقوا جوه التطبيق — مفيش اعتماد على CDN خارجي */
const TESS_URL = new URL('1-tess.js', location.href).href;
const TESS_WORKER = new URL('2-tess-worker.js', location.href).href;
const TESS_CORE = new URL('3-tess-core.wasm.js', location.href).href;
const TESS_LANG_PATH = new URL('.', location.href).href;
const TESS_LANGS = '4-ara+5-eng';
const TESS_TIMEOUT = 120000;
const OCR_MAX_SIDE = 3600;   /* نكبّر الصورة قبل القراية — الأرقام الصغيرة بتتقري أحسن بكتير */
let tessWorker = null;

const RANGE_RE = /(<|>|up to|حتى)?\s*(\d+(?:[.,]\d+)?)\s*(?:[-–—]|to|إلى)\s*(\d+(?:[.,]\d+)?)/i;
const UNIT_RE = /^(%|mg\/dl|g\/dl|g\/l|mg\/l|mmol\/l|umol\/l|µmol\/l|miu\/l|miu\/ml|iu\/l|u\/l|ng\/ml|pg\/ml|meq\/l|mmol\/mol|fl|pg|x10\^?\d+\/?[a-z]*|10\^?\d+\/?[a-z]*|cells?\/[a-z]+|mm\/hr|c\/mm3|mm3|sec|seconds|ratio|index)$/i;

function digitsOf(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }

/* المدى لازم يتقرا كرقمين بالترتيب. مفيش قلب ومفيش تصليح: لو مش رقمين بترتيبهم بيتشال. */
function parseRange(s) {
  const m = String(s || '').match(/(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lo = parseFloat(m[1]), hi = parseFloat(m[2]);
  if (!isFinite(lo) || !isFinite(hi) || lo > hi) return null;
  return { lo, hi, text: m[1] + '-' + m[2] };
}

/* بناخد قراية الخلية لو أرقامها هي هي أرقام القراية الأولى (يعني بتصلّح الفاصلة العشرية بس) */
function cleanValue(first, cell) {
  const f = String(first || '').trim();
  const c = String(cell || '').replace(/[^\d.,]/g, '');
  const fClean = /^\d+(?:[.,]\d+)?$/.test(f);
  const norm = t => String(t).replace(',', '.');
  const dots = t => (String(t).match(/\./g) || []).length;
  if (!c) return fClean ? norm(f) : f;
  if (digitsOf(c) === digitsOf(f)) {
    /* نفس الأرقام: بناخد اللي فيه الفاصلة العشرية، لأن ضياعها هو الغلط الشائع */
    if (dots(norm(c)) > dots(norm(f))) return norm(c);
    return fClean ? norm(f) : norm(c);
  }
  return fClean ? norm(f) : norm(c);
}

function fixUnit(u) {
  return String(u || '').replace(/^x10\s*[\^"'7]\s*(\d+)/i, 'x10^$1');
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('The image would not load'));
    im.src = src;
  });
}

async function upscaleForOcr(img) {
  const im = img.el || await loadImage(img.dataUrl);   /* بنقرا من بكسلات الأصل مش من نسخة JPEG */
  const long = Math.max(im.width, im.height) || 1;
  /* ×٢ بالظبط هو اللي بيطلع الأرقام صح — أي نسبة تانية بتلخبط الفاصلة العشرية */
  const scale = long * 2 > OCR_MAX_SIDE ? Math.max(1, OCR_MAX_SIDE / long) : 2;
  const c = document.createElement('canvas');
  c.width = Math.round(im.width * scale);
  c.height = Math.round(im.height * scale);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(im, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL('image/png');
  return { dataUrl, el: await loadImage(dataUrl) };
}

/* قراية تانية لخلية واحدة، على الأرقام والنقطة والشرطة بس */
async function ocrCell(worker, imgEl, box, scale) {
  const W = Math.max(4, box.x1 - box.x0), H = Math.max(4, box.y1 - box.y0);
  const c = document.createElement('canvas');
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(imgEl, box.x0, box.y0, W, H, 0, 0, c.width, c.height);
  await worker.setParameters({ tessedit_char_whitelist: '0123456789.-', tessedit_pageseg_mode: '7' });
  try {
    const r = await worker.recognize(c.toDataURL('image/png'));
    return String((r && r.data && r.data.text) || '').replace(/\s+/g, '').trim();
  } finally {
    await worker.setParameters({ tessedit_char_whitelist: '', tessedit_pageseg_mode: '3' });
  }
}

function parseLabText(text) {
  const rows = [];
  const META = /patient|name\s*[:.]|date\s*[:.]|\d{1,2}\/\d{1,2}\/\d{2,4}|age\s*[:.]|\bsex\b|doctor|dr\.|report|page\s*\d|laborator|lab\s*name|reference|result|unit/i;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (line.length < 5 || META.test(line)) continue;
    const m = line.match(/-?\d+(?:[.,]\d+)?/);
    if (!m) continue;
    const name = line.slice(0, m.index).replace(/[.:\-–—_]+$/, '').trim();
    if (name.length < 2 || !/[a-z\u0600-\u06FF]/i.test(name)) continue;
    let value = m[0];
    let rest = line.slice(m.index + m[0].length);
    const tail = rest.match(/^\s*[.,](\d+)/);
    if (tail) { value = value + '.' + tail[1]; rest = rest.slice(tail[0].length); }
    rest = rest.trim();
    let unit = '';
    const um = rest.match(/^([a-zµ%][a-z0-9µ%^*/.\/]{0,14})/i);
    if (um) { unit = um[1].replace(/[.\s]+$/, ''); rest = rest.slice(um[0].length).trim(); }
    const rm = rest.match(/(\d+(?:[.,]\d+)?)\s*(?:[-–—]|to)\s*(\d+(?:[.,]\d+)?)/i);
    const ref = rm ? rm[0] : '';
    if (!unit && !rm) continue;
    rows.push({ test: name, value, unit, ref_range: ref, flag: 'unknown', panel: '' });
  }
  return { document_type: 'lab_report', lab_name: '', patient: {}, date: '', results: rows, notes: '', raw_text: text };
}

/* قراية تانية للأرقام: كل خلية (النتيجة والمدى) بتتقري لوحدها مكبّرة، على الأرقام بس */
async function refineLabNumbers(worker, imgEl, data, parsed, onStep) {
  const rows = parsed.results || [];
  const lines = [];
  for (const blk of (data.blocks || []))
    for (const para of (blk.paragraphs || []))
      for (const ln of (para.lines || []))
        lines.push({ text: ln.text.replace(/\s+/g, ' ').trim(), bbox: ln.bbox, words: (ln.words || []).map(w => ({ t: w.text, b: w.bbox })) });
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, '');
  const used = new Set();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const key = norm(row.test).slice(0, 6);
    if (!key) continue;
    const li = lines.findIndex((l, idx) => !used.has(idx) && /\d/.test(l.text) && norm(l.text).startsWith(key));
    if (li < 0) continue;
    used.add(li);
    const ln = lines[li];
    const nums = ln.words.filter(w => /\d/.test(w.t));
    if (!nums.length) continue;
    if (onStep) onStep(i, rows.length);
    const vw = nums[0];
    const cellVal = await ocrCell(worker, imgEl, { x0: vw.b.x0 - 6, y0: ln.bbox.y0 - 4, x1: vw.b.x1 + 6, y1: ln.bbox.y1 + 4 }, 4);
    row.value = cleanValue(row.value, cellVal);
    const rest = nums.slice(1).filter(w => !/[a-z\u0600-\u06FF%µ]/i.test(w.t));
    let cellRange = '';
    if (rest.length) {
      cellRange = await ocrCell(worker, imgEl, {
        x0: Math.min(...rest.map(w => w.b.x0)) - 6,
        y0: ln.bbox.y0 - 4,
        x1: Math.max(...rest.map(w => w.b.x1)) + 6,
        y1: ln.bbox.y1 + 4,
      }, 4);
    }
    /* بناخد قراية الخلية بس لو القراية الأولى مش سليمة، أو لو الخلية فيها فاصلة عشرية أكتر
       (ده بالظبط اللي بيحصل لما النقطة العشرية بتضيع في القراية الأولى) */
    const first = parseRange(row.ref_range);
    const cell = parseRange(cellRange);
    const dots = t => (String(t).match(/\./g) || []).length;
    let best = first;
    if (cell && (!first || dots(cell.text) > dots(first.text))) best = cell;
    row.ref_range = best ? best.text : '';
  }
  return parsed;
}

/* أي تفاصيل تقنية بالإنجليزي بتتحفظ ورا سطر «تفاصيل» مقفول، والكارت بيفضل عربي */
function techDetailsBlock(rows) {
  const box = el('details', { style: 'margin-top:10px;font-size:12px;opacity:.85' },
    el('summary', { style: 'cursor:pointer;font-weight:600', text: 'Details' }));
  rows.filter(Boolean).forEach(r => box.append(r));
  return box;
}

/* سطر «تفاصيل» على نتيجة ناجحة: بيقول القراية راحت على أنهي مسار وبأي موديل */
function addRouteDetails(host, res) {
  host.append(techDetailsBlock([
    el('div', { style: 'margin-top:6px' }, 'Route: ' + routeName(res.route)),
    el('div', { dir: 'ltr', style: 'margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;text-align:left;opacity:.9' }, [res.model || '', res.sent && res.sent.note ? 'upload: ' + res.sent.note : ''].filter(Boolean).join(' \u00b7 ')),
  ]));
}

function addTechDetails(card, e) {
  const why = String((e && (e.detail || e.message)) || e || '').trim();
  if (!why) return;
  const route = e && e.route ? el('div', { style: 'margin-top:6px' }, 'Route: ' + routeName(e.route)) : null;
  card.append(techDetailsBlock([
    route,
    el('div', {
      dir: 'ltr',
      style: 'margin-top:6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;text-align:left;word-break:break-word;opacity:.9',
      text: [e && e.model ? e.model : '', why].filter(Boolean).join(' · '),
    }),
  ]));
}

function withTimeout(p, ms, msg) {
  return Promise.race([p, new Promise((_, rej) => { setTimeout(() => rej(new Error(msg)), ms); })]);
}

async function loadTessModule() {
  const mod = await import(TESS_URL);
  const T = (mod && mod.createWorker) ? mod : (mod.default || {});
  if (!T || !T.createWorker) throw new Error('The reader engine file is missing');
  return T;
}

async function runLocal(kind, btn) {
  const out = $('#out-' + kind);
  const img = state[kind].image;
  if (!img) return;
  btn.disabled = true;
  const loader = el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'Preparing the reader…');
  out.querySelector('.preview')?.append(loader);
  try {
    if (!tessWorker) {
      loader.lastChild.textContent = 'Preparing the reader…';
      const T = await withTimeout(loadTessModule(), TESS_TIMEOUT, 'The reader engine would not load');
      tessWorker = await withTimeout(T.createWorker(TESS_LANGS, 1, {
        workerPath: TESS_WORKER,
        corePath: TESS_CORE,
        langPath: TESS_LANG_PATH,
        gzip: true,
        logger: m => {
          if (m.status === 'recognizing text') loader.lastChild.textContent = 'Reading… ' + Math.round((m.progress || 0) * 100) + '%';
          else if (m.status) loader.lastChild.textContent = 'Preparing… ' + m.status;
        },
      }), TESS_TIMEOUT, 'The reader is taking longer than usual');
    }
    loader.lastChild.textContent = 'Upscaling the image and reading…';
    const up = await upscaleForOcr(img);
    const res = await tessWorker.recognize(up.dataUrl);
    const text = ((res && res.data && res.data.text) || '').trim();
    if (!text) {
      loader.remove();
      out.append(el('div', { class: 'callout warn', text: 'No clear text in the image. Try a sharper photo — for handwriting use the server read.' }));
      return;
    }
    let parsed, outKind = kind;
    if (kind === 'rx') outKind = detectKindFromText(text);
    if (kind === 'labs' || outKind === 'labs') {
      outKind = 'labs';
      parsed = parseLabText(text);
      /* The engine reads a printed table column by column, so the plain text has the names in
         one block and the numbers in another. Rebuilding the lines from the word positions puts
         each test back beside its value; we only take it when it finds more rows. */
      try {
        const lines = visualLines(wordsFromOcr(res.data));
        if (lines.length) {
          const byRows = parseLabText(lines.join('\n'));
          if ((byRows.results || []).length > (parsed.results || []).length) parsed = byRows;
        }
      } catch (e) { /* keep the plain parse */ }
      try {
        loader.lastChild.textContent = 'Double-checking numbers…';
        parsed = await refineLabNumbers(tessWorker, up.el, res.data, parsed, (i, n) => {
          loader.lastChild.textContent = 'Double-checking numbers… ' + (i + 1) + '/' + n;
        });
      } catch (e) { /* لو التدقيق وقع، بنكمّل بأرقام القراية الأولى */ }
      for (const r of parsed.results) {
        const b = parseRange(r.ref_range);
        r.ref_range = b ? b.text : '';
        r.unit = fixUnit(r.unit);
        r.value = String(r.value || '').replace(',', '.');
      }
    } else {
      outKind = 'img';
      parsed = { document_type: 'imaging_report', modality: '', body_part: '', patient: {}, date: '', center: '', technique: '', findings: text, impression: '', recommendation: '', raw_text: text };
    }
    if (outKind === 'labs' && (parsed.results || []).length < 2) {
      /* the table did not parse: show the plain text rather than an empty lab table */
      outKind = 'text';
      parsed = { document_type: 'unknown', modality: '', body_part: '', patient: {}, date: '', center: '', technique: '', findings: text, impression: '', recommendation: '', raw_text: text };
    }
    loader.remove();
    parsed._engine = 'tesseract';
    state[outKind] = state[outKind] || {};
    state[outKind].data = parsed;
    store.set('last_' + outKind, { data: parsed, at: Date.now() });
    OCR[outKind === 'text' ? 'img' : outKind].render(out, parsed);
    out.insertBefore(el('div', { class: 'detect-chip' }, el('span', { class: 'dot' }), 'Read as ' + KIND_LABEL[outKind] + ' · on this device'), out.firstChild);
    out.insertBefore(el('div', { class: 'callout info', text: 'Read with the Tesseract engine locally on this device — printed text only. Numbers and ranges got a second pass tuned for digits, and a range that did not read as two ascending numbers is dropped. High/low flags are not computed here; check the original report.' }), out.firstChild);
    toast('Local read complete');
  } catch (e) {
    loader.remove();
    tessWorker = null;
    const card = el('div', { class: 'callout bad', html: '<b>The reader engine did not start.</b><br>The engine is bundled in the app and needs no network after the first run. Try "Local read" again; if it keeps failing, close the page and open it again.' });
    addTechDetails(card, e);
    out.append(card);
  } finally { btn.disabled = false; }
}


/* ---------- body map ---------- */
let bodyInited = false;
async function initBody() {
  if (bodyInited) return;
  bodyInited = true;
  const host = $('#view-body');
  if (!host) return;
  host.append(el('div', { class: 'hint', text: 'Loading\u2026' }));
  try {
    await loadBody();
  } catch (e) {
    host.textContent = 'Could not load the body map file.';
    return;
  }
  initBodyView(host);
}

/* ---------- lab reference ranges ---------- */
let rangesInited = false;
async function initRanges() {
  if (rangesInited) return;
  rangesInited = true;
  const host = $('#view-ranges');
  if (!host) return;
  host.append(el('div', { class: 'hint', text: 'Loading\u2026' }));
  try {
    await loadRanges();
  } catch (e) {
    host.textContent = 'Could not load the reference ranges file.';
    return;
  }
  initRangesView(host);
}

/* ---------- dose check ---------- */
let dosesInited = false;
async function initDoses() {
  if (dosesInited) return;
  dosesInited = true;
  const host = $('#view-doses');
  host.innerHTML = '';

  const warn = el('div', { class: 'dose-warn', text: 'A quick check for a professional, not a prescribing decision. The prescriber confirms the final dose.' });
  host.append(warn);

  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' },
    el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.doses || ''}</span> Paediatric and renal dose check` }),
    el('span', { class: 'hint', id: 'dose-count', text: 'Loading\u2026' })));

  const grid = el('div', { class: 'dose-grid' });
  const mk = (label, attrs, hint) => {
    const wrap = el('label', { class: 'dose-field' });
    wrap.append(el('span', { class: 'lbl', text: label }));
    const inp = el('input', Object.assign({ type: 'number', inputmode: 'decimal', step: 'any' }, attrs));
    wrap.append(inp);
    if (hint) wrap.append(el('span', { class: 'tiny', text: hint }));
    grid.append(wrap);
    return inp;
  };
  const ageIn = mk('Age (years)', { id: 'd-age', placeholder: 'e.g. 4' });
  const wtIn = mk('Weight (kg)', { id: 'd-wt', placeholder: 'e.g. 16' });
  const crIn = mk('Serum creatinine (mg/dL)', { id: 'd-cr', placeholder: 'e.g. 0.6' }, 'Used for CrCl, adults only');
  const egfrIn = mk('or eGFR (mL/min/1.73m²)', { id: 'd-egfr', placeholder: 'from the lab report' });
  const sexWrap = el('label', { class: 'dose-field' });
  sexWrap.append(el('span', { class: 'lbl', text: 'Sex' }));
  const sexSel = el('select', { id: 'd-sex' }, el('option', { value: 'f', text: 'Female' }), el('option', { value: 'm', text: 'Male' }));
  sexWrap.append(sexSel);
  grid.append(sexWrap);
  card.append(grid);

  const drugWrap = el('label', { class: 'dose-field wide' });
  drugWrap.append(el('span', { class: 'lbl', text: 'Drug' }));
  const drugSel = el('select', { id: 'd-drug' });
  drugWrap.append(drugSel);
  card.append(drugWrap);

  const go = el('button', { class: 'btn btn-primary btn-block', type: 'button', style: 'margin-top:12px', text: 'Work out the dose' });
  card.append(go);
  host.append(card);
  const out = el('div', { id: 'dose-out' });
  host.append(out);

  try {
    const n = await loadDoses();
    const meta = doseMeta();
    $('#dose-count').textContent = n + ' verified drugs';
    for (const r of doseRows()) drugSel.append(el('option', { value: r.key, text: r.name }));
    const refused = (meta.refused || []).map(x => x.drug).join(', ');
    host.append(el('div', { class: 'callout info tiny', style: 'margin-top:10px', text: 'Every dose comes from the Dosage and Administration section of the named product label, quoted on screen. Not included because no verified entry: ' + (refused || 'none') + '.' }));
  } catch (e) {
    $('#dose-count').textContent = 'Failed to load';
  }

  const run = () => {
    const row = findDose(drugSel.value);
    const ageYears = parseFloat(ageIn.value);
    const weight = parseFloat(wtIn.value);
    const creatinine = parseFloat(crIn.value);
    const egfr = parseFloat(egfrIn.value);
    out.innerHTML = '';
    if (!row) return;
    if (!(ageYears >= 0) || !(weight > 0)) {
      out.append(el('div', { class: 'callout warn', text: 'Enter an age and a weight in kg first.' }));
      return;
    }
    const r = calculate(row, { ageYears, weight, creatinine, egfr, female: sexSel.value === 'f' });

    const res = el('div', { class: 'card dose-result' });
    res.append(el('div', { class: 'dose-big' }, el('b', { text: r.perDose + ' mg' }), el('span', { text: ' per dose · ' + r.frequency })));
    res.append(el('div', { class: 'dose-sub', text: r.perDay + ' mg per day in total' }));
    res.append(el('div', { class: 'tiny', style: 'margin-top:6px', text: r.regimen }));

    const work = el('div', { class: 'dose-work' });
    work.append(el('div', { class: 'dose-work-title', text: 'The working' }));
    for (const s of r.steps) work.append(el('div', { class: 'dose-step', text: s }));
    if (r.renalMetric) work.append(el('div', { class: 'dose-step', text: r.renalMetric + ': ' + r.renalValue + ' mL/min' }));
    res.append(work);

    for (const f of r.flags) res.append(el('div', { class: 'callout warn', style: 'margin-top:8px', text: f }));
    for (const t of r.renal) res.append(el('div', { class: 'callout info', style: 'margin-top:8px', text: t }));

    if (row.note) res.append(el('div', { class: 'tiny', style: 'margin-top:10px', text: row.note }));

    const src = el('div', { class: 'dose-src' });
    src.append(el('div', { class: 'tiny', text: 'Source: ' + row.source.label + (row.source.manufacturer ? ' · ' + row.source.manufacturer : '') + ' · label effective ' + row.source.effective }));
    src.append(el('blockquote', { class: 'tiny', text: '\u201c' + row.source.quote + '\u201d' }));
    if (row.source.url) src.append(el('a', { class: 'tiny', href: row.source.url, target: '_blank', rel: 'noopener', text: 'Open the label on DailyMed' }));
    res.append(src);

    out.append(res);
    out.append(el('div', { class: 'dose-warn', style: 'margin-top:10px', text: 'A quick check for a professional, not a prescribing decision. The prescriber confirms the final dose.' }));
  };
  go.addEventListener('click', run);
  drugSel.addEventListener('change', () => { if (ageIn.value && wtIn.value) run(); });
}

/* ---------- ICD ---------- */
let icdInited = false;
async function initIcd() {
  if (icdInited) return;
  icdInited = true;
  const host = $('#view-icd');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.icd}</span> ICD-10 search` }), el('span', { class: 'hint', id: 'icd-count', text: 'Loading…' })));
  const bar = el('div', { class: 'searchbar' });
  const input = el('input', { type: 'search', id: 'icd-q', placeholder: 'Type Arabic, Egyptian Arabic, English, or a code', autocomplete: 'off' });
  bar.append(el('span', { class: 'si', text: '🔍' }), input);
  card.append(bar);
  const chips = el('div', { class: 'chips' });
  for (const s of ['السكر', 'الضغط', 'قولون عصبي', 'نزلة معوية', 'حساسية الصدر', 'أنيميا', 'فيروس سي', 'خشونة الركبة', 'صداع نصفي', 'التهاب اللوز']) {
    chips.append(el('button', { class: 'chip', type: 'button', text: s, onclick: () => { input.value = s; doIcd(s); } }));
  }
  card.append(chips);
  host.append(card);
  const out = el('div', { id: 'icd-out' });
  host.append(out);
  host.append(el('div', { class: 'callout info tiny', text: 'ICD-10 2019 edition: official categories and subcodes. Insurer systems may use different codes — check the code before you use it.' }));

  try {
    const n = await loadICD();
    $('#icd-count').textContent = n.toLocaleString('en-US') + ' codes';
  } catch (e) {
    $('#icd-count').textContent = 'Failed to load';
  }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => doIcd(input.value), 160); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doIcd(input.value); });
}

function doIcd(q) {
  const out = $('#icd-out');
  if (!out) return;
  if (!q || q.trim().length < 2) {
    out.innerHTML = '';
    const fc = favsCard('icd', (t, k) => { const i = $('#icd-q'); if (i) { i.value = k; doIcd(k); } }, 'Pinned codes');
    if (fc) out.append(fc);
    return;
  }
  const rows = searchICD(q, 40);
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  if (!rows.length) card.append(el('div', { class: 'empty', text: 'No results — try another word' }));
  for (const r of rows) {
    const item = el('div', { class: 'row-item' });
    item.append(el('span', { class: 'code', text: r.code }));
    const main = el('div', { class: 'row-main', 'data-no-i18n': '1' });
    main.append(el('div', { class: 't', text: r.ar || r.title }));
    if (r.ar) main.append(el('div', { class: 's en', text: r.title }));
    item.append(main);
    item.append(favStar({ type: 'icd', key: r.code, label: r.code, sub: r.ar || r.title }));
    item.append(el('button', { class: 'copy', type: 'button', text: 'Copy', onclick: () => { addRecent({ type: 'icd', key: r.code, label: r.code, sub: r.ar || r.title }); copyText(r.code); } }));
    card.append(item);
  }
  out.append(card);
}

/* ---------- Drugs ---------- */
let drugsInited = false;

function fmtDatasetDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function initDrugs() {
  if (drugsInited) return;
  drugsInited = true;
  const host = $('#view-drugs');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.drugs}</span> Egyptian drug guide` }), el('span', { class: 'hint', id: 'drug-count', text: 'Loading…' })));
  const bar = el('div', { class: 'searchbar' });
  const input = el('input', { type: 'search', id: 'drug-q', placeholder: 'Name, active ingredient or barcode — Arabic or English', autocomplete: 'off' });
  bar.append(el('span', { class: 'si', text: '🔍' }), input);
  card.append(bar);
  /* الماسح بيظهر بس لو المتصفح بيدعم قراءة الباركود وبيعرف يفتح الكاميرا */
  if (canScan()) {
    const scan = el('button', { class: 'btn btn-ghost btn-block', type: 'button', style: 'margin-top:8px', text: 'Scan the pack barcode' });
    scan.addEventListener('click', () => {
      scanBarcode({
        onCode: code => { input.value = code; doDrugs(code); toast('Barcode ' + code); },
      });
    });
    card.append(scan);
    card.append(el('div', { class: 'tiny', style: 'margin-top:6px;text-align:center', text: 'The camera stays on this device. Nothing is uploaded.' }));
  }
  card.append(el('div', { class: 'tiny', id: 'drug-meta', style: 'margin-top:8px', text: 'Loading prices…' }));
  host.append(card);
  const out = el('div', { id: 'drug-out' });
  host.append(out);
  const src = el('div', { class: 'tiny', id: 'drug-source', style: 'margin:16px 2px 0;color:#6b7c85;line-height:1.6' });
  host.append(src);

  try {
    const n = await loadDrugs();
    const meta = drugMeta();
    $('#drug-count').textContent = n.toLocaleString('en-US') + ' products';
    $('#drug-meta').textContent = 'Prices are approximate retail prices in EGP · dataset updated ' + fmtDatasetDate(meta.dataset_updated) + ' · check the pack before quoting a price';
    src.append(document.createTextNode('Drug names, active ingredients and prices from the open eg-drugs dataset (CC BY 4.0) — '));
    src.append(el('a', { href: 'https://github.com/mahmoudfalous/eg-drugs', target: '_blank', rel: 'noopener', text: 'github.com/mahmoudfalous/eg-drugs' }));
    src.append(document.createTextNode('. Egyptian drug prices are set by EDA decree and recalculated every six months, so a price here can be out of date. Barcode is the safest way to match a pack.'));
    doDrugs(input.value);
  } catch {
    $('#drug-count').textContent = 'Failed to load';
    $('#drug-meta').textContent = 'The drug file did not load. Check the connection and reopen the tab.';
  }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => doDrugs(input.value), 140); });
}

/* Drug list: browse by therapeutic group when the box is empty, and render results in
   chunks so a 27,617-row catalogue never blocks the first paint. Every product stays in the
   list — nothing is dropped, it is just drawn as you scroll. */
const DRUG_CHUNK = 20;
let drugGroupOpen = null;

function drugRow(r) {
  const item = el('div', { class: 'row-item' });
  const main = el('div', { class: 'row-main', 'data-no-i18n': '1' });
  main.append(el('div', { class: 't en', text: r.en }));
  if (r.ar) main.append(el('div', { class: 's', dir: 'auto', style: 'text-align:left;unicode-bidi:isolate', text: r.ar }));
  if (r.ing) main.append(el('div', { class: 'tiny', text: r.ing }));
  const clsTop = (r.cls || '').split('.')[0];
  if (clsTop || r.mf) {
    const line = el('div', { class: 'tiny', style: 'margin-top:5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap' });
    if (clsTop) line.append(el('span', { class: 'tag tag-class', text: clsTop }));
    if (r.mf) line.append(el('span', { text: r.mf }));
    main.append(line);
  }
  if (r.barcode) main.append(el('div', { class: 'code-line', style: 'margin-top:4px', text: 'Barcode ' + r.barcode }));
  item.append(main);
  const side = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:0 0 auto' });
  if (r.price != null) {
    side.append(el('span', { class: 'tag tag-price', text: '≈ EGP ' + r.price }));
    side.append(el('span', { class: 'tiny', style: 'opacity:.65;white-space:nowrap', text: 'approx.' }));
    if (r.old != null && r.old !== r.price) side.append(el('span', { class: 'tiny', style: 'opacity:.5;white-space:nowrap', text: 'was ' + r.old }));
  } else {
    side.append(el('span', { class: 'badge soft', text: 'price n/a' }));
  }
  item.append(side);
  item.append(favStar({ type: 'drug', key: r.en, label: r.en, sub: r.ar || r.ing || '' }));
  const refBtn = el('button', { class: 'btn btn-ghost', type: 'button', style: 'margin-top:6px;padding:5px 10px;font-size:12px', text: 'Dose & interactions' });
  refBtn.addEventListener('click', () => { addRecent({ type: 'drug', key: r.en, label: r.en, sub: r.ar || r.ing || '' }); showDrugRef(r); });
  main.append(refBtn);
  return item;
}

/* Draw `rows` into `list` in chunks; a sentinel button loads the next chunk, and scrolling
   near the bottom does the same, so the reader never waits for 27,617 rows. */
function chunkedRows(list, rows, total, label) {
  let shown = 0;
  const foot = el('div', { class: 'list-foot' });
  const more = el('button', { class: 'btn btn-ghost btn-block', type: 'button' });
  const count = el('div', { class: 'tiny', style: 'text-align:center;margin-top:8px' });
  const paintCount = () => { count.textContent = shown.toLocaleString('en-US') + ' / ' + total.toLocaleString('en-US') + ' ' + label; };
  const step = () => {
    const slice = rows.slice(shown, shown + DRUG_CHUNK);
    for (const r of slice) list.append(drugRow(r));
    shown += slice.length;
    paintCount();
    if (shown >= rows.length) { more.remove(); if (io) io.disconnect(); }
  };
  let io = null;
  more.textContent = 'Show more';
  more.addEventListener('click', step);
  foot.append(more, count);
  list.append(foot);
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && shown < rows.length) step(); }, { rootMargin: '400px' });
    io.observe(foot);
  }
  step();
  return foot;
}

function drugGroupsView(out) {
  const groups = drugGroups();
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' },
    el('h2', { style: 'font-size:15px', text: 'Browse by group' }),
    el('span', { class: 'hint', text: groups.length.toLocaleString('en-US') + ' groups' })));
  const grid = el('div', { class: 'grp-grid' });
  const TOP = 60;
  for (const g of groups.slice(0, TOP)) {
    const b = el('button', { class: 'grp-chip', type: 'button', 'data-no-i18n': '1' });
    b.append(el('span', { class: 'grp-n', text: g.name }));
    b.append(el('span', { class: 'grp-c', text: g.n.toLocaleString('en-US') }));
    b.addEventListener('click', () => {
      drugGroupOpen = g.name;
      const i = $('#drug-q');
      if (i) i.value = '';
      doDrugs('');
    });
    grid.append(b);
  }
  card.append(grid);
  if (groups.length > TOP) {
    card.append(el('div', { class: 'tiny', style: 'margin-top:10px', text: 'Showing the ' + TOP + ' largest of ' + groups.length.toLocaleString('en-US') + ' groups. The search box covers every product, so a group not listed here is still one search away.' }));
  }
  out.append(card);
}

function doDrugs(q) {
  const out = $('#drug-out');
  if (!out) return;
  const query = String(q || '').trim();
  if (query.length < 2) {
    out.innerHTML = '';
    const fc = favsCard('drug', (t, k) => { const i = $('#drug-q'); if (i) { i.value = k; doDrugs(k); } }, 'Pinned drugs');
    if (fc) out.append(fc);
    if (!query && drugGroupOpen && drugCount()) {
      /* one group open: its products, in chunks */
      const total = groupDrugs(drugGroupOpen, 0, 0).total;
      const card = el('div', { class: 'card' });
      const head = el('div', { class: 'card-title' });
      head.append(el('h2', { class: 'with-ico', 'data-no-i18n': '1', text: drugGroupOpen }), el('span', { class: 'hint', text: total.toLocaleString('en-US') + ' products' }));
      const back = el('button', { class: 'btn btn-ghost', type: 'button', style: 'padding:6px 12px;font-size:12.5px', text: 'All groups' });
      back.addEventListener('click', () => { drugGroupOpen = null; doDrugs(''); });
      head.append(back);
      card.append(head);
      const list = el('div');
      card.append(list);
      out.append(card);
      const rows = groupDrugs(drugGroupOpen, 0, total).rows;
      chunkedRows(list, rows, total, 'products');
      return;
    }
    if (!query && drugCount()) { drugGroupsView(out); return; }
    if (!query) {
      const hint = el('div', { class: 'card' });
      hint.append(el('div', { class: 'empty', text: 'Type at least two letters. Try “panadol”, “بانادول”, “paracetamol”, or a barcode.' }));
      out.append(hint);
    }
    return;
  }
  const rows = searchDrugs(query, 600);
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  if (!rows.length) {
    card.append(el('div', { class: 'empty', text: 'No match for “' + query + '”. Try part of the name, the active ingredient, or scan the barcode.' }));
    out.append(card);
    return;
  }
  card.append(el('div', { class: 'tiny', style: 'margin:0 0 8px', text: rows.length === 600 ? 'First 600 matches — keep typing to narrow it down' : rows.length + (rows.length === 1 ? ' match' : ' matches') }));
  const list = el('div');
  card.append(list);
  out.append(card);
  chunkedRows(list, rows, rows.length, 'shown');
}

function showDrugRef(r) {
  const out = $('#drug-out');
  if (!out) return;
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  const back = el('button', { class: 'btn btn-ghost btn-block', type: 'button', text: '\u2190 Back to the list' });
  back.addEventListener('click', () => { const q = $('#drug-q'); doDrugs(q ? q.value : ''); });
  card.append(back);
  card.append(el('h2', { class: 'with-ico', style: 'font-size:15px;margin:10px 0 2px', html: `<span class="hi">${ICONS.drugs}</span> ` + esc(r.en) }));
  if (r.ar) card.append(el('div', { class: 'tiny', dir: 'auto', text: r.ar }));
  const meta = [r.ing, r.mf, r.price != null ? '\u2248 EGP ' + r.price : ''].filter(Boolean).join(' \u00b7 ');
  if (meta) card.append(el('div', { class: 'tiny', text: meta }));
  card.append(el('div', { class: 'callout warn', text: 'Reference text from US FDA labels, not advice. The Egyptian pack can differ in strength, indication and formulation, and a US label may not cover this product at all. Check the package insert and the prescriber.' }));
  out.append(card);

  const ings = ingredientsOf(r.ing);
  if (!ings.length) {
    card.append(el('div', { class: 'empty', text: 'This product has no active ingredient recorded in the drug file, so there is nothing to look up.' }));
    return;
  }
  for (const ing of ings.slice(0, 3)) {
    const slot = el('div');
    card.append(slot);
    renderIngredient(slot, ing);
  }
  if (ings.length > 3) card.append(el('div', { class: 'tiny', text: 'This product lists ' + ings.length + ' active ingredients; only the first three are looked up.' }));
  card.append(el('div', { class: 'tiny', style: 'margin-top:10px', text: 'Source: ' + LABEL_SOURCE.name + ' \u2014 ' + LABEL_SOURCE.licence + '. Labels are cached on this device after the first lookup.' }));
}

async function renderIngredient(slot, ing) {
  slot.innerHTML = '';
  const loading = el('div', { class: 'card', style: 'margin-top:10px' });
  loading.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:14px;text-transform:capitalize', text: ing }), el('span', { class: 'hint', text: 'loading\u2026' })));
  loading.append(el('span', { class: 'skeleton w60' }), el('span', { class: 'skeleton w85' }), el('span', { class: 'skeleton w85' }), el('span', { class: 'skeleton w40' }));
  slot.append(loading);
  try {
    const entry = await lookupIngredient(ing);
    slot.innerHTML = '';
    const c = el('div', { class: 'card', style: 'margin-top:10px' });
    c.append(el('div', { class: 'card-title' },
      el('h2', { style: 'font-size:14px;text-transform:capitalize', text: ing }),
      el('span', { class: 'hint', text: entry.label ? (entry.fromCache ? 'US FDA label \u00b7 saved on this device' : 'US FDA label') : 'no label found' })));
    if (!entry.label) {
      c.append(el('div', { class: 'callout warn', text: 'No US FDA label was found for this ingredient, so there is no reference text to show. That is a gap in the source, not a statement that the drug is simple.' }));
      slot.append(c);
      return;
    }
    const L = entry.label;
    const same = L.brand && L.generic && L.brand.toLowerCase() === L.generic.toLowerCase();
    const line = [L.brand || L.generic, !same && L.brand && L.generic ? '(' + L.generic + ')' : '', L.route].filter(Boolean).join(' ');
    if (line) c.append(el('div', { class: 'tiny', text: line }));
    c.append(el('div', { class: 'tiny', text: 'Label effective ' + fmtLabelDate(L.effective) + (L.manufacturer ? ' \u00b7 ' + L.manufacturer : '') }));

    const section = (title, body, empty) => {
      c.append(el('div', { class: 'card-title', style: 'margin-top:12px' }, el('h2', { style: 'font-size:13.5px', text: title })));
      if (!body) { c.append(el('div', { class: 'callout warn', text: empty })); return; }
      const p = el('div', { class: 'tiny', style: 'white-space:pre-wrap;line-height:1.55', text: body.slice(0, 700) + (body.length > 700 ? ' \u2026' : '') });
      c.append(p);
      if (body.length > 700) {
        const more = el('button', { class: 'btn btn-ghost', type: 'button', text: 'Show the full section' });
        more.addEventListener('click', () => { p.textContent = body; more.remove(); });
        c.append(more);
      }
    };
    section('Dosage and administration', L.da, 'This label has no dosage section.');
    if (!L.di && L.diFrom) {
      c.append(el('div', { class: 'card-title', style: 'margin-top:12px' }, el('h2', { style: 'font-size:13.5px', text: 'Drug interactions' })));
      c.append(el('div', { class: 'tiny', text: 'From a different label for ' + (L.diFrom.brand || L.diFrom.generic) + ', effective ' + fmtLabelDate(L.diFrom.effective) + ':' }));
      const p2 = el('div', { class: 'tiny', style: 'white-space:pre-wrap;line-height:1.55', text: L.di.slice(0, 700) + (L.di.length > 700 ? ' \u2026' : '') });
      c.append(p2);
      if (L.di.length > 700) {
        const m2 = el('button', { class: 'btn btn-ghost', type: 'button', text: 'Show the full section' });
        m2.addEventListener('click', () => { p2.textContent = L.di; m2.remove(); });
        c.append(m2);
      }
    } else {
      section('Drug interactions', L.di, 'This label has no drug interactions section. That is not the same as \u201cno interactions\u201d \u2014 the source simply does not cover it.');
    }

    const link = dailymedUrl(L.setid);
    if (link) c.append(el('a', { class: 'tiny', href: link, target: '_blank', rel: 'noopener', style: 'display:inline-block;margin-top:8px', text: 'Open the full label on DailyMed' }));
    slot.append(c);
  } catch (e) {
    slot.innerHTML = '';
    const c = el('div', { class: 'card', style: 'margin-top:10px' });
    c.append(el('div', { class: 'callout ' + (e && e.offline ? 'warn' : 'bad'), text: e && e.offline
      ? 'You are offline and this label has not been saved on this device yet. Open it once with a connection and it stays available offline afterwards.'
      : 'Could not reach the label source for ' + ing + ' (' + (e && e.message ? e.message : 'network error') + '). Check the connection and try again.' }));
    slot.append(c);
  }
}

/* ---------- Tests & Imaging ---------- */
let testsInited = false;

async function initTests() {
  if (testsInited) return;
  testsInited = true;
  const host = $('#view-tests');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' },
    el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.tests}</span> Imaging &amp; lab tests` }),
    el('span', { class: 'hint', id: 'test-count', text: 'Loading\u2026' })));
  const bar = el('div', { class: 'searchbar' });
  const input = el('input', { type: 'search', id: 'test-q', placeholder: 'MRI brain, haemoglobin, creatinine, ultrasound\u2026', autocomplete: 'off' });
  bar.append(el('span', { class: 'si', text: '\ud83d\udd0d' }), input);
  card.append(bar);
  const chips = el('div', { class: 'chips', id: 'test-chips' });
  card.append(chips);
  const src = el('div', { class: 'callout info tiny', id: 'test-source', style: 'margin:6px 0 0' });
  card.append(src);
  host.append(card);
  const out = el('div', { id: 'test-out' });
  host.append(out);

  let filter = 'All';
  const paintChips = () => {
    chips.innerHTML = '';
    for (const f of TEST_FILTERS) {
      const b = el('button', { class: 'chip' + (f === filter ? ' is-active' : ''), type: 'button', text: f });
      if (f === filter) b.style.background = '#e6f4f8', b.style.color = '#0e7490', b.style.borderColor = '#bfe3ec';
      b.addEventListener('click', () => { filter = f; paintChips(); run(); });
      chips.append(b);
    }
  };
  const run = () => renderTests(out, input.value, filter);
  paintChips();

  try {
    const n = await loadTests();
    const meta = testMeta();
    const c = countBySource();
    $('#test-count').textContent = n.toLocaleString('en-US') + ' \u00b7 ' + c.imaging.toLocaleString('en-US') + ' imaging \u00b7 ' + c.lab.toLocaleString('en-US') + ' lab';
    src.append(document.createTextNode('Imaging names are the official ICD-10-PCS procedure descriptions (US CMS, public domain, FY 2027 file). Lab names are the official LOINC long common names (release 2.83), with the Arabic name only where the official Arabic (Jordan) variant has one \u2014 no machine translation is used, because the LOINC licence does not allow it. Nothing here is preparation or advice, and nothing describes what a result means. '));
    src.append(el('a', { href: 'https://loinc.org', target: '_blank', rel: 'noopener', text: 'loinc.org' }));
    src.append(document.createTextNode(' \u00b7 '));
    src.append(el('a', { href: 'https://www.cms.gov/medicare/coding-billing/icd-10-codes', target: '_blank', rel: 'noopener', text: 'cms.gov' }));
    src.append(document.createTextNode('. ' + (meta.notice || '')));
  } catch {
    $('#test-count').textContent = 'Failed to load';
  }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 140); });
  renderTests(out, '', filter);
}

function renderTests(out, query, filter) {
  const q = String(query || '').trim();
  const rows = searchTests(q, filter, 60);
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  if (!rows.length) {
    card.append(el('div', { class: 'empty', text: q ? 'Nothing in this list matches \u201c' + q + '\u201d. The list holds official US procedure names, so an Egyptian wording such as \u201cMRI lumbosacral spine\u201d may not appear here.' : 'No entries.' }));
    out.append(card);
    return;
  }
  card.append(el('div', { class: 'tiny', style: 'margin:0 0 8px', text: (rows.length === 60 ? 'First 60 matches \u2014 keep typing to narrow it down' : rows.length + (rows.length === 1 ? ' match' : ' matches')) + (q ? '' : ' \u00b7 showing the first of the list') }));
  for (const r of rows) {
    const item = el('div', { class: 'row-item' });
    const main = el('div', { class: 'row-main', 'data-no-i18n': '1' });
    main.append(el('div', { class: 't en', text: r.en }));
    const lab = /^LOINC/.test(r.source || '');
    const bits = [r.mod, r.body, (!lab && r.contrast !== 'None') ? r.contrast : ''].filter(Boolean).join(' \u00b7 ');
    if (bits) main.append(el('div', { class: 's', text: bits }));
    if (r.ar) main.append(el('div', { class: 'tiny', dir: 'auto', text: r.ar }));
    item.append(main);
    const side = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:0 0 auto' });
    const slug = /^LOINC/.test(r.source || '') ? 'other' : String(r.mod || 'other').toLowerCase().replace(/[^a-z]/g, '');
    side.append(el('span', { class: 'tag tag-' + (slug || 'other'), text: r.mod }));
    side.append(el('span', { class: 'code-line', text: r.code }));
    item.append(side);
    card.append(item);
  }
  out.append(card);
}

/* ---------- Settings ---------- */
/* ---------- التثبيت كتطبيق ---------- */
let installEvent = null;
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

function installCard() {
  const card = el('div', { class: 'card', id: 'install-card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'Mobile app' })));
  if (isStandalone()) {
    card.append(el('div', { class: 'callout info', text: 'Installed — it opens on its own without the browser bar and works offline.' }));
    return card;
  }
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (installEvent) {
    const b = el('button', { class: 'btn btn-primary btn-block', type: 'button' }, 'Install the app');
    b.addEventListener('click', async () => {
      try {
        installEvent.prompt();
        const res = await installEvent.userChoice;
        if (res && res.outcome === 'accepted') toast('Installing the app');
      } catch (e) {}
      installEvent = null;
      renderSettings();
    });
    card.append(b);
    card.append(el('div', { class: 'tiny', style: 'margin-top:6px;text-align:center', text: 'An icon on your home screen, no browser bar, works offline.' }));
  } else if (isIos) {
    card.append(el('div', { class: 'callout info', text: 'On iPhone: open the page in Safari, tap Share (the square with an arrow) → "Add to Home Screen".' }));
  } else {
    card.append(el('div', { class: 'callout info', text: 'Open the app in Chrome on your phone; after a moment an "Install the app" button appears here. Or use Chrome\u2019s ⋮ menu → "Add to Home Screen".' }));
  }
  return card;
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  if (document.querySelector('#view-settings')) renderSettings();
});
window.addEventListener('appinstalled', () => {
  installEvent = null;
  toast('Added to the home screen');
  if (document.querySelector('#view-settings')) renderSettings();
});

function clearAppCache() {
  return (async () => {
    try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  })();
}

function settingsTitle(iconName, text) {
  return el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${icon(iconName)}</span> ${esc(text)}` }));
}

function renderSettings() {
  const host = $('#view-settings');
  host.innerHTML = '';
  host.append(el('div', { class: 'view-head' }, el('h2', { text: 'Settings' }), el('span', { class: 'hint', text: 'Language, display, key, data' })));

  /* language */
  const lc = el('div', { class: 'card' });
  lc.append(settingsTitle('globe', 'Language'));
  const seg = el('div', { class: 'seg2' });
  for (const [code, label] of [['en', 'English'], ['ar', 'العربية']]) {
    const b = el('button', { class: 'seg2-btn' + (lang() === code ? ' is-on' : ''), type: 'button', text: label });
    b.addEventListener('click', () => {
      if (lang() === code) return;
      setLang(code);
      setTimeout(() => location.reload(), 240);
    });
    seg.append(b);
  }
  lc.append(seg);
  lc.append(el('div', { class: 'tiny', style: 'margin-top:8px', text: 'The whole interface switches. Drug names, ICD-10 titles and LOINC test names stay in the language their source publishes.' }));
  host.append(lc);

  /* display */
  const dc = el('div', { class: 'card' });
  dc.append(settingsTitle('type', 'Display'));
  const sizeSeg = el('div', { class: 'seg2 small' });
  for (const [v, l] of [['sm', 'Small'], ['md', 'Default'], ['lg', 'Large']]) {
    const b = el('button', { class: 'seg2-btn' + (currentSize() === v ? ' is-on' : ''), type: 'button', text: l });
    b.addEventListener('click', () => { setSize(v); renderSettings(); });
    sizeSeg.append(b);
  }
  dc.append(el('div', { class: 'set-row' }, el('span', { class: 'set-k', text: 'Text size' }), sizeSeg));
  const sw = el('button', { class: 'switch' + (currentTheme() === 'dark' ? ' is-on' : ''), type: 'button', role: 'switch', 'aria-checked': currentTheme() === 'dark' ? 'true' : 'false' }, el('span', { class: 'knob' }));
  sw.addEventListener('click', () => { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); renderSettings(); });
  dc.append(el('div', { class: 'set-row' }, el('span', { class: 'set-k', text: 'Dark mode' }), sw));
  dc.append(el('div', { class: 'tiny', text: 'Text size and dark mode apply to every section and are remembered on this device.' }));
  host.append(dc);

  /* AI reads */
  const card = el('div', { class: 'card' });
  card.append(settingsTitle('key', 'AI reads'));
  const f1 = el('div', { class: 'field' });
  f1.append(el('label', { text: 'Gemini API key (optional)' }));
  const input = el('input', { type: 'password', id: 'key-in', placeholder: 'AIza…', value: key.get(), autocomplete: 'off', spellcheck: 'false' });
  f1.append(input);
  f1.append(el('div', { class: 'tiny', style: 'margin-top:6px', text: 'Optional: your own key instead of the app server. Stored on this device only.' }));
  card.append(f1);

  const row = el('div', { class: 'btn-row' });
  const save = el('button', { class: 'btn btn-primary', type: 'button' }, 'Save and test');
  const clear = el('button', { class: 'btn btn-ghost', type: 'button' }, 'Clear key');
  const status = el('div', { id: 'key-status', class: 'tiny', style: 'margin-top:8px' });
  save.addEventListener('click', async () => {
    key.set(input.value);
    status.textContent = 'Testing…';
    const r = await testKey();
    status.innerHTML = r.ok ? `✅ ${esc(r.message)}` : `❌ ${esc(r.message)}`;
    if (r.ok) { await fillModels(); toast('Key works'); }
  });
  clear.addEventListener('click', () => { key.clear(); input.value = ''; status.textContent = 'Cleared'; });
  row.append(save, clear);
  card.append(row, status);

  const f2 = el('div', { class: 'field', style: 'margin-top:16px' });
  f2.append(el('label', { text: 'Model' }));
  const sel = el('select', { id: 'model-sel' });
  sel.append(el('option', { value: model.get(), text: model.get() }));
  f2.append(sel);
  f2.append(el('div', { class: 'tiny', style: 'margin-top:6px', text: 'Tap "Save and test" to load the models your key can use.' }));
  sel.addEventListener('change', () => { model.set(sel.value); toast('Model changed'); });
  card.append(f2);
  host.append(card);

  /* data */
  const dcard = el('div', { class: 'card' });
  dcard.append(settingsTitle('trash', 'Data & offline'));
  const clr = el('button', { class: 'btn btn-ghost btn-block', type: 'button', text: 'Clear cache' });
  clr.addEventListener('click', async () => {
    clr.disabled = true;
    clr.textContent = 'Clearing…';
    await clearAppCache();
    toast('Cache cleared');
    setTimeout(() => location.reload(), 420);
  });
  dcard.append(clr);
  dcard.append(el('div', { class: 'tiny', style: 'margin-top:8px', text: 'Clears the saved copy of the app and the data files, then reloads. Your favourites and settings stay.' }));
  host.append(dcard);

  const ic = installCard();
  ic.id = 'install';
  host.append(ic);

  /* about */
  const about = el('div', { class: 'card' });
  about.append(settingsTitle('info', 'Sources and limits'));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'ICD-10' }), el('span', { class: 'v', text: 'WHO ICD-10 2019 — ' + (icdCount() || 14368).toLocaleString('en-US') + ' codes' })));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Drugs' }), el('span', { class: 'v', text: 'Egyptian drug guide — ' + (drugCount() || 27617).toLocaleString('en-US') + ' products' })));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'Engine' }), el('span', { class: 'v', text: 'Gemini · ' + model.get() })));
  about.append(el('div', { class: 'callout warn', style: 'margin-top:12px', text: 'A helper for reading and searching. Not a substitute for the original document or a clinical decision. Check every number and every name before you rely on it.' }));
  host.append(about);

  const own = el('div', { class: 'card', id: 'about-app' });
  own.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'About' })));
  own.append(el('div', { style: 'font-size:19px;font-weight:800;color:var(--primary);margin-bottom:6px', html: '<span dir="ltr" style="unicode-bidi:isolate">MedLens<span style="font-size:.5em;vertical-align:super;font-weight:600">™</span></span>' }));
  own.append(el('div', { class: 'tiny', text: 'Reads prescriptions, lab results and imaging reports, with ICD-10 search and the Egyptian drug guide.' }));
  const dev = el('div', { class: 'dev-line', dir: 'ltr' });
  dev.append(el('div', {}, 'Developer: ', el('strong', { text: 'Salah Farghaly' }), ' · ',
    el('a', { href: 'https://www.linkedin.com/in/salah-farghaly-5a0a9b147', target: '_blank', rel: 'noopener', text: 'LinkedIn' })));
  dev.append(el('div', { text: '2026 · All rights reserved' }));
  own.append(dev);
  own.append(el('div', { class: 'tiny', style: 'margin-top:8px', text: 'Version 1.0' }));
  host.append(own);
}

async function fillModels() {
  const sel = $('#model-sel');
  if (!sel) return;
  try {
    const list = await listModels();
    sel.innerHTML = '';
    for (const m of list) sel.append(el('option', { value: m.id, text: m.id }));
    sel.value = model.get();
  } catch {}
}

/* ---------- home screen wiring ---------- */
const HOME_CTX = {
  go: name => setView(name),
  openIn: (type, key) => {
    if (type === 'drug') {
      setView('drugs');
      const i = $('#drug-q'); if (i) { i.value = key; doDrugs(key); }
    } else if (type === 'icd') {
      setView('icd');
      const i = $('#icd-q'); if (i) { i.value = key; doIcd(key); }
    } else if (type === 'test') {
      setView('search');
      const i = $('#test-q'); if (i) { i.value = key; renderTests($('#test-out'), key, 'All'); }
    }
  },
};

/* ---------- boot ---------- */
for (const kind of Object.keys(OCR)) buildOcr(kind);
initPrefs();
fillIcons(document);
setView('home');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  /* When a new service worker takes over, reload once so an already-installed app shows the
     new build on its FIRST visit after an update, not its second. The guard is per cache
     version, so each release gets exactly one reload, and a first install (no controller
     yet) never reloads at all. */
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (reloaded || !hadController) return;
    let ver = '';
    try {
      const keys = await caches.keys();
      ver = keys.filter(k => k.indexOf('medlens-v') === 0).sort().pop() || '';
    } catch (e) { /* caches unavailable: fall through with an empty version */ }
    const flag = 'medlens:sw-reloaded:' + ver;
    try { if (sessionStorage.getItem(flag)) return; } catch (e) {}
    reloaded = true;
    try { sessionStorage.setItem(flag, '1'); } catch (e) {}
    location.reload();
  });
  navigator.serviceWorker.register('./14-sw.js').catch(() => {});
}
if (!store.get('seen_intro')) {
  store.set('seen_intro', true);
  if (!key.get()) setTimeout(() => toast('Ready — nothing to set up'), 900);
}
