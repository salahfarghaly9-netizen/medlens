// MedLens — result rendering
import { el, esc, copyText, download, normEn } from './6-core.js';
import { matchDrug, icdSuggest } from './10-search.js';

const confBadge = c => {
  const v = String(c || '').toLowerCase();
  if (v === 'low') return '<span class="badge high">قراءة ضعيفة</span>';
  if (v === 'medium') return '<span class="badge low">قراءة متوسطة</span>';
  if (v === 'high') return '<span class="badge normal">قراءة واضحة</span>';
  return '';
};

function meta(rows) {
  const box = el('div', { class: 'card tight' });
  for (const [k, v] of rows) {
    if (!v) continue;
    box.append(el('div', { class: 'kv' }, el('span', { class: 'k', text: k }), el('span', { class: 'v', text: v })));
  }
  return box.children.length ? box : null;
}

function rawBlock(text) {
  if (!text) return null;
  return el('details', { class: 'raw' },
    el('summary', { text: 'النص المقروء كامل' }),
    el('pre', { text })
  );
}

function actions(data, name, summary) {
  const row = el('div', { class: 'btn-row' });
  row.append(el('button', { class: 'btn btn-primary', type: 'button', onclick: () => copyText(summary) }, 'انسخ الجدول (Excel)'));
  if (data && data.raw_text) {
    row.append(el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => copyText(data.raw_text) }, 'انسخ النص المكتوب'));
  }
  row.append(
    el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => copyText(JSON.stringify(data, null, 2)) }, 'انسخ JSON'),
    el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => download(name + '.json', JSON.stringify(data, null, 2)) }, 'حمّل JSON'),
  );
  return row;
}

export function renderRx(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['المريض', d.patient?.name],
    ['السن / النوع', [d.patient?.age, d.patient?.sex].filter(Boolean).join(' · ')],
    ['الطبيب', d.doctor?.name],
    ['العيادة', d.doctor?.clinic],
    ['التاريخ', d.date],
  ]);
  if (m) host.append(m);

  const items = Array.isArray(d.items) ? d.items : [];
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { text: `الأدوية (${items.length})` })));
  if (!items.length) card.append(el('div', { class: 'empty', text: 'مفيش أدوية واضحة في الصورة' }));

  const ingredients = new Map();
  items.forEach((it, i) => {
    const wrap = el('div', { class: 'rx-item' });
    wrap.append(el('h4', {}, el('span', { class: 'en', text: it.written_name || `بند ${i + 1}` }), el('span', { html: confBadge(it.confidence) })));
    const dose = el('div', { class: 'dose' });
    const add = (label, v) => { if (v) dose.append(el('span', { class: 'pill', html: `<b>${esc(label)}</b> ${esc(v)}` })); };
    add('الجرعة', it.dose); add('التكرار', it.frequency); add('المدة', it.duration);
    add('الطريق', it.route); add('الشكل', it.form); add('التركيز', it.strength);
    if (dose.children.length) wrap.append(dose);
    if (it.instructions) wrap.append(el('div', { class: 'muted', text: it.instructions }));
    if (it.notes) wrap.append(el('div', { class: 'tiny', text: it.notes }));

    const match = matchDrug(it.written_name || '');
    if (match) {
      const b = match.best;
      const box = el('div', { class: 'match' });
      box.append(el('div', { html: `المطابق في دليل الأدوية المصري: <span class="nm en">${esc(b.en)}</span>` }));
      const bits = [b.ar, b.ing, (b.cls || '').replace(/\./g, ' › '), b.mf].filter(Boolean);
      box.append(el('div', { class: 'tiny', text: bits.join(' · ') }));
      if (b.price != null) box.append(el('div', { class: 'tiny', text: `السعر: ${b.price} ج.م — سعر مايو 2026` }));
      if (match.alts?.length) {
        const alt = el('div', { class: 'alt' });
        for (const a of match.alts) alt.append(el('button', { type: 'button', class: 'en', text: a.en, onclick: () => copyText(a.en) }));
        box.append(el('div', { class: 'tiny', text: 'بدائل قريبة:' }), alt);
      }
      if (b.ing) {
        for (const part of b.ing.split('+').map(x => normEn(x)).filter(Boolean)) {
          if (!ingredients.has(part)) ingredients.set(part, []);
          ingredients.get(part).push(b.en);
        }
      }
      wrap.append(box);
    } else if (it.written_name) {
      wrap.append(el('div', { class: 'match tiny', text: 'مش لاقي مطابق في دليل الأدوية — راجع الاسم بخط الإيد.' }));
    }
    card.append(wrap);
  });
  host.append(card);

  const dupes = [...ingredients.entries()].filter(([, names]) => new Set(names).size > 1);
  if (dupes.length) {
    host.append(el('div', { class: 'callout warn', html: `⚠️ <b>مادة فعالة مكررة:</b> ${dupes.map(([ing, names]) => `${esc(ing)} في ${esc(names.join(' + '))}`).join(' — ')}. راجع هل ده تكرار مقصود.` }));
  }
  if (Array.isArray(d.warnings) && d.warnings.length) {
    host.append(el('div', { class: 'callout bad', html: d.warnings.map(w => esc(w)).join('<br>') }));
  }

  if (Array.isArray(d.diagnosis_written) && d.diagnosis_written.length) {
    const diag = el('div', { class: 'card' });
    diag.append(el('div', { class: 'card-title' }, el('h2', { text: 'التشخيص المكتوب' })));
    for (const dx of d.diagnosis_written) {
      const line = el('div', { class: 'row-item' }, el('div', { class: 'row-main' }, el('div', { class: 't', text: dx })));
      const codes = icdSuggest(dx, 3);
      if (codes.length) {
        const wrap = el('div', { class: 'tiny' });
        for (const c of codes) wrap.append(el('span', { html: `<span class="code">${esc(c.code)}</span> ${esc(c.ar || c.title)}` }), el('br'));
        line.querySelector('.row-main').append(wrap);
      }
      diag.append(line);
    }
    host.append(diag);
  }

  if (Array.isArray(d.tests_requested) && d.tests_requested.length) {
    const t = el('div', { class: 'card' }, el('div', { class: 'card-title' }, el('h2', { text: 'فحوصات مطلوبة' })));
    for (const x of d.tests_requested) t.append(el('div', { class: 'row-item' }, el('div', { class: 'row-main' }, el('div', { class: 't', text: x }))));
    host.append(t);
  }

  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }

  const cell = v => String(v || '').replace(/[\t\n]+/g, ' ').trim();
  const summary = ['الدواء\tالجرعة\tالتكرار\tالمدة\tالطريق'].concat(
    items.map(it => [it.written_name, it.dose, it.frequency, it.duration, it.route].map(cell).join('\t'))
  ).join('\n');
  host.append(actions(d, 'medlens-prescription', summary));
}

