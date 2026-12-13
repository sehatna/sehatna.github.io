(function () {
  /* بعض المتصفحات الداخلية (تليجرام/انستجرام على iOS) بتمنع localStorage وترمي استثناء.
     من غير الحماية دي الصفحة كلها بتقع على شاشة خطأ، فبنستبدله بمخزن في الذاكرة. */
  function guard(name) {
    var ok = true;
    try { var s = window[name]; s.setItem('__phai_t', '1'); s.removeItem('__phai_t'); } catch (e) { ok = false; }
    if (ok) return;
    var mem = {};
    var shim = {
      getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[String(k)] = String(v); },
      removeItem: function (k) { delete mem[String(k)]; },
      clear: function () { mem = {}; },
      key: function (i) { return Object.keys(mem)[i] || null; }
    };
    Object.defineProperty(shim, 'length', { get: function () { return Object.keys(mem).length; } });
    try { Object.defineProperty(window, name, { configurable: true, get: function () { return shim; } }); } catch (e) {}
  }
  guard('localStorage');
  guard('sessionStorage');
})();
/* نواة مشتركة — المكان الوحيد لـ esc() وإعدادات Supabase.
   كانت مكررة في 9 ملفات (esc) و12 ملف (إعدادات)، وأي تعديل في واحدة كان بيسيب الباقي. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };

  window.PhaiCore = { esc: esc, SB: SB };
})();
