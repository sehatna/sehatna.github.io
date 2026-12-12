/* التغذية والسعرات + قاعدة الأكل المصري + الوجبات والوصفات.
   المحتوى من /data/nutrition.json (أرقام محسوبة من جداول FAO/USDA، وكل قسم بمصادره).
   القسم بيتحط في ٣ صفحات: nutrition / food / recipes — كل صفحة بتاخد الجزء بتاعها. */
(function () {
  'use strict';
  var esc = window.PhaiCore.esc;
  var DATA = null, LOADING = null, ERR = '';
  var st = { meal: '', open: null, q: '' };
  var ING_AR = {
    "bread_baladi": "عيش بلدي", "bread_baladi_white": "عيش فينو", "bread_whole": "عيش أسمر (سن)", "rice_raw": "رز أبيض (نيء)", "rice_boiled": "رز أبيض مسلوق", "pasta": "مكرونة", "foul_medames": "فول مدمس", "foul_dry": "فول ناشف", "lentil_dry": "عدس ناشف", "chickpea_boiled": "حمص مسلوق", "potato_boiled": "بطاطس مسلوقة", "potato_fried": "بطاطس مقلية", "tomato": "طماطم", "tomato_paste": "صلصة طماطم", "onion": "بصل", "garlic": "توم", "okra": "بامية", "molokhia": "ملوخية", "mallow": "خبيزة", "eggplant": "باذنجان", "zucchini": "كوسة", "cucumber": "خيار", "carrot": "جزر", "spinach": "سبانخ", "pepper_sweet": "فلفل رومي", "green_bean": "فاصوليا خضرا", "chicken_breast": "صدور فراخ", "chicken_whole": "فرخة كاملة", "beef_lean": "لحمة بقري قليلة الدهن", "tilapia": "سمك بلطي", "tuna_can": "تونة معلبة", "egg": "بيضة", "milk": "لبن كامل الدسم", "yogurt": "زبادي", "yogurt_drained": "زبادي مصفّى", "cheese_white": "جبنة بيضا", "ghee": "سمنة", "butter": "زبدة", "oil": "زيت سمسم", "tahini": "طحينة", "almond": "لوز", "honey": "عسل", "sugar": "سكر", "dates": "بلح", "banana": "موز", "orange": "برتقان", "apple": "تفاح"
  };


  function ic(name) {
    var p = {
      kcal: '<path d="M12 3c3.5 4 6 6.6 6 10a6 6 0 0 1-12 0c0-3.4 2.5-6 6-10z"/>',
      protein: '<path d="M4 12h16M4 8h16M4 16h16"/>',
      plate: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/>',
      check: '<path d="M4 12.5l5 5L20 6.5"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      back: '<path d="M15 6l-6 6 6 6"/>',
      shield: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
      bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M8 7.5c0-1.5 1.2-2 1.2-3M12 7c0-1.7 1.4-2.2 1.4-3.5"/>'
    }[name] || '';
    return '<svg class="nt-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  function itemText(x) {
    if (x == null) return '';
    if (typeof x === 'string') return x;
    if (typeof x === 'object') {
      var head = x.trap_ar || x.title_ar || x.name_ar || x.text_ar || '';
      var why = x.why_ar || x.detail_ar || '';
      var swap = x.swap_ar || x.fix_ar || '';
      var out = esc(head);
      if (why) out += ' <span class="nt-why">' + esc(why) + '</span>';
      if (swap) out += ' <span class="nt-swap">' + esc(swap) + '</span>';
      return out;
    }
    return esc(String(x));
  }
  function ul(list, cls) {
    if (!list || !list.length) return '';
    return '<ul class="' + (cls || 'nt-ul') + '">' + list.map(function (x) { return '<li>' + itemText(x) + '</li>'; }).join('') + '</ul>';
  }
  function ps(list) {
    if (!list || !list.length) return '';
    return list.map(function (x) { return '<p class="nt-p">' + esc(x) + '</p>'; }).join('');
  }
  function n1(v) { return (v == null || v === '') ? '—' : String(Math.round(v * 10) / 10); }
  function srcLinks(ids) {
    if (!ids || !ids.length) return '';
    var out = ids.map(function (id) {
      var s = (DATA.sources || []).filter(function (x) { return x.id === id; })[0];
      return s ? '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>' : '';
    }).filter(Boolean).join('');
    return out ? '<ul class="nt-src">' + out + '</ul>' : '';
  }
  function safety() {
    if (!DATA.safety_ar || !DATA.safety_ar.length) return '';
    return '<div class="nt-safety"><div class="nt-safety-h">' + ic('shield') + '<strong>قبل ما تبدأ</strong></div>' + ul(DATA.safety_ar) + '</div>';
  }
  function head(title, hint, iconName) {
    return '<div class="card-head"><span class="card-icon">' + ic(iconName) + '</span><h2>' + esc(title) + '</h2>' +
      (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</div>';
  }

  /* ---------- ١) التغذية والسعرات ---------- */


  /* ---------- ٢) قاعدة الأكل المصري ---------- */


  function ingredientsHtml() {
    var ref = DATA.ingredients_reference || {};
    var items = ref.items || {};
    var keys = Object.keys(items);
    if (!keys.length) return '';
    var rows = keys.map(function (k) {
      var x = items[k];
      var ar = ING_AR[k] || '';
      var en = x.name || k;
      return '<tr data-nt-ing="' + esc((ar + ' ' + en + ' ' + k).toLowerCase()) + '">' +
        '<td><b class="nt-ing-ar">' + esc(ar || en) + '</b>' + (ar ? '<span class="nt-ing-en">' + esc(en) + '</span>' : '') + '</td>' +
        '<td class="nt-td">' + n1(x.kcal) + '</td>' +
        '<td class="nt-td">' + n1(x.protein) + '</td>' +
        '<td class="nt-td">' + n1(x.carb) + '</td>' +
        '<td class="nt-td">' + n1(x.fat) + '</td></tr>';
    }).join('');
    return '<h4 class="nt-h4">جدول المكونات (لكل ١٠٠ جرام)</h4>' +
      (ref.note_ar ? '<p class="nt-note">' + esc(ref.note_ar) + '</p>' : '') +
      '<div class="nt-search"><input type="search" id="ntIngQ" placeholder="دوّر على مكوّن… (عربي أو English)" autocomplete="off"></div>' +
      '<div class="nt-tblwrap"><table class="nt-tbl"><thead><tr><th>المكوّن</th><th>سعرات</th><th>بروتين</th><th>كارب</th><th>دهون</th></tr></thead>' +
      '<tbody id="ntIngBody">' + rows + '</tbody></table></div>';
  }

  /* ---------- ٣) الوصفات ---------- */
  function recipeCard(r) {
    var n = r.nutrition || r.total || {};
    var isOpen = st.open === r.id;
    var h = '<article class="nt-recipe' + (isOpen ? ' open' : '') + '">' +
      '<button type="button" class="nt-recipe-h" data-nt-open="' + esc(r.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
      '<span class="nt-recipe-n">' + esc(r.name_ar) + '</span>' +
      '<span class="nt-recipe-m">' + esc(r.meal) + ' · ' + esc(String(r.time_min)) + ' دقيقة</span>' +
      '<span class="nt-recipe-k"><b>' + n1(n.kcal) + '</b> سعرة · بروتين ' + n1(n.protein_g || n.protein) + ' جم</span>' +
      '</button>';
    if (isOpen) {
      h += '<div class="nt-recipe-b">' +
        '<div class="nt-macros">' +
        '<span><b>' + n1(n.kcal) + '</b> سعرة</span>' +
        '<span><b>' + n1(n.protein_g || n.protein) + '</b> جم بروتين</span>' +
        '<span><b>' + n1(n.carb_g || n.carb) + '</b> جم كارب</span>' +
        '<span><b>' + n1(n.fat_g || n.fat) + '</b> جم دهون</span>' +
        '</div>';
      if (r.ingredients && r.ingredients.length) {
        h += '<h5 class="nt-h5">المكوّنات (' + esc(String(r.servings)) + ' فرد)</h5><ul class="nt-ing">' +
          r.ingredients.map(function (x) {
            return '<li><span>' + esc(ING_AR[x.item] || x.item || x.name_en || '') + '</span><span>' + esc(String(x.grams)) + ' جم</span><span>' + n1(x.kcal) + ' سعرة</span></li>';
          }).join('') + '</ul>';
      }
      if (r.steps_ar && r.steps_ar.length) {
        h += '<h5 class="nt-h5">الطريقة</h5><ol class="nt-ol">' + r.steps_ar.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
      }
      if (r.tip_ar) h += '<p class="nt-tip">' + ic('check') + esc(r.tip_ar) + '</p>';
      h += srcLinks([r.source]);
      h += '</div>';
    }
    return h + '</article>';
  }



  /* ---------- mount ---------- */
  function paint(section) {
    var root = document.getElementById('ntRoot');
    if (!root) return;
    if (ERR) { root.innerHTML = '<div class="notice warn">مش قادرين نحمّل محتوى التغذية دلوقتي. جرّب تحديث الصفحة.</div>'; return; }
    if (!DATA) { root.innerHTML = '<div class="nt-skel"><span></span><span></span><span></span></div>'; return; }
    root.innerHTML = section === 'basics' ? (safety() + basicsBody()) :
      section === 'plate' ? plateBody() : recipesBody();

    root.querySelectorAll('[data-nt-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-nt-open');
        st.open = st.open === id ? null : id;
        paint(section);
      });
    });
    root.querySelectorAll('[data-nt-meal]').forEach(function (b) {
      b.addEventListener('click', function () { st.meal = b.getAttribute('data-nt-meal'); st.open = null; paint(section); });
    });
    var q = document.getElementById('ntIngQ');
    if (q) {
      q.addEventListener('input', function () {
        var v = (q.value || '').trim().toLowerCase();
        root.querySelectorAll('[data-nt-ing]').forEach(function (tr) {
          tr.style.display = (!v || tr.getAttribute('data-nt-ing').indexOf(v) >= 0) ? '' : 'none';
        });
      });
    }
  }

  function basicsBody() {
    var b = DATA.basics || {};
    return ps(b.intro_ar) +
      '<div class="nt-two">' +
      '<div class="nt-box"><div class="nt-box-h">' + ic('kcal') + 'احتياجك من الطاقة</div>' + ps(b.energy_needs_ar) + '</div>' +
      '<div class="nt-box"><div class="nt-box-h">' + ic('protein') + 'البروتين</div>' + ps(b.protein_ar) + '</div></div>' +
      '<div class="nt-box"><div class="nt-box-h">' + ic('plate') + 'الدهون والكارب</div>' + ps(b.fat_carbs_ar) + '</div>';
  }

  function plateBody() {
    var p = DATA.egyptian_plate || {};
    var h = ps(p.intro_ar);
    if (p.plate_split_ar && p.plate_split_ar.length) {
      h += '<div class="nt-plate">' + p.plate_split_ar.map(function (x, i) {
        return '<div class="nt-plate-row nt-plate-' + (i % 4) + '">' +
          '<span class="nt-plate-part">' + esc(x.part_ar) + '</span>' +
          '<span class="nt-plate-what">' + esc(x.what_ar) + '</span>' +
          '<span class="nt-plate-ex">' + esc(x.example_ar) + '</span></div>';
      }).join('') + '</div>';
    }
    h += '<div class="nt-two">' +
      '<div class="nt-box"><div class="nt-box-h">' + ic('check') + 'قوته</div>' + ul(p.strengths_ar) + '</div>' +
      '<div class="nt-box warn"><div class="nt-box-h">' + ic('x') + 'الفخاخ</div>' + ul(p.traps_ar) + '</div></div>';
    if (p.hand_measures_ar && p.hand_measures_ar.length) h += '<h4 class="nt-h4">مقاييس باليد</h4>' + ul(p.hand_measures_ar);
    h += ingredientsHtml();
    return h;
  }

  function recipesBody() {
    var meals = ['فطار', 'غدا', 'عشا', 'سناك'];
    var rows = DATA.recipes.filter(function (r) { return !st.meal || r.meal === st.meal; });
    var h = safety();
    h += '<div class="nt-chips"><button type="button" class="nt-chip' + (st.meal ? '' : ' on') + '" data-nt-meal="">الكل (' + DATA.recipes.length + ')</button>' +
      meals.map(function (m) {
        var c = DATA.recipes.filter(function (r) { return r.meal === m; }).length;
        return '<button type="button" class="nt-chip' + (st.meal === m ? ' on' : '') + '" data-nt-meal="' + esc(m) + '">' + esc(m) + ' (' + c + ')</button>';
      }).join('') + '</div>';
    h += '<div class="nt-recipes">' + rows.map(recipeCard).join('') + '</div>';
    if (DATA.sample_day && DATA.sample_day.meals) {
      var sd = DATA.sample_day;
      h += '<h4 class="nt-h4">يوم نموذجي</h4><div class="nt-day">' + sd.meals.map(function (m) {
        return '<div class="nt-day-row"><span>' + esc(m.meal_ar) + '</span><span>' + esc(m.name_ar) + '</span><span class="nt-td">' + n1(m.kcal) + ' سعرة</span></div>';
      }).join('') +
        (sd.totals ? '<div class="nt-day-total">الإجمالي: <b>' + n1(sd.totals.kcal) + '</b> سعرة · بروتين ' + n1(sd.totals.protein_g) + ' جم</div>' : '') +
        (sd.note_ar ? '<p class="nt-note">' + esc(sd.note_ar) + '</p>' : '') + '</div>';
    }
    if (DATA.faq && DATA.faq.length) {
      h += '<h4 class="nt-h4">أسئلة شائعة</h4><div class="nt-faq">' + DATA.faq.map(function (f) {
        return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>';
      }).join('') + '</div>';
    }
    var all = (DATA.sources || []).map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>' +
        (s.used_for ? ' <span class="nt-src-u">' + esc(s.used_for) + '</span>' : '') + '</li>';
    }).join('');
    if (all) h += '<h4 class="nt-h4">المصادر</h4><ul class="nt-src">' + all + '</ul>';
    return h;
  }

  function load() {
    if (DATA) return Promise.resolve();
    if (LOADING) return LOADING;
    LOADING = fetch('/data/nutrition.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { DATA = j; })
      .catch(function () { ERR = 'load'; })
      .then(function () { LOADING = null; });
    return LOADING;
  }

  window.PhaiNutrition = {
    html: function (section) {
      var title = section === 'basics' ? 'أساسيات السعرات والماكروز' : section === 'plate' ? 'قاعدة الأكل المصري' : 'الوجبات والوصفات';
      var hint = section === 'basics' ? 'الطاقة والبروتين والدهون' : section === 'plate' ? 'تقسيم الطبق والمقاييس' : '١٤ وصفة مصرية بسعراتها';
      var iconName = section === 'basics' ? 'kcal' : section === 'plate' ? 'plate' : 'bowl';
      return '<section class="card nt-card" id="ntSection">' + head(title, hint, iconName) + '<div id="ntRoot"></div></section>';
    },
    mount: function (section) {
      var root = document.getElementById('ntRoot');
      if (!root) return;
      paint(section || 'basics');
      load().then(function () { paint(section || 'basics'); });
    }
  };
})();
