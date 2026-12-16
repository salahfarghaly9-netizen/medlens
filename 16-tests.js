// MedLens — imaging and laboratory catalogue, one searchable list.
// Imaging names are the official ICD-10-PCS procedure descriptions (US CMS, public domain).
// Lab names are the official LOINC long common names (LOINC 2.83), with the Arabic name only
// where the official Arabic (Jordan) variant file carries a translation. Nothing is translated
// here: LOINC forbids machine translation of its content.
// There is no clinical description, no preparation instruction and no advice in this file,
// because there is no source for those here and inventing them is not acceptable.

let tests = null, ready = null, meta = null, idx = null;

export function loadTests() {
  if (ready) return ready;
  ready = (async () => {
    const raw = await fetch('16-tests.json').then(r => r.json());
    meta = (raw && raw.meta) || {};
    const rows = (raw && raw.rows) || [];
    // [code, name_en, name_ar, modality, body_part, contrast, source, loinc_code]
    tests = rows.map(([code, en, ar, mod, body, contrast, source, loinc]) => ({
      code: code || '', en: en || '', ar: ar || '', mod: mod || '',
      body: body || '', contrast: contrast || '', source: source || '', loinc: loinc || '',
    }));
    idx = tests.map(t => (t.en + ' ' + t.body + ' ' + t.mod + ' ' + t.code + ' ' + t.ar).toLowerCase());
    return tests.length;
  })();
  return ready;
}

export const testMeta = () => meta || {};
export const testCount = () => (tests ? tests.length : 0);

export function searchTests(query, filter = 'All', limit = 60) {
  if (!tests) return [];
  const raw = String(query || '').trim().toLowerCase();
  const tokens = raw.split(/\s+/).filter(t => t.length > 1);
  const out = [];
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    if (filter && filter !== 'All') {
      if (filter === 'Labs') { if (!isLab(t)) continue; }
      else if (filter === 'Other') { if (isLab(t) || t.mod !== 'Other') continue; }
      else if (t.mod !== filter) continue;
    }
    if (!tokens.length) { out.push({ ...t, score: 0 }); if (out.length >= limit) break; continue; }
    let score = 0, all = true;
    for (const tok of tokens) {
      if (!idx[i].includes(tok)) { all = false; break; }
      score += 1;
      if (t.body && t.body.toLowerCase().startsWith(tok)) score += 3;
      if (t.en.toLowerCase().startsWith(tok)) score += 5;
      if (t.ar && t.ar.toLowerCase().startsWith(tok)) score += 5;
      if (t.mod.toLowerCase() === tok) score += 2;
    }
    if (!all) continue;
    // prefer the plain study over its contrast variants when both match
    if (t.contrast === 'None') score += 2;
    // the common lab orders come before the rare variants of the same test
    if (t.contrast === 'Order') score += 4;
    // a measured result is what someone searching a test name usually wants, not a presence/absence variant
    if (/\[(mass|units|moles|arbitrary)\/volume\]/i.test(t.en)) score += 3;
    if (/\[presence\]/i.test(t.en)) score -= 3;
    // an exact code match should win outright
    if (t.code.toLowerCase() === raw) score += 20;
    out.push({ ...t, score });
  }
  out.sort((a, b) => b.score - a.score || a.en.length - b.en.length || a.body.localeCompare(b.body));
  return out.slice(0, limit);
}

export const TEST_FILTERS = ['All', 'Labs', 'MRI', 'CT', 'Ultrasound', 'X-ray', 'Fluoroscopy', 'Other'];

export const isLab = t => String(t.source || '').indexOf('LOINC') === 0;
export const countBySource = () => {
  const out = { all: tests ? tests.length : 0, lab: 0, imaging: 0 };
  if (tests) for (const t of tests) { if (isLab(t)) out.lab++; else out.imaging++; }
  return out;
};
