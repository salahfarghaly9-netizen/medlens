// MedLens — app shell
import { $, $$, el, esc, toast, store, copyText, fileToImage, fmtDate } from './6-core.js';
import { key, model, testKey, listModels, vision, DEFAULT_MODEL } from './7-gemini.js';
import { PROMPTS } from './8-prompts.js';
import { loadICD, loadDrugs, searchICD, searchDrugs, icdCount, drugCount } from './10-search.js';
import { renderRx, renderLabs, renderImg } from './9-render.js';

const OCR = {
  rx:   { title: 'روشتة', icon: '📝', hint: 'صوّر الروشتة كاملة وبإضاءة كويسة', render: renderRx, placeholder: 'مثال: Augmentin 1g — قرص كل ١٢ ساعة' },
  labs: { title: 'تحاليل', icon: '🧪', hint: 'صوّر صفحة النتائج بالكامل', render: renderLabs, placeholder: '' },
  img:  { title: 'أشعة', icon: '🩻', hint: 'صوّر التقرير المطبوع', render: renderImg, placeholder: '' },
};
const state = { rx: {}, labs: {}, img: {} };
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
$$('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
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

  const noKey = el('div', { class: 'callout warn', id: 'nokey-' + kind, html: 'محتاج مفتاح Gemini الأول عشان القراءة تشتغل. <a href="#" data-go="settings">افتح الإعدادات</a>.' });
  if (!key.get()) card.append(noKey);
  noKey.querySelector('[data-go]')?.addEventListener('click', e => { e.preventDefault(); setView('settings'); });

  const up = el('div', { class: 'uploader', id: 'up-' + kind },
    el('div', { class: 'big', html: ICONS.cam }),
    el('strong', { text: 'صوّر أو اختار صورة' }),
    el('span', { text: 'JPG أو PNG — الصورة بتتقري على جهازك وبتروح لجوجل للتحليل بس' }));

  const camInput = el('input', { type: 'file', accept: 'image/*', capture: 'environment' });
  const galInput = el('input', { type: 'file', accept: 'image/*' });
  const btnCam = el('button', { class: 'btn btn-primary', type: 'button' }, 'افتح الكاميرا');
  const btnGal = el('button', { class: 'btn btn-ghost', type: 'button' }, 'من المعرض');
  camInput.addEventListener('change', () => pick(kind, camInput.files?.[0]));
  galInput.addEventListener('change', () => pick(kind, galInput.files?.[0]));
  btnCam.addEventListener('click', () => camInput.click());
  btnGal.addEventListener('click', () => galInput.click());
  up.append(camInput, galInput);
  card.append(up, el('div', { class: 'btn-row' }, btnCam, btnGal));
  host.append(card);

  const out = el('div', { id: 'out-' + kind });
  host.append(out);

  const prev = store.get('last_' + kind);
  if (prev?.data) { state[kind].data = prev.data; cfg.render(out, prev.data); }
}

async function pick(kind, file) {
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
  out.append(pv);
}

async function run(kind, btn) {
  const out = $('#out-' + kind);
  const img = state[kind].image;
  if (!img) return;
  if (!key.get()) { toast('ضيف مفتاح Gemini من الإعدادات'); setView('settings'); return; }
  btn.disabled = true;
  const loader = el('div', { class: 'loading' }, el('span', { class: 'spinner' }), 'بيقرأ الصورة… من ١٠ لـ ٣٠ ثانية');
  out.querySelector('.preview')?.append(loader);
  try {
    const res = await vision({ imageBase64: img.base64, mimeType: img.mimeType, prompt: PROMPTS[kind] });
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
    toast('خلصت القراءة');
  } catch (e) {
    loader.remove();
    out.append(el('div', { class: 'callout bad', html: `<b>مقدرتش أقرا الصورة.</b><br>${esc(e.message)}` }));
    out.append(el('div', { class: 'btn-row' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => run(kind, btn) }, 'جرب تاني')));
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
function renderSettings() {
  const host = $('#view-settings');
  host.innerHTML = '';
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { class: 'with-ico', html: `<span class="hi">${ICONS.gear}</span> الإعدادات` })));

  const f1 = el('div', { class: 'field' });
  f1.append(el('label', { text: 'مفتاح Gemini API (من Google AI Studio)' }));
  const input = el('input', { type: 'password', id: 'key-in', placeholder: 'AIza…', value: key.get(), autocomplete: 'off', spellcheck: 'false' });
  f1.append(input);
  f1.append(el('div', { class: 'tiny', style: 'margin-top:6px', html: 'المفتاح بيتحفظ على جهازك بس (localStorage) وبيتبعت لجوجل فقط.' }));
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
if (!store.get('seen_intro')) {
  store.set('seen_intro', true);
  if (!key.get()) setTimeout(() => toast('ابدأ بمفتاح Gemini من الإعدادات'), 900);
}
