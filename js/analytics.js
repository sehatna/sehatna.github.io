/* تحليلات Cloudflare (بدون كوكيز) — بتحمّل الـbeacon مرة واحدة من مكان مشترك.
   بنحقن الوسم بنفسه عشان الـtoken يفضل في مكان واحد بس. */
(function () {
  try {
    if (window.__cfAnalyticsLoaded) return;
    window.__cfAnalyticsLoaded = 1;
    var s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token":"ca3fedd498884e449fc7abe8910e221c"}');
    s.async = true;
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();
