/* سكربتات الأدمن بتتحمّل عند الحاجة بس: على مسار #/admin، أو لحساب مسجّل دخول بعد ما الصفحة تخلص.
   الزائر العادي مش بينزّل 87 كيلو ولا 3 طلبات. */
(function () {
  var FILES = ['/js/admin.js?v=20261218a', '/js/admin-panel.js?v=20261218a', '/js/admin-extra.js?v=20261218a'];
  var started = false;
  function isAdminRoute() { return /^#\/admin/.test(location.hash || ''); }
  function hasSession() { try { return !!JSON.parse(localStorage.getItem('phai.v1.session') || 'null'); } catch (e) { return false; } }
  function after() {
    if (isAdminRoute() && window.App && window.App.rerender) window.App.rerender();
  }
  function load() {
    if (started) return;
    started = true;
    var i = 0;
    (function next() {
      if (i >= FILES.length) { after(); return; }
      var el = document.createElement('script');
      el.src = FILES[i++];
      el.async = false;
      el.onload = el.onerror = next;
      document.body.appendChild(el);
    })();
  }
  function boot() {
    if (isAdminRoute()) { load(); return; }
    if (!hasSession()) return;
    if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 2500 });
    else setTimeout(load, 1200);
  }
  window.addEventListener('hashchange', function () { if (isAdminRoute()) load(); });
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
