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

  /* سكربت ثابت (نفس النص بالحرف) بيسأل كل ١.٥ ثانية (لحد ٧ مرات): الإعلان اترسم فعلًا ولا الشبكة ردت فاضي؟
     المساحة مقفولة من الأول، وبتتفتح بس لما ييجي «filled»، ولو الشبكة ردت فاضي بتفضل مقفولة. */
  var PROBE = '<script>(function(){var n=0,t=setInterval(function(){n++;var ok=false,i;var im=document.body.getElementsByTagName("img");for(i=0;i<im.length;i++){if(im[i].naturalWidth>0){ok=true;break;}}if(!ok){var fr=document.body.getElementsByTagName("iframe");for(i=0;i<fr.length;i++){var sc=fr[i].getAttribute("src")||"";if(sc&&sc!=="about:blank"){ok=true;break;}}}if(!ok&&(document.body.innerText||"").replace(/\\s+/g,"").length>3){ok=true;}if(ok){clearInterval(t);try{parent.postMessage("phai-ad:filled:"+(window.name||""),"*");}catch(e){}}else if(n>=7){clearInterval(t);try{parent.postMessage("phai-ad:empty:"+(window.name||""),"*");}catch(e){}}},1500);})();<\/script>';

  function frameDoc(code) {
    return '<!doctype html><html dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="referrer" content="no-referrer">' +
      '<style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;font-family:system-ui,sans-serif}</style>' +
      '</head><body>' + String(code || '') + PROBE + '</body></html>';
  }

  /* كل وحدة إعلان بتتحط في إطارها المعزول لوحدها */
  function inject(slot, code) {
    var f = document.createElement('iframe');
    f.className = 'ad-frame';
    f.setAttribute('title', 'إعلان');
    f.setAttribute('sandbox', 'allow-scripts allow-popups');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.style.cssText = 'display:block;width:100%;min-height:250px;border:0;margin:0;background:transparent';
    f.name = 'ad-' + (slot.getAttribute('data-ad') || '');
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
      /* المساحة بتفضل مقفولة لحد ما الإطار يقول إن كرييتيف اترسم فعلًا */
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

  /* رد الإطار: لو مفيش إعلان حقيقي، نخفي المساحة عشان مفيش فراغ في نص المقال */
  window.addEventListener('message', function (e) {
    var d = String((e && e.data) || '');
    if (d.indexOf('phai-ad:') !== 0) return;
    var parts = d.split(':');
    var name = String(parts[2] || '').replace(/^ad-/, '');
    if (!name) return;
    var slot = document.querySelector('[data-ad="' + name + '"]');
    if (!slot) return;
    if (parts[1] === 'filled') { slot.classList.add('has-ad'); slot.classList.remove('ad-empty'); }
    else { slot.classList.remove('has-ad'); slot.classList.add('ad-empty'); }
  });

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
