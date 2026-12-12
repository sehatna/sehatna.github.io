/* صحتنا — service worker: بيخلي الموقع يفتح أوفلاين ويحمّل بسرعة على نت ضعيف.
   استراتيجية: HTML شبكة-أولًا مع نسخة محفوظة، والأصول مخزّن-أولًا مع تحديث في الخلفية. */
const VERSION = 'sehatna-v48';
const CORE = [
  '/js/training.js',
  '/', '/index.html', '/styles.css', '/consent.css', '/fonts/fonts.css',
  '/js/core.js', '/js/lib-bundle.js', '/js/api.js', '/js/charts.js', '/js/ui.js', '/js/supplements.js',
  '/js/admin.js', '/js/admin-panel.js', '/js/admin-extra.js', '/js/ads.js', '/js/seo.js', '/js/auth.js', '/js/inline-edit.js', '/js/academy.js', '/js/pages.js', '/js/consent.js', '/js/app.js', '/js/polish.js', '/js/assistant.js', '/js/reminders.js',
  '/data/qa.json', '/data/academy.json',
  '/logo-192.png', '/logo-512.png', '/manifest.webmanifest',
  '/about.html', '/contact.html', '/privacy.html', '/terms.html', '/disclaimer.html'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    /* بنخزّن اللي نقدر عليه؛ لو ملف واحد فشل مش بنفشل التثبيت كله */
    await Promise.all(CORE.map(async (u) => {
      try { await cache.add(new Request(u, { cache: 'reload' })); } catch (err) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; /* سوبابيز وأي خدمة تانية مش بتتخزن */

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const fresh = await fetch(req);
        /* بنحفظ كل صفحة تحت رابطها هي، مش تحت /index.html، عشان اللي يزور
           /blog/ الأول ما يشوفش المدونة مكان التطبيق وهو أوفلاين */
        if (fresh && fresh.ok) cache.put(req.url, fresh.clone());
        return fresh;
      } catch (err) {
        return (await cache.match(req.url)) ||
               (await cache.match(req, { ignoreSearch: true })) ||
               (await cache.match('/')) ||
               (await cache.match('/index.html')) ||
               new Response('أوفلاين', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    /* الأصول بتتخزن من غير ?v=، فالمقارنة لازم تتجاهل الـquery */
    const hit = await cache.match(req, { ignoreSearch: true });
    /* الشبكة الأول بسقف 3 ثواني، والكاش بديل لو النت قطع.
       قبل كده كان الكاش الأول، وده اللي كان بيخلي أول تحميل بعد أي نشر
       ياخد السكربت القديم لحد ما الصفحة تتعملها reload. */
    try {
      const res = await Promise.race([
        fetch(req),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1200))
      ]);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (hit) return hit;
      return new Response('', { status: 504 });
    }
  })());
});


/* الضغط على الإشعار: بيفتح الموقع أو بيرجع للتاب المفتوح */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { await c.focus(); return; } }
    if (clients.openWindow) await clients.openWindow('/');
  })());
});

