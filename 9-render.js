// MedLens — result rendering
import { el, esc, copyText, download, normEn } from './6-core.js';
import { matchDrug, icdSuggest, loadDrugs, drugCount } from './10-search.js';

const confBadge = c => {
  const v = String(c || '').toLowerCase();
  if (v === 'low') return '<span class="badge high">weak read</span>';
  if (v === 'medium') return '<span class="badge low">medium read</span>';
  if (v === 'high') return '<span class="badge normal">clear read</span>';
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
    el('summary', { text: 'Full raw text' }),
    el('pre', { text })
  );
}

function tsvToCsv(tsv) {
  const cell = v => {
    let t = String(v == null ? '' : v);
    if (/^".*"$/.test(t)) t = t.slice(1, -1).replace(/""/g, '"');
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const lines = String(tsv || '').replace(/\r/g, '').split('\n').filter(l => l.length);
  return '\ufeff' + lines.map(l => l.split('\t').map(cell).join(',')).join('\r\n') + '\r\n';
}

function actions(data, name, summary) {
  const row = el('div', { class: 'btn-row' });
  row.append(el('button', { class: 'btn btn-primary', type: 'button', onclick: () => copyText(summary) }, 'Copy table (Excel)'));
  /* ملف CSV بيفتح في إكسل على طول، وبـBOM عشان العربي ما يطلعش رموز */
  row.append(el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => download(name + '.csv', tsvToCsv(summary), 'text/csv;charset=utf-8') }, 'Download table (CSV)'));
  if (data && data.raw_text) {
    row.append(el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => copyText(data.raw_text) }, 'Copy written text'));
  }
  row.append(
    el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => copyText(JSON.stringify(data, null, 2)) }, 'Copy JSON'),
    el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => download(name + '.json', JSON.stringify(data, null, 2)) }, 'Download JSON'),
  );
  return row;
}

export function renderRx(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['Patient', d.patient?.name],
    ['Age / Sex', [d.patient?.age, d.patient?.sex].filter(Boolean).join(' · ')],
    ['Doctor', d.doctor?.name],
    ['Clinic', d.doctor?.clinic],
    ['Date', d.date],
  ]);
  if (m) host.append(m);

  const items = Array.isArray(d.items) ? d.items : [];
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { text: `Medicines (${items.length})` })));
  if (!items.length) card.append(el('div', { class: 'empty', text: 'No clear medicines in the image' }));

  const ingredients = new Map();
  items.forEach((it, i) => {
    const wrap = el('div', { class: 'rx-item' });
    wrap.append(el('h4', {}, el('span', { class: 'en', text: it.written_name || `Item ${i + 1}` }), el('span', { html: confBadge(it.confidence) })));
    const dose = el('div', { class: 'dose' });
    const add = (label, v) => { if (v) dose.append(el('span', { class: 'pill', html: `<b>${esc(label)}</b> ${esc(v)}` })); };
    add('Dose', it.dose); add('Frequency', it.frequency); add('Duration', it.duration);
    add('Route', it.route); add('Form', it.form); add('Strength', it.strength);
    if (dose.children.length) wrap.append(dose);
    if (it.instructions) wrap.append(el('div', { class: 'muted', text: it.instructions }));
    if (it.notes) wrap.append(el('div', { class: 'tiny', text: it.notes }));

    const match = matchDrug(it.written_name || '');
    if (match) {
      const b = match.best;
      const box = el('div', { class: 'match' });
      box.append(el('div', { html: `Egyptian drug guide match: <span class="nm en">${esc(b.en)}</span>` }));
      const bits = [b.ar, b.ing, (b.cls || '').replace(/\./g, ' › '), b.mf].filter(Boolean);
      box.append(el('div', { class: 'tiny', text: bits.join(' · ') }));
      if (b.price != null) box.append(el('div', { class: 'tiny', text: `Approx. price: EGP ${b.price} (dataset price, check the pack)` }));
      if (match.alts?.length) {
        const alt = el('div', { class: 'alt' });
        for (const a of match.alts) alt.append(el('button', { type: 'button', class: 'en', text: a.en, onclick: () => copyText(a.en) }));
        box.append(el('div', { class: 'tiny', text: 'Close alternatives:' }), alt);
      }
      if (b.ing) {
        for (const part of b.ing.split('+').map(x => normEn(x)).filter(Boolean)) {
          if (!ingredients.has(part)) ingredients.set(part, []);
          ingredients.get(part).push(b.en);
        }
      }
      wrap.append(box);
    } else if (it.written_name) {
      wrap.append(el('div', { class: 'match tiny', text: 'No match in the drug guide — check the handwritten name.' }));
    }
    card.append(wrap);
  });
  host.append(card);

  /* الدليل مش محمّل؟ بنحمّله ونعيد الرسم، وإلا كل دواء يطلع «مفيش تطابق» وهو موجود في الدليل */
  if (!drugCount()) {
    loadDrugs().then(() => { if (drugCount()) renderRx(host, d); }).catch(() => {});
  }

  const dupes = [...ingredients.entries()].filter(([, names]) => new Set(names).size > 1);
  if (dupes.length) {
    host.append(el('div', { class: 'callout warn', html: `⚠️ <b>Duplicate active ingredient:</b> ${dupes.map(([ing, names]) => `${esc(ing)} in ${esc(names.join(' + '))}`).join(' — ')}. Check whether that repetition is intended.` }));
  }
  if (Array.isArray(d.warnings) && d.warnings.length) {
    host.append(el('div', { class: 'callout bad', html: d.warnings.map(w => esc(w)).join('<br>') }));
  }

  if (Array.isArray(d.diagnosis_written) && d.diagnosis_written.length) {
    const diag = el('div', { class: 'card' });
    diag.append(el('div', { class: 'card-title' }, el('h2', { text: 'Written diagnosis' })));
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
    const t = el('div', { class: 'card' }, el('div', { class: 'card-title' }, el('h2', { text: 'Tests requested' })));
    for (const x of d.tests_requested) t.append(el('div', { class: 'row-item' }, el('div', { class: 'row-main' }, el('div', { class: 't', text: x }))));
    host.append(t);
  }

  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }

  const cell = v => String(v || '').replace(/[\t\n]+/g, ' ').trim();
  const summary = ['Drug\tDose\tFrequency\tDuration\tRoute'].concat(
    items.map(it => [it.written_name, it.dose, it.frequency, it.duration, it.route].map(cell).join('\t'))
  ).join('\n');
  host.append(actions(d, 'medlens-prescription', summary));
}

