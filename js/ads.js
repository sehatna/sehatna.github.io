/* الإعلانات — بتحمّل وحدات أدسترا اللي المدير شغّلها من لوحة التحكم وبتحقنها في
   أماكنها. مفيش أي كود افتراضي جوه الملف ده: لو مفيش وحدات مفعّلة، مفيش أي حاجة بتتحمّل.
   كل مكان بيتحقن مرة واحدة بس عشان مفيش تحميل مكرر أو تبطئة. */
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

  /* يحوّل كود الإعلان (HTML + سكربتات) لعناصر حقيقية بتشتغل */
  function inject(host, code) {
    var box = document.createElement('div');
    box.className = 'ad-inner';
    var scripts = [];
    var html = String(code || '');
    html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, function (m, attrs, body) {
      var src = (attrs.match(/src\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
      scripts.push({ src: src, body: body });
      return '';
    });
    box.innerHTML = html;
    host.appendChild(box);
    scripts.forEach(function (s) {
      var el = document.createElement('script');
      el.async = true;
      if (s.src) el.src = s.src; else el.text = s.body;
      host.appendChild(el);
    });
  }

  function paint(units) {
    var slots = document.querySelectorAll('[data-ad]');
    Array.prototype.forEach.call(slots, function (slot) {
      var name = slot.getAttribute('data-ad');
      if (!name || done[name]) return;
      var mine = units.filter(function (u) { return u.placement === name; });
      if (!mine.length) return;             /* من غير كود: نسيب المكان فاضي زي ما هو */
      done[name] = true;
      slot.innerHTML = '';
      slot.classList.add('has-ad');
      mine.forEach(function (u) { if (u.code) inject(slot, u.code); });
    });
  }

  function load() {
    if (!document.querySelector('[data-ad]')) return;
    Promise.all([
      api('site_settings?select=value&key=eq.ads&limit=1'),
      api('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&enabled=eq.true&order=sort_order.asc')
    ]).then(function (res) {
      var master = (res[0] && res[0][0] && res[0][0].value) || {};
      if (master.enabled === false) return;
      var units = Array.isArray(res[1]) ? res[1] : [];
      if (!units.length) return;
      paint(units);
    });
  }

  window.Ads = { load: load, refresh: function () { done = {}; load(); } };

  function boot() {
    /* بعد ما الصفحة تخلص، من غير ما نعطّل أي حاجة */
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 900);
  }
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
