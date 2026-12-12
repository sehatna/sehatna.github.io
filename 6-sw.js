/* صحتنا — service worker: بيخلي الموقع يفتح أوفلاين ويحمّل بسرعة على نت ضعيف.
   استراتيجية: HTML شبكة-أولًا مع نسخة محفوظة (عشان المحتوى يفضل حديث)،
   والأصول الثابتة (CSS/JS/خطوط/صور/داتا) مخزّن-أولًا بمفتاح كامل بالـ?v=
   عشان أي نسخة جديدة تتنزّل مرة واحدة وبعدها الزيارات كلها تيجي من الكاش. */
const VERSION = 'sehatna-v55';
const CORE = [
  '/', '/index.html', '/styles.css', '/consent.css', '/fonts/fonts.css',
  '/js/config.js', '/js/core.js', '/js/lib-bundle.js', '/js/api.js', '/js/charts.js', '/js/ui.js', '/js/supplements.js',
  '/js/admin.js', '/js/admin-panel.js', '/js/admin-extra.js', '/js/ads.js', '/js/seo.js', '/js/auth.js', '/js/inline-edit.js', '/js/pages.js', '/js/consent.js', '/js/mfa.js', '/js/reports.js', '/js/analytics.js', '/js/app.js', '/js/polish.js', '/js/assistant.js', '/js/reminders.js', '/js/training.js', '/js/academy.js',
  '/data/qa.json', '/data/academy.json',
  '/logo-192.png', '/logo-512.png', '/manifest.webmanifest',
  '/about.html', '/contact.html', '/privacy.html', '/terms.html', '/disclaimer.html', '/methodology.html'
];

/* صفحات لوحة التحكم والـAPI ما تتخزنش أبدًا */
function isPrivate(url) {
  return url.pathname.indexOf('/supabase') === 0 ||
         url.pathname.indexOf('/rest/v1') === 0 ||
         url.pathname.indexOf('/auth/v1') === 0 ||
         /(^|\/)admin\.html$/.test(url.pathname);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    /* بنخزّن اللي نقدر عليه؛ لو ملف واحد فشل مش بنفشل التثبيت كله */
    /* ملاحظة: ممنوع {cache:'reload'} جوه service worker — كروم بيرمي TypeError
       وcache.add بيفشل لكل ملف، فالنسخة المحفوظة كانت بتفضل فاضية.
       بنستخدم add عادي على دفعات صغيرة عشان التثبيت ما يتزحمش. */
    for (let i = 0; i < CORE.length; i += 6) {
      const batch = CORE.slice(i, i + 6);
      await Promise.all(batch.map(async (u) => {
        try { await cache.add(u); } catch (err) {}
      }));
    }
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

/* تحديث نسخة الكاش في الخلفية بعد ما نرجّع المحفوظ فورًا */
function revalidate(req, cache) {
  fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
  }).catch(() => {});
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; /* سوبابيز وأي خدمة تانية مش بتتخزن */
  if (isPrivate(url)) return; /* لوحة التحكم والـAPI دايمًا من الشبكة */

  /* التنقّل بين الصفحات: الشبكة الأول بسقف قصير، والكاش بديل فوري */
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const fresh = await Promise.race([
          fetch(req),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))
        ]);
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

  /* الأصول الثابتة: مخزّن-أولًا بمفتاح كامل (بالـ?v=)، والتحديث في الخلفية.
     مفتاح كامل = أي رفع برقم نسخة جديد بيتنزّل مرة واحدة بس، وبعدها الكاش. */
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    if (hit) {
      revalidate(req, cache);
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      /* آخر محاولة: نفس الملف بأي رقم نسخة قديم محفوظ عندنا */
      const any = await cache.match(req, { ignoreSearch: true });
      if (any) return any;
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
