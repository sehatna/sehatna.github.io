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
