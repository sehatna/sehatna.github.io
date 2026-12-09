/* أكاديمية اللياقة: ٢٥ درس على ٥ مستويات، بمصدر لكل درس وتتبع إنجاز محلي */
(function () {
  'use strict';
  var KEY = 'phai.v1.academy';
  var data = null, st = { level: 0, item: null, err: '' };
  var icon = function (n) { return window.UI.icon(n); };

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function done() { try { return JSON.parse(localStorage.getItem(KEY) || '{"done":[]}').done || []; } catch (e) { return []; } }
  function setDone(list) { try { localStorage.setItem(KEY, JSON.stringify({ done: list })); } catch (e) {} }

  function render() {
    if (!data) return '<h1 class="page-title">أكاديمية اللياقة</h1><p class="sub">بجيب الدروس…</p>';
    if (st.item) return lessonView(st.item);
    var d = done();
    var total = data.items.length;
    var pct = Math.round(d.length / total * 100);
    var html = '<h1 class="page-title">أكاديمية اللياقة</h1>' +
      '<p class="sub">٢٥ درس قصير على ٥ مستويات، من أول خطوة لحد بناء روتين مستدام. كل درس بمصدره وتاريخ مراجعته.</p>' +
      '<div class="acad-prog"><div class="acad-prog-top"><span>خلصت ' + arNum(d.length) + ' من ' + arNum(total) + ' درس</span><b>' + arNum(pct) + '٪</b></div>' +
      '<div class="progress"><span style="width:' + pct + '%"></span></div></div>';

    html += '<div class="acad-levels">' + data.levels.map(function (lname, i) {
      var n = data.items.filter(function (x) { return x.level === i + 1; }).length;
      var dn = data.items.filter(function (x) { return x.level === i + 1 && d.indexOf(x.id) > -1; }).length;
      return '<button type="button" class="acad-level' + (st.level === i + 1 ? ' on' : '') + '" data-level="' + (i + 1) + '">' +
        '<b>' + esc(lname) + '</b><span>' + dn + ' / ' + n + ' درس</span></button>';
    }).join('') + '</div>';

    var list = data.items.filter(function (x) { return !st.level || x.level === st.level; });
    html += '<div class="grid cols-2" style="align-items:start">' + list.map(function (a) {
      var isDone = d.indexOf(a.id) > -1;
      return '<button type="button" class="card acad-card' + (isDone ? ' is-done' : '') + '" data-lesson="' + a.id + '">' +
        '<div class="acad-card-top"><span class="acad-chip">' + esc(a.levelName) + '</span>' +
        (isDone ? '<span class="acad-done">' + icon('check') + 'خلصته</span>' : '') + '</div>' +
        '<b>' + esc(a.title) + '</b>' +
        '<span class="acad-sum">' + esc(a.summary) + '</span>' +
        '<span class="acad-meta">قراءة ' + arNum(a.minutes) + ' دقايق · ' + arNum(a.sections.length) + ' أجزاء</span></button>';
    }).join('') + '</div>';
    return html;
  }

  function lessonView(a) {
    var d = done();
    var isDone = d.indexOf(a.id) > -1;
    var idx = data.items.indexOf(a);
    var next = data.items[idx + 1];
    return '<button type="button" class="aiw-back acad-back" data-back="1">→ رجوع للأكاديمية</button>' +
      '<h1 class="page-title">' + esc(a.title) + '</h1>' +
      '<p class="sub">' + esc(a.levelName) + ' · قراءة ' + arNum(a.minutes) + ' دقايق</p>' +
      '<article class="card">' + a.sections.map(function (s) {
        return '<div class="acad-sec"><h3>' + esc(s.h) + '</h3><p>' + esc(s.body) + '</p></div>';
      }).join('') +
        '<div class="acad-take"><b>أهم ٣ نقط</b><ul>' + a.takeaways.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="sup-src">المصدر: <a href="' + esc(a.source.url) + '" target="_blank" rel="noopener nofollow">' + esc(a.source.name) + '</a><span> · آخر مراجعة ' + esc(a.reviewed) + '</span></div>' +
        '<div class="form-actions" style="justify-content:flex-start">' +
          '<button type="button" class="btn ' + (isDone ? 'btn-ghost' : 'btn-primary') + '" data-mark="' + a.id + '">' + (isDone ? 'شيل علامة الإنجاز' : 'علّمه كمكتمل') + '</button>' +
          (next ? '<button type="button" class="btn btn-ghost" data-lesson="' + next.id + '">الدرس اللي بعده →</button>' : '') +
        '</div>' +
      '</article>';
  }

  function paint() {
    var view = document.getElementById('view');
    if (!view) return;
    view.innerHTML = render();
    bind();
  }

  function bind() {
    var view = document.getElementById('view');
    if (!view) return;
    view.querySelectorAll('[data-level]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lv = Number(b.getAttribute('data-level'));
        st.level = st.level === lv ? 0 : lv;
        paint();
      });
    });
    view.querySelectorAll('[data-lesson]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-lesson');
        st.item = data.items.filter(function (x) { return x.id === id; })[0] || null;
        paint();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    view.querySelectorAll('[data-back]').forEach(function (b) {
      b.addEventListener('click', function () { st.item = null; paint(); window.scrollTo({ top: 0 }); });
    });
    view.querySelectorAll('[data-mark]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-mark');
        var d = done();
        var i = d.indexOf(id);
        if (i > -1) d.splice(i, 1); else d.push(id);
        setDone(d);
        paint();
      });
    });
  }

  window.AcademyPage = {
    render: function () { return render(); },
    mount: function () {
      if (data) { paint(); return; }
      fetch('/data/academy.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
        .then(function (j) { data = j; paint(); })
        .catch(function () {
          var v = document.getElementById('view');
          if (v) v.innerHTML = '<h1 class="page-title">أكاديمية اللياقة</h1><p class="sub">مش قادر أحمّل الدروس دلوقتي.</p>';
        });
    }
  };
})();
