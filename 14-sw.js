/* MedLens service worker — التطبيق والبيانات محفوظين للعمل من غير نت، وكمان استقبال الصور المشاركة */
const VERSION = 'medlens-v55';

const SHELL = [
  './',
  'index.html',
  '2-styles.css',
  'medlens-icon.svg',
  '4-manifest.webmanifest',
  '5-app.js',
  '6-core.js',
  '7-gemini.js',
  '8-prompts.js',
  '9-render.js',
  '10-search.js',
  '15-label.js',
  '16-tests.js',
  '17-labs.js', '19-barcode.js', '20-dose.js', '21-ranges.js', '22-body.js', '23-home.js', '24-i18n.js', '25-icons.js',
  'body-figure.png',
  'medlens-icon-192.png',
  'medlens-icon-512.png',
  'medlens-icon-maskable-512.png',
  'medlens-apple-touch-180.png',
  'medlens-favicon-32.png',
  'medlens-favicon-16.png',
];

/* بيانات ICD-10 والأدوية — بتتحفظ مرة واحدة وتشتغل أوفلاين بعد كده */
const DATA = ['11-icd10_ar.json', '12-icd10_en.json', '13-drugs.json', '16-tests.json', '20-doses.json', '21-ranges.json', '22-body.json'];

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
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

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
    return new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  })());
});
