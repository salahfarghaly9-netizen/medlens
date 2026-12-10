// MedLens — app shell
import { $, $$, el, esc, toast, store, copyText, fileToImage, fmtDate } from './6-core.js';
import { key, model, testKey, listModels, vision, routeName, DEFAULT_MODEL } from './7-gemini.js';
import { PROMPTS } from './8-prompts.js';
import { loadICD, loadDrugs, searchICD, searchDrugs, icdCount, drugCount } from './10-search.js';
import { renderRx, renderLabs, renderImg } from './9-render.js';

const OCR = {
  rx:   { title: 'روشتة', icon: '📝', hint: 'صوّر الروشتة كاملة وبإضاءة كويسة', render: renderRx, placeholder: 'مثال: Augmentin 1g — قرص كل ١٢ ساعة' },
  labs: { title: 'تحاليل', icon: '🧪', hint: 'صوّر صفحة النتائج بالكامل', render: renderLabs, placeholder: '' },
  img:  { title: 'أشعة', icon: '🩻', hint: 'صوّر التقرير المطبوع', render: renderImg, placeholder: '' },
};
const state = { rx: {}, labs: {}, img: {} };
/* الموبايل: «من المعرض» هي الأساس. اللصق بيظهر بس لو المتصفح بيسمح بيه */
const TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const CAN_PASTE = !!(navigator.clipboard && navigator.clipboard.read);
const ICONS = {
  rx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  labs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5l4 9a3 3 0 0 1-2.7 4.3H7.7A3 3 0 0 1 5 17l4-9V3Z"/><path d="M6.5 15h11"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h2l1.5-3 2 6L14 12h3"/></svg>',
  icd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  drugs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.1-1.6a1 1 0 0 1 .8-.4h5.8a1 1 0 0 1 .8.4L16.8 6h1.7A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5Z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
};


/* ---------- tabs ---------- */
function setView(name) {
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
  $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (name === 'icd') initIcd();
  if (name === 'drugs') initDrugs();
  if (name === 'settings') renderSettings();
}
$$('.tab').forEach(t => t.addEventListener('click', () => { setView(t.dataset.view); if (OCR[t.dataset.view]) store.set('last_ocr', t.dataset.view); }));
$('#btn-settings').addEventListener('click', () => setView('settings'));

