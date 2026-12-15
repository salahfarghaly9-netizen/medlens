// MedLens — imaging study catalogue.
// Names are the official ICD-10-PCS procedure-code descriptions (US CMS, public domain).
// Every row also carries name_ar and loinc_code, empty for now, so the LOINC pass can fill
// them in without changing the shape of the list or the search.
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
    if (filter && filter !== 'All' && t.mod !== filter) continue;
    if (!tokens.length) { out.push({ ...t, score: 0 }); if (out.length >= limit) break; continue; }
    let score = 0, all = true;
    for (const tok of tokens) {
      if (!idx[i].includes(tok)) { all = false; break; }
      score += 1;
      if (t.body && t.body.toLowerCase().startsWith(tok)) score += 3;
      if (t.mod.toLowerCase() === tok) score += 2;
    }
    if (!all) continue;
    // prefer the plain study over its contrast variants when both match
    if (t.contrast === 'None') score += 2;
    out.push({ ...t, score });
  }
  out.sort((a, b) => b.score - a.score || a.body.localeCompare(b.body) || a.en.length - b.en.length);
  return out.slice(0, limit);
}

export const TEST_FILTERS = ['All', 'MRI', 'CT', 'Ultrasound', 'X-ray', 'Fluoroscopy', 'Other'];
