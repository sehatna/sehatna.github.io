/* شريط موافقة الكوكيز — بيخزن الاختيار على جهاز المستخدم */
(function () {
  var KEY = 'phai.consent.v1';
  var BAR_ID = 'phaiConsentBar';
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };

  /* الشريط مش بيظهر غير لما يبقى فيه إعلانات شغالة فعلاً،
     عشان ما نطلبش موافقة على حاجة مش موجودة. */
  function adsRunning() {
    return fetch(SB.url + '/rest/v1/site_settings?select=value&key=eq.ads', {
      headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key }
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      var v = rows && rows[0] ? rows[0].value : null;
      return !!(v && v.enabled === true);
    }).catch(function () { return false; });
  }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return null;
      if (typeof o.essential !== 'boolean') return null;
      return o;
    } catch (e) { return null; }
  }

  function save(ads) {
    var val = { essential: true, ads: !!ads, ts: new Date().toISOString(), v: 1 };
    try { localStorage.setItem(KEY, JSON.stringify(val)); } catch (e) {}
    document.documentElement.setAttribute('data-consent-ads', ads ? 'granted' : 'denied');
    var bar = document.getElementById(BAR_ID);
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    document.documentElement.classList.remove('phc-on');
    document.documentElement.style.removeProperty('--phc-h');
    try {
      document.dispatchEvent(new CustomEvent('phai:consent', { detail: val }));
    } catch (e) {}
    return val;
  }

  function close() {
    var bar = document.getElementById(BAR_ID);
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    document.documentElement.classList.remove('phc-on');
    document.documentElement.style.removeProperty('--phc-h');
  }

  /* بنقيس ارتفاع الشريط عشان زرار المساعد العائم والمحتوى ميتغطوش تحته */
  function syncOffset() {
    var bar = document.getElementById(BAR_ID);
    if (!bar) { document.documentElement.classList.remove('phc-on'); return; }
    document.documentElement.classList.add('phc-on');
    document.documentElement.style.setProperty('--phc-h', Math.round(bar.getBoundingClientRect().height) + 'px');
  }

  function open() {
    var bar = document.getElementById(BAR_ID);
    if (bar) return;
    var wrap = document.createElement('div');
    wrap.id = BAR_ID;
    wrap.className = 'phc-bar';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'موافقة الكوكيز');
    wrap.innerHTML =
      '<div class="phc-in">' +
        '<p class="phc-t">الكوكيز وبياناتك</p>' +
        '<p class="phc-p">تخزين محلي ضروري عشان الموقع يشتغل، وكوكيز إعلانات وقياس عشان الموقع يفضل مجاني. <a href="/privacy.html">التفاصيل</a></p>' +
        '<div class="phc-actions">' +
          '<button type="button" class="phc-btn phc-yes" data-phc="yes">موافق على الكل</button>' +
          '<button type="button" class="phc-btn phc-no" data-phc="no">ضروري فقط</button>' +
          '<button type="button" class="phc-more" data-phc="details">التفاصيل</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    syncOffset();
    window.addEventListener('resize', syncOffset);
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-phc]') : null;
      if (!t) return;
      var kind = t.getAttribute('data-phc');
      if (kind === 'yes') save(true);
      else if (kind === 'no') save(false);
      else if (kind === 'details') window.location.href = '/privacy.html';
    });
  }

  window.PhaiConsent = {
    get: function () { return read(); },
    open: open,
    close: close,
    set: save
  };
  /* أي زر عليه data-consent-open بيفتح الإعدادات — بدل onclick المضمّن (CSP) */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = t && t.closest ? t.closest('[data-consent-open]') : null;
    if (!b) return;
    e.preventDefault();
    if (window.PhaiConsent && window.PhaiConsent.open) window.PhaiConsent.open();
  });

  /* تسجيل الـservice worker من كل صفحة (مش الصفحة الرئيسية بس)،
     عشان الكاش يشتغل من أول زيارة على أي صفحة */
  if ('serviceWorker' in navigator) {
    try {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(function () {});
    } catch (e) {}
  }

  function boot() {
    var c = read();
    document.documentElement.setAttribute('data-consent-ads', c ? (c.ads ? 'granted' : 'denied') : 'unset');
    if (c) return;
    adsRunning().then(function (on) { if (on) open(); });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})();