/* ---------- OCR views ---------- */
function buildOcr(kind) {
  const host = $('#view-' + kind);
  const cfg = OCR[kind];
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' },
    el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS[kind]}</span> ${esc(cfg.title)}` }),
    el('span', { class: 'hint', text: cfg.hint })));

  const noKey = el('div', { class: 'callout info', id: 'nokey-' + kind, html: 'مفيش مفتاح على الجهاز — القراية هتتم عن طريق سيرفر التطبيق، ومفتاح جوجل مش موجود هنا. لو عايز تستعمل مفتاحك الشخصي: <a href="#" data-go="settings">افتح الإعدادات</a>.' });
  if (!key.get()) card.append(noKey);
  noKey.querySelector('[data-go]')?.addEventListener('click', e => { e.preventDefault(); setView('settings'); });

  const up = el('div', { class: 'uploader', id: 'up-' + kind },
    el('div', { class: 'big', html: ICONS.cam }),
    el('strong', { text: 'صوّر أو اختار صورة' }),
    el('span', { text: 'JPG أو PNG — القراية بتبعت الصورة لسيرفر التطبيق اللي بيكلم جوجل، ومفتاح جوجل مش موجود على جهازك. «قراءة بدون مفتاح — نص مطبوع» بتحصل على جهازك ومفيش حاجة بتطلع منه. ' + (TOUCH ? 'اختار الصورة من المعرض على طول.' : 'تقدر كمان تلصق سكرين شوت بـ Ctrl+V أو تسحب الصورة على الصفحة.') }));

  const camInput = el('input', { type: 'file', accept: 'image/*', capture: 'environment' });
  const galInput = el('input', { type: 'file', accept: 'image/*' });
  const btnCam = el('button', { class: 'btn ' + (TOUCH ? 'btn-ghost' : 'btn-primary'), type: 'button' }, 'افتح الكاميرا');
  const btnGal = el('button', { class: 'btn ' + (TOUCH ? 'btn-primary' : 'btn-ghost'), type: 'button' }, 'من المعرض');
  const btnPaste = el('button', { class: 'btn btn-ghost', type: 'button' }, 'الصق الصورة');
  if (!CAN_PASTE) { btnPaste.hidden = true; btnPaste.style.display = 'none'; }
  btnPaste.addEventListener('click', () => pasteFromClipboard(kind));
  camInput.addEventListener('change', () => pick(kind, camInput.files?.[0]));
  galInput.addEventListener('change', () => pick(kind, galInput.files?.[0]));
  btnCam.addEventListener('click', () => camInput.click());
  btnGal.addEventListener('click', () => galInput.click());
  up.append(camInput, galInput);
  const btnOrder = TOUCH ? [btnGal, btnCam, btnPaste] : [btnCam, btnGal, btnPaste];
  card.append(up, el('div', { class: 'btn-row' }, ...btnOrder));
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
    out.append(el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'بجهّز الصورة…'));
    img = await fileToImage(file);
  } catch (e) { out.innerHTML = ''; out.append(el('div', { class: 'callout bad', text: e.message })); return; }
  state[kind].image = img;
  out.innerHTML = '';

  const pv = el('div', { class: 'card tight' });
  const box = el('div', { class: 'preview' });
  box.append(el('img', { src: img.dataUrl, alt: 'الصورة' }));
  const x = el('button', { class: 'x', type: 'button', 'aria-label': 'امسح', text: '✕' });
  x.addEventListener('click', () => { state[kind].image = null; pick(kind, null); out.innerHTML = ''; });
  box.append(x);
  pv.append(box);
  const go = el('button', { class: 'btn btn-primary btn-block', type: 'button', style: 'margin-top:12px' }, 'اقرأ ' + OCR[kind].title);
  go.addEventListener('click', () => run(kind, go));
  pv.append(go);
  let local = null;
  if (kind !== 'rx') {
    local = el('button', { class: 'btn btn-ghost btn-block', type: 'button', style: 'margin-top:8px' }, 'قراءة بدون مفتاح — نص مطبوع');
    local.addEventListener('click', () => runLocal(kind, local));
    pv.append(local);
    pv.append(el('div', { class: 'tiny', style: 'margin-top:6px;text-align:center', text: 'قراية محلية على الجهاز للنص المطبوع بس — من غير نت ومن غير ما تطلع الصورة من الجهاز.' }));
  }
  out.append(pv);
  /* الصورة جت من برّه (لصق أو سحب أو مشاركة): نبدأ القراية على طول */
  if (opts.auto) {
    setTimeout(() => {
      go.click();
    }, 80);
  }
}

/* ---------- استقبال صورة من برّه: لصق · سحب وإفلات · مشاركة من تطبيق تاني ---------- */
const OCR_KINDS = ['rx', 'labs', 'img'];

function activeOcrKind() {
  const v = document.querySelector('.view.is-active');
  const id = v ? String(v.id || '').replace('view-', '') : '';
  return OCR_KINDS.includes(id) ? id : null;
}

function imageFromClipboard(cd) {
  if (!cd) return null;
  for (const item of (cd.items || [])) {
    if (item.kind === 'file' && /^image\//.test(item.type)) {
      const f = item.getAsFile();
      if (f) return f;
    }
  }
  return null;
}

function firstImage(files) {
  for (const f of (files || [])) if (f && /^image\//.test(f.type || '')) return f;
  return null;
}

function fileFromBlob(blob, base) {
  const ext = (String(blob.type || 'image/png').split('/')[1] || 'png').replace('jpeg', 'jpg');
  return new File([blob], base + '.' + ext, { type: blob.type || 'image/png' });
}

async function pasteFromClipboard(kind) {
  if (!navigator.clipboard || !navigator.clipboard.read) {
    toast(TOUCH ? 'المتصفح ده مش بيسمح باللصق — استخدم «من المعرض»' : 'المتصفح ده مش بيسمح باللصق من الزرار — دوس Ctrl+V');
    return;
  }
  try {
    const items = await navigator.clipboard.read();
    for (const it of items) {
      const type = (it.types || []).find(t => /^image\//.test(t));
      if (type) return pick(kind, fileFromBlob(await it.getType(type), 'paste'), { auto: true });
    }
    toast('مفيش صورة في الكليبورد — خد سكرين شوت الأول');
  } catch (e) {
    toast(TOUCH ? 'مش قادر أقرا الكليبورد — استخدم «من المعرض»' : 'مش قادر أقرا الكليبورد — دوس Ctrl+V جوه الصفحة');
  }
}

function handleIncoming(kind, file) {
  if (!file) return;
  if (!activeOcrKind()) {
    setView(kind);
    toast('الصورة راحت تبويب ' + OCR[kind].title + ' — غيّره من تحت لو محتاج');
  }
  pick(kind, file, { auto: true });
}

document.addEventListener('paste', e => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const f = imageFromClipboard(e.clipboardData);
  if (!f) return;
  e.preventDefault();
  handleIncoming(activeOcrKind() || 'labs', f);
});

const dropHint = el('div', { id: 'drop-hint', style: 'position:fixed;inset:12px;border:3px dashed #0e7490;border-radius:20px;background:rgba(244,247,249,.94);display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:9999;pointer-events:none;color:#0e7490;font-weight:700;font-size:18px' },
  el('span', { text: 'سيب الصورة هنا' }), el('span', { style: 'font-weight:400;font-size:14px', text: 'هتتقري على طول' }));
document.body.append(dropHint);
let dragDepth = 0;
const hasFiles = e => Array.from((e.dataTransfer && e.dataTransfer.types) || []).includes('Files');
document.addEventListener('dragenter', e => { if (hasFiles(e)) { e.preventDefault(); dragDepth++; dropHint.style.display = 'flex'; } });
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('dragleave', e => { if (dragDepth > 0) dragDepth--; if (!dragDepth) dropHint.style.display = 'none'; });
document.addEventListener('drop', e => {
  const f = firstImage(e.dataTransfer && e.dataTransfer.files);
  dragDepth = 0; dropHint.style.display = 'none';
  if (!f) return;
  e.preventDefault();
  handleIncoming(activeOcrKind() || 'labs', f);
});

/* مشاركة من تطبيق تاني (Share Target): الـ service worker بيحفظ الصورة وبيرجّع هنا */
async function takeSharedImage() {
  if (!('caches' in window)) return null;
  try {
    const cache = await caches.open('medlens-share');
    const key = new URL('./shared-image', location.href).href;
    const res = await cache.match(key);
    if (!res) return null;
    await cache.delete(key);
    const blob = await res.blob();
    if (!blob || !blob.size || !/^image\//.test(blob.type)) return null;
    return fileFromBlob(blob, 'shared');
  } catch (e) { return null; }
}

async function run(kind, btn) {
  const out = $('#out-' + kind);
  const img = state[kind].image;
  if (!img) return;
  btn.disabled = true;
  /* عدّاد وقت حقيقي: القراية بالخط بالإيد ممكن توصل دقيقة، فالزرار مايبقاش شكله واقف */
  const secEl = el('span', { style: 'margin-inline-start:8px;font-variant-numeric:tabular-nums;opacity:.85' }, '٠ ثانية');
  const loader = el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'بيقرأ الصورة…', secEl);
  let secs = 0;
  const tick = setInterval(() => {
    secs += 1;
    secEl.textContent = secs + ' ثانية' + (secs >= 20 ? ' — الصور بالخط بالإيد بتاخد وقت أطول، استنى شوية' : '');
  }, 1000);
  out.querySelector('.preview')?.append(loader);
  try {
    const res = await vision({ imageBase64: img.base64, mimeType: img.mimeType, prompt: PROMPTS[kind] });
    clearInterval(tick);
    loader.remove();
    state[kind].data = res.json;
    store.set('last_' + kind, { data: res.json, at: Date.now() });
    const known = ['items', 'results', 'findings', 'impression', 'raw_text'].some(k => k in res.json);
    if (!known) {
      out.append(el('div', { class: 'callout warn', text: 'الرد رجع بشكل مش متوقع — دي القراءة الخام:' }));
      out.append(el('pre', { class: 'raw', style: 'white-space:pre-wrap;font-size:12.5px;background:#f8fafc;padding:10px;border-radius:10px', text: res.raw }));
    } else {
      OCR[kind].render(out, res.json);
    }
    addRouteDetails(out, res);
    toast('خلصت القراءة');
  } catch (e) {
    clearInterval(tick);
    loader.remove();
    const viaServer = e.route === 'worker';
    const hint = viaServer
      ? 'جرّب تاني بعد شوية، أو استعمل «قراءة بدون مفتاح — نص مطبوع».'
      : 'جرّب تاني، ولو المشكلة فضلت راجع مفتاح Gemini من الإعدادات.';
    const title = viaServer ? 'مقدرتش أقرا الصورة من سيرفر التطبيق.' : 'مقدرتش أقرا الصورة.';
    const failCard = el('div', { class: 'callout bad', html: '<b>' + title + '</b><br>' + hint });
    addTechDetails(failCard, e);
    out.append(failCard);
    out.append(el('div', { class: 'btn-row' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => run(kind, btn) }, 'جرب تاني')));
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
    im.onerror = () => reject(new Error('الصورة مش عايزة تتحمل'));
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
    el('summary', { style: 'cursor:pointer;font-weight:600', text: 'تفاصيل' }));
  rows.filter(Boolean).forEach(r => box.append(r));
  return box;
}

/* سطر «تفاصيل» على نتيجة ناجحة: بيقول القراية راحت على أنهي مسار وبأي موديل */
function addRouteDetails(host, res) {
  host.append(techDetailsBlock([
    el('div', { style: 'margin-top:6px' }, 'المسار: ' + routeName(res.route)),
    el('div', { dir: 'ltr', style: 'margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;text-align:left;opacity:.9' }, res.model || ''),
  ]));
}

function addTechDetails(card, e) {
  const why = String((e && (e.detail || e.message)) || e || '').trim();
  if (!why) return;
  const route = e && e.route ? el('div', { style: 'margin-top:6px' }, 'المسار: ' + routeName(e.route)) : null;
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
  if (!T || !T.createWorker) throw new Error('ملف محرك القراءة ناقص');
  return T;
}

async function runLocal(kind, btn) {
  const out = $('#out-' + kind);
  const img = state[kind].image;
  if (!img) return;
  btn.disabled = true;
  const loader = el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'بجهّز محرك القراءة…');
  out.querySelector('.preview')?.append(loader);
  try {
    if (!tessWorker) {
      loader.lastChild.textContent = 'بجهّز محرك القراءة…';
      const T = await withTimeout(loadTessModule(), TESS_TIMEOUT, 'محرك القراءة مش راضي يتحمّل');
      tessWorker = await withTimeout(T.createWorker(TESS_LANGS, 1, {
        workerPath: TESS_WORKER,
        corePath: TESS_CORE,
        langPath: TESS_LANG_PATH,
        gzip: true,
        logger: m => {
          if (m.status === 'recognizing text') loader.lastChild.textContent = 'بيقرا… ' + Math.round((m.progress || 0) * 100) + '%';
          else if (m.status) loader.lastChild.textContent = 'بجهّز… ' + m.status;
        },
      }), TESS_TIMEOUT, 'محرك القراءة بياخد وقت أطول من المعتاد');
    }
    loader.lastChild.textContent = 'بكبّر الصورة وبقرا…';
    const up = await upscaleForOcr(img);
    const res = await tessWorker.recognize(up.dataUrl);
    const text = ((res && res.data && res.data.text) || '').trim();
    if (!text) {
      loader.remove();
      out.append(el('div', { class: 'callout warn', text: 'مفيش نص واضح في الصورة. جرب صورة أوضح، أو استخدم Gemini لو مكتوبة بخط اليد.' }));
      return;
    }
    let parsed;
    if (kind === 'labs') {
      parsed = parseLabText(text);
      try {
        loader.lastChild.textContent = 'بدقق الأرقام…';
        parsed = await refineLabNumbers(tessWorker, up.el, res.data, parsed, (i, n) => {
          loader.lastChild.textContent = 'بدقق الأرقام… ' + (i + 1) + '/' + n;
        });
      } catch (e) { /* لو التدقيق وقع، بنكمّل بأرقام القراية الأولى */ }
      for (const r of parsed.results) {
        const b = parseRange(r.ref_range);
        r.ref_range = b ? b.text : '';
        r.unit = fixUnit(r.unit);
        r.value = String(r.value || '').replace(',', '.');
      }
    } else {
      parsed = { document_type: 'imaging_report', modality: '', body_part: '', patient: {}, date: '', center: '', technique: '', findings: text, impression: '', recommendation: '', raw_text: text };
    }
    loader.remove();
    parsed._engine = 'tesseract';
    state[kind].data = parsed;
    store.set('last_' + kind, { data: parsed, at: Date.now() });
    OCR[kind].render(out, parsed);
    out.insertBefore(el('div', { class: 'callout info', text: 'اتقرأت بمحرك الطباعة (Tesseract) بدون مفتاح — للنص المطبوع بس. الأرقام والمدى اتعملهم قراية تانية مخصوصة للأرقام، ولو المدى مقراش كرقمين بترتيبهم بيتشال. الحالة (عالي/منخفض) مش محسوبة هنا، راجعها من التقرير الأصلي.' }), out.firstChild);
    toast('خلصت القراءة بدون مفتاح');
  } catch (e) {
    loader.remove();
    tessWorker = null;
    const card = el('div', { class: 'callout bad', html: '<b>محرك القراءة ماشتغلش.</b><br>المحرك جوه التطبيق ومش محتاج نت بعد أول مرة. جرّب زرار «قراءة بدون مفتاح» تاني، ولو المشكلة فضلت اقفل الصفحة وافتحها من جديد.' });
    addTechDetails(card, e);
    out.append(card);
  } finally { btn.disabled = false; }
}

/* ---------- ICD ---------- */
let icdInited = false;
async function initIcd() {
  if (icdInited) return;
  icdInited = true;
  const host = $('#view-icd');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.icd}</span> بحث ICD-10` }), el('span', { class: 'hint', id: 'icd-count', text: 'بيحمّل…' })));
  const bar = el('div', { class: 'searchbar' });
  const input = el('input', { type: 'search', id: 'icd-q', placeholder: 'اكتب بالعربي أو العامية أو English أو كود', autocomplete: 'off' });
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
  host.append(el('div', { class: 'callout info tiny', text: 'ICD-10 طبعة ٢٠١٩: الفئات الرسمية والكودات الفرعية. الكودات في تطبيقات التأمين ممكن تختلف — راجع الكود قبل استخدامه.' }));

  try {
    const n = await loadICD();
    $('#icd-count').textContent = n.toLocaleString('en-US') + ' كود';
  } catch (e) {
    $('#icd-count').textContent = 'خطأ في التحميل';
  }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => doIcd(input.value), 160); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doIcd(input.value); });
}

