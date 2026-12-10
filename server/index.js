// MedLens OCR proxy — المفتاح بيفضل هنا على السيرفر، ومش بينزل للمتصفح خالص
import http from 'node:http';

const PORT = process.env.PORT || 8080;
const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MODEL = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
const ALLOWED = (process.env.ALLOWED_ORIGIN || 'https://salahfarghaly9-netizen.github.io').split(',').map(s => s.trim()).filter(Boolean);
const SHARED = (process.env.MEDLENS_TOKEN || '').trim();
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MAX_BYTES = 12 * 1024 * 1024;

function cors(origin) {
  const ok = origin && ALLOWED.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (ALLOWED[0] || 'null'),
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-MedLens-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function send(res, code, obj, origin) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...cors(origin),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BYTES) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function providerMessage(text) {
  try { return JSON.parse(text)?.error?.message || ''; } catch { return ''; }
}

function arabic(status, detail) {
  if (status === 400 && /API key not valid/i.test(detail)) return 'المفتاح على السيرفر غلط أو مش مفعّل.';
  if (status === 403 && /(SERVICE_DISABLED|not enabled|has not been used)/i.test(detail)) return 'خدمة Gemini مش مفعّلة على المشروع.';
  if (status === 403) return 'المفتاح مش مسموح له بالخدمة دي.';
  if (status === 429) return 'السيرفر وصل لحد الاستخدام دلوقتي. استنى دقيقة وجرب تاني.';
  if (status === 404) return 'الموديل مش متاح على المفتاح اللي على السيرفر.';
  if (status >= 500) return 'سيرفر جوجل مشغول. جرب تاني بعد شوية.';
  return 'مقدرتش أقرا الصورة من السيرفر.';
}

function extractJson(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a === -1 || b === -1) throw new Error('not json');
  const slice = t.slice(a, b + 1);
  try { return JSON.parse(slice); } catch {}
  return JSON.parse(slice.replace(/,\s*([}\]])/g, '$1').replace(/[\u201c\u201d]/g, '"'));
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'OPTIONS') { res.writeHead(204, cors(origin)); res.end(); return; }

  if (req.method === 'GET' && (url.pathname === '/health' || url.pathname === '/')) {
    return send(res, 200, { ok: true, service: 'medlens-ocr', model: MODEL, keyConfigured: !!API_KEY, tokenRequired: !!SHARED }, origin);
  }

  if (req.method !== 'POST' || url.pathname !== '/ocr') return send(res, 404, { error: 'not found' }, origin);

  if (SHARED && String(req.headers['x-medlens-token'] || '') !== SHARED) {
    return send(res, 401, { error: 'unauthorized', message_ar: 'التوكن بتاع التطبيق مش مظبوط.' }, origin);
  }
  if (!API_KEY) {
    return send(res, 503, { error: 'no_key', message_ar: 'السيرفر مش متظبط: مفتاح Gemini مش موجود في متغيرات البيئة.' }, origin);
  }

  let payload;
  try {
    const raw = await readBody(req);
    payload = JSON.parse(raw || '{}');
  } catch (e) {
    return send(res, e.code === 413 ? 413 : 400, { error: 'bad_body', message_ar: e.code === 413 ? 'الصورة كبيرة على الرفع.' : 'الطلب مش مظبوط.' }, origin);
  }

  const imageBase64 = String(payload.imageBase64 || '').replace(/^data:[^,]+,/, '');
  const mimeType = String(payload.mimeType || 'image/jpeg');
  const prompt = String(payload.prompt || '');
  const modelId = String(payload.model || MODEL).trim() || MODEL;
  if (!imageBase64 || imageBase64.length < 100) return send(res, 400, { error: 'no_image', message_ar: 'مفيش صورة في الطلب.' }, origin);
  if (!prompt) return send(res, 400, { error: 'no_prompt', message_ar: 'مفيش تعليمات في الطلب.' }, origin);

  const body = {
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data: imageBase64 } }, { text: prompt }] }],
    generationConfig: { temperature: 0.1, topP: 0.9, maxOutputTokens: 8192, responseMimeType: 'application/json' },
    safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
      .map(category => ({ category, threshold: 'BLOCK_NONE' })),
  };

  let r, text;
  try {
    r = await fetch(`${BASE}/models/${encodeURIComponent(modelId)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
      body: JSON.stringify(body),
    });
    text = await r.text();
  } catch (e) {
    return send(res, 502, { error: 'upstream_unreachable', message_ar: 'مش قادر أوصل لجوجل من السيرفر.', detail: String(e.message || e) }, origin);
  }

  if (!r.ok) {
    const detail = providerMessage(text) || text.slice(0, 300);
    return send(res, r.status === 429 ? 429 : 502, {
      error: 'gemini_error', message_ar: arabic(r.status, detail), status: r.status, model: modelId,
      detail: `HTTP ${r.status} · ${modelId} · ${detail}`,
    }, origin);
  }

  let data;
  try { data = JSON.parse(text); } catch { return send(res, 502, { error: 'bad_upstream', message_ar: 'رد جوجل مش مفهوم.', detail: text.slice(0, 300) }, origin); }

  const cand = data.candidates?.[0];
  if (!cand) return send(res, 502, { error: 'no_candidate', message_ar: 'مفيش رد من الموديل.', detail: JSON.stringify(data).slice(0, 300) }, origin);
  if (cand.finishReason === 'SAFETY') return send(res, 422, { error: 'safety', message_ar: 'الموديل رفض يقرا الصورة (فلتر أمان). جرب صورة أوضح.', detail: 'finishReason=SAFETY · ' + modelId }, origin);

  const out = (cand.content?.parts || []).map(p => p.text || '').join('\n').trim();
  if (!out) return send(res, 502, { error: 'empty', message_ar: 'الرد فاضي — الموديل مرجّعش نص.', detail: 'finishReason=' + (cand.finishReason || 'none') + ' · ' + modelId }, origin);

  let json;
  try { json = extractJson(out); } catch {
    return send(res, 502, { error: 'not_json', message_ar: 'الرد رجع مش منظّم. جرب تاني.', detail: `${modelId} · أول الرد: ${out.slice(0, 300)}` }, origin);
  }

  return send(res, 200, { json, raw: out, model: modelId, usage: data.usageMetadata || null }, origin);
});

server.listen(PORT, () => console.log(`medlens-ocr on :${PORT} model=${MODEL} key=${API_KEY ? 'set' : 'MISSING'}`));
