// MedLens OCR proxy — Cloudflare Worker. المفتاح بيفضل هنا كـ secret، ومش بينزل للمتصفح
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-3.8-flash';
const MAX_BYTES = 12 * 1024 * 1024;

function cors(env, origin) {
  const allowed = (env.ALLOWED_ORIGIN || 'https://salahfarghaly9-netizen.github.io').split(',').map(s => s.trim()).filter(Boolean);
  const ok = origin && allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (allowed[0] || 'null'),
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-MedLens-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(env, origin, code, obj) {
  return new Response(JSON.stringify(obj), {
    status: code,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(env, origin) },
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

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const url = new URL(request.url);
    const key = (env.GEMINI_API_KEY || '').trim();
    const model = (env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    const shared = (env.MEDLENS_TOKEN || '').trim();

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, origin) });

    if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/')) {
      return json(env, origin, 200, { ok: true, service: 'medlens-ocr', model, keyConfigured: !!key, tokenRequired: !!shared });
    }

    if (request.method !== 'POST' || url.pathname !== '/ocr') return json(env, origin, 404, { error: 'not found' });

    if (shared && String(request.headers.get('X-MedLens-Token') || '') !== shared) {
      return json(env, origin, 401, { error: 'unauthorized', message_ar: 'التوكن بتاع التطبيق مش مظبوط.' });
    }
    if (!key) {
      return json(env, origin, 503, { error: 'no_key', message_ar: 'السيرفر مش متظبط: مفتاح Gemini مش موجود في الـ secret.' });
    }

    let payload;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BYTES) return json(env, origin, 413, { error: 'too_large', message_ar: 'الصورة كبيرة على الرفع.' });
      payload = JSON.parse(raw || '{}');
    } catch {
      return json(env, origin, 400, { error: 'bad_body', message_ar: 'الطلب مش مظبوط.' });
    }

    const imageBase64 = String(payload.imageBase64 || '').replace(/^data:[^,]+,/, '');
    const mimeType = String(payload.mimeType || 'image/jpeg');
    const prompt = String(payload.prompt || '');
    const modelId = String(payload.model || model).trim() || model;
    if (!imageBase64 || imageBase64.length < 100) return json(env, origin, 400, { error: 'no_image', message_ar: 'مفيش صورة في الطلب.' });
    if (!prompt) return json(env, origin, 400, { error: 'no_prompt', message_ar: 'مفيش تعليمات في الطلب.' });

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
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
      });
      text = await r.text();
    } catch (e) {
      return json(env, origin, 502, { error: 'upstream_unreachable', message_ar: 'مش قادر أوصل لجوجل من السيرفر.', detail: String(e.message || e) });
    }

    if (!r.ok) {
      const detail = providerMessage(text) || text.slice(0, 300);
      return json(env, origin, r.status === 429 ? 429 : 502, {
        error: 'gemini_error', message_ar: arabic(r.status, detail), status: r.status, model: modelId,
        detail: `HTTP ${r.status} · ${modelId} · ${detail}`,
      });
    }

    let data;
    try { data = JSON.parse(text); } catch { return json(env, origin, 502, { error: 'bad_upstream', message_ar: 'رد جوجل مش مفهوم.', detail: text.slice(0, 300) }); }

    const cand = data.candidates?.[0];
    if (!cand) return json(env, origin, 502, { error: 'no_candidate', message_ar: 'مفيش رد من الموديل.', detail: JSON.stringify(data).slice(0, 300) });
    if (cand.finishReason === 'SAFETY') return json(env, origin, 422, { error: 'safety', message_ar: 'الموديل رفض يقرا الصورة (فلتر أمان). جرب صورة أوضح.', detail: 'finishReason=SAFETY · ' + modelId });

    const out = (cand.content?.parts || []).map(p => p.text || '').join('\n').trim();
    if (!out) return json(env, origin, 502, { error: 'empty', message_ar: 'الرد فاضي — الموديل مرجّعش نص.', detail: 'finishReason=' + (cand.finishReason || 'none') + ' · ' + modelId });

    let parsed;
    try { parsed = extractJson(out); } catch {
      return json(env, origin, 502, { error: 'not_json', message_ar: 'الرد رجع مش منظّم. جرب تاني.', detail: `${modelId} · أول الرد: ${out.slice(0, 300)}` });
    }

    return json(env, origin, 200, { json: parsed, raw: out, model: modelId, usage: data.usageMetadata || null });
  },
};
