// MedLens — ICD-10 and Egyptian drug search (fully offline, bundled data)
import { normAr, normEn } from './6-core.js';

let icdList = null, icdAr = null, icdReady = null;
let drugs = null, drugsReady = null, drugsMeta = null;
let icdLower = null, drugIdx = null, drugStr = null;

export function loadICD() {
  if (icdReady) return icdReady;
  icdReady = (async () => {
    const [en, ar] = await Promise.all([
      fetch('12-icd10_en.json').then(r => r.json()),
      fetch('11-icd10_ar.json').then(r => r.json()).catch(() => ({ titles: {}, alias: {} })),
    ]);
    icdList = en.map(([code, title]) => ({ code, title }));
    icdAr = { titles: ar.titles || {}, alias: ar.alias || {} };
    icdLower = icdList.map(x => x.title.toLowerCase());
    return icdList.length;
  })();
  return icdReady;
}

export function loadDrugs() {
  if (drugsReady) return drugsReady;
  drugsReady = (async () => {
    const raw = await fetch('13-drugs.json').then(r => r.json());
    drugsMeta = (raw && raw.meta) || {};
    const rows = (raw && raw.rows) || [];
    // [name_en, name_ar, active, company, price, old_price, barcode, category]
    drugs = rows.map(([en, ar, ing, mf, price, old, barcode, cls]) => ({
      en: en || '', ar: ar || '', ing: ing || '', mf: mf || '',
      price: price == null ? null : price,
      old: old == null ? null : old,
      barcode: barcode || '', cls: cls || '',
    }));
    drugIdx = drugs.map(d => ({
      en: normEn(d.en), ar: normAr(d.ar), ing: normEn(d.ing), mf: normEn(d.mf),
    }));
    drugStr = drugIdx.map((x, i) => [x.en, x.ar, x.ing, x.mf, drugs[i].barcode].filter(Boolean).join(' '));
    return drugs.length;
  })();
  return drugsReady;
}

export const drugMeta = () => drugsMeta || {};

/* Therapeutic groups, built once from the class string the dataset already carries
   ("Penicillins › … › antibiotic"). Nothing is reclassified here. */
let groupIdx = null, groupList = null;
const topClass = d => ((d.cls || '').split('\u203a')[0] || '').trim() || 'Unclassified';

/* The dataset's class field is not a taxonomy: it mixes one plain word with dotted fragments
   and abbreviations ("Nsald.acetic Acid Deriviatives"). This cleans the LABEL ONLY, for the
   browse grid. The products and their class strings are untouched, and every product stays
   reachable through search. */
const ABBR = {
  nsaid: 'NSAID', nsaids: 'NSAID', ppi: 'PPI', ppis: 'PPI', ace: 'ACE inhibitor', arb: 'ARB',
  ssri: 'SSRI', snri: 'SNRI', tca: 'TCA', h2: 'H2 blocker', dmard: 'DMARD',
};
export function cleanClassLabel(raw) {
  const first = String(raw || '').split(/[.\u203a]/)[0].trim();
  if (!first) return '';
  const key = first.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (ABBR[key]) return ABBR[key];
  const s = first.replace(/\bnsald\b/ig, 'NSAID').replace(/\bnsaids\b/ig, 'NSAID').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return s.replace(/\b([a-z])/g, (m, c) => c.toUpperCase());
}

/* Labels that are the same word twice ("Multivitamin" / "Multivitamins") collapse into one
   group, and the spelling of the larger variant is the one shown. Display only: every
   product keeps its own class string in the dataset. */
const SPELL = { deriviatives: 'derivatives', antidiabetic: 'anti-diabetic', antiepileptic: 'anti-epileptic' };
const singular = name => {
  const low = name.toLowerCase().replace(/[^a-z0-9 \-]/g, '').trim();
  const fixed = low.split(' ').map(w => SPELL[w] || w).join(' ');
  return fixed.replace(/s$/, '');
};

