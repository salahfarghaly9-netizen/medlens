// MedLens — Google Gemini (AI Studio) client
import { store } from './6-core.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const DEFAULT_MODEL = 'gemini-3.8-flash';   /* 2.5-flash اتقفل — ده موديل فلاش حالي */

/* سيرفر التطبيق المشترك — مفتاح Gemini محفوظ عليه كـ secret، ومش بينزل للجهاز */
export const WORKER_URL = 'https://medlens-ocr.salahfarghaly9.workers.dev';

export const key = {
  get: () => (store.get('key', '') || '').trim(),
  set: v => store.set('key', (v || '').trim()),
  clear: () => store.del('key'),
};
const RETIRED_MODEL = /^gemini-2\.5-(flash|pro)(-\d{3,4})?$/;
export const model = {
  /* لو على الجهاز موديل اتقفل، بنرجّع الافتراضي الحالي بدل ما نفضل نحاول بيه */
  get: () => {
    const v = (store.get('model', '') || '').trim();
    return (v && !RETIRED_MODEL.test(v)) ? v : DEFAULT_MODEL;
  },
  set: v => store.set('model', v || DEFAULT_MODEL),
};

function providerMessage(body) {
  try { return JSON.parse(body)?.error?.message || ''; } catch { return ''; }
}

/* الكارت بيفضل عربي. التفاصيل الخام (الحالة والموديل ورسالة جوجل) بتروح لسطر «تفاصيل» */
function friendly(status, detail) {
  if (status === 400 && /API key not valid/i.test(detail)) return 'The key is wrong or not enabled. Check it in AI Studio.';
  if (status === 400 && /API key expired/i.test(detail)) return 'The key has expired. Create a new one in AI Studio.';
  if (status === 400 && /(too large|exceeds|payload size)/i.test(detail)) return 'The image is too large to upload. Try a smaller one.';
  if (status === 403 && /(SERVICE_DISABLED|has not been used|is disabled|not enabled)/i.test(detail)) return 'The Gemini API is not enabled on the key\u2019s project.';
  if (status === 403) return 'This key is not allowed to use the service.';
  if (status === 429) return 'Free-tier limit reached. Wait a minute and try again.';
  if (status === 404) return 'This model is not available on the key \u2014 likely retired. Tap "Save and test" in Settings and it will pick a working one.';
  if (status >= 500) return 'The model server is busy. Try again in a moment.';
  return 'Could not read the image. Try again.';
}

function apiError(status, body, modelId) {
  const detail = providerMessage(body);
  const e = new Error(friendly(status, detail));
  e.status = status;
  e.route = 'direct';
  e.model = modelId || '';
  e.detail = ['HTTP ' + status, modelId ? 'model: ' + modelId : '', detail].filter(Boolean).join(' · ');
  return e;
}

export async function listModels(apiKey = key.get()) {
  if (!apiKey) throw new Error('No key');
  const r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey } });
  const body = await r.text();
  if (!r.ok) throw apiError(r.status, body);
  const data = JSON.parse(body);
  const models = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => ({ id: (m.name || '').replace('models/', ''), label: m.displayName || m.name }))
    .filter(m => !/embedding|aqa|imagen|tts|veo|learnlm|image-generation|native-audio/i.test(m.id));
  models.sort((a, b) => {
    const score = x => (/flash/i.test(x.id) ? 0 : /pro/i.test(x.id) ? 2 : 1) + (/lite/i.test(x.id) ? 1 : 0);
    return score(a) - score(b) || b.id.localeCompare(a.id);
  });
  return models;
}

export function extractJson(text) {
  let t = String(text || '').trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('The reply is not JSON');
  const slice = t.slice(start, end + 1);
  try { return JSON.parse(slice); } catch {}
  // common repairs
  const fixed = slice
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/,\s*$/,'');
  return JSON.parse(fixed);
}

export function routeName(route) {
  return route === 'worker' ? 'App server' : 'Your own key on this device';
}

