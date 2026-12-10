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
  if (status === 400 && /API key not valid/i.test(detail)) return 'المفتاح غلط أو مش مفعّل. راجع المفتاح من AI Studio.';
  if (status === 400 && /API key expired/i.test(detail)) return 'المفتاح انتهت صلاحيته. اعمل مفتاح جديد من AI Studio.';
  if (status === 400 && /(too large|exceeds|payload size)/i.test(detail)) return 'الصورة كبيرة على الرفع. جرب صورة أصغر.';
  if (status === 403 && /(SERVICE_DISABLED|has not been used|is disabled|not enabled)/i.test(detail)) return 'خدمة Gemini مش مفعّلة على المشروع اللي المفتاح بتاعه.';
  if (status === 403) return 'المفتاح مش مسموح له بالخدمة دي.';
  if (status === 429) return 'تعدّيت حد الاستخدام المجاني دلوقتي. استنى دقيقة وجرب تاني.';
  if (status === 404) return 'الموديل مش متاح على المفتاح ده — غالبًا اتقفل. اضغط «احفظ واختبر» في الإعدادات وهو هيختار موديل شغال.';
  if (status >= 500) return 'سيرفر جوجل مشغول. جرب تاني بعد شوية.';
  return 'مقدرتش أقرا الصورة. جرب تاني.';
}

function apiError(status, body, modelId) {
  const detail = providerMessage(body);
  const e = new Error(friendly(status, detail));
  e.status = status;
  e.route = 'direct';
  e.model = modelId || '';
  e.detail = ['HTTP ' + status, modelId ? 'الموديل: ' + modelId : '', detail].filter(Boolean).join(' · ');
  return e;
}

export async function listModels(apiKey = key.get()) {
  if (!apiKey) throw new Error('مفيش مفتاح');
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
  if (start === -1 || end === -1) throw new Error('الرد مش JSON');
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
  return route === 'worker' ? 'سيرفر التطبيق المشترك (بدون مفتاح)' : 'مفتاحك الشخصي على الجهاز';
}

/* من غير مفتاح على الجهاز: الصورة بتروح لسيرفر التطبيق، والسيرفر هو اللي بيكلم جوجل */
async function visionViaWorker({ imageBase64, mimeType = 'image/jpeg', prompt, modelId }) {
  let r, body;
  /* سقف ١٢٠ ثانية: الخط بالإيد والقراية على السيرفر ممكن توصل دقيقة، فمش بنقطع قبل كده */
  const ctrl = new AbortController();
  const guard = setTimeout(() => ctrl.abort(), 120000);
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
      ? 'السيرفر خد وقت أطول من دقيقتين. جرب تاني، ولو اتكرر جرّب صورة أوضح.'
      : 'مش قادر أوصل لسيرفر التطبيق. اتأكد من النت وجرب تاني.');
    e.route = 'worker';
    e.detail = (aborted ? 'client timeout 120s · ' : 'worker unreachable · ') + String((err && err.message) || err);
    throw e;
  }
  clearTimeout(guard);
  let data = {};
  try { data = JSON.parse(body); } catch {}
  if (!r.ok) {
    const e = new Error(
      data.error === 'no_key' ? 'سيرفر التطبيق لسه مش متظبط. استعمل «قراءة بدون مفتاح» دلوقتي، أو جرب تاني بعد شوية.'
        : data.error === 'unauthorized' ? 'توكن التطبيق على السيرفر مش مظبوط.'
          : (data.message_ar || 'سيرفر التطبيق مردّش. جرب تاني بعد شوية.')
    );
    e.route = 'worker';
    e.status = data.status || r.status;
    e.model = data.model || modelId;
    e.detail = data.detail || ('HTTP ' + r.status + ' · worker · ' + (data.error || ''));
    throw e;
  }
  if (!data || !data.json) {
    const e = new Error('رد السيرفر مش مفهوم. جرب تاني.');
    e.route = 'worker';
    e.detail = 'worker 200 بلا json · ' + String(body || '').slice(0, 300);
    throw e;
  }
  return { json: data.json, raw: data.raw || '', model: data.model || modelId, usage: data.usage || null, route: 'worker' };
}

export async function vision({ imageBase64, mimeType = 'image/jpeg', prompt, apiKey = key.get(), modelId = model.get() }) {
  /* مفيش مفتاح شخصي؟ بنقرا عن طريق سيرفر التطبيق */
  if (!apiKey) return visionViaWorker({ imageBase64, mimeType, prompt, modelId });
  const ctrl = new AbortController();
  const guard = setTimeout(() => ctrl.abort(), 120000);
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
      ? 'جوجل خد وقت أطول من دقيقتين. جرب تاني.'
      : 'مش قادر توصل لجوجل. اتأكد من النت وجرب تاني.');
    e.route = 'direct';
    e.model = modelId;
    e.detail = (aborted ? 'client timeout 120s · ' : '') + String((err && err.message) || err);
    throw e;
  });
  clearTimeout(guard);
  const body = await r.text();
  if (!r.ok) throw apiError(r.status, body, modelId);
  const data = JSON.parse(body);
  const cand = data.candidates?.[0];
  if (!cand) throw new Error('مفيش رد من الموديل');
  if (cand.finishReason === 'SAFETY') {
    const e = new Error('الموديل رفض يقرا الصورة (فلتر أمان). جرب صورة أوضح.');
    e.detail = 'finishReason=SAFETY · الموديل: ' + modelId;
    throw e;
  }
  const text = (cand.content?.parts || []).map(p => p.text || '').join('\n').trim();
  if (!text) {
    const e = new Error(cand.finishReason === 'MAX_TOKENS' ? 'الرد اتقطع قبل ما يخلص. جرب تاني.' : 'الرد فاضي — الموديل مرجّعش نص.');
    e.detail = 'finishReason=' + (cand.finishReason || 'none') + ' · الموديل: ' + modelId;
    throw e;
  }
  let json;
  try { json = extractJson(text); } catch (err) {
    const e = new Error('الرد رجع مش منظّم. جرب تاني، ولو اتكرر غيّر الموديل من الإعدادات.');
    e.detail = 'الموديل: ' + modelId + ' · JSON فشل · أول الرد: ' + text.slice(0, 300);
    throw e;
  }
  return { json, raw: text, model: modelId, usage: data.usageMetadata || null, route: 'direct' };
}

export async function testKey(apiKey = key.get()) {
  if (!apiKey) return { ok: false, message: 'مفيش مفتاح محفوظ' };
  try {
    const models = await listModels(apiKey);
    if (!models.length) return { ok: false, message: 'المفتاح شغال بس مفيش موديلات متاحة' };
    const pick = models.find(m => m.id === model.get()) ? model.get() : models[0].id;
    model.set(pick);
    return { ok: true, message: `المفتاح شغال — ${models.length} موديل متاح`, models, pick };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}
