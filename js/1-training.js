/* أنظمة التدريب — قسم تعليمي داخل صفحة التمرين.
   المحتوى كله من /data/training-systems.json (محتوى موثّق بمصادره، مفيش وعود طبية).
   الشكل: تابات (تقسيم / طرق / أهداف) + كروت، وكارت يتفتح لصفحة تفصيل في نفس المكان،
   وقسم للأجهزة برسومات SVG مرسومة هنا، والمصادر تحت. */
(function () {
  'use strict';
  var esc = window.PhaiCore.esc;
  var DATA = null, LOADING = null, ERR = '';
  var st = { tab: 'split', open: null };

  var TABS = [
    { id: 'split', label: 'أنظمة التقسيم', hint: 'إزاي توزّع الأيام' },
    { id: 'method', label: 'طرق التدريب', hint: 'إزاي تنفّذ الجلسة' },
    { id: 'goal', label: 'حسب الهدف', hint: 'قوة / تضخيم / تحمل / مرونة' },
    { id: 'equipment', label: 'الأجهزة', hint: 'إزاي تستخدمها صح' }
  ];

  /* ---------- أيقونات SVG بسيطة (مرسومة هنا، مش صور من أي مكان) ---------- */
  function ic(name) {
    var p = {
      split: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/>',
      method: '<path d="M4 18V9M10 18V4M16 18v-6M22 18v-3"/>',
      goal: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22"/>',
      barbell: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
      dumbbell: '<path d="M6 8v8M9 6v12M15 6v12M18 8v8M9 12h6"/>',
      machine: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 15l3-3 2 2 3-4"/>',
      cable: '<path d="M5 4v16M5 7h9a3 3 0 0 1 3 3v3"/><circle cx="17" cy="15" r="2.4"/>',
      'leg-machines': '<path d="M4 18h10a3 3 0 0 0 3-3V9"/><circle cx="19" cy="7" r="2.2"/><path d="M4 18v-5h5"/>',
      check: '<path d="M4 12.5l5 5L20 6.5"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      back: '<path d="M15 6l-6 6 6 6"/>',
      link: '<path d="M10 14a4 4 0 0 1 0-5.7l2-2a4 4 0 1 1 5.7 5.7l-1.3 1.3"/><path d="M14 10a4 4 0 0 1 0 5.7l-2 2A4 4 0 1 1 6.3 12l1.3-1.3"/>',
      shield: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>'
    }[name] || '';
    return '<svg class="trn-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function eqIcon(id) {
    var map = { barbell: 'barbell', dumbbell: 'dumbbell', machine: 'machine', cable: 'cable', 'leg-machines': 'leg-machines' };
    return ic(map[id] || 'machine');
  }

  function bullets(list) {
    if (!list || !list.length) return '';
    return '<ul class="trn-ul">' + list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  function paras(list) {
    if (!list || !list.length) return '';
    return list.map(function (x) { return '<p class="trn-p">' + esc(x) + '</p>'; }).join('');
  }
  function srcLinks(ids, sources) {
    if (!ids || !ids.length) return '';
    var out = ids.map(function (id) {
      var s = (sources || []).filter(function (x) { return x.id === id; })[0];
      if (!s) return '';
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>';
    }).filter(Boolean).join('');
    return out ? '<ul class="trn-src">' + out + '</ul>' : '';
  }

  /* ---------- الرندر ---------- */
  function shell(inner) {
    return '<section class="card trn-card" id="trnSection">' +
      '<div class="card-head"><span class="card-icon">' + ic('method') + '</span>' +
      '<h2>أنظمة التدريب والأجهزة</h2>' +
      '<span class="hint">١٦ نظام · ٥ أجهزة · بمصادرها</span></div>' +
      '<div id="trnRoot">' + inner + '</div></section>';
  }

  function safetyBlock() {
    if (!DATA || !DATA.safety_ar || !DATA.safety_ar.length) return '';
    return '<div class="trn-safety">' +
      '<div class="trn-safety-h">' + ic('shield') + '<strong>اقرا ده قبل أي برنامج</strong></div>' +
      bullets(DATA.safety_ar) + '</div>';
  }

  function tabsHtml() {
    return '<div class="trn-tabs" role="tablist">' + TABS.map(function (t) {
      return '<button type="button" role="tab" class="trn-tab' + (st.tab === t.id ? ' on' : '') + '" data-trn-tab="' + t.id + '"' +
        ' aria-selected="' + (st.tab === t.id ? 'true' : 'false') + '">' +
        '<span class="trn-tab-l">' + esc(t.label) + '</span>' +
        '<span class="trn-tab-h">' + esc(t.hint) + '</span></button>';
    }).join('') + '</div>';
  }

  function cardHtml(s) {
    return '<button type="button" class="trn-sys" data-trn-open="' + esc(s.id) + '">' +
      '<span class="trn-sys-top">' + ic(s.category === 'method' ? 'method' : s.category === 'goal' ? 'goal' : 'split') +
      '<span class="trn-sys-name">' + esc(s.name_ar) + '</span></span>' +
      '<span class="trn-sys-en">' + esc(s.name_en) + '</span>' +
      '<span class="trn-sys-tag">' + esc(s.tagline_ar) + '</span>' +
      '<span class="trn-sys-meta"><span>' + esc(s.level) + '</span><span>' + esc(s.days_per_week) + ' أيام/أسبوع</span></span>' +
      '<span class="trn-sys-more">التفاصيل ' + ic('back') + '</span></button>';
  }

  function listHtml() {
    if (st.tab === 'equipment') return equipmentListHtml();
    var rows = DATA.systems.filter(function (s) { return s.category === st.tab; });
    return '<div class="trn-grid">' + rows.map(cardHtml).join('') + '</div>';
  }

  function equipmentListHtml() {
    return '<div class="trn-eq-grid">' + DATA.equipment.map(function (e) {
      return '<button type="button" class="trn-eq" data-trn-eq="' + esc(e.id) + '">' +
        '<span class="trn-eq-ic">' + eqIcon(e.id) + '</span>' +
        '<span class="trn-eq-n">' + esc(e.name_ar) + '</span>' +
        '<span class="trn-eq-w">' + esc(e.what_ar).slice(0, 90) + '…</span>' +
        '</button>';
    }).join('') + '</div>';
  }

  function detailHtml(s) {
    var h = s.how_ar || {};
    var html = '<button type="button" class="trn-back" data-trn-back="1">' + ic('back') + 'رجوع للأنظمة</button>';
    html += '<h3 class="trn-h3">' + esc(s.name_ar) + ' <span class="trn-en">' + esc(s.name_en) + '</span></h3>';
    html += '<div class="trn-badges"><span class="trn-badge">' + esc(s.level) + '</span><span class="trn-badge">' + esc(s.days_per_week) + ' أيام/أسبوع</span></div>';
    html += paras(s.what_ar);
    html += '<div class="trn-two">' +
      '<div class="trn-box ok"><div class="trn-box-h">' + ic('check') + 'مناسب لمين</div>' + bullets(s.best_for_ar) + '</div>' +
      '<div class="trn-box no"><div class="trn-box-h">' + ic('x') + 'مش مناسب لمين</div>' + bullets(s.not_for_ar) + '</div>' +
      '</div>';
    html += '<div class="trn-how">' +
      (h.sets_reps ? '<div><span>المجموعات والتكرارات</span><p>' + esc(h.sets_reps) + '</p></div>' : '') +
      (h.rest ? '<div><span>الراحة بين المجموعات</span><p>' + esc(h.rest) + '</p></div>' : '') +
      (h.progression ? '<div><span>إزاي تتقدّم</span><p>' + esc(h.progression) + '</p></div>' : '') +
      (h.duration ? '<div><span>مدة الجلسة</span><p>' + esc(h.duration) + '</p></div>' : '') +
      '</div>';
    if (s.week_example_ar && s.week_example_ar.length) {
      html += '<h4 class="trn-h4">مثال أسبوع</h4><div class="trn-week">' + s.week_example_ar.map(function (d) {
        return '<div class="trn-day"><div class="trn-day-h">' + esc(d.day) + '</div>' +
          '<table class="trn-tbl"><tbody>' + (d.exercises || []).map(function (x) {
            return '<tr><td>' + esc(x.name) + '</td><td class="trn-td">' + esc(x.sets || '') + ' × ' + esc(x.reps || '') + '</td></tr>';
          }).join('') + '</tbody></table>' +
          (d.note ? '<div class="trn-day-n">' + esc(d.note) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (s.mistakes_ar && s.mistakes_ar.length) {
      html += '<h4 class="trn-h4">أخطاء شائعة</h4>' + bullets(s.mistakes_ar);
    }
    var src = srcLinks(s.sources, DATA.sources);
    if (src) html += '<h4 class="trn-h4">المصادر</h4>' + src;
    return html;
  }

  function eqDetailHtml(e) {
    var html = '<button type="button" class="trn-back" data-trn-back="1">' + ic('back') + 'رجوع للأجهزة</button>';
    html += '<h3 class="trn-h3">' + esc(e.name_ar) + ' <span class="trn-en">' + esc(e.name_en) + '</span></h3>';
    html += '<div class="trn-eq-hero">' + eqIcon(e.id) + '</div>';
    html += '<p class="trn-p">' + esc(e.what_ar) + '</p>';
    if (e.used_for_ar && e.used_for_ar.length) html += '<h4 class="trn-h4">بيتستخدم في إيه</h4>' + bullets(e.used_for_ar);
    if (e.steps_ar && e.steps_ar.length) {
      html += '<h4 class="trn-h4">إزاي تستخدمه صح</h4><ol class="trn-ol">' +
        e.steps_ar.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    }
    if (e.mistakes_ar && e.mistakes_ar.length) html += '<h4 class="trn-h4">أخطاء شائعة</h4>' + bullets(e.mistakes_ar);
    if (e.safety_ar) html += '<div class="trn-safety mini"><div class="trn-safety-h">' + ic('shield') + '<strong>أمان</strong></div><p class="trn-p">' + esc(e.safety_ar) + '</p></div>';
    return html;
  }

  function footHtml() {
    var notes = (DATA.meta && DATA.meta.notes_ar) || [];
    var srcAll = (DATA.sources || []).map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>' +
        (s.used_for ? ' <span class="trn-src-u">' + esc(s.used_for) + '</span>' : '') + '</li>';
    }).join('');
    return '<div class="trn-foot">' +
      (notes.length ? '<h4 class="trn-h4">ملاحظات</h4>' + bullets(notes) : '') +
      (srcAll ? '<h4 class="trn-h4">كل المصادر (١٣)</h4><ul class="trn-src">' + srcAll + '</ul>' : '') +
      '</div>';
  }

  function body() {
    if (ERR) return '<div class="notice warn">' + 'مش قادرين نحمّل محتوى أنظمة التدريب دلوقتي. جرّب تحديث الصفحة.</div>';
    if (!DATA) return '<div class="trn-skel"><span></span><span></span><span></span><span></span></div>';
    var html = '';
    if (st.open) {
      var sys = DATA.systems.filter(function (s) { return s.id === st.open; })[0];
      var eq = DATA.equipment.filter(function (e) { return e.id === st.open; })[0];
      html += sys ? detailHtml(sys) : (eq ? eqDetailHtml(eq) : '');
      return html + footHtml();
    }
    html += safetyBlock();
    html += tabsHtml();
    html += listHtml();
    return html + footHtml();
  }

  function paint() {
    var root = document.getElementById('trnRoot');
    if (!root) return;
    root.innerHTML = body();
    root.querySelectorAll('[data-trn-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.tab = b.getAttribute('data-trn-tab'); st.open = null; paint();
        var sec = document.getElementById('trnSection');
        if (sec) sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });
    root.querySelectorAll('[data-trn-open],[data-trn-eq]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.open = b.getAttribute('data-trn-open') || b.getAttribute('data-trn-eq');
        paint();
        var sec = document.getElementById('trnSection');
        if (sec) sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });
    root.querySelectorAll('[data-trn-back]').forEach(function (b) {
      b.addEventListener('click', function () { st.open = null; paint(); });
    });
  }

  function load() {
    if (DATA) return Promise.resolve();
    if (LOADING) return LOADING;
    LOADING = fetch('/data/training-systems.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { DATA = j; })
      .catch(function () { ERR = 'load'; })
      .then(function () { LOADING = null; });
    return LOADING;
  }

  function mount() {
    var root = document.getElementById('trnRoot');
    if (!root) return;
    paint();
    load().then(paint);
  }

  window.PhaiTraining = { mount: mount, html: function () { return shell(''); } };
})();