export function drugGroups() {
  if (!drugs) return [];
  if (groupList) return groupList;
  const raw = new Map();
  for (let i = 0; i < drugs.length; i++) {
    const k = cleanClassLabel(topClass(drugs[i])) || 'Unclassified';
    if (!raw.has(k)) raw.set(k, []);
    raw.get(k).push(i);
  }
  const merged = new Map();
  for (const [name, ids] of raw) {
    if (name === 'Unclassified') continue;
    const key = singular(name);
    const cur = merged.get(key);
    if (!cur) merged.set(key, { name, ids: ids.slice(), n: ids.length });
    else {
      cur.ids.push(...ids);
      cur.n += ids.length;
      if (ids.length > (cur.best || 0)) { cur.best = ids.length; cur.name = name; }
      else if (!cur.best) cur.best = Math.max(cur.n - ids.length, 0);
    }
  }
  groupIdx = new Map();
  groupList = [];
  for (const g of merged.values()) {
    groupIdx.set(g.name, g.ids);
    groupList.push({ name: g.name, n: g.ids.length });
  }
  groupList.sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  return groupList;
}

export function groupDrugs(name, offset = 0, limit = 20) {
  if (!drugs) return { total: 0, rows: [] };
  drugGroups();
  const ids = groupIdx.get(name) || [];
  const slice = limit > 0 ? ids.slice(offset, offset + limit) : [];
  return { total: ids.length, rows: slice.map(i => ({ ...drugs[i] })) };
}

export const icdCount = () => (icdList ? icdList.length : 0);
export const drugCount = () => (drugs ? drugs.length : 0);

const AR_RE = /[\u0600-\u06FF]/;
const hasAr = s => AR_RE.test(s);

function codeScore(code, q) {
  const c = code.replace('.', '').toUpperCase();
  const qq = q.replace('.', '').toUpperCase();
  if (c === qq) return 100;
  if (c.startsWith(qq)) return 88 - Math.min(10, c.length - qq.length);
  return 0;
}

export function searchICD(query, limit = 30) {
  const raw = String(query || '').trim();
  if (!raw || !icdList) return [];
  const out = new Map();
  const add = (item, score) => {
    const prev = out.get(item.code);
    if (!prev || prev.score < score) out.set(item.code, { ...item, score });
  };
  const asCode = /^[a-z]\s?\d{2}(\s?\.?\s?\d)?$/i.test(raw);
  const qAr = normAr(raw);
  const qEn = normEn(raw);

  // 1) direct code
  if (asCode) {
    for (const it of icdList) {
      const s = codeScore(it.code, raw);
      if (s) add(it, s);
    }
  }

  // 2) Arabic alias index
  if (hasAr(raw) && qAr) {
    const alias = icdAr.alias;
    const hits = [];
    for (const [term, targets] of Object.entries(alias)) {
      const t = normAr(term);
      if (t === qAr) hits.push([targets, 92]);
      else if (t.includes(qAr) || qAr.includes(t)) hits.push([targets, 74 - Math.abs(t.length - qAr.length)]);
    }
    hits.sort((a, b) => b[1] - a[1]);
    for (const [targets, base] of hits.slice(0, 12)) {
      let rank = 0;
      for (const t of targets) {
        if (typeof t === 'string' && t.startsWith('#')) {
          const pref = t.slice(1).toUpperCase();
          for (const it of icdList) {
            if (it.code.replace('.', '').toUpperCase().startsWith(pref)) add(it, base - rank * 0.6);
          }
        } else if (typeof t === 'string') {
          const kw = normEn(t);
          if (!kw) continue;
          for (let i = 0; i < icdLower.length; i++) {
            if (icdLower[i].includes(kw)) add(icdList[i], base - 12 - rank * 0.4);
          }
        }
        rank++;
      }
    }
    // 3) Arabic titles
    for (const [code, title] of Object.entries(icdAr.titles)) {
      const t = normAr(title);
      if (t.includes(qAr)) add({ code, title: titleOf(code), ar: title }, 66 + (t.startsWith(qAr) ? 8 : 0));
    }
  }

  // 4) English text search
  if (qEn && qEn.length >= 2) {
    const tokens = qEn.split(' ').filter(t => t.length > 1);
    for (let i = 0; i < icdLower.length; i++) {
      const t = icdLower[i];
      if (!t.includes(tokens[0])) continue;
      let hits = 0;
      for (const tok of tokens) if (t.includes(tok)) hits++;
      if (hits === tokens.length) add(icdList[i], 58 + (t.startsWith(qEn) ? 10 : 0) + hits);
    }
  }

  const boost = it => (it.code.length === 3 ? 3 : 0) + (it.code.endsWith('.9') ? 5 : 0);
  const list = [...out.values()].sort((a, b) => (b.score + boost(b)) - (a.score + boost(a)) || a.code.length - b.code.length);
  return list.slice(0, limit).map(x => ({ ...x, ar: x.ar || icdAr.titles[x.code] || '' }));
}

