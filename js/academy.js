/* أكاديمية اللياقة — مسار تعليمي متدرّج (٤ مستويات · ٢٠ درس · ٣٧ سؤال تقييم).
   التقدّم: الدرس اللي بعده بيفتح لما تجاوب أسئلة الدرس صح، والشارة بتفتح بإكمال المستوى.
   كل درس بمصادره، والتقدّم محفوظ محليًا على نفس الجهاز. */
(function () {
  'use strict';
  var KEY = 'phai.v1.academy.v2';
  var esc = window.PhaiCore.esc;
  var data = null, st = { lesson: null, answers: {}, msg: '', err: '' };
  var icon = function (n) { return (window.UI && window.UI.icon) ? window.UI.icon(n) : ''; };

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function prog() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{"passed":[]}'); } catch (e) { return { passed: [] }; }
  }
  function saveProg(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  function passed() { return prog().passed || []; }
  function isPassed(id) { return passed().indexOf(id) > -1; }

  /* الدرس مفتوح لو هو الأول في مساره أو اللي قبله عدّى */
  function lessonsOf(levelId) {
    return data.lessons.filter(function (l) { return l.level === levelId; }).sort(function (a, b) { return a.order - b.order; });
  }
  function isUnlocked(l) {
    var all = data.lessons.slice().sort(function (a, b) {
      var la = data.levels.filter(function (x) { return x.id === a.level; })[0] || {};
      var lb = data.levels.filter(function (x) { return x.id === b.level; })[0] || {};
      return (la.order || 0) - (lb.order || 0) || a.order - b.order;
    });
    var i = all.indexOf(l);
    if (i <= 0) return true;
    return isPassed(all[i - 1].id);
  }
  function levelDone(levelId) {
    var ls = lessonsOf(levelId);
    return ls.length > 0 && ls.every(function (l) { return isPassed(l.id); });
  }
  function firstOpenLesson() {
    var all = data.lessons.slice().sort(function (a, b) {
      var la = data.levels.filter(function (x) { return x.id === a.level; })[0] || {};
      var lb = data.levels.filter(function (x) { return x.id === b.level; })[0] || {};
      return (la.order || 0) - (lb.order || 0) || a.order - b.order;
    });
    for (var i = 0; i < all.length; i++) if (!isPassed(all[i].id)) return all[i];
    return all[all.length - 1];
  }

  function srcList(ids) {
    if (!ids || !ids.length) return '';
    var out = ids.map(function (id) {
      var s = (data.sources || []).filter(function (x) { return x.id === id; })[0];
      return s ? '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>' : '';
    }).filter(Boolean).join('');
    return out ? '<ul class="ac2-src">' + out + '</ul>' : '';
  }

  /* ---------- الشاشة الرئيسية ---------- */
  function render() {
    if (!data) return '<h1 class="page-title">أكاديمية اللياقة</h1><p class="sub">بجيب المسار…</p>';
    if (st.lesson) return lessonView(st.lesson);

    var total = data.lessons.length, done = passed().length;
    var pct = Math.round(done / total * 100);
    var next = firstOpenLesson();
    var h = '<h1 class="page-title">أكاديمية اللياقة</h1>' +
      '<p class="sub">مسار تعليمي متدرّج: ٤ مستويات و٢٠ درس. كل درس بيشرح فكرة، وبعده أسئلة صغيرة، والدرس اللي بعده بيفتح لما تجاوب صح.</p>';

    h += '<div class="ac2-prog"><div class="ac2-prog-top"><span>خلصت ' + arNum(done) + ' من ' + arNum(total) + ' درس</span><b>' + arNum(pct) + '٪</b></div>' +
      '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
      (next && !isPassed(next.id) ? '<div class="ac2-next"><span>الدرس الجاي ليك</span><b>' + esc(next.title_ar) + '</b>' +
        '<button type="button" class="btn btn-primary btn-sm" data-ac2-open="' + esc(next.id) + '">ابدأ الدرس</button></div>' : '') +
      '</div>';

    h += data.levels.slice().sort(function (a, b) { return a.order - b.order; }).map(function (lv) {
      var ls = lessonsOf(lv.id);
      var dn = ls.filter(function (l) { return isPassed(l.id); }).length;
      var doneLv = levelDone(lv.id);
      var open = ls.length > 0 && isUnlocked(ls[0]);
      return '<section class="card ac2-lv' + (open ? '' : ' locked') + '">' +
        '<div class="ac2-lv-head">' +
        '<div class="ac2-lv-t"><b>' + esc(lv.title_ar) + '</b>' +
        '<span class="ac2-lv-goal">' + esc(lv.goal_ar) + '</span></div>' +
        '<div class="ac2-lv-meta">' + arNum(dn) + '/' + arNum(ls.length) + ' درس · ' + esc(lv.days_ar || '') + '</div>' +
        (doneLv ? '<span class="ac2-badge">' + icon('check') + esc(lv.badge_ar || 'شارة المستوى') + '</span>' : '') +
        '</div>' +
        '<ol class="ac2-list">' + ls.map(function (l) {
          var ok = isPassed(l.id), unlocked = isUnlocked(l);
          return '<li class="ac2-item' + (ok ? ' is-done' : '') + (unlocked ? '' : ' is-locked') + '">' +
            '<button type="button" class="ac2-btn" data-ac2-open="' + esc(l.id) + '"' + (unlocked ? '' : ' disabled aria-disabled="true"') + '>' +
            '<span class="ac2-n">' + (ok ? icon('check') : unlocked ? arNum(l.order) : '🔒') + '</span>' +
            '<span class="ac2-tt"><b>' + esc(l.title_ar) + '</b><span>' + esc(l.goal_ar) + '</span></span>' +
            '<span class="ac2-min">' + arNum(l.minutes) + ' د</span>' +
            '</button></li>';
        }).join('') + '</ol></section>';
    }).join('');

    h += '<div class="card ac2-how"><div class="card-head"><span class="card-icon">' + icon('info') + '</span><h2>المسار بيشتغل إزاي</h2></div>' +
      '<ul class="ac2-ul">' + (data.meta.how_it_works_ar || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      ((data.meta.notes_ar || []).length ? '<p class="ac2-note">' + esc(data.meta.notes_ar.join(' ')) + '</p>' : '') + '</div>';
    return h;
  }

  /* ---------- الدرس ---------- */
  function lessonView(l) {
    var c = l.content_ar || {};
    var answers = st.answers[l.id] || {};
    var ok = isPassed(l.id);
    var h = '<button type="button" class="aiw-back acad-back" data-ac2-back="1">→ رجوع للمسار</button>' +
      '<h1 class="page-title">' + esc(l.title_ar) + '</h1>' +
      '<p class="sub">' + esc(l.goal_ar) + ' · قراءة ' + arNum(l.minutes) + ' دقيقة</p>';

    h += '<article class="card ac2-lesson">';
    h += (c.intro_ar || []).map(function (x) { return '<p class="ac2-p">' + esc(x) + '</p>'; }).join('');
    if (c.points_ar && c.points_ar.length) {
      h += '<h3 class="ac2-h3">النقط الأساسية</h3><ul class="ac2-ul">' +
        c.points_ar.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    }
    if (c.practice_ar) h += '<div class="ac2-practice"><b>جرّب دلوقتي</b><p>' + esc(c.practice_ar) + '</p></div>';
    h += '<h3 class="ac2-h3">أسئلة الدرس</h3>';
    h += (l.quiz || []).map(function (q, qi) {
      var chosen = answers[qi];
      return '<div class="ac2-q" data-q="' + qi + '">' +
        '<div class="ac2-q-h">' + arNum(qi + 1) + '. ' + esc(q.q) + '</div>' +
        '<div class="ac2-opts">' + (q.options || []).map(function (op, oi) {
          var cls = 'ac2-opt';
          if (chosen != null) {
            if (oi === q.answer) cls += ' ok';
            else if (oi === chosen) cls += ' no';
          }
          return '<button type="button" class="' + cls + '" data-ac2-ans="' + qi + '" data-ac2-val="' + oi + '"' +
            (chosen != null ? ' disabled' : '') + '>' + esc(op) + '</button>';
        }).join('') + '</div>' +
        (chosen != null ? '<div class="ac2-exp">' + esc(q.explain_ar || '') + '</div>' : '') +
        '</div>';
    }).join('');
    if (st.msg) h += '<div class="ac2-msg">' + esc(st.msg) + '</div>';
    h += '<div class="ac2-actions">' +
      '<button type="button" class="btn btn-primary" data-ac2-check="' + esc(l.id) + '">صحّح إجاباتي</button>' +
      (ok ? '<span class="ac2-donechip">' + icon('check') + 'خلصت الدرس ده</span>' : '') +
      '</div>';
    var src = srcList(l.sources);
    if (src) h += '<div class="ac2-srcbox"><b>مصادر الدرس</b>' + src + '</div>';
    h += '</article>';
    return h;
  }

  /* ---------- الأحداث ---------- */
  function paint() {
    var view = document.getElementById('view');
    if (!view) return;
    view.innerHTML = render();
    wire(view);
  }
  function wire(view) {
    view.querySelectorAll('[data-ac2-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-ac2-open');
        st.lesson = data.lessons.filter(function (l) { return l.id === id; })[0] || null;
        st.msg = '';
        if (!st.answers[id]) st.answers[id] = {};
        paint();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    view.querySelectorAll('[data-ac2-back]').forEach(function (b) {
      b.addEventListener('click', function () { st.lesson = null; st.msg = ''; paint(); });
    });
    view.querySelectorAll('[data-ac2-ans]').forEach(function (b) {
      b.addEventListener('click', function () {
        var l = st.lesson; if (!l) return;
        var qi = b.getAttribute('data-ac2-ans');
        if (!st.answers[l.id]) st.answers[l.id] = {};
        st.answers[l.id][qi] = Number(b.getAttribute('data-ac2-val'));
        paint();
      });
    });
    view.querySelectorAll('[data-ac2-check]').forEach(function (b) {
      b.addEventListener('click', function () {
        var l = st.lesson; if (!l) return;
        var ans = st.answers[l.id] || {};
        var qs = l.quiz || [];
        var answered = qs.filter(function (q, i) { return ans[i] != null; }).length;
        if (answered < qs.length) { st.msg = 'لسه فيه أسئلة مجاوبتهاش (' + arNum(answered) + ' من ' + arNum(qs.length) + ').'; paint(); return; }
        var right = qs.filter(function (q, i) { return ans[i] === q.answer; }).length;
        if (right === qs.length) {
          var p = prog();
          if ((p.passed || []).indexOf(l.id) === -1) { p.passed = (p.passed || []).concat([l.id]); saveProg(p); }
          st.msg = 'تمام! جاوبت ' + arNum(right) + ' من ' + arNum(qs.length) + ' صح. الدرس اللي بعده اتفتح.';
        } else {
          st.msg = 'جاوبت ' + arNum(right) + ' من ' + arNum(qs.length) + ' صح. راجع الإجابات اللي فوق وجرّب تاني.';
        }
        paint();
      });
    });
  }

  window.AcademyPage = {
    render: function () { return render(); },
    mount: function () {
      if (data) { paint(); return; }
      fetch('/data/academy.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { data = j; paint(); })
        .catch(function () {
          var v = document.getElementById('view');
          if (v) v.innerHTML = '<h1 class="page-title">أكاديمية اللياقة</h1><p class="sub">مش قادر أحمّل المسار دلوقتي. جرّب تحديث الصفحة.</p>';
        });
    }
  };
})();
