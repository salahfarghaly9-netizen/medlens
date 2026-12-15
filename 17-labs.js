// MedLens — rebuild printed table rows from OCR word boxes.
// The Tesseract engine reads a lab table column by column, so its plain text puts every
// test name in one block and every value in another. The words still carry positions,
// so grouping them by their vertical centre puts each test back on its own line, next to
// its value, unit and reference range. Nothing here is inferred: it only reorders the
// words the engine already read.

function centreY(w) {
  return (w.y0 + w.y1) / 2;
}

function height(w) {
  return Math.abs(w.y1 - w.y0) || 10;
}

/* words: [{ text, x0, y0, x1, y1 }] in any order -> array of lines, each a string */
export function visualLines(words, opts = {}) {
  const list = (words || [])
    .filter(w => w && String(w.text || '').trim())
    .map(w => ({ text: String(w.text).trim(), x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1 }));
  if (!list.length) return [];

  const heights = list.map(height).sort((a, b) => a - b);
  const median = heights[Math.floor(heights.length / 2)] || 10;
  const tol = opts.tolerance || Math.max(6, median * 0.6);

  const sorted = list.slice().sort((a, b) => centreY(a) - centreY(b));
  const rows = [];
  for (const w of sorted) {
    const c = centreY(w);
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.centre - c) <= tol) {
      last.words.push(w);
      last.centre = (last.centre * (last.words.length - 1) + c) / last.words.length;
    } else {
      rows.push({ centre: c, words: [w] });
    }
  }
  return rows.map(r => {
    r.words.sort((a, b) => a.x0 - b.x0);
    return r.words.map(w => w.text).join(' ').replace(/\s+/g, ' ').trim();
  }).filter(Boolean);
}

/* Pull the word boxes out of a Tesseract.js result, tolerating its nesting. */
export function wordsFromOcr(data) {
  const out = [];
  const push = w => {
    if (!w || !w.text) return;
    const b = w.bbox || {};
    if (b.x0 == null) return;
    out.push({ text: w.text, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 });
  };
  for (const blk of (data && data.blocks) || [])
    for (const par of blk.paragraphs || [])
      for (const ln of par.lines || []) {
        if (ln.words && ln.words.length) ln.words.forEach(push);
        else if (ln.bbox) push({ text: ln.text, bbox: ln.bbox });
      }
  if (!out.length && data && data.words) (data.words || []).forEach(push);
  return out;
}
