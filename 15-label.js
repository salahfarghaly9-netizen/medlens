// MedLens — dose and interaction reference, quoted from US FDA drug labels.
// Source: openFDA drug label API (api.fda.gov), which serves FDA Structured Product Labeling.
// Licence: public domain / CC0 1.0 (open.fda.gov/terms). Labels describe US products, not Egyptian packs.
// Nothing here is calculated or inferred: the text is the label's own words, with its effective date.

const API = 'https://api.fda.gov/drug/label.json';
const CACHE_KEY = 'medlens.fda.v1';
const CACHE_MAX = 60;
const MAX_CHARS = 6000;

export const LABEL_SOURCE = {
  name: 'US FDA drug labels via openFDA',
  licence: 'Public domain (CC0 1.0)',
  url: 'https://open.fda.gov/apis/drug/label/',
};

/* 'chlorpheniramine+paracetamol(acetaminophen)+pseudoephedrine' -> ['chlorpheniramine','acetaminophen','pseudoephedrine'] */
export function ingredientsOf(active) {
  const parts = String(active || '').split('+').map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    const m = p.match(/\(([^)]+)\)/);
    const name = (m ? m[1] : p).replace(/\s+/g, ' ').trim().toLowerCase();
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

export function fmtLabelDate(yyyymmdd) {
  const s = String(yyyymmdd || '');
  if (s.length !== 8) return s;
  const d = new Date(s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) + 'T00:00:00');
  if (isNaN(d)) return s;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { return {}; }
}

function writeCache(cache) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > CACHE_MAX) {
      keys.sort((a, b) => String(cache[a].at || '').localeCompare(String(cache[b].at || '')));
      for (const k of keys.slice(0, keys.length - CACHE_MAX)) delete cache[k];
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch { /* cache is best effort */ }
}

function text(v) {
  if (!v) return '';
  const s = (Array.isArray(v) ? v.join(' ') : String(v)).replace(/\s+/g, ' ').trim();
  return s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) + ' …' : s;
}

/* Prefer a label for the single ingredient itself, with both sections, newest first. */
function score(r, ing) {
  const o = r.openfda || {};
  const g = String((o.generic_name || []).join(' ')).toLowerCase();
  const b = String((o.brand_name || []).join(' ')).toLowerCase();
  let s = 0;
  if (g === ing || b === ing) s += 40;
  else if (g.startsWith(ing) || b.startsWith(ing)) s += 26;
  else if (g.includes(ing) || b.includes(ing)) s += 10;
  if (!/\+| and |,|\//.test(g)) s += 30;
  if (r.dosage_and_administration) s += 12;
  if (r.drug_interactions) s += 12;
  if (String((o.product_type || []).join(',')).toLowerCase().includes('prescription')) s += 6;
  return s;
}

export async function lookupIngredient(ing) {
  const cache = readCache();
  const hit = cache[ing];
  if (hit) return { ...hit, fromCache: true };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const e = new Error('offline');
    e.offline = true;
    throw e;
  }

  const q = API + '?search=openfda.generic_name:"' + encodeURIComponent(ing) +
    '"+AND+_exists_:dosage_and_administration&limit=6';
  const res = await fetch(q, { headers: { Accept: 'application/json' } });
  if (res.status === 404) {
    const miss = { ing, label: null, at: new Date().toISOString() };
    cache[ing] = miss; writeCache(cache);
    return miss;
  }
  if (!res.ok) throw new Error('openFDA answered ' + res.status);
  const data = await res.json();
  const results = (data.results || []).slice().sort((a, b) => score(b, ing) - score(a, ing));
  const meta = r => {
    const o = r.openfda || {};
    return {
      brand: (o.brand_name || []).join(', '),
      generic: (o.generic_name || []).join(', '),
      manufacturer: (o.manufacturer_name || []).join(', '),
      route: (o.route || []).join(', '),
      effective: r.effective_time || '',
      setid: r.set_id || '',
    };
  };
  const primary = results.find(r => r.dosage_and_administration) || results[0];
  const diHit = results.find(r => r.drug_interactions) || null;

  let entry;
  if (!primary) {
    entry = { ing, label: null, at: new Date().toISOString() };
  } else {
    entry = {
      ing,
      at: new Date().toISOString(),
      label: {
        ...meta(primary),
        da: text(primary.dosage_and_administration),
        di: text(primary.drug_interactions),
        diFrom: null,
        matches: (data.meta && data.meta.results && data.meta.results.total) || results.length,
      },
    };
    if (!entry.label.di && diHit) {
      entry.label.di = text(diHit.drug_interactions);
      entry.label.diFrom = meta(diHit);
    }
  }
  cache[ing] = entry;
  writeCache(cache);
  return entry;
}

export function dailymedUrl(setid) {
  return setid ? 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=' + encodeURIComponent(setid) : '';
}