export function renderLabs(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['المعمل', d.lab_name], ['المريض', d.patient?.name],
    ['السن / النوع', [d.patient?.age, d.patient?.sex].filter(Boolean).join(' · ')],
    ['التاريخ', d.date],
  ]);
  if (m) host.append(m);

  const rows = Array.isArray(d.results) ? d.results : [];
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { text: `النتائج (${rows.length})` }), el('span', { class: 'hint', text: 'كما هي مطبوعة' })));
  if (!rows.length) card.append(el('div', { class: 'empty', text: 'مفيش نتائج واضحة في الصورة' }));

  const groups = new Map();
  for (const r of rows) {
    const k = (r.panel || '').trim() || '—';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  for (const [panel, list] of groups) {
    if (panel !== '—') card.append(el('div', { class: 'tiny', style: 'margin:10px 0 2px;font-weight:700;color:#0e7490', text: panel }));
    const table = el('table', { class: 'labtable' });
    table.append(el('thead', {}, el('tr', {},
      el('th', { text: 'الفحص' }), el('th', { text: 'النتيجة' }), el('th', { text: 'المدى' }), el('th', { text: '' }))));
    const tb = el('tbody');
    for (const r of list) {
      const flag = String(r.flag || 'unknown').toLowerCase();
      const badge = ['high', 'low', 'normal'].includes(flag) ? `<span class="badge ${flag}">${flag === 'high' ? 'عالي' : flag === 'low' ? 'منخفض' : 'طبيعي'}</span>` : '';
      tb.append(el('tr', {},
        el('td', { html: `<div>${esc(r.test)}</div>` }),
        el('td', { html: `<span class="v">${esc(r.value)}</span> <span class="r">${esc(r.unit || '')}</span>` }),
        el('td', { html: `<span class="r">${esc(r.ref_range || '—')}</span>` }),
        el('td', { html: badge })));
    }
    table.append(tb);
    card.append(table);
  }
  host.append(card);
  host.append(el('div', { class: 'callout info', text: 'المدى المرجعي بيختلف من معمل لمعمل ومن سن لجنس. الاعتماد على مدى التقرير نفسه.' }));
  if (d.notes) host.append(el('div', { class: 'card' }, el('div', { class: 'muted', text: d.notes })));
  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }
  const cell = v => String(v || '').replace(/[\t\n]+/g, ' ').trim();
  const summary = ['الفحص\tالنتيجة\tالوحدة\tالمدى المرجعي\tالحالة'].concat(
    rows.map(r => [r.test, r.value, r.unit, r.ref_range, r.flag].map(cell).join('\t'))
  ).join('\n');
  host.append(actions(d, 'medlens-labs', summary));
}

export function renderImg(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['النوع', [d.modality, d.body_part].filter(Boolean).join(' — ')],
    ['المريض', d.patient?.name], ['التاريخ', d.date], ['المركز', d.center],
  ]);
  if (m) host.append(m);
  const card = el('div', { class: 'card' });
  const sec = (title, body, cls = '') => {
    if (!body) return;
    card.append(el('h2', { style: 'font-size:15.5px;margin:12px 0 4px', text: title }));
    card.append(el('div', { class: cls || 'muted', style: 'white-space:pre-wrap;color:#0f172a', text: body }));
  };
  sec('الطريقة', d.technique);
  sec('النتائج', d.findings);
  sec('الانطباع', d.impression, 'callout info');
  sec('التوصيات', d.recommendation);
  if (!card.children.length) card.append(el('div', { class: 'empty', text: 'مفيش محتوى واضح في الصورة' }));
  host.append(card);
  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }
  const summary = [d.modality, d.body_part, d.impression].filter(Boolean).join(' — ');
  host.append(actions(d, 'medlens-imaging', summary));
}
