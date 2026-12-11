/* الإعلانات — بوابة إطلاق آمنة لشبكة أدسترا.
   قواعد صارمة:
   1) مفيش أي إعلان جوه التطبيق (الملف الصحي، المساعد، المتابعة، الحساب، لوحة التحكم).
      المكان الوحيد هو صفحات المقالات العامة في /blog/.
   2) كود الإعلان بيتشغّل جوه إطار معزول (iframe بـsandbox من غير allow-same-origin)،
      فمستحيل يقرأ localStorage أو الكوكيز أو DOM بتاع الصفحة أو أي بيانات حساب أو صحة.
   3) مفيش أي طلب إعلاني غير لما المستخدم يوافق على «موافق على الكل» من شريط الكوكيز.
   4) مفيش أي كود إعلانات متحط جوه الملف ده: كل الكود جاي من قاعدة البيانات وبيتحط من اللوحة. */
(function () {
  'use strict';
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var done = {};

  function api(path) {
    return fetch(SB.url + '/rest/v1/' + path, {
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key }
    }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }

  /* سطح عام بس: صفحات /blog/ ومفيش أي حالة لوحة إدارة أو حساب */
  function allowedSurface() {
    if (String(location.pathname).indexOf('/blog') !== 0) return false;
    if (document.documentElement.getAttribute('data-admin') === '1') return false;
    return !!document.querySelector('[data-ad]');
  }

  function consentGranted() {
    try {
      var c = window.PhaiConsent && window.PhaiConsent.get ? window.PhaiConsent.get() : null;
      return !!(c && c.ads === true);
    } catch (e) { return false; }
  }

  function frameDoc(code) {
    return '<!doctype html><html dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="referrer" content="no-referrer">' +
      '<style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;font-family:system-ui,sans-serif}</style>' +
      '</head><body>' + String(code || '') + '</body></html>';
  }

  /* كل وحدة إعلان بتتحط في إطارها المعزول لوحدها */
  function inject(slot, code) {
    var f = document.createElement('iframe');
    f.className = 'ad-frame';
    f.setAttribute('title', 'إعلان');
    f.setAttribute('sandbox', 'allow-scripts allow-popups');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.setAttribute('loading', 'lazy');
    f.style.cssText = 'display:block;width:100%;min-height:250px;border:0;margin:0;background:transparent';
    f.srcdoc = frameDoc(code);
    slot.appendChild(f);
  }

  function clearSlots() {
    var slots = document.querySelectorAll('[data-ad]');
    Array.prototype.forEach.call(slots, function (slot) {
      slot.classList.remove('has-ad');
      var frames = slot.querySelectorAll('iframe.ad-frame');
      Array.prototype.forEach.call(frames, function (f) { if (f.parentNode) f.parentNode.removeChild(f); });
    });
    done = {};
  }

  function paint(units) {
    var slots = document.querySelectorAll('[data-ad]');
    Array.prototype.forEach.call(slots, function (slot) {
      var name = slot.getAttribute('data-ad');
      if (!name || done[name]) return;
      var mine = units.filter(function (u) { return u.placement === name && u.code; });
      if (!mine.length) return;             /* من غير كود: نسيب المكان فاضي زي ما هو */
      done[name] = true;
      slot.classList.add('has-ad');
      mine.forEach(function (u) { inject(slot, u.code); });
    });
  }

  function load() {
    if (!allowedSurface()) return;
    if (!consentGranted()) return;          /* رفض أو لسه ما قررش = مفيش أي طلب إعلاني */
    Promise.all([
      api('site_settings?select=value&key=eq.ads&limit=1'),
      api('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&enabled=eq.true&order=sort_order.asc')
    ]).then(function (res) {
      var master = (res[0] && res[0][0] && res[0][0].value) || {};
      if (master.enabled !== true) return;  /* لازم تفعيل صريح من اللوحة */
      var units = Array.isArray(res[1]) ? res[1] : [];
      if (!units.length) return;
      paint(units);
    });
  }

  window.Ads = { load: load, clear: clearSlots, allowedSurface: allowedSurface, consentGranted: consentGranted };

  /* لو المستخدم غيّر موافقته: نشيل الإعلانات فورًا أو نحمّلها */
  document.addEventListener('phai:consent', function (e) {
    var ads = !!(e && e.detail && e.detail.ads);
    if (!ads) clearSlots();
    else load();
  });

  function boot() {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 900);
  }
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
