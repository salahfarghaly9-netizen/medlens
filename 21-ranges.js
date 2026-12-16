// MedLens — lab reference ranges (Arabic).
// Every range in 21-ranges.json comes from one row of one named source, kept verbatim in the file.
// No range is averaged from two sources, and no paediatric range is invented: the sources here
// have none, so the screen says so instead of falling back to the adult range.

let data = null, ready = null;

export function loadRanges() {
  if (ready) return ready;
  ready = (async () => {
    data = await fetch('21-ranges.json').then(r => r.json());
    return (data.rows || []).length;
  })();
  return ready;
}

export const rangesMeta = () => (data && data.meta) || {};
export const rangeRows = () => (data && data.rows) || [];

const AR_DIGITS = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','٫':'.' };

export function parseValue(text) {
  const s = String(text || '').replace(/[٠-٩٫]/g, c => AR_DIGITS[c]).replace(/,/g, '.').trim();
  if (!s) return null;
  const n = Number(s);
  return isFinite(n) ? n : null;
}

export function compare(row, value) {
  if (value == null) return null;
  if (value < row.lowN) return 'low';
  if (value > row.highN) return 'high';
  return 'normal';
}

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

const VERDICT = {
  low: { ar: 'منخفض', cls: 'rg-low' },
  normal: { ar: 'طبيعي', cls: 'rg-normal' },
  high: { ar: 'مرتفع', cls: 'rg-high' }
};

export function initRangesView(host) {
  host.textContent = '';
  const meta = rangesMeta();

  host.append(el('div', { class: 'dose-warn', dir: 'rtl', text: meta.governs || 'النطاق المعروض مرجعي عام. النطاق المطبوع في تقرير معمل المريض نفسه هو المعتمد.' }));
  host.append(el('div', { class: 'rg-sub', dir: 'ltr', text: 'The range shown is a general reference. The range printed on the patient\'s own lab report is the one that governs.' }));

  const head = el('div', { class: 'rg-head' },
    el('h2', { class: 'with-ico', dir: 'rtl' }, 'نطاقات تحاليل المعمل'),
    el('span', { class: 'hint', id: 'rg-count', text: (meta.count || rangeRows().length) + ' ranges' })
  );
  host.append(head);

  const search = el('div', { class: 'rg-search' });
  const input = el('input', { type: 'search', id: 'rg-q', placeholder: 'ابحث باسم التحليل بالعربي أو الإنجليزي', dir: 'rtl', autocomplete: 'off' });
  search.append(input);
  host.append(search);

  const list = el('div', { class: 'rg-list', dir: 'rtl' });
  host.append(list);

  const groups = [];
  for (const r of rangeRows()) {
    let g = groups.find(x => x.name === r.group);
    if (!g) { g = { name: r.group, rows: [] }; groups.push(g); }
    g.rows.push(r);
  }

  const rendered = [];
  const groupEls = new Map();
  for (const g of groups) {
    const gh = el('div', { class: 'rg-group', text: g.name });
    list.append(gh);
    groupEls.set(g.name, { header: gh, items: [] });
    for (const r of g.rows) {
      const card = el('div', { class: 'rg-card' });
      const top = el('div', { class: 'rg-top' });
      const names = el('div', { class: 'rg-names' },
        el('div', { class: 'rg-ar', text: r.ar }),
        el('div', { class: 'rg-en', dir: 'ltr', text: r.en })
      );
      top.append(names);
      const chips = el('div', { class: 'rg-chips' });
      if (r.sex) chips.append(el('span', { class: 'rg-chip', text: r.sex }));
      chips.append(el('span', { class: 'rg-chip', text: r.band }));
      top.append(chips);
      card.append(top);

      const range = el('div', { class: 'rg-range', dir: 'ltr' },
        el('b', { text: r.low + ' \u2013 ' + r.high }),
        el('span', { class: 'rg-unit', text: ' ' + r.unit })
      );
      card.append(range);

      if (r.raw) card.append(el('div', { class: 'rg-conv', dir: 'ltr', text: 'Source range: ' + r.raw + ' \u00b7 converted to ' + r.unit }));

      const valRow = el('div', { class: 'rg-val' });
      const vi = el('input', { type: 'number', inputmode: 'decimal', step: 'any', placeholder: '\u0623\u062f\u062e\u0644 \u0627\u0644\u0642\u064a\u0645\u0629', 'aria-label': 'value for ' + r.en });
      const verdict = el('span', { class: 'rg-verdict' });
      vi.addEventListener('input', () => {
        const res = compare(r, parseValue(vi.value));
        verdict.className = 'rg-verdict' + (res ? ' ' + VERDICT[res].cls : '');
        verdict.textContent = res ? VERDICT[res].ar : '';
      });
      valRow.append(vi, verdict);
      card.append(valRow);

      card.append(el('div', { class: 'rg-src', dir: 'ltr', text: r.source }));
      list.append(card);
      groupEls.get(g.name).items.push(card);
      rendered.push({ card, group: g.name, hay: (r.ar + ' ' + r.en + ' ' + r.group).toLowerCase() });
    }
  }

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    for (const item of rendered) item.card.hidden = !!q && !item.hay.includes(q);
    for (const g of groupEls.values()) {
      g.header.hidden = g.items.every(c => c.hidden);
    }
  });

  host.append(el('div', { class: 'callout info tiny rg-note', dir: 'rtl' },
    el('div', { text: meta.paediatric || '' }),
    el('div', { style: 'margin-top:6px', text: meta.bandNote || '' }),
    el('div', { style: 'margin-top:6px', text: meta.conversionNote || '' }),
    el('div', { style: 'margin-top:6px', text: meta.sourceNote || '' }),
    el('div', { style: 'margin-top:6px', dir: 'ltr' },
      'Ranges: medconvert.org reference range table, each row carrying its own named source, accessed ' + (meta.accessed || '') + '. '
    ),
    el('a', { href: meta.sourcePage || '#', target: '_blank', rel: 'noopener', dir: 'ltr', text: meta.sourcePage || '' })
  ));
  host.append(el('div', { class: 'dose-warn', dir: 'rtl', style: 'margin-top:10px', text: meta.governs || '' }));
}