export function renderLabs(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['Lab', d.lab_name], ['Patient', d.patient?.name],
    ['Age / Sex', [d.patient?.age, d.patient?.sex].filter(Boolean).join(' · ')],
    ['Date', d.date],
  ]);
  if (m) host.append(m);

  const rows = Array.isArray(d.results) ? d.results : [];
  const card = el('div', { class: 'card' });
  card.append(el('div', { class: 'card-title' }, el('h2', { text: `Results (${rows.length})` }), el('span', { class: 'hint', text: 'as printed' })));
  if (!rows.length) card.append(el('div', { class: 'empty', text: 'No clear results in the image' }));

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
      el('th', { text: 'Test' }), el('th', { text: 'Result' }), el('th', { text: 'Range' }), el('th', { text: '' }))));
    const tb = el('tbody');
    for (const r of list) {
      const flag = String(r.flag || 'unknown').toLowerCase();
      const badge = ['high', 'low', 'normal'].includes(flag) ? `<span class="badge ${flag}">${flag === 'high' ? 'high' : flag === 'low' ? 'low' : 'normal'}</span>` : '';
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
  host.append(el('div', { class: 'callout info', text: 'Reference ranges differ between labs and by age and sex. The report\u2019s own range is used here.' }));
  if (d.notes) host.append(el('div', { class: 'card' }, el('div', { class: 'muted', text: d.notes })));
  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }
  const cell = v => String(v || '').replace(/[\t\n]+/g, ' ').trim();
  const summary = ['Test\tResult\tUnit\tReference range\tFlag'].concat(
    rows.map(r => [r.test, r.value, r.unit, r.ref_range, r.flag].map(cell).join('\t'))
  ).join('\n');
  host.append(actions(d, 'medlens-labs', summary));
}

export function renderImg(host, data) {
  host.innerHTML = '';
  const d = data || {};
  const m = meta([
    ['Type', [d.modality, d.body_part].filter(Boolean).join(' — ')],
    ['Patient', d.patient?.name], ['Date', d.date], ['Center', d.center],
  ]);
  if (m) host.append(m);
  const card = el('div', { class: 'card' });
  const sec = (title, body, cls = '') => {
    if (!body) return;
    card.append(el('h2', { style: 'font-size:15.5px;margin:12px 0 4px', text: title }));
    card.append(el('div', { class: cls || 'muted', style: 'white-space:pre-wrap;color:#0f172a', text: body }));
  };
  sec('Technique', d.technique);
  sec('Findings', d.findings);
  sec('Impression', d.impression, 'callout info');
  sec('Recommendation', d.recommendation);
  if (!card.children.length) card.append(el('div', { class: 'empty', text: 'No clear content in the image' }));
  host.append(card);
  const rb = rawBlock(d.raw_text);
  if (rb) { const c = el('div', { class: 'card' }); c.append(rb); host.append(c); }
  const summary = [d.modality, d.body_part, d.impression].filter(Boolean).join(' — ');
  host.append(actions(d, 'medlens-imaging', summary));
}