function titleOf(code) {
  const it = icdList.find(x => x.code === code);
  return it ? it.title : '';
}

export function icdSuggest(text, limit = 3) {
  const s = String(text || '').trim();
  if (!s) return [];
  return searchICD(s, limit);
}

const FORM_WORDS = /\b(tabs?|tablets?|caps?|capsules?|syrup|susp|suspension|amp|amps?|ampoule|vial|vials|sachet|sachets|cream|ointment|oint|drops?|spray|supp|suppository|f\.?c\.?tabs?|s\.?r\.?|x\.?r\.?|m\.?r\.?|i\.?v\.?|i\.?m\.?)\b/gi;
const DOSE_NOISE = /\b\d+([.,]\d+)?\s?(mg|mcg|g|gm|ml|iu|%|mg\/ml|mg\/\d+ml)\b/gi;

export function cleanDrugName(s) {
  return String(s || '')
    .replace(DOSE_NOISE, ' ')
    .replace(FORM_WORDS, ' ')
    .replace(/[®™]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchDrugs(query, limit = 40) {
  const raw = String(query || '').trim();
  if (!raw || !drugs) return [];
  const qAr = normAr(raw), qEn = normEn(raw);
  const qDigits = raw.replace(/[^0-9]/g, '');
  const isBarcode = /^[0-9\s-]{6,}$/.test(raw) && qDigits.length >= 6;
  const tokens = (qEn || qAr).split(' ').filter(t => t.length > 1);
  if (!tokens.length && !isBarcode) return [];
  const scored = [];
  for (let i = 0; i < drugs.length; i++) {
    const ix = drugIdx[i];
    let score = 0;

    if (isBarcode && drugs[i].barcode) {
      if (drugs[i].barcode === qDigits) score = 120;
      else if (drugs[i].barcode.startsWith(qDigits)) score = 78;
    }

    if (tokens.length) {
      // every token has to appear somewhere in name / Arabic name / ingredient / company
      const hay = drugStr[i];
      let all = true;
      for (const t of tokens) { if (!hay.includes(t)) { all = false; break; } }
      if (all) {
        if (qEn) {
          if (ix.en === qEn) score = Math.max(score, 100);
          else if (ix.en.startsWith(qEn)) score = Math.max(score, 88);
          else if (ix.en.includes(qEn)) score = Math.max(score, 72);
          if (ix.ing && ix.ing === qEn) score = Math.max(score, 94);
          else if (ix.ing && ix.ing.split('+').some(x => x.trim() === qEn)) score = Math.max(score, 92);
          else if (ix.ing && ix.ing.includes(qEn)) score = Math.max(score, 66);
          if (ix.mf && ix.mf === qEn) score = Math.max(score, 40);
        }
        if (qAr && ix.ar) {
          if (ix.ar === qAr) score = Math.max(score, 100);
          else if (ix.ar.startsWith(qAr)) score = Math.max(score, 88);
          else if (ix.ar.includes(qAr)) score = Math.max(score, 74);
        }
        if (score && tokens.length > 1) score += 4;
      }
    }
    if (score) scored.push([score, i]);
  }
  scored.sort((a, b) => b[0] - a[0] || drugs[a[1]].en.length - drugs[b[1]].en.length);
  return scored.slice(0, limit).map(([score, i]) => ({ ...drugs[i], score }));
}

export function matchDrug(written) {
  if (!drugs) return null;
  const cleaned = cleanDrugName(written);
  const tries = [cleaned, written].filter(Boolean);
  for (const t of tries) {
    const res = searchDrugs(t, 4);
    if (res.length && res[0].score >= 68) return { best: res[0], alts: res.slice(1) };
  }
  // ingredient-level fallback
  const ing = searchDrugs(written, 3).filter(x => x.score >= 62);
  if (ing.length) return { best: ing[0], alts: ing.slice(1) };
  return null;
}
