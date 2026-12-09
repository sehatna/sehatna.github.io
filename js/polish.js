/* لمسات بصرية: ظهور تدريجي للكروت + إخفاء الـ skeleton بعد أول رسم. مش بيغيّر أي منطق. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }) : null;

  function decorate(root) {
    if (reduce) return;
    var kids = root.querySelectorAll(':scope > .card, :scope > .hero, :scope > .quick-grid > .quick, :scope > .grid > .card, :scope > .split > .grid > .card');
    var n = 0;
    kids.forEach(function (el) {
      if (el.classList.contains('reveal') || n > 10) return;
      el.classList.add('reveal');
      n++;
      if (io) io.observe(el); else el.classList.add('in');
    });
  }

  /* شريط تقدم رفيع أعلى الصفحة */
  function scrollBar() {
    var bar = document.createElement('div');
    bar.className = 'scrollbar-top';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var raf = 0;
    function update() {
      raf = 0;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      bar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      bar.classList.toggle('on', pct > 0.02 && pct < 0.995);
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* حركة خفيفة لأرقام الإحصائيات (مرة واحدة عند أول ظهور) */
  function countUp(root) {
    if (reduce) return;
    var els = root.querySelectorAll('.stat-value, .dc-v');
    els.forEach(function (el) {
      var node = null;
      for (var i = 0; i < el.childNodes.length; i++) {
        if (el.childNodes[i].nodeType === 3 && /\d/.test(el.childNodes[i].nodeValue)) { node = el.childNodes[i]; break; }
      }
      if (!node) return;
      var raw = node.nodeValue;
      var m = raw.match(/-?\d+(\.\d+)?/);
      if (!m) return;
      var target = parseFloat(m[0]);
      if (!isFinite(target) || target === 0) return;
      var decimals = (m[0].split('.')[1] || '').length;
      var t0 = 0, dur = 620;
      function step(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur);
        var eased = 1 - Math.pow(1 - k, 3);
        node.nodeValue = raw.replace(m[0], (target * eased).toFixed(decimals));
        if (k < 1) requestAnimationFrame(step);
        else node.nodeValue = raw;
      }
      node.nodeValue = raw.replace(m[0], (0).toFixed(decimals));
      requestAnimationFrame(step);
      /* أمان: لو الصفحة في الخلفية والأنيميشن وقف، نرجّع الرقم الأصلي */
      setTimeout(function () { node.nodeValue = raw; }, 1200);
    });
  }

  function boot() {
    scrollBar();
    var view = document.getElementById('view');
    if (!view) return;
    var mo = new MutationObserver(function () {
      if (!view.dataset.rendered) return;
      decorate(view);
      countUp(view);
      mo.disconnect();
      /* بعد أول رسم: لو لسه فيه كروت مخفية (مثلاً فوق الشاشة) نوريها بعد لحظة */
      setTimeout(function () {
        view.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight) el.classList.add('in');
        });
      }, 420);
    });
    mo.observe(view, { childList: true, subtree: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