/* من غير مفتاح على الجهاز: الصورة بتروح لسيرفر التطبيق، والسيرفر هو اللي بيكلم جوجل */
async function visionViaWorker({ imageBase64, mimeType = 'image/jpeg', prompt, modelId }) {
  let r, body;
  /* سقف ٧٥ ثانية: بعد كده بنقرا على الجهاز بدل ما المستخدم يستنى ٣ دقايق وياخد خطأ */
  const ctrl = new AbortController();
  const guard = setTimeout(() => ctrl.abort(), 105000);
  try {
    r = await fetch(`${WORKER_URL}/ocr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType, prompt, model: modelId }),
      signal: ctrl.signal,
    });
    body = await r.text();
  } catch (err) {
    clearTimeout(guard);
    const aborted = !!(err && (err.name === 'AbortError' || /abort/i.test(String(err.message || err))));
    const e = new Error(aborted
      ? 'The server took longer than a minute and three quarters. Try again, and if it repeats use a sharper image.'
      : 'Could not reach the app server. Check your connection and try again.');
    e.route = 'worker';
    e.detail = (aborted ? 'client timeout 105s · ' : 'worker unreachable · ') + String((err && err.message) || err);
    throw e;
  }
  clearTimeout(guard);
  let data = {};
  try { data = JSON.parse(body); } catch {}
  if (!r.ok) {
    const e = new Error(
      data.error === 'no_key' ? 'The app server is not set up yet. Use "Local read \u2014 printed text" now, or try again in a moment.'
        : data.error === 'unauthorized' ? 'The app token on the server is not configured.'
          : (data.message_ar || 'The app server did not answer. Try again in a moment.')
    );
    e.route = 'worker';
    e.status = data.status || r.status;
    e.model = data.model || modelId;
    e.detail = data.detail || ('HTTP ' + r.status + ' · worker · ' + (data.error || ''));
    throw e;
  }
  if (!data || !data.json) {
    const e = new Error('The server reply was not understandable. Try again.');
    e.route = 'worker';
    e.detail = 'worker 200 without json · ' + String(body || '').slice(0, 300);
    throw e;
  }
  return { json: data.json, raw: data.raw || '', model: data.model || modelId, usage: data.usage || null, route: 'worker' };
}

export async function vision({ imageBase64, mimeType = 'image/jpeg', prompt, apiKey = key.get(), modelId = model.get() }) {
  /* مفيش مفتاح شخصي؟ بنقرا عن طريق سيرفر التطبيق */
  if (!apiKey) return visionViaWorker({ imageBase64, mimeType, prompt, modelId });
  const ctrl = new AbortController();
  const guard = setTimeout(() => ctrl.abort(), 180000);
  const r = await fetch(`${BASE}/models/${encodeURIComponent(modelId)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: imageBase64 } },
          { text: prompt },
        ],
      }],
      generationConfig: {
        temperature: 0.1,
        topP: 0.9,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
      safetySettings: [
        'HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH',
        'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT',
      ].map(category => ({ category, threshold: 'BLOCK_NONE' })),
    }),
    signal: ctrl.signal,
  }).catch(err => {
    const aborted = !!(err && (err.name === 'AbortError' || /abort/i.test(String(err.message || err))));
    const e = new Error(aborted
      ? 'The model took longer than three minutes. Try again.'
      : 'Could not reach the model. Check your connection and try again.');
    e.route = 'direct';
    e.model = modelId;
    e.detail = (aborted ? 'client timeout 180s · ' : '') + String((err && err.message) || err);
    throw e;
  });
  clearTimeout(guard);
  const body = await r.text();
  if (!r.ok) throw apiError(r.status, body, modelId);
  const data = JSON.parse(body);
  const cand = data.candidates?.[0];
  if (!cand) throw new Error('No reply from the model');
  if (cand.finishReason === 'SAFETY') {
    const e = new Error('The model refused to read the image (safety filter). Try a clearer image.');
    e.detail = 'finishReason=SAFETY · model: ' + modelId;
    throw e;
  }
  const text = (cand.content?.parts || []).map(p => p.text || '').join('\n').trim();
  if (!text) {
    const e = new Error(cand.finishReason === 'MAX_TOKENS' ? 'The reply was cut off before it finished. Try again.' : 'Empty reply \u2014 the model returned no text.');
    e.detail = 'finishReason=' + (cand.finishReason || 'none') + ' · model: ' + modelId;
    throw e;
  }
  let json;
  try { json = extractJson(text); } catch (err) {
    const e = new Error('The reply came back unformatted. Try again; if it repeats, change the model in Settings.');
    e.detail = 'model: ' + modelId + ' · JSON failed · first of reply: ' + text.slice(0, 300);
    throw e;
  }
  return { json, raw: text, model: modelId, usage: data.usageMetadata || null, route: 'direct' };
}

export async function testKey(apiKey = key.get()) {
  if (!apiKey) return { ok: false, message: 'No key saved' };
  try {
    const models = await listModels(apiKey);
    if (!models.length) return { ok: false, message: 'The key works but no models are available' };
    const pick = models.find(m => m.id === model.get()) ? model.get() : models[0].id;
    model.set(pick);
    return { ok: true, message: `Key works \u2014 ${models.length} models available`, models, pick };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}
