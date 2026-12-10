/* MedLens service worker — التطبيق والبيانات محفوظين للعمل من غير نت، وكمان استقبال الصور المشاركة */
const VERSION = 'medlens-v10';
const SHARE_CACHE = 'medlens-share';

const SHELL = [
  './',
  'index.html',
  '2-styles.css',
  '3-icon.svg',
  '4-manifest.webmanifest',
  '5-app.js',
  '6-core.js',
  '7-gemini.js',
  '8-prompts.js',
  '9-render.js',
  '10-search.js',
  '1-15-icon-192.png',
  '2-16-icon-512.png',
  '3-17-icon-maskable-512.png',
  '4-18-apple-touch-icon.png',
];

/* بيانات ICD-10 والأدوية — بتتحفظ مرة واحدة وتشتغل أوفلاين بعد كده */
const DATA = ['11-icd10_ar.json', '12-icd10_en.json', '13-drugs.json'];

/* محرك القراءة — بيتحفظ أول مرة يتستخدم وبعد كده بيشتغل أوفلاين */
const TESS = ['1-tess.js', '2-tess-worker.js', '3-tess-core.wasm.js', '4-ara.traineddata.gz', '5-eng.traineddata.gz'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.allSettled(SHELL.map(u => cache.add(new Request(u, { cache: 'reload' }))));
    await Promise.allSettled(DATA.map(u => cache.add(new Request(u, { cache: 'reload' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION && k !== SHARE_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  /* مشاركة صورة من تطبيق تاني */
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      const back = new URL('./?shared=1', self.registration.scope).href;
      try {
        const form = await req.formData();
        const file = form.get('image');
        if (file && file.size) {
          const cache = await caches.open(SHARE_CACHE);
          await cache.put(
            new URL('./shared-image', self.registration.scope).href,
            new Response(file, { headers: { 'content-type': file.type || 'image/png' } })
          );
        }
        return Response.redirect(back, 303);
      } catch (e) {
        return Response.redirect(back, 303);
      }
    })());
    return;
  }

  if (req.method !== 'GET') return;
  if (url.origin !== location.origin) return;   /* خطوط جوجل ومحرك Tesseract بيفضلوا نت */

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);

    if (hit) return hit;                       /* الكاش الأول: أسرع وبيشتغل أوفلاين */
    const res = await network;
    if (res) return res;
    if (req.mode === 'navigate') {
      const shell = await cache.match('index.html', { ignoreSearch: true }) || await cache.match('./', { ignoreSearch: true });
      if (shell) return shell;
    }
    return new Response('أوفلاين', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  })());
});