function doIcd(q) {
  const out = $('#icd-out');
  if (!out) return;
  if (!q || q.trim().length < 2) { out.innerHTML = ''; return; }
  const rows = searchICD(q, 40);
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  if (!rows.length) card.append(el('div', { class: 'empty', text: 'مفيش نتائج — جرب كلمة تانية' }));
  for (const r of rows) {
    const item = el('div', { class: 'row-item' });
    item.append(el('span', { class: 'code', text: r.code }));
    const main = el('div', { class: 'row-main' });
    main.append(el('div', { class: 't', text: r.ar || r.title }));
    if (r.ar) main.append(el('div', { class: 's en', text: r.title }));
    item.append(main);
    item.append(el('button', { class: 'copy', type: 'button', text: 'نسخ', onclick: () => copyText(r.code) }));
    card.append(item);
  }
  out.append(card);
}

/* ---------- Drugs ---------- */
let drugsInited = false;
async function initDrugs() {
  if (drugsInited) return;
  drugsInited = true;
  const host = $('#view-drugs');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.drugs}</span> دليل الأدوية المصري` }), el('span', { class: 'hint', id: 'drug-count', text: 'بيحمّل…' })));
  const bar = el('div', { class: 'searchbar' });
  const input = el('input', { type: 'search', id: 'drug-q', placeholder: 'اسم الدواء أو المادة الفعالة', autocomplete: 'off' });
  bar.append(el('span', { class: 'si', text: '🔍' }), input);
  card.append(bar);
  host.append(card);
  const out = el('div', { id: 'drug-out' });
  host.append(out);
  host.append(el('div', { class: 'callout info tiny', text: 'البيانات من قاعدة أدوية السوق المصري (مايو ٢٠٢٦) — ٢٥ ألف مستحضر. السعر بيتغير، راجعه قبل ما تقوله لمريض.' }));

  try { const n = await loadDrugs(); $('#drug-count').textContent = n.toLocaleString('en-US') + ' مستحضر'; }
  catch { $('#drug-count').textContent = 'خطأ في التحميل'; }
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => doDrugs(input.value), 140); });
}

function doDrugs(q) {
  const out = $('#drug-out');
  if (!out) return;
  if (!q || q.trim().length < 2) { out.innerHTML = ''; return; }
  const rows = searchDrugs(q, 40);
  out.innerHTML = '';
  const card = el('div', { class: 'card' });
  if (!rows.length) card.append(el('div', { class: 'empty', text: 'مفيش نتائج' }));
  for (const r of rows) {
    const item = el('div', { class: 'row-item' });
    const main = el('div', { class: 'row-main' });
    main.append(el('div', { class: 't en', text: r.en }));
    main.append(el('div', { class: 's', text: [r.ar, r.ing].filter(Boolean).join(' · ') }));
    main.append(el('div', { class: 'tiny', text: [(r.cls || '').replace(/\./g, ' › '), r.mf].filter(Boolean).join(' · ') }));
    item.append(main);
    if (r.price != null) item.append(el('span', { class: 'badge soft', text: r.price + ' ج.م' }));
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
  card.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'التطبيق على الموبايل' })));
  if (isStandalone()) {
    card.append(el('div', { class: 'callout info', text: 'مثبّت عندك كتطبيق — بيفتح لوحده من غير شريط المتصفح، وبيشتغل من غير نت.' }));
    return card;
  }
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (installEvent) {
    const b = el('button', { class: 'btn btn-primary btn-block', type: 'button' }, 'ثبّت التطبيق');
    b.addEventListener('click', async () => {
      try {
        installEvent.prompt();
        const res = await installEvent.userChoice;
        if (res && res.outcome === 'accepted') toast('تمام — التطبيق بيتثبت');
      } catch (e) {}
      installEvent = null;
      renderSettings();
    });
    card.append(b);
    card.append(el('div', { class: 'tiny', style: 'margin-top:6px;text-align:center', text: 'أيقونة على الشاشة الرئيسية، من غير شريط المتصفح، وشغال أوفلاين.' }));
  } else if (isIos) {
    card.append(el('div', { class: 'callout info', text: 'على الآيفون: افتح الصفحة من سفاري، دوس زر المشاركة (المربع اللي فيه سهم) → «إضافة إلى الشاشة الرئيسية».' }));
  } else {
    card.append(el('div', { class: 'callout info', text: 'افتح التطبيق من كروم على الموبايل، وبعد شوية هيظهر هنا زرار «ثبّت التطبيق». أو من قائمة كروم ⋮ → «إضافة إلى الشاشة الرئيسية».' }));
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
  toast('اتثبت على الشاشة الرئيسية');
  if (document.querySelector('#view-settings')) renderSettings();
});

function renderSettings() {
  const host = $('#view-settings');
  host.innerHTML = '';
  host.append(installCard());
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.gear}</span> الإعدادات` })));

  const f1 = el('div', { class: 'field' });
  f1.append(el('label', { text: 'مفتاح Gemini API — اختياري (من Google AI Studio)' }));
  const input = el('input', { type: 'password', id: 'key-in', placeholder: 'AIza…', value: key.get(), autocomplete: 'off', spellcheck: 'false' });
  f1.append(input);
  f1.append(el('div', { class: 'tiny', style: 'margin-top:6px', html: 'اختياري: من غير مفتاح القراية بتتم عن طريق سيرفر التطبيق. لو حطيت مفتاحك هنا بيتحفظ على جهازك بس (localStorage) والصورة بتروح لجوجل على طول.' }));
  card.append(f1);

  const row = el('div', { class: 'btn-row' });
  const save = el('button', { class: 'btn btn-primary', type: 'button' }, 'احفظ واختبر');
  const clear = el('button', { class: 'btn btn-ghost', type: 'button' }, 'امسح المفتاح');
  const status = el('div', { id: 'key-status', class: 'tiny', style: 'margin-top:8px' });
  save.addEventListener('click', async () => {
    key.set(input.value);
    status.textContent = 'بختبر…';
    const r = await testKey();
    status.innerHTML = r.ok ? `✅ ${esc(r.message)}` : `❌ ${esc(r.message)}`;
    if (r.ok) { await fillModels(); toast('المفتاح شغال'); }
  });
  clear.addEventListener('click', () => { key.clear(); input.value = ''; status.textContent = 'اتمسح'; });
  row.append(save, clear);
  card.append(row, status);

  const f2 = el('div', { class: 'field', style: 'margin-top:16px' });
  f2.append(el('label', { text: 'الموديل' }));
  const sel = el('select', { id: 'model-sel' });
  sel.append(el('option', { value: model.get(), text: model.get() }));
  f2.append(sel);
  f2.append(el('div', { class: 'tiny', style: 'margin-top:6px', text: 'اضغط "احفظ واختبر" عشان تجيب قائمة الموديلات المتاحة على مفتاحك.' }));
  sel.addEventListener('change', () => { model.set(sel.value); toast('الموديل اتغير'); });
  card.append(f2);

  card.append(el('div', { class: 'card-title', style: 'margin-top:8px' }, el('h2', { style: 'font-size:15px', text: 'إزاي تجيب مفتاح مجاني' })));
  card.append(el('ol', { class: 'steps', html:
    '<li>افتح <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> وسجّل دخول بحساب جوجل.</li>' +
    '<li>اضغط <b>Create API key</b> واختار مشروع (أو Create project).</li>' +
    '<li>انسخ المفتاح اللي هيظهر (بيبدأ بـ AIza) والصقه فوق.</li>' +
    '<li>الخطة المجانية كفاية للاستخدام الشخصي — من غير كارت.</li>' }));
  host.append(card);

  const about = el('div', { class: 'card' });
  about.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'المصادر والحدود' })));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'ICD-10' }), el('span', { class: 'v', text: 'WHO ICD-10 2019 — ' + (icdCount() || 14368).toLocaleString('en-US') + ' كود' })));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'الأدوية' }), el('span', { class: 'v', text: 'دليل الأدوية المصرية — ' + (drugCount() || 25064).toLocaleString('en-US') + ' مستحضر' })));
  about.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: 'القراءة' }), el('span', { class: 'v', text: 'Gemini · ' + model.get() })));
  about.append(el('div', { class: 'callout warn', style: 'margin-top:12px', text: 'أداة مساعدة للقراءة والبحث. مش بديل عن مراجعة الأصل ولا عن قرار سريري. راجع كل رقم وكل اسم قبل ما تعتمد عليه.' }));
  about.append(el('div', { class: 'tiny', style: 'margin-top:10px', text: 'MedLens · v1.0 · ' + fmtDate() }));
  host.append(about);

  /* حول التطبيق — حقوق الملكية */
  const own = el('div', { class: 'card', id: 'about-app' });
  own.append(el('div', { class: 'card-title' }, el('h2', { style: 'font-size:15px', text: 'حول التطبيق' })));
  own.append(el('div', { style: 'font-size:18px;font-weight:800;color:#0e7490;margin-bottom:6px', html: '<span dir="ltr" style="unicode-bidi:isolate">MedLens<span style="font-size:.5em;vertical-align:super;font-weight:600">™</span></span>' }));
  own.append(el('div', { class: 'tiny', text: 'قارئ الروشتات والتحاليل وتقارير الأشعة، مع بحث ICD-10 ودليل الأدوية المصرية.' }));
  const dev = el('div', { dir: 'ltr', style: 'margin-top:12px;padding-top:10px;border-top:1px solid #e3eaee;color:#41535c;font-size:12.5px;line-height:1.8;text-align:right' });
  dev.append(el('div', { text: 'Developed by Salah Farghaly' }));
  dev.append(el('div', { text: '2026 · All rights reserved' }));
  own.append(dev);
  own.append(el('div', { class: 'tiny', style: 'margin-top:8px', text: 'الإصدار 1.0' }));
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

/* ---------- boot ---------- */
for (const kind of Object.keys(OCR)) buildOcr(kind);
setView('rx');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  /* لو النسخة الجديدة من الـ service worker مسكت الصفحة، بنعمل تحديث واحد بس عشان الكود الجديد يشتغل */
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || sessionStorage.getItem('medlens:sw-reloaded')) return;
    reloaded = true;
    sessionStorage.setItem('medlens:sw-reloaded', '1');
    location.reload();
  });
  navigator.serviceWorker.register('./14-sw.js').catch(() => {});
}
(async () => {
  if (!new URLSearchParams(location.search).has('shared')) return;
  const f = await takeSharedImage();
  history.replaceState(null, '', location.pathname);
  if (!f) { toast('الصورة اللي اتشاركت مش واضحة — جرب تاني'); return; }
  const last = store.get('last_ocr');
  const kind = OCR_KINDS.includes(last) ? last : 'labs';
  setView(kind);
  pick(kind, f, { auto: true });
})();
if (!store.get('seen_intro')) {
  store.set('seen_intro', true);
  if (!key.get()) setTimeout(() => toast('جاهز — القراية شغالة من غير مفتاح عن طريق سيرفر التطبيق'), 900);
}
