/* بيستقبل كود الإعلان من الصفحة الأم ويكتبه جوه الإطار.
   الإطار ليه URL حقيقي على الموقع (/adframe.html)، وده اللي بيخلي شبكة الإعلانات
   تشوف مصدر الزيارة وتطلّع إعلان — الـsrcdoc القديم مكانش ليه URL فكان بيرجع فاضي. */
(function () {
  'use strict';
  var done = false;
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (done || !d || d.type !== 'phai-ad' || typeof d.code !== 'string') return;
    done = true;
    document.open();
    document.write('<!doctype html><html dir="rtl"><head><meta charset="utf-8">' +
      '<style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;font-family:system-ui,sans-serif}</style>' +
      '</head><body>' + d.code + (typeof d.probe === 'string' ? d.probe : '') + '</body></html>');
    document.close();
  }, false);
})();
