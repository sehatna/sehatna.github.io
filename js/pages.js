/* Page renderers. Phase 2: auth-aware dashboard, health profile, settings. */
(function () {
  'use strict';
  const icon = window.UI.icon;

  const GOALS = ['خسارة دهون', 'بناء عضل', 'زيادة القوة', 'تحسين التحمل', 'لياقة عامة', 'تناسق وتوازن'];
  const ACTIVITY = ['قليل جدًا (شغل مكتبي وحركة قليلة)', 'قليل (حركة خفيفة خلال اليوم)', 'متوسط (مشي وحركة منتظمة)', 'عالي (شغل بدني أو تدريب منتظم)', 'عالي جدًا (تدريب شبه يومي وشغل بدني)'];
  const FITNESS = ['مبتدئ', 'متوسط', 'متقدم'];
  const SLEEP_Q = ['ممتاز', 'جيد', 'متوسط', 'سيئ'];
  const EQUIP = ['دمبل', 'بار وأوزان', 'أوزان حرة', 'جهاز كابل', 'أشرطة مقاومة', 'عقلة', 'كرة طبية', 'حبل', 'سجادة تمرين', 'تريد ميل', 'بدون أدوات'];

  const INDICATORS = [
    { t: 'القوة العضلية', i: 'dumbbell' }, { t: 'التحمل البدني', i: 'flame' },
    { t: 'اللياقة القلبية والتنفسية', i: 'heart' }, { t: 'المرونة والتوازن', i: 'spark' },
    { t: 'جودة النوم', i: 'moon' }, { t: 'التغذية اليومية', i: 'apple' },
    { t: 'انتظام التمارين', i: 'clipboard' }, { t: 'التعافي العضلي', i: 'shield' },
    { t: 'مستوى النشاط اليومي', i: 'activity' }
  ];

  const SECTIONS = {
    fitness: { phase: 3, title: 'مدرب التمارين الذكي', icon: 'dumbbell',
      lead: 'جدول أسبوعي مخصص يتولد من بياناتك ومستواك، بأيام تدريب وأيام راحة، وتمارين موزعة على القوة والتحمل والمرونة والتوازن والسرعة والقوة الانفجارية ووزن الجسم.',
      features: ['بطاقة لكل تمرين: اسم، صورة أو فيديو، عضلات مستهدفة', 'مجموعات وتكرارات ووقت راحة', 'طريقة الأداء الصحيحة والأخطاء الشائعة', 'درجة الصعوبة ومستوى التقدم', 'إحماء وتبريد قبل وبعد كل جلسة', 'لا يبدأ بتمارين شديدة قبل تقييم المفاصل والإصابات', 'تسجيل إتمام كل تمرين'] },
    nutrition: { phase: 3, title: 'التغذية الذكية', icon: 'apple',
      lead: 'احتياجك اليومي التقديري من السعرات والبروتين والكربوهيدرات والدهون الصحية والألياف والمياه، مع وجبات من أطعمة متوفرة في السوق المصري.',
      features: ['سعرات وبروتين وكربوهيدرات ودهون وألياف', 'كمية المياه المناسبة يوميًا', 'اقتراح وجبات يومية قابلة للاستبدال', 'خيارات اقتصادية: بيض، فول، عدس، أرز، دجاج، بطاطس، زبادي', 'جدول غذائي يومي كامل', 'تعديل الخطة حسب هدفك ووزنك'] },
    supplements: { phase: 4, title: 'الفيتامينات والمكملات', icon: 'pill',
      lead: 'مرجع تثقيفي لكل عنصر: وظيفته، مصادره الطبيعية، أعراض نقصه، ومتى تحتاج تحليلًا أو استشارة طبيب. الموقع مايقترحش شراء أو جرعات علاجية من نفسه.',
      features: ['فيتامين D و B12 و C', 'المغنيسيوم والزنك والحديد والكالسيوم', 'أوميغا ٣ والبروتين والكرياتين عند ملاءمته', 'أعراض النقص والتحذيرات والتداخلات الدوائية', 'الحالات التي تستدعي استشارة الطبيب', 'مقارنة منتجات الصيدليات المصرية عند توفر بيانات موثوقة'] },
    tracker: { phase: 6, title: 'المتابعة اليومية', icon: 'clipboard',
      lead: 'تسجيل يومي سريع للوزن والمياه والنوم والنشاط والتمارين والوجبات والطاقة والمزاج وأي أعراض جديدة، مع مقارنة أسبوعية وشهرية.',
      features: ['تسجيل الوزن والمياه وساعات النوم', 'مستوى النشاط والتمارين المنجزة', 'الوجبات ومستوى الطاقة والمزاج', 'أي أعراض صحية جديدة', 'مقارنة أسبوعية وشهرية', 'سجل كامل قابل للتصدير'] },
    assistant: { phase: 5, title: 'المساعد المحلي', icon: 'chat',
      lead: 'مساعد شغال جوّه جهازك بالكامل: بيقرأ بياناتك اللي سجلتها ويجاوب بقواعد ثابتة، من غير أي خدمة خارجية.',
      features: ['إجابات من بياناتك أنت', 'شرح معلومات ثابتة عن النوم والتغذية والصيام', 'رفض أسئلة الجرعات والأدوية وتوجيهها للطبيب', 'مفيش أي بيانات بتطلع من جهازك'] },
    power: { phase: 3, title: 'القوة الانفجارية واللياقة', icon: 'bolt',
      lead: 'قسم مخصص لتحسين القوة والسرعة والقفز والتوازن والتحمل العضلي والقلبي والتناسق العصبي العضلي، باختبارات دورية آمنة ومتدرجة.',
      features: ['قوة العضلات وسرعة الاستجابة', 'القدرة على القفز والتوازن وسرعة الحركة', 'التحمل العضلي والقلبي والتنفسي', 'التناسق العصبي العضلي', 'اختبارات لياقة دورية آمنة', 'مقارنة نتائجك باختباراتك السابقة'] },
    scores: { phase: 16, title: 'التقييم الصحي الذكي', icon: 'activity',
      lead: 'تسعة مؤشرات منفصلة توضح نقاط قوتك والجوانب اللي محتاجة تحسين، مع نسبة اكتمال البيانات ومدى موثوقية التقييم. مش رقم تشخيصي.',
      features: ['تسعة مؤشرات: قوة، تحمل، قلب وتنفس، مرونة، نوم، تغذية، انتظام، تعافي، نشاط', 'تقرير أسبوعي ذكي وتقرير شهري شامل', 'مؤشر استشفاء وتوصية يومية: تدريب ولا راحة', 'تحديث تلقائي لشدة التمرين حسب أدائك', 'لوحة إنجازات شخصية', 'لا درجات بدون بيانات مسجلة'] },
    reports: { phase: 16, title: 'التقارير', icon: 'chart',
      lead: 'التقرير الأسبوعي والتقرير الشهري: إيه اللي اتحسن، وإيه اللي محتاج تعديل، وإيه أهداف الأسبوع الجاي، مع رسوم بيانية للتطور.',
      features: ['تقرير أسبوعي تلقائي', 'تقرير شهري مقارن', 'رسوم تطور الوزن ومحيط الخصر', 'تطور القوة والتحمل والمرونة', 'انتظام التدريب والنوم والتغذية', 'أهداف الأسبوع القادم'] },
    achievements: { phase: 16, title: 'الإنجازات', icon: 'trophy',
      lead: 'شارات بسيطة تحفزك على الاستمرار، مبنية على بياناتك الحقيقية فقط.',
      features: ['أول أسبوع التزام', 'إكمال ١٠ تمارين', 'تحسن في اختبار لياقة', 'الالتزام بالنوم المنتظم', 'تحقيق هدف النشاط الأسبوعي'] },
    reminders: { phase: 6, title: 'التذكيرات', icon: 'bell',
      lead: 'تذكيرات بشرب المياه ومواعيد النوم والتمارين والوجبات وتسجيل الوزن وأيام الراحة والتحاليل، تظهر جوّه الموقع.',
      features: ['تذكير شرب المياه', 'مواعيد النوم', 'مواعيد التمارين والوجبات', 'تسجيل الوزن وأيام الراحة', 'مواعيد التحاليل والمتابعة الطبية'] }
  };

  /* ---------- helpers ---------- */
  function profile() { return (window.App && window.App.profile) || null; }

  /* تنبيه ثابت إن الأرقام تقديرية */
  function estNote(extra) {
    return '<p class="est-note">' + icon('info') + '<span>الأرقام تقديرية ومبنية على البيانات اللي في ملفك، ومش قياس طبي.' + (extra ? ' ' + extra : '') + '</span></p>';
  }

  function safetyCard(plan) {
    if (!plan || !plan.blocked || !plan.blocked.length) return '';
    return '<div class="card safety-card">' +
      '<div class="card-head"><span class="card-icon">' + icon('shield') + '</span><h2>قبل ما تبدأ</h2></div>' +
      plan.blocked.map(function (b) { return '<p>' + esc(b.msg) + '</p>'; }).join('') +
      '<p class="safety-note">لو عندك حالة طبية، الأرقام هنا للاسترشاد بس. القرار النهائي لطبيبك.</p>' +
      '</div>';
  }

  function ageOf(b) {
    if (!b) return null;
    const d = new Date(b); if (isNaN(d.getTime())) return null;
    const t = new Date();
    let a = t.getFullYear() - d.getFullYear();
    const m = t.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--;
    return a > 0 && a < 120 ? a : null;
  }
  function bmiOf(p) {
    if (!p || !p.heightCm || !p.weightKg) return null;
    return p.weightKg / Math.pow(p.heightCm / 100, 2);
  }
  function bmiCat(b) {
    if (b == null) return null;
    if (b < 18.5) return { t: 'نقص وزن', c: 'chip-warn' };
    if (b < 25) return { t: 'وزن طبيعي', c: 'chip-ok' };
    if (b < 30) return { t: 'زيادة في الوزن', c: 'chip-warn' };
    return { t: 'سمنة', c: 'chip-warn' };
  }
  const COMPLETENESS_KEYS = ['name', 'birthDate', 'sex', 'heightCm', 'weightKg', 'waistCm', 'activityLevel', 'workNature', 'goal', 'chronicConditions', 'injuries', 'medications', 'allergies', 'sleepHours', 'sleepQuality', 'currentDiet', 'fitnessLevel', 'equipment'];
  function completeness(p) {
    if (!p) return 0;
    let n = 0;
    COMPLETENESS_KEYS.forEach(function (k) {
      const v = p[k];
      if (Array.isArray(v) ? v.length > 0 : (v !== null && v !== undefined && String(v).trim() !== '')) n++;
    });
    return Math.round((n / COMPLETENESS_KEYS.length) * 100);
  }
  function fmtNum(n, d) { return n == null ? '—' : Number(n).toFixed(d == null ? 1 : d); }
  var esc = window.PhaiCore.esc;

  function pageHead(title, sub, actions) {
    return '<section class="page-head"><div><h1>' + title + '</h1>' +
      (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' +
      (actions ? '<div class="actions">' + actions + '</div>' : '') + '</section>';
  }

  /* ---------- data helpers ---------- */
  function waterTargetCups() {
    const n = window.App && window.App.nutritionPlan;
    const ml = n && n.targets && n.targets.waterMl;
    if (ml) return Math.max(4, Math.round(ml / 250));
    const w = Number(((window.App && window.App.profile) || {}).weightKg);
    if (w > 0) return Math.max(6, Math.round((Math.round((w * 35 + 500) / 50) * 50) / 250));
    return 8;
  }
  function entriesAll() { return (window.App && window.App.entries) || []; }
  function keyOf(d) {
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function todayKey() { return keyOf(new Date()); }
  function lastN(n) {
    const end = new Date();
    const keys = {};
    for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(d.getDate() - i); keys[keyOf(d)] = true; }
    return entriesAll().filter(e => keys[e.date]);
  }
  function sumWorkouts(list) { return list.reduce((s, e) => s + (e.workouts || 0), 0); }
  function avgOf(list, k) {
    const v = list.map(e => e[k]).filter(x => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }
  function latestWeight() {
    const withW = entriesAll().filter(e => e.weight);
    if (withW.length) return withW[withW.length - 1].weight;
    const p = profile();
    return p && p.weightKg ? p.weightKg : null;
  }
  function todayEntry() {
    const t = todayKey();
    return entriesAll().find(e => e.date === t) || null;
  }

  /* ---------- dashboard ---------- */
  /* تقدّمك المحفوظ على الجهاز: وزنك، احتياجك، المقالات اللي قريتها، وآخر صفحة */
  function keepCard() {
    const k = window.PhaiKeep;
    if (!k) return '';
    const p = profile() || {};
    const w = latestWeight();
    const np = (window.App && window.App.nutritionPlan && window.App.nutritionPlan.available) ? window.App.nutritionPlan.targets : null;
    const arts = (window.LIB && window.LIB.ARTICLES) || [];
    const readN = k.readCount();
    const last = k.lastRoute();
    const titles = (window.UI && window.UI.TITLES) || {};
    const lastLabel = last && titles[last.route] ? titles[last.route] : null;
    const rows = [
      ['وزنك الأخير', w ? fmtNum(w) + ' كجم' : (p.weightKg ? fmtNum(p.weightKg) + ' كجم (من ملفك)' : 'لسه متسجلش'), 'scale'],
      ['احتياجك اليومي', np ? Math.round(np.kcal) + ' سعرة' + (np.protein == null ? ' · البروتين يحدده طبيبك' : ' · ' + Math.round(np.protein) + ' جم بروتين') : 'كمّل ملفك عشان يتحسب', 'flame'],
      ['مقالات قريتها', readN + ' من ' + arts.length, 'chat'],
      ['آخر صفحة كنت فيها', lastLabel || '—', 'arrow']
    ];
    return '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('shield') + '</span><h2>تقدّمك محفوظ</h2>' +
      '<span class="hint">على جهازك</span></div>' +
      '<div class="rows">' + rows.map(function (r) {
        return '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t">' + icon(r[2]) + ' ' + r[0] + '</div></div>' +
          '<span class="end" style="color:var(--text);font-weight:600">' + esc(String(r[1])) + '</span></div>';
      }).join('') + '</div>' +
      (last && last.route !== 'dashboard'
        ? '<div class="form-actions" style="justify-content:flex-start"><a class="btn btn-ghost" href="#/' + esc(last.route) + '">' + icon('arrow') + 'كمّل من حيث وقفت</a></div>'
        : '') +
    '</article>';
  }

  function dashboard() {
    const p = profile();
    const e7 = lastN(7);
    const w = latestWeight();
    const bmi = (w && p && p.heightCm) ? w / Math.pow(p.heightCm / 100, 2) : null;
    const cat = bmiCat(bmi);
    const done = completeness(p);
    const age = ageOf(p && p.birthDate);
    const workouts7 = sumWorkouts(e7);
    const sleep7 = avgOf(e7, 'sleep');
    const te = todayEntry();
    const waterToday = te && te.water != null ? te.water : 0;
    const waterTarget = waterTargetCups();
    const firstW = entriesAll().filter(e => e.weight)[0];
    const deltaW = (firstW && w) ? Math.round((w - firstW.weight) * 10) / 10 : null;

    const stats = [
      { label: 'الوزن الحالي', icon: 'scale', value: w ? fmtNum(w) : '—', unit: 'كجم', note: firstW ? 'من تسجيلاتك' : 'من ملفك الصحي' },
      { label: 'مؤشر كتلة الجسم', icon: 'activity', value: bmi ? fmtNum(bmi) : '—', unit: '', note: bmi ? 'من الطول والوزن' : 'يحتاج الطول والوزن', chip: cat },
      { label: 'النشاط الأسبوعي', icon: 'flame', value: String(workouts7), unit: 'حصة', note: 'آخر ٧ أيام' },
      { label: 'متوسط النوم', icon: 'moon', value: sleep7 ? fmtNum(sleep7) : '—', unit: 'ساعة', note: sleep7 ? 'آخر ٧ ليالٍ' : 'لسه متسجلش' }
    ];

    let html = pageHead('لوحة التحكم',
      p ? 'أهلاً ' + esc(p.name) + '. أرقامك بتتحدث مع كل تسجيل يومي.'
        : 'كل أرقامك الصحية في مكان واحد. أول خطوة هي الملف الصحي.',
      '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'سجّل يومك</a>' +
      '<a class="btn btn-primary" href="#/profile">' + icon(p ? 'settings' : 'plus') + (p ? 'عدّل ملفك الصحي' : 'ابدأ ملفك الصحي') + '</a>');
    /* النهارده: كل الإشارات اليومية في كارت واحد */
    const todayMeals = ((window.App && window.App.meals) || []).filter(m => m.date === todayKey());
    const tt = todayMeals.reduce(function (a, m) {
      a.kcal += Number(m.kcal) || 0; a.protein += Number(m.protein) || 0;
      a.carbs += Number(m.carbs) || 0; a.fat += Number(m.fat) || 0; return a;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    const tg = (window.App && window.App.nutritionPlan && window.App.nutritionPlan.available) ? window.App.nutritionPlan.targets : null;
    const signals = [tt.kcal > 0, waterToday > 0, te && te.sleep != null, te && te.steps != null, te && (te.workouts || 0) > 0];
    const dayPct = Math.round(signals.filter(Boolean).length / signals.length * 100);
    const stk = (window.LIB && window.LIB.streak) ? window.LIB.streak(entriesAll(), (window.App && window.App.meals) || []) : null;

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>النهارده</h2>' +
      '<span class="hint">' + (stk ? 'سلسلة ' + stk.current + ' يوم' : '') + '</span></div>' +
      '<div class="day-grid">' +
        '<div class="day-cell"><span class="dc-k">' + icon('flame') + 'السعرات</span><span class="dc-v">' + Math.round(tt.kcal) + (tg ? ' <small>من ' + Math.round(tg.kcal) + '</small>' : '') + '</span></div>' +
        '<div class="day-cell"><span class="dc-k">' + icon('dumbbell') + 'البروتين</span><span class="dc-v">' + Math.round(tt.protein) + (tg && tg.protein != null ? ' <small>من ' + Math.round(tg.protein) + ' جم</small>' : ' جم') + '</span></div>' +
        '<div class="day-cell"><span class="dc-k">' + icon('drop') + 'المياه</span><span class="dc-v">' + waterToday + ' <small>من ' + waterTarget + ' كوب</small></span></div>' +
        '<div class="day-cell"><span class="dc-k">' + icon('activity') + 'الخطوات</span><span class="dc-v">' + (te && te.steps != null ? Number(te.steps).toLocaleString('en-US') : '—') + '</span></div>' +
        '<div class="day-cell"><span class="dc-k">' + icon('moon') + 'النوم</span><span class="dc-v">' + (te && te.sleep != null ? fmtNum(te.sleep) + ' <small>ساعة</small>' : '—') + '</span></div>' +
        '<div class="day-cell"><span class="dc-k">' + icon('check') + 'تمرين النهارده</span><span class="dc-v">' + (te && (te.workouts || 0) > 0 ? 'تم ✓' : 'لسه') + '</span></div>' +
      '</div>' +
      '<div class="fd-bar mt-16"><div class="fd-bar-top"><span>تسجيل النهارده</span><span><b>' + dayPct + '٪</b></span></div>' +
      '<div class="progress"><span style="width:' + dayPct + '%"></span></div></div>' +
      '<div class="form-actions" style="justify-content:flex-start">' +
        '<a class="btn btn-ghost" href="#/food">' + icon('bowl') + 'سجّل أكل</a>' +
        '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'سجّل يومك</a>' +
      '</div></article>';
    html += keepCard();
    html += '<div class="quick-grid">' +
      '<a class="quick" href="#/coach">' + icon('spark') + '<span>المدرب الشخصي</span><small>خطة الأسبوع على مستواك</small></a>' +
      '<a class="quick" href="#/nutrition">' + icon('apple') + '<span>التغذية والسعرات</span><small>سعراتك وماكروزك</small></a>' +
      '<a class="quick" href="#/recipes">' + icon('flame') + '<span>الوجبات والوصفات</span><small>٢٥ وصفة بسعراتها</small></a>' +
      '<a class="quick" href="#/tracker">' + icon('clipboard') + '<span>المتابعة اليومية</span><small>سجّل يومك</small></a>' +
    '</div>';


    const ring = window.Charts.ring({ size: 124, stroke: 10, percent: done, value: done + '٪', caption: 'اكتمال الملف', color: '#5AC8FA' });

    html += '<div class="grid cols-4" style="align-items:stretch">' +
      '<section class="hero">' +
        '<div class="hero-copy">' +
          '<span class="kicker">' + (p ? 'ملفك الصحي' : 'البداية من هنا') + '</span>' +
          '<h2>' + (p ? 'بياناتك محفوظة ومشفّرة' : 'أنشئ ملفك الصحي الأول') + '</h2>' +
          '<p>' + (p
            ? (entriesAll().length
              ? 'عندك ' + entriesAll().length + ' يوم مسجل. كمّل التسجيل اليومي وهتشوف التقييم والتقارير بتتحسن معاك.'
              : 'الملف محفوظ. ابدأ التسجيل اليومي عشان الرسوم البيانية والتقييم يشتغلوا على بياناتك.')
            : 'ثمانية عشر بند في استمارة واحدة: بياناتك، هدفك، تاريخك الصحي، نومك وأدواتك.') +
          '</p>' +
          '<div class="hero-cta">' +
            '<a class="btn btn-primary" href="#/' + (p ? 'tracker' : 'profile') + '">' + icon('arrow') + (p ? 'سجّل يومك' : 'افتح الاستمارة') + '</a>' +
            '<a class="btn btn-ghost" href="#/scores">' + icon('info') + 'التقييم الصحي</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-visual">' + ring + '</div>' +
      '</section>' +
      stats.map(function (s) {
        return '<article class="card stat' + (s.value === '—' ? ' stat-empty' : '') + '">' +
          '<div class="stat-top">' + icon(s.icon) + '<span>' + s.label + '</span>' +
          (s.chip ? '<span class="chip ' + s.chip.c + '" style="margin-inline-start:auto">' + s.chip.t + '</span>' : '') + '</div>' +
          '<div class="stat-value">' + s.value + (s.unit ? '<span class="unit">' + s.unit + '</span>' : '') + '</div>' +
          '<div class="stat-note">' + s.note + '</div>' +
          '<div class="stat-spark">' + window.Charts.spark(entriesAll().slice(-10).map(e => e.weight)) + '</div>' +
        '</article>';
      }).join('') +
    '</div>';

    const summaryRows = p ? [
      ['الهدف', p.goal || '—'],
      ['العمر', age ? age + ' سنة' : '—'],
      ['الطول', p.heightCm ? fmtNum(p.heightCm, 0) + ' سم' : '—'],
      ['محيط الخصر', p.waistCm ? fmtNum(p.waistCm, 0) + ' سم' : '—'],
      ['مستوى اللياقة', p.fitnessLevel || '—'],
      ['جودة النوم', p.sleepQuality || '—']
    ] : [];

    html += '<div class="split mt-16">' +
      '<div class="grid" style="gap:16px">' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('scale') + '</span><h2>تطور الوزن</h2><span class="hint">آخر ٣٠ تسجيل</span></div><div id="chartWeight"></div></article>' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('flame') + '</span><h2>التمارين المنجزة</h2><span class="hint">آخر ١٤ يوم</span></div><div id="chartActivity"></div></article>' +
      '</div>' +
      '<div class="grid" style="gap:16px">' +
        '<article class="card">' +
          '<div class="card-head"><span class="card-icon">' + icon('spark') + '</span><h2>التقدم نحو الهدف</h2>' +
          (p && p.goal ? '<span class="chip chip-ok">' + esc(p.goal) + '</span>' : '<span class="chip chip-muted">لم يُحدَّد</span>') + '</div>' +
          (deltaW != null && p && p.goal
            ? '<p class="sub" style="font-size:12.5px;color:var(--muted)">' + (deltaW === 0 ? 'وزنك ثابت من أول تسجيل.' : deltaW > 0 ? 'زودت ' + fmtNum(deltaW) + ' كجم من أول تسجيل.' : 'نزلت ' + fmtNum(Math.abs(deltaW)) + ' كجم من أول تسجيل.') + '</p>' +
              '<div class="progress"><span style="width:0%"></span></div>' +
              '<div class="kv"><span>أول تسجيل</span><b>' + fmtNum(firstW.weight) + ' كجم</b></div>' +
              '<div class="kv"><span>الآن</span><b>' + fmtNum(w) + ' كجم</b></div>'
            : '<p class="sub" style="font-size:12.5px;color:var(--muted)">سجّل وزنك كام يوم وهتشوف الفرق هنا.</p>' +
              '<div class="progress"><span style="width:0%"></span></div>' +
              '<div class="kv"><span>البداية</span><b>—</b></div><div class="kv"><span>الهدف</span><b>' + (p && p.goal ? esc(p.goal) : '—') + '</b></div>') +
        '</article>' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('drop') + '</span><h2>شرب المياه</h2><span class="hint">النهارده</span></div>' +
          '<div class="stat-value" style="font-size:22px;margin-top:0">' + waterToday + ' <span class="unit">من ' + waterTarget + ' أكواب</span></div>' +
          '<div class="progress"><span style="width:' + Math.min(100, (waterToday / waterTarget) * 100) + '%"></span></div>' +
          '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:10px">' + (waterToday ? 'عدّل الرقم من صفحة المتابعة اليومية.' : 'لسه مسجلتش مياه النهارده.') + '</p>' +
        '</article>' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('heart') + '</span><h2>ملخص الحالة</h2></div>' +
          (p
            ? '<div class="rows">' + summaryRows.map(function (r) {
                return '<div class="row" style="padding:8px 12px"><div><div class="s">' + r[0] + '</div></div><span class="end" style="color:var(--text);font-weight:600">' + esc(r[1]) + '</span></div>';
              }).join('') + '</div>' +
              '<p class="sub" style="font-size:11px;color:var(--muted);margin-top:10px">ملخص من بياناتك المسجلة، ومش تقييم طبي.</p>'
            : '<div class="empty">' + icon('info') + '<strong>لسه مفيش بيانات كافية</strong><span>كمّل الملف الصحي وأول أسبوع متابعة، وأطلع لك ملخص واضح لحالتك وتوصية يومية.</span></div>') +
        '</article>' +
      '</div>' +
    '</div>';

    const sc = (window.App && window.App.scores) || null;
    const inds = sc ? sc.indicators : INDICATORS.map(i => ({ name: i.t, key: i.i, value: null, note: 'بانتظار البيانات' }));
    /* تمرين النهارده: من خطة المستخدم نفسها */
    const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const prog = (window.App && window.App.workoutPlan) ||
      ((window.LIB && window.LIB.buildProgram && p) ? window.LIB.buildProgram(p) : null);
    const todayName = DAYS_AR[new Date().getDay()];
    const todayPlan = (prog && prog.days) ? prog.days.filter(function (d) { return d.day === todayName; })[0] : null;
    if (p && todayPlan) {
      const mainItems = (todayPlan.items || []).filter(function (it) { return it.section !== 'إحماء'; });
      html += '<article class="card mt-16">' +
        '<div class="card-head"><span class="card-icon">' + icon('dumbbell') + '</span><h2>تمرين النهارده</h2>' +
        '<span class="hint" style="margin-inline-start:auto">' + esc(todayName) + '</span></div>' +
        (todayPlan.kind === 'training'
          ? '<div class="today-plan"><div><b>' + esc(todayPlan.title) + '</b>' +
            '<span class="today-plan-meta">' + mainItems.length + ' تمرين أساسي · ' +
            ((todayPlan.items || []).length - mainItems.length) + ' إحماء</span></div>' +
            '<a class="btn btn-primary" href="#/fitness">' + icon('arrow') + 'افتح التمرين</a></div>'
          : '<div class="today-plan"><div><b>يوم راحة</b><span class="today-plan-meta">الراحة جزء من الخطة. مشي خفيف أو تمدد لو حابب.</span></div>' +
            '<a class="btn btn-ghost" href="#/fitness">' + icon('arrow') + 'شوف الخطة</a></div>') +
        '</article>';
    }

    const ARTS = ((window.LIB && window.LIB.ARTICLES) || []).slice(0, 3);
    if (ARTS.length) {
      html += '<article class="card mt-16">' +
        '<div class="card-head"><span class="card-icon">' + icon('chat') + '</span><h2>مقالات ونصائح</h2>' +
        '<a class="hint" href="#/articles" style="margin-inline-start:auto">كل المقالات ←</a></div>' +
        '<div class="art-mini-list">' + ARTS.map(function (a) {
          return '<a class="art-mini" href="#/articles"><span class="art-mini-cat">' + esc(a.cat) + '</span>' +
            '<b>' + esc(a.title) + '</b><small>قراءة ' + a.minutes + ' دقايق</small></a>';
        }).join('') + '</div></article>';
    }

    html += '<article class="card mt-16">' +
      '<div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>مؤشرات التقييم الصحي</h2>' +
        '<span class="hint">' + (sc ? 'اكتمال البيانات ' + sc.completeness + '٪' : 'التقييم غير متاح بعد') + '</span></div>' +
      '<div class="indicators">' + inds.map(function (x) {
        const v = x.value;
        return '<div class="ind' + (v == null ? ' is-empty' : '') + '"><div class="ind-top">' + icon(INDICATORS.find(i => i.t === x.name) ? INDICATORS.find(i => i.t === x.name).i : 'activity') + '<span>' + esc(x.name) + '</span></div>' +
          '<div class="ind-bar"><span style="width:' + (v == null ? 0 : v) + '%"></span></div>' +
          '<div class="ind-foot"><span>' + (v == null ? 'بانتظار البيانات' : esc(x.note || '')) + '</span><span>' + (v == null ? '—' : v) + '</span></div></div>';
      }).join('') + '</div>' +
      '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:14px">التقييم ده مؤشر متابعة شخصي ومش تشخيص طبي، وبيتحسب من بياناتك المسجلة فقط.</p>' +
      '</article>';

    return html;
  }

  /* ---------- daily tracker ---------- */
  function trackerPage() {
    const p = profile();
    const te = todayEntry() || {};
    const e7 = lastN(7);
    const prev = entriesAll().filter(function (e) {
      const d = new Date(e.date + 'T00:00:00');
      const now = new Date();
      const diff = Math.round((now - d) / 864e5);
      return diff >= 7 && diff < 14;
    });

    let html = pageHead('المتابعة اليومية',
      'سجّل يومك في نص دقيقة. كل رقم بتدخله بيغذي الرسوم البيانية والتقييم والتقارير.',
      '<a class="btn btn-ghost" href="#/scores">' + icon('activity') + 'التقييم</a>');

    html += '<div class="grid cols-4" style="margin-bottom:16px">' +
      '<div class="macro"><div class="k">' + icon('flame') + 'جلسات آخر ٧ أيام</div><div class="v">' + sumWorkouts(e7) + ' <span class="u">جلسة</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('moon') + 'متوسط النوم</div><div class="v">' + (avgOf(e7, 'sleep') ? fmtNum(avgOf(e7, 'sleep')) : '—') + ' <span class="u">ساعة</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('drop') + 'متوسط المياه</div><div class="v">' + (avgOf(e7, 'water') ? Math.round(avgOf(e7, 'water')) : '—') + ' <span class="u">كوب</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('clipboard') + 'أيام مسجلة</div><div class="v">' + e7.length + ' <span class="u">من ٧</span></div></div>' +
    '</div>';

    html += '<article class="card"><div class="card-head"><span class="card-icon">' + icon('clipboard') + '</span><h2>تسجيل يوم</h2>' +
      '<span class="hint">' + (te.date ? 'عندك تسجيل للنهارده، التعديل بيحفظ فوقه' : 'مفيش تسجيل للنهارده') + '</span></div>' +
      '<form id="entryForm" novalidate><div class="form-grid">' +
        field({ name: 'date', label: 'التاريخ', type: 'date', value: te.date || todayKey(), req: true }) +
        field({ name: 'weight', label: 'الوزن', hint: 'كجم', type: 'number', step: '0.1', min: 25, max: 350, value: te.weight }) +
        field({ name: 'water', label: 'المياه', hint: 'عدد الأكواب', type: 'number', step: '1', min: 0, max: 30, value: te.water }) +
        field({ name: 'sleep', label: 'ساعات النوم', hint: 'ساعة', type: 'number', step: '0.5', min: 0, max: 24, value: te.sleep }) +
        field({ name: 'workouts', label: 'تمارين منجزة', hint: 'عدد الجلسات', type: 'number', step: '1', min: 0, max: 10, value: te.workouts }) +
        field({ name: 'meals', label: 'وجبات كاملة', hint: 'عدد الوجبات', type: 'number', step: '1', min: 0, max: 10, value: te.meals }) +
        field({ name: 'steps', label: 'خطوات المشي', hint: 'خطوة', type: 'number', step: '100', min: 0, max: 100000, value: te.steps }) +
        field({ name: 'activity', label: 'مستوى النشاط', type: 'select', options: ['1 - قليل جدًا', '2 - قليل', '3 - متوسط', '4 - عالي', '5 - عالي جدًا'], value: te.activity ? te.activity + ' - ' + ['قليل جدًا', 'قليل', 'متوسط', 'عالي', 'عالي جدًا'][te.activity - 1] : '' }) +
        field({ name: 'energy', label: 'مستوى الطاقة', type: 'select', options: ['1 - منخفض جدًا', '2 - منخفض', '3 - متوسط', '4 - عالي', '5 - عالي جدًا'], value: te.energy ? te.energy + ' - ' + ['منخفض جدًا', 'منخفض', 'متوسط', 'عالي', 'عالي جدًا'][te.energy - 1] : '' }) +
        field({ name: 'mood', label: 'الحالة المزاجية', type: 'select', options: ['1 - سيئ', '2 - متضايق', '3 - عادي', '4 - كويس', '5 - ممتاز'], value: te.mood ? te.mood + ' - ' + ['سيئ', 'متضايق', 'عادي', 'كويس', 'ممتاز'][te.mood - 1] : '' }) +
        field({ name: 'symptoms', label: 'أعراض جديدة', type: 'textarea', value: te.symptoms, ph: 'مثال: صداع خفيف، ألم في الركبة', span: true }) +
        field({ name: 'notes', label: 'ملاحظات', type: 'textarea', value: te.notes, ph: 'اختياري', span: true }) +
      '</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit" id="saveEntryBtn">' + icon('check') + 'حفظ التسجيل</button>' +
      '<span class="form-msg" id="entryMsg"></span></div></form></article>';

    html += '<div class="split mt-16">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>آخر التسجيلات</h2></div>' +
        (entriesAll().length
          ? '<div class="rows">' + entriesAll().slice(-8).reverse().map(function (e) {
              return '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t">' + e.date + '</div>' +
                '<div class="s">' + (e.weight ? 'وزن ' + fmtNum(e.weight) + ' كجم · ' : '') + (e.sleep != null ? 'نوم ' + fmtNum(e.sleep) + ' س · ' : '') + (e.water != null ? e.water + ' كوب · ' : '') + (e.workouts ? e.workouts + ' جلسة' : '') + '</div></div>' +
                '<span class="end">' + (e.activity ? 'نشاط ' + e.activity + '/5' : '') + '</span></div>';
            }).join('') + '</div>'
          : '<div class="empty">' + icon('clipboard') + '<strong>لسه مفيش تسجيلات</strong><span>أول تسجيل هيظهر هنا فورًا.</span></div>') +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>مقارنة أسبوعية</h2>' +
        '<span class="hint">الأسبوع ده مقابل اللي فات</span></div>' +
        (e7.length || prev.length
          ? '<div class="rows">' + [
              ['جلسات التدريب', sumWorkouts(e7), sumWorkouts(prev)],
              ['متوسط النوم', avgOf(e7, 'sleep'), avgOf(prev, 'sleep'), 'ساعة'],
              ['متوسط المياه', avgOf(e7, 'water'), avgOf(prev, 'water'), 'كوب'],
              ['أيام مسجلة', e7.length, prev.length, 'يوم']
            ].map(function (r) {
              const cur = r[1] == null ? '—' : (r[3] === 'ساعة' ? fmtNum(r[1]) : Math.round(r[1]));
              const old = r[2] == null ? '—' : (r[3] === 'ساعة' ? fmtNum(r[2]) : Math.round(r[2]));
              const up = (r[1] != null && r[2] != null) ? (r[1] > r[2] ? 'أحسن' : r[1] < r[2] ? 'أقل' : 'ثابت') : '—';
              return '<div class="row"><div><div class="t">' + r[0] + '</div><div class="s">الأسبوع اللي فات: ' + old + '</div></div>' +
                '<span class="end" style="color:var(--text);font-weight:600">' + cur + '</span></div>';
            }).join('') + '</div>'
          : '<div class="empty">' + icon('info') + '<strong>محتاج أسبوعين بيانات</strong><span>سجّل أيام أكتر وتقدر تقارن.</span></div>') +
      '</article>' +
    '</div>';
    return html;
  }

  /* ---------- scores ---------- */
  function scoresPage() {
    const sc = (window.App && window.App.scores) || null;
    let html = pageHead('التقييم الصحي الذكي',
      'تسعة مؤشرات منفصلة، ومؤشر استشفاء يومي. التقييم بيظهر بس لما تكون فيه بيانات مسجلة، ومش تشخيص طبي.',
      '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'سجّل بياناتك</a>');

    if (!sc) { return html + estNote() + '<article class="card"><div class="empty">' + icon('activity') + '<strong>جاري الحساب…</strong></div></article>'; }
    html += estNote();

    const ring = window.Charts.ring({
      size: 150, stroke: 12,
      percent: sc.overall || 0,
      value: sc.overall == null ? '—' : String(sc.overall),
      caption: 'من ١٠٠',
      color: '#5AC8FA'
    });

    html += '<div class="split">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>المؤشر العام</h2>' +
        '<span class="hint">اكتمال البيانات ' + sc.completeness + '٪</span></div>' +
        '<div style="display:flex;align-items:center;gap:22px;flex-wrap:wrap">' +
          '<div style="background:linear-gradient(135deg,var(--navy-900),var(--blue-500));border-radius:18px;padding:14px">' + ring + '</div>' +
          '<div style="flex:1;min-width:200px">' +
            '<p style="font-size:13px;color:var(--text-2)">' + (sc.overall == null ? 'مفيش بيانات كافية لسه. سجّل أيام أكتر.' : sc.overall >= 80 ? 'مستواك كويس. كمّل بنفس الالتزام.' : sc.overall >= 60 ? 'فيه تقدم واضح، وينقصك انتظام في بعض النقاط.' : 'البداية محتاجة تركيز على الأساسيات: نوم، مياه، وجلسات منتظمة.') + '</p>' +
            '<div class="kv"><span>مؤشرات فيها بيانات</span><b>' + sc.indicators.filter(i => i.value != null).length + ' من ' + sc.indicators.length + '</b></div>' +
            '<div class="kv"><span>آخر تحديث</span><b>الآن</b></div>' +
          '</div>' +
        '</div>' +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('heart') + '</span><h2>مؤشر الاستشفاء</h2></div>' +
        (sc.recovery
          ? '<div class="stat-value" style="margin-top:0">' + sc.recovery.value + ' <span class="unit">من ١٠٠</span></div>' +
            '<div class="progress" style="margin-top:10px"><span style="width:' + sc.recovery.value + '%"></span></div>' +
            '<p style="font-size:13px;font-weight:600;margin-top:12px;color:var(--blue-500)">' + esc(sc.recovery.label) + '</p>' +
            '<p style="font-size:12.5px;color:var(--muted);margin-top:4px">' + esc(sc.recovery.advice) + '</p>'
          : '<div class="empty">' + icon('info') + '<strong>محتاج تسجل النوم والطاقة</strong><span>مؤشر الاستشفاء بيتحسب من النوم والطاقة والمزاج.</span></div>') +
      '</article>' +
    '</div>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>المؤشرات التسعة</h2>' +
      '<span class="hint">مبني على بيانات آخر ٧ أيام</span></div>' +
      '<div class="indicators">' + sc.indicators.map(function (x) {
        const v = x.value;
        const ic = INDICATORS.find(i => i.t === x.name);
        return '<div class="ind' + (v == null ? ' is-empty' : '') + '"><div class="ind-top">' + icon(ic ? ic.i : 'activity') + '<span>' + esc(x.name) + '</span>' +
          '<span style="margin-inline-start:auto;font-weight:700">' + (v == null ? '—' : v) + '</span></div>' +
          '<div class="ind-bar"><span style="width:' + (v == null ? 0 : v) + '%"></span></div>' +
          '<div class="ind-foot"><span>' + esc(x.note || '') + '</span></div></div>';
      }).join('') + '</div>' +
      '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:14px">' + esc(sc.note) + '</p>' +
    '</article>';
    return html;
  }


  /* ---------- fitness tests ---------- */
  function testsPage() {
    const list = (window.App && window.App.tests) || [];
    const last = list[0] || null;
    const prev = list[1] || null;

    let html = pageHead('اختبارات اللياقة',
      'اختبارات آمنة ومتدرجة تقيس تحملك وقوتك وتوازنك ومرونتك، وتقارنها بنفسك مش بحد تاني. مفيش اختبارات قصوى هنا.',
      '<a class="btn btn-ghost" href="#/scores">' + icon('activity') + 'التقييم الصحي</a>');

    html += '<div class="notice">' + icon('shield') + '<div>قف فورًا لو حسيت بألم حاد أو دوخة أو ضيق نفس. الاختبارات دي مش بديل عن تقييم طبي، ولو عندك إصابة راجع أخصائي قبل أي اختبار مجهود.</div></div>';

    const row = function (label, key, unit, better) {
      if (!last) return '';
      const a = last[key], b = prev ? prev[key] : null;
      const diff = (a != null && b != null) ? Math.round((a - b) * 10) / 10 : null;
      const dir = diff == null ? '' : diff === 0 ? 'ثابت' : (better === 'up' ? (diff > 0 ? 'أحسن' : 'أقل') : (diff < 0 ? 'أحسن' : 'أقل'));
      return '<div class="row"><div><div class="t">' + label + '</div><div class="s">' + (b != null ? 'الاختبار السابق: ' + b + ' ' + unit : 'أول اختبار') + '</div></div>' +
        '<span class="end" style="color:var(--text);font-weight:600">' + (a == null ? '—' : a + ' ' + unit) + (dir ? ' · ' + dir : '') + '</span></div>';
    };

    html += '<div class="split">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('spark') + '</span><h2>سجّل اختبار جديد</h2>' +
        '<span class="hint">اعمله في نفس الوقت من اليوم</span></div>' +
        '<form id="testForm" novalidate><div class="form-grid">' +
          field({ name: 'date', label: 'التاريخ', type: 'date', value: todayKey(), req: true }) +
          field({ name: 'plankSec', label: 'ثبات البلانك', hint: 'ثانية', type: 'number', min: 0, max: 600 }) +
          field({ name: 'pushups', label: 'الضغط', hint: 'تكرار في دقيقة', type: 'number', min: 0, max: 200 }) +
          field({ name: 'squats', label: 'القرفصاء', hint: 'تكرار في دقيقة', type: 'number', min: 0, max: 300 }) +
          field({ name: 'balanceSec', label: 'التوازن على قدم واحدة', hint: 'ثانية', type: 'number', min: 0, max: 600 }) +
          field({ name: 'sitReachCm', label: 'المرونة (الوصول من الجلوس)', hint: 'سم', type: 'number', step: '0.5', min: -30, max: 60 }) +
          field({ name: 'note', label: 'ملاحظة', value: '', ph: 'مثال: عملته بعد يوم راحة', span: true }) +
        '</div>' +
        '<div class="form-actions"><button class="btn btn-primary" type="submit" id="saveTestBtn">' + icon('check') + 'حفظ الاختبار</button>' +
        '<span class="form-msg" id="testMsg"></span></div></form>' +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>آخر نتيجة مقابل اللي قبلها</h2></div>' +
        (last
          ? '<div class="rows">' + row('ثبات البلانك', 'plankSec', 'ثانية', 'up') + row('الضغط', 'pushups', 'تكرار', 'up') +
            row('القرفصاء', 'squats', 'تكرار', 'up') + row('التوازن', 'balanceSec', 'ثانية', 'up') +
            row('المرونة', 'sitReachCm', 'سم', 'up') +
            '</div><p style="font-size:11.5px;color:var(--muted);margin-top:10px">آخر اختبار: ' + last.date + '</p>'
          : '<div class="empty">' + icon('spark') + '<strong>مفيش اختبارات لسه</strong><span>اعمل أول اختبار وهتشوف مقارنة كل مرة.</span></div>') +
      '</article>' +
    '</div>';

    if (list.length > 1) {
      html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('clipboard') + '</span><h2>سجل الاختبارات</h2></div>' +
        '<div class="rows">' + list.slice(0, 8).map(function (t) {
          return '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t">' + t.date + '</div>' +
            '<div class="s">' + [
              t.plankSec != null ? 'بلانك ' + t.plankSec + 'ث' : '', t.pushups != null ? 'ضغط ' + t.pushups : '',
              t.squats != null ? 'قرفصاء ' + t.squats : '', t.balanceSec != null ? 'توازن ' + t.balanceSec + 'ث' : '',
              t.sitReachCm != null ? 'مرونة ' + t.sitReachCm + 'سم' : ''
            ].filter(Boolean).join(' · ') + '</div></div></div>';
        }).join('') + '</div></article>';
    }
    return html;
  }

  function wireTests() {
    const form = document.getElementById('testForm');
    if (!form) return;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('testMsg');
      const btn = document.getElementById('saveTestBtn');
      const fd = new FormData(form);
      const num = k => { const v = (fd.get(k) || '').toString(); if (v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
      const payload = {
        date: (fd.get('date') || '').toString(), plankSec: num('plankSec'), pushups: num('pushups'),
        squats: num('squats'), balanceSec: num('balanceSec'), sitReachCm: num('sitReachCm'),
        note: (fd.get('note') || '').toString()
      };
      if (!payload.date) { msg.className = 'form-msg err'; msg.textContent = 'اختار التاريخ.'; return; }
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'بيتحفظ…';
      try {
        const r = await window.API.saveTest(payload);
        window.App.tests = r.tests;
        await window.App.refreshData();
        window.App.toast('اتسجل الاختبار');
        window.App.rerender();
        const m2 = document.getElementById('testMsg');
        if (m2) { m2.className = 'form-msg ok'; m2.textContent = 'اتحفظ ✓'; }
      } catch (err) {
        msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أحفظ.';
        btn.disabled = false;
      }
    });
  }

  /* ---------- reports ---------- */
  function reportsPage() {
    const rep = (window.App && window.App.report) || null;
    let html = pageHead('التقارير', 'تقرير أسبوعي بيتولد من تسجيلاتك، ومقارنة شهرية للوزن والالتزام.',
      '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'سجّل بياناتك</a>') + estNote();

    if (!rep || !rep.available) {
      html += '<article class="card"><div class="empty">' + icon('chart') + '<strong>التقرير محتاج بيانات</strong><span>' + esc((rep && rep.message) || 'سجّل أيامك الأول.') + '</span></div>' +
        '<div class="form-actions" style="justify-content:center"><a class="btn btn-primary" href="#/tracker">ابدأ التسجيل</a></div></article>';
      return html;
    }

    html += '<div class="split">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>تقرير آخر ٧ أيام</h2></div>' +
        '<div class="rows">' + rep.lines.map(l => '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t" style="font-weight:400">' + esc(l) + '</div></div></div>').join('') + '</div>' +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('spark') + '</span><h2>أهداف الأسبوع الجاي</h2></div>' +
        '<div class="rows">' + rep.next.map(n => '<div class="row"><span class="dot" style="background:var(--ok)"></span><div><div class="t" style="font-weight:400">' + esc(n) + '</div></div></div>').join('') + '</div>' +
      '</article>' +
    '</div>';

    // monthly comparison (last 30 days vs the 30 before)
    const now = new Date();
    const inRange = (e, fromAgo, toAgo) => {
      const d = new Date(e.date + 'T00:00:00');
      const diff = Math.round((now - d) / 864e5);
      return diff >= fromAgo && diff < toAgo;
    };
    const m30 = entriesAll().filter(e => inRange(e, 0, 30));
    const p30 = entriesAll().filter(e => inRange(e, 30, 60));
    const mW = m30.filter(e => e.weight);
    const pW = p30.filter(e => e.weight);
    const monthRow = function (label, cur, prev, unit) {
      if (cur == null && prev == null) return '';
      const cv = cur == null ? '—' : (Math.round(cur * 10) / 10) + (unit ? ' ' + unit : '');
      const dir = (cur != null && prev != null) ? (cur > prev ? 'أعلى' : cur < prev ? 'أقل' : 'ثابت') : '';
      return '<div class="row"><div><div class="t">' + label + '</div>' +
        (prev != null ? '<div class="s">الشهر اللي فات: ' + (Math.round(prev * 10) / 10) + (unit ? ' ' + unit : '') + '</div>' : '<div class="s">مفيش شهر سابق للمقارنة</div>') + '</div>' +
        '<span class="end" style="color:var(--text);font-weight:600">' + cv + (dir ? ' · ' + dir : '') + '</span></div>';
    };
    const deltaWeight = (mW.length && pW.length) ? Math.round((mW[mW.length - 1].weight - pW[pW.length - 1].weight) * 10) / 10 : null;

    html += '<div class="split mt-16">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>التقرير الشهري</h2>' +
        '<span class="hint">آخر ٣٠ يوم مقابل اللي قبلهم</span></div>' +
        (m30.length
          ? '<div class="rows">' +
              (deltaWeight != null ? '<div class="row"><div><div class="t">تغير الوزن خلال الشهر</div><div class="s">' + (pW.length ? 'من ' + fmtNum(pW[pW.length - 1].weight) + ' كجم' : '') + '</div></div><span class="end" style="color:var(--text);font-weight:600">' + (deltaWeight > 0 ? '+' : '') + deltaWeight + ' كجم</span></div>' : '') +
              monthRow('متوسط النوم', avgOf(m30, 'sleep'), avgOf(p30, 'sleep'), 'ساعة') +
              monthRow('متوسط المياه', avgOf(m30, 'water'), avgOf(p30, 'water'), 'كوب') +
              monthRow('جلسات التدريب', m30.length ? sumWorkouts(m30) : null, p30.length ? sumWorkouts(p30) : null, 'جلسة') +
              monthRow('أيام مسجلة', m30.length || null, p30.length || null, 'يوم') +
            '</div>' +
            '<p style="font-size:11.5px;color:var(--muted);margin-top:10px">' + (p30.length ? 'المقارنة مع شهر كامل بيانات.' : 'لسه مفيش شهر سابق للمقارنة، فالأرقام دي لآخر ٣٠ يوم بس.') + '</p>'
          : '<div class="empty">' + icon('info') + '<strong>محتاج بيانات شهر</strong><span>سجّل أيامك والتقرير الشهري هيتكون لوحده.</span></div>') +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>مؤشرات الشهر</h2></div>' +
        (m30.length
          ? '<div class="rows">' +
              '<div class="row"><div><div class="t">أعلى وزن</div></div><span class="end" style="color:var(--text);font-weight:600">' + (mW.length ? fmtNum(Math.max.apply(null, mW.map(e => e.weight))) : '—') + ' كجم</span></div>' +
              '<div class="row"><div><div class="t">أقل وزن</div></div><span class="end" style="color:var(--text);font-weight:600">' + (mW.length ? fmtNum(Math.min.apply(null, mW.map(e => e.weight))) : '—') + ' كجم</span></div>' +
              '<div class="row"><div><div class="t">أطول سلسلة تسجيل</div></div><span class="end" style="color:var(--text);font-weight:600">' + m30.length + ' يوم من ٣٠</span></div>' +
            '</div>'
          : '<div class="empty">' + icon('info') + '<strong>مفيش بيانات</strong></div>') +
      '</article>' +
    '</div>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('scale') + '</span><h2>الوزن على مدار الفترة</h2><span class="hint">كل التسجيلات</span></div><div id="chartReportWeight"></div></article>';

    /* التغذية والقياسات وتطور القوة — أرقام من السجلات الحقيقية */
    const L = window.LIB;
    const meals = (window.App && window.App.meals) || [];
    const meas = (window.App && window.App.measurements) || [];
    if (L && L.rangeStats) {
      const st = L.rangeStats(entriesAll(), meals, L.daysAgoP(29), L.daysAgoP(0));
      const allDates = entriesAll().map(e => e.date).sort();
      const adhFrom = allDates.length && allDates[0] > st.from ? allDates[0] : st.from;
      const adhDays = Math.max(1, Math.round((new Date(st.to + 'T00:00:00') - new Date(adhFrom + 'T00:00:00')) / 864e5) + 1);
      const adhLogged = entriesAll().filter(e => e.date >= adhFrom && e.date <= st.to).length;
      const adhPct = Math.round((adhLogged / adhDays) * 100);
      const mo = L.monthlyProgress(entriesAll(), meals, meas);
      const MEAS_AR = { chest: 'الصدر', arm: 'الذراع', waist: 'الوسط', thigh: 'الفخذ', shoulder: 'الكتف', hip: 'الأرداف' };
      const measRows = Object.keys(mo.measChange).map(function (k) {
        const v = mo.measChange[k];
        return '<div class="row"><div><div class="t">' + MEAS_AR[k] + '</div><div class="s">مقارنة بالشهر اللي فات</div></div>' +
          '<span class="end" style="color:var(--text);font-weight:600">' + (v > 0 ? '+' : '') + v + ' سم</span></div>';
      }).join('');
      html += '<div class="split mt-16">' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('apple') + '</span><h2>التغذية — آخر ٣٠ يوم</h2>' +
          '<span class="hint">' + (st.mealDays ? st.mealDays + ' يوم فيه أكل مسجل' : 'مفيش أكل مسجل') + '</span></div>' +
          (st.mealDays
            ? '<div class="rows">' +
                '<div class="row"><div><div class="t">متوسط السعرات</div><div class="s">في الأيام اللي سجلت فيها</div></div><span class="end" style="color:var(--text);font-weight:600">' + Math.round(st.kcalAvg) + ' سعرة</span></div>' +
                '<div class="row"><div><div class="t">متوسط البروتين</div></div><span class="end" style="color:var(--text);font-weight:600">' + Math.round(st.proteinAvg) + ' جم</span></div>' +
                '<div class="row"><div><div class="t">متوسط الكارب</div></div><span class="end" style="color:var(--text);font-weight:600">' + Math.round(st.carbsAvg) + ' جم</span></div>' +
                '<div class="row"><div><div class="t">متوسط الدهون</div></div><span class="end" style="color:var(--text);font-weight:600">' + Math.round(st.fatAvg) + ' جم</span></div>' +
              '</div>'
            : '<div class="empty">' + icon('bowl') + '<strong>لسه مفيش أكل مسجل</strong><span>سجّل وجباتك من قاعدة الأكل المصري والأرقام دي هتتكون لوحدها.</span></div>' +
              '<div class="form-actions" style="justify-content:center"><a class="btn btn-primary" href="#/food">سجّل أكل</a></div>') +
        '</article>' +
        '<article class="card"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>القياسات والالتزام</h2></div>' +
          '<div class="rows">' +
            '<div class="row"><div><div class="t">نسبة الالتزام بالتسجيل</div><div class="s">' + adhLogged + ' يوم من ' + adhDays + '</div></div><span class="end" style="color:var(--text);font-weight:600">' + adhPct + '٪</span></div>' +
            '<div class="row"><div><div class="t">أيام فيها تمرين</div></div><span class="end" style="color:var(--text);font-weight:600">' + st.workoutDays + ' يوم · ' + st.workouts + ' جلسة</span></div>' +
            (st.bestDay ? '<div class="row"><div><div class="t">أكتر يوم التزمت فيه</div></div><span class="end" style="color:var(--text);font-weight:600">' + st.bestDay + '</span></div>' : '') +
            (measRows || '<div class="row"><div><div class="t">القياسات</div><div class="s">سجّل قياسات في شهرين عشان تظهر المقارنة</div></div><span class="end">—</span></div>') +
          '</div></article>' +
      '</div>';
    }
    return html;
  }

  /* ---------- achievements ---------- */
  function achievementsPage() {
    const list = (window.App && window.App.achievements) || [];
    const done = list.filter(a => a.done).length;
    let html = pageHead('الإنجازات', 'شارات مبنية على بياناتك الحقيقية بس. ' + done + ' من ' + list.length + ' مفتوحة.',
      '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'كمّل تسجيلك</a>');
    html += '<div class="grid cols-3" style="align-items:start">' + list.map(function (a) {
      return '<article class="card ach ' + (a.done ? 'ach-done' : 'ach-lock') + '">' +
        '<div class="card-head"><span class="card-icon ach-ic">' + icon('trophy') + '</span>' +
        '<h2 style="font-size:14px">' + esc(a.name) + '</h2>' +
        '<span class="chip ' + (a.done ? 'chip-ok' : 'chip-muted') + '" style="margin-inline-start:auto">' + (a.done ? 'مفتوح' : 'مقفول') + '</span></div>' +
        '<p style="font-size:12px;color:var(--muted)">' + esc(a.hint) + '</p></article>';
    }).join('') + '</div>';
    return html;
  }

  /* ---------- profile form ---------- */
  function field(cfg) {
    const id = 'f_' + cfg.name;
    let input;
    if (cfg.type === 'select') {
      input = '<select id="' + id + '" name="' + cfg.name + '">' +
        '<option value="">اختر…</option>' +
        cfg.options.map(o => '<option value="' + esc(o) + '"' + (cfg.value === o ? ' selected' : '') + '>' + esc(o) + '</option>').join('') +
        '</select>';
    } else if (cfg.type === 'textarea') {
      input = '<textarea id="' + id + '" name="' + cfg.name + '" placeholder="' + esc(cfg.ph || '') + '">' + esc(cfg.value || '') + '</textarea>';
    } else {
      input = '<input id="' + id + '" name="' + cfg.name + '" type="' + (cfg.type || 'text') + '" value="' + esc(cfg.value || '') + '"' +
        (cfg.ph ? ' placeholder="' + esc(cfg.ph) + '"' : '') +
        (cfg.step ? ' step="' + cfg.step + '"' : '') +
        (cfg.min != null ? ' min="' + cfg.min + '"' : '') +
        (cfg.max != null ? ' max="' + cfg.max + '"' : '') + '>';
    }
    return '<div class="field' + (cfg.span ? ' span2' : '') + '">' +
      '<label for="' + id + '">' + cfg.label + (cfg.req ? ' <span class="req">*</span>' : '') +
      (cfg.hint ? '<span class="hint">' + cfg.hint + '</span>' : '') + '</label>' + input + '</div>';
  }

  function profilePage() {
    const p = profile() || {};
    const eq = Array.isArray(p.equipment) ? p.equipment : [];

    let html = pageHead('الملف الصحي',
      'الاستمارة الكاملة: بياناتك، هدفك، تاريخك الصحي، نومك وأدواتك. كل بند قابل للتعديل، والحفظ في قاعدة البيانات.',
      '<a class="btn btn-ghost" href="#/dashboard">' + icon('arrow') + 'لوحة التحكم</a>');

    html += '<form id="profileForm" class="grid" style="gap:16px" novalidate>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('user') + '</span><h2>صورتك</h2>' +
        '<span class="hint">اختياري · بتتزامن مع حسابك لو سجلت دخول</span></div>' +
        '<div class="avatar-row">' +
          '<span class="avatar lg" id="avatarPreview"' + (p.avatar ? ' style="background-image:url(' + p.avatar + ');background-size:cover;background-position:center"' : '') + '>' +
            (p.avatar ? '' : ((p.name || '؟').trim().charAt(0))) + '</span>' +
          '<div class="avatar-actions">' +
            '<label class="btn btn-ghost" for="avatarFile">' + icon('plus') + 'اختار صورة</label>' +
            '<input id="avatarFile" type="file" accept="image/*" hidden>' +
            (p.avatar ? '<button type="button" class="btn btn-ghost" data-action="remove-avatar">امسح الصورة</button>' : '') +
            '<span class="hint" id="avatarMsg" style="font-size:11.5px;color:var(--muted)">أي صورة من الموبايل، هتصغر تلقائي.</span>' +
          '</div>' +
        '</div></article>' +
      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('user') + '</span><h2>البيانات الأساسية</h2>' +
        '<span class="hint">الحقول المعلّمة بـ * مطلوبة</span></div>' +
        '<div class="form-grid">' +
          field({ name: 'name', label: 'الاسم', req: true, value: p.name, ph: 'اسمك' }) +
          field({ name: 'birthDate', label: 'تاريخ الميلاد', req: true, type: 'date', value: p.birthDate }) +
          field({ name: 'sex', label: 'الجنس', req: true, type: 'select', options: ['ذكر', 'أنثى'], value: p.sex }) +
          field({ name: 'heightCm', label: 'الطول', hint: 'سم', type: 'number', step: '0.5', min: 80, max: 250, value: p.heightCm }) +
          field({ name: 'weightKg', label: 'الوزن', hint: 'كجم', type: 'number', step: '0.1', min: 25, max: 350, value: p.weightKg }) +
          field({ name: 'waistCm', label: 'محيط الخصر', hint: 'سم', type: 'number', step: '0.5', min: 40, max: 200, value: p.waistCm }) +
        '</div>' +
        '<div class="bmi-live" id="bmiLive" style="margin-top:14px">' + icon('activity') + '<span>مؤشر كتلة الجسم: — (يظهر لما تدخل الطول والوزن)</span></div>' +
      '</article>' +

      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('flame') + '</span><h2>النشاط والهدف</h2></div>' +
        '<div class="form-grid">' +
          field({ name: 'activityLevel', label: 'مستوى النشاط اليومي', type: 'select', options: ACTIVITY, value: p.activityLevel, span: true }) +
          field({ name: 'workNature', label: 'طبيعة العمل والحركة اليومية', value: p.workNature, ph: 'مثال: طالب، أقعد كتير، بمشي ساعة في اليوم' }) +
          field({ name: 'fitnessLevel', label: 'مستوى اللياقة الحالي', type: 'select', options: FITNESS, value: p.fitnessLevel }) +
          field({ name: 'goal', label: 'الهدف الأساسي', type: 'select', options: GOALS, value: p.goal, span: true }) +
        '</div>' +
      '</article>' +

      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('shield') + '</span><h2>فحص سريع قبل الخطة</h2>' +
        '<span class="hint">' + icon('lock') + ' بيتخزن على جهازك بس</span></div>' +
        '<p style="font-size:12.5px;color:var(--text-2);margin:0 0 12px">السؤال ده مش تشخيص، ومش بيتخزن على السيرفر. لو الإجابة «أيوه» بنوقف خطط النزول والخطط القوية وننصحك تراجع طبيبك.</p>' +
        '<div class="form-grid">' +
          field({ name: 'screenAny', label: 'هل فيه حمل أو رضاعة، أو حالة طبية مزمنة، أو أدوية بتاخدها بانتظام؟', type: 'select', options: ['لأ', 'أيوه'], value: (window.API && window.API.getScreen && window.API.getScreen() && window.API.getScreen().any) ? 'أيوه' : (window.API && window.API.getScreen && window.API.getScreen() ? 'لأ' : ''), span: true }) +
        '</div>' +
      '</article>' +

      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('shield') + '</span><h2>الحالة الصحية</h2>' +
        '<span class="hint">' + icon('lock') + ' مشفّرة في قاعدة البيانات</span></div>' +
        '<div class="form-grid">' +
          field({ name: 'chronicConditions', label: 'الأمراض المزمنة', type: 'textarea', value: p.chronicConditions, ph: 'اكتب «لا يوجد» لو مفيش', span: true }) +
          field({ name: 'injuries', label: 'الإصابات السابقة والحالية', type: 'textarea', value: p.injuries, ph: 'مثال: إصابة رباط الركبة سنة ٢٠٢٣' }) +
          field({ name: 'medications', label: 'الأدوية الحالية', type: 'textarea', value: p.medications, ph: 'اسم الدواء والجرعة' }) +
          field({ name: 'allergies', label: 'الحساسية من الأدوية أو الأطعمة', type: 'textarea', value: p.allergies, ph: 'مثال: حساسية من البنسلين' }) +
          field({ name: 'notes', label: 'أي ملاحظات صحية تانية', type: 'textarea', value: p.notes, ph: 'اختياري' }) +
        '</div>' +
      '</article>' +

      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('moon') + '</span><h2>النوم والتغذية</h2></div>' +
        '<div class="form-grid">' +
          field({ name: 'sleepHours', label: 'عدد ساعات النوم', hint: 'ساعة', type: 'number', step: '0.5', min: 0, max: 24, value: p.sleepHours }) +
          field({ name: 'sleepQuality', label: 'جودة النوم', type: 'select', options: SLEEP_Q, value: p.sleepQuality }) +
          field({ name: 'currentDiet', label: 'النظام الغذائي الحالي', value: p.currentDiet, ph: 'مثال: ٣ وجبات، سكريات كتير، مش بشرب مياه كفاية', span: true }) +
        '</div>' +
      '</article>' +

      '<article class="card">' +
        '<div class="card-head"><span class="card-icon">' + icon('dumbbell') + '</span><h2>الأدوات الرياضية المتاحة في البيت</h2></div>' +
        '<div class="chips">' + EQUIP.map(function (e) {
          return '<label class="chipcheck"><input type="checkbox" name="equipment" value="' + esc(e) + '"' + (eq.indexOf(e) > -1 ? ' checked' : '') + '><span>' + esc(e) + '</span></label>';
        }).join('') + '</div>' +
      '</article>' +

      '<div class="form-actions">' +
        '<button type="submit" class="btn btn-primary" id="saveProfileBtn">' + icon('check') + 'حفظ الملف الصحي</button>' +
        '<span class="form-msg" id="profileMsg"></span>' +
      '</div>' +
    '</form>';
    return html;
  }


  /* ---------- workout plan ---------- */
  function fitnessPage() {
    const p = profile();
    let html = pageHead('مدرب التمارين',
      'خطة أسبوعية مبنية على ملفك: مستواك وهدفك والأدوات اللي عندك وأي إصابات مسجلة. مش برنامج جاهز لأي حد.',
      '<a class="btn btn-ghost" href="#/coach">' + icon('dumbbell') + 'المدرب الشخصي</a>' +
      '<a class="btn btn-ghost" href="#/profile">' + icon('settings') + 'عدّل الملف</a>' +
      '<button class="btn btn-primary" data-action="rebuild-workout">' + icon('spark') + 'أعد بناء الخطة</button>');
    if (!p) html += '<div class="notice info">' + icon('info') + '<div>لسه مفيش ملف صحي، فالخطة دي مبنية على إعدادات افتراضية (مبتدئ، بدون أدوات). كمّل ملفك عشان تتظبط على مقاسك.</div></div>';
    if (window.API && window.API.getScreen && window.API.getScreen() && window.API.getScreen().any) {
      html += '<div class="notice warn">' + icon('shield') + '<div>انت ذكرت في الفحص السريع حمل/رضاعة أو حالة مزمنة أو أدوية. خطة التمرين دي مقترح عام، ومرّنها على طبيبك قبل ما تبدأ، ووقف فورًا لو حسّيت بأي ألم.</div></div>';
    }
    html += estNote();
    html += '<div id="workoutBody"><article class="card"><div class="empty">' + icon('spark') + '<strong>بجهّز خطتك…</strong></div></article></div>';
    html += '<div class="mt-16"></div>' + (window.PhaiTraining ? window.PhaiTraining.html() : '');
    return html;
  }

  function exDetails(item) {
    const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(item.name + ' تمرين');
    return '<details class="ex">' +
      '<summary><span class="ex-name">' + esc(item.name) + '</span>' +
        '<span class="ex-meta">' + item.sets + ' مجموعات × ' + esc(item.target) + '</span>' +
        (item.rest && item.rest !== '—' ? '<span class="ex-rest">راحة ' + esc(item.rest) + '</span>' : '') +
        '<span class="ex-chev">▾</span></summary>' +
      '<div class="ex-body">' +
        '<div class="ex-muscles">العضلات المستهدفة: ' + esc(item.muscles.join('، ')) + '</div>' +
        '<strong>طريقة الأداء</strong><ol>' + item.how.map(h => '<li>' + esc(h) + '</li>').join('') + '</ol>' +
        '<strong>أخطاء شائعة</strong><ul>' + item.mistakes.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
        '<a class="btn btn-ghost sm" href="' + yt + '" target="_blank" rel="noopener">شوف فيديو للتمرين</a>' +
      '</div></details>';
  }

  function dayCard(d) {
    if (d.kind !== 'training') {
      return '<div class="day-card rest"><div class="day-head"><strong>' + d.day + '</strong>' +
        '<span class="count">راحة</span></div>' +
        '<p style="font-size:12px;color:var(--muted);margin-top:6px">' + esc(d.note || '') + '</p></div>';
    }
    const groups = {};
    d.items.forEach(function (i) { (groups[i.section] = groups[i.section] || []).push(i); });
    const order = ['إحماء', 'أساسي', 'تبريد'];
    let body = '';
    order.forEach(function (g) {
      if (!groups[g]) return;
      body += '<div class="ex-group"><span class="ex-group-t">' + g + '</span>' + groups[g].map(exDetails).join('') + '</div>';
    });
    const doneToday = (todayEntry() && todayEntry().workouts) || 0;
    return '<div class="day-card"><div class="day-head"><strong>' + d.day + '</strong>' +
      '<span class="focus">' + esc(d.title) + '</span>' +
      '<span class="count">' + d.items.filter(i => i.section === 'أساسي').length + ' تمرين أساسي</span></div>' + body +
      '<div class="day-foot"><button type="button" class="btn btn-ghost" data-action="log-session">' + icon('check') +
        (doneToday ? 'سجّل جلسة كمان النهاردة' : 'سجّل الجلسة النهاردة') + '</button>' +
      (doneToday ? '<span class="day-done">' + icon('check') + doneToday + ' جلسة مسجلة النهاردة · <a href="#/tracker">شوف المتابعة</a></span>' : '') +
      '</div></div>';
  }

  function renderWorkout(plan) {
    const m = plan.meta || {};
    let html = '';
    if (m.precautions && m.precautions.length) {
      html += '<div class="notice">' + icon('shield') + '<div>' + m.precautions.map(esc).join(' ') + '</div></div>';
    }
    html += '<div class="macros" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:14px">' +
      '<div class="macro"><div class="k">' + icon('user') + 'المستوى</div><div class="v" style="font-size:16px">' + esc(m.level) + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('clipboard') + 'أيام التدريب</div><div class="v">' + m.daysPerWeek + ' <span class="u">أيام / أسبوع</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('spark') + 'الهدف</div><div class="v" style="font-size:16px">' + esc(m.goal) + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('flame') + 'راحة بين المجموعات</div><div class="v">' + m.restSeconds + ' <span class="u">ثانية</span></div></div>' +
    '</div>';
    html += '<div class="week">' + plan.days.map(dayCard).join('') + '</div>';
    html += '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:14px">الخطة دي إرشادية ومبنية على بياناتك، ومش بديل عن متابعة مدرب أو طبيب. لو حسيت بألم حاد وقف التمرين.</p>';
    return html;
  }

  /* ---------- nutrition ---------- */
  function nutritionPage() {
    const p = profile();
    let html = pageHead('التغذية الذكية',
      'احتياجك اليومي التقديري ووجبات من أطعمة متوفرة في السوق المصري، وكل صنف قابل للاستبدال.',
      '<a class="btn btn-ghost" href="#/profile">' + icon('settings') + 'عدّل الملف</a>' +
      '<button class="btn btn-primary" data-action="rebuild-nutrition">' + icon('spark') + 'أعد حساب الخطة</button>');
    if (!p) html += '<div class="notice info">' + icon('info') + '<div>الحساب محتاج الطول والوزن وتاريخ الميلاد من ملفك الصحي.</div></div>';
    html += '<div id="nutritionBody"><article class="card"><div class="empty">' + icon('apple') + '<strong>بحسب احتياجك…</strong></div></article></div>';
    html += '<div class="mt-16"></div>' + (window.PhaiNutrition ? window.PhaiNutrition.html('basics') : '');
    return html;
  }

  /* كل وجبة بتقترح وصفات من نفس نوعها، وأقرب وصفة لسعرات الوجبة بتطلع الأول. */
  function recipesForMeal(meal) {
    const RECIPES = (window.LIB && window.LIB.RECIPES) || [];
    const target = meal.kcalTarget || meal.totals.kcal || 0;
    const same = RECIPES.filter(function (r) { return r.slot === meal.key; });
    const near = same.filter(function (r) { return !target || Math.abs(r.per.kcal - target) <= target * 0.4; });
    const pool = (near.length ? near : same).slice();
    pool.sort(function (a, b) { return Math.abs(a.per.kcal - target) - Math.abs(b.per.kcal - target); });
    return pool.slice(0, 2);
  }

  function renderNutrition(plan) {
    if (!plan.available) {
      if (plan.minor) {
        return '<article class="card"><div class="empty">' + icon('info') + '<strong>الحساب متوقف لأقل من 18 سنة</strong><span>' +
          (plan.notes || []).map(esc).join(' ') + '</span></div></article>';
      }
      return '<article class="card"><div class="empty">' + icon('info') + '<strong>محتاج بيانات أكتر</strong><span>' +
        (plan.notes || []).map(esc).join(' ') + '</span></div>' +
        '<div class="form-actions" style="justify-content:center"><a class="btn btn-primary" href="#/profile">كمّل الملف الصحي</a></div></article>';
    }
    const t = plan.targets;
    let html = safetyCard(plan) + '<div class="macros">' +
      '<div class="macro"><div class="k">' + icon('flame') + 'السعرات</div><div class="v">' + t.kcal + ' <span class="u">سعرة</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('dumbbell') + 'البروتين</div><div class="v">' + (t.protein == null ? '—' : t.protein + ' <span class="u">جم</span>') + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('apple') + 'الكارب</div><div class="v">' + t.carbs + ' <span class="u">جم</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('heart') + 'الدهون</div><div class="v">' + t.fat + ' <span class="u">جم</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('spark') + 'الألياف</div><div class="v">' + t.fiber + ' <span class="u">جم</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('drop') + 'المياه</div><div class="v">' + (t.waterMl == null ? '—' : (t.waterMl / 1000).toFixed(1) + ' <span class="u">لتر</span>') + '</div></div>' +
    '</div>' + estNote(t.weeklyKg != null && t.weeklyKg !== 0 ? 'على الخطة دي التغيير المتوقع حوالي ' + (t.weeklyKg > 0 ? '+' : '') + t.weeklyKg + ' كجم في الأسبوع.' : '');

    html += '<div class="card mt-16"><div class="card-head" style="margin-bottom:8px">' +
      '<span class="card-icon">' + icon('activity') + '</span><h2>الأساس الحسابي</h2>' +
      '<span class="hint">معادلة Mifflin-St Jeor</span></div>' +
      '<div class="rows"><div class="row"><div><div class="t">معدل الحرق الأساسي (BMR)</div><div class="s">الجسم في الراحة</div></div><span class="end" style="color:var(--text);font-weight:600">' + t.bmr + ' سعرة</span></div>' +
      '<div class="row"><div><div class="t">إجمالي الحرق اليومي (TDEE)</div><div class="s">مع مستوى نشاطك</div></div><span class="end" style="color:var(--text);font-weight:600">' + t.tdee + ' سعرة</span></div>' +
      '<div class="row"><div><div class="t">هدف السعرات</div><div class="s">' + esc(t.goal) + ' · بروتين ' + t.proteinPerKg + ' جم/كجم</div></div><span class="end" style="color:var(--text);font-weight:600">' + t.kcal + ' سعرة</span></div></div>' +
    '</div>';

    html += '<div class="grid cols-2 mt-16">' + plan.meals.map(function (m) {
      const recs = recipesForMeal(m);
      const recsHtml = recs.length ? '<div class="meal-rec"><span class="mr-h">' + icon('apple') + 'اقتراح وصفات للوجبة دي</span>' +
        recs.map(function (r) {
          return '<button type="button" class="mr-item" data-recopen="' + esc(r.id) + '">' +
            '<span class="mr-n">' + esc(r.name) + '</span>' +
            '<span class="mr-k">' + r.per.kcal + ' سعرة · ' + r.minutes + ' د</span></button>';
        }).join('') + '</div>' : '';
      return '<div class="meal"><div class="meal-head"><h3>' + m.name + '</h3><span class="time">' + m.time + '</span>' +
        '<span class="tot">' + m.totals.kcal + ' سعرة</span></div>' +
        m.items.map(function (it, idx) {
          return '<div class="food-row"><span class="nm">' + esc(it.name) + '</span>' +
            '<span class="gr">' + it.grams + ' ' + it.unit + '</span>' +
            '<span class="kc">' + it.kcal + ' سعرة</span>' +
            '<select data-swap="1" data-meal="' + m.key + '" data-idx="' + idx + '" aria-label="استبدال ' + esc(it.name) + '">' +
              '<option value="">استبدال…</option>' +
              it.alt.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('') +
            '</select></div>';
        }).join('') +
        '<div class="meal-foot"><span>بروتين ' + m.totals.protein + ' جم · كارب ' + m.totals.carbs + ' جم · دهون ' + m.totals.fat + ' جم</span><span>الهدف ' + m.kcalTarget + ' سعرة</span></div>' +
        recsHtml +
      '</div>';
    }).join('') + '</div>';

    html += '<div class="card mt-16"><div class="card-head" style="margin-bottom:8px"><span class="card-icon">' + icon('check') + '</span><h2>إجمالي اليوم</h2></div>' +
      '<div class="macros" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
        '<div class="macro"><div class="k">السعرات</div><div class="v">' + plan.dayTotal.kcal + '</div></div>' +
        '<div class="macro"><div class="k">البروتين</div><div class="v">' + plan.dayTotal.protein + '</div></div>' +
        '<div class="macro"><div class="k">الكارب</div><div class="v">' + plan.dayTotal.carbs + '</div></div>' +
        '<div class="macro"><div class="k">الدهون</div><div class="v">' + plan.dayTotal.fat + '</div></div>' +
      '</div></div>';

    if (plan.notes && plan.notes.length) {
      html += '<div class="notice info" style="margin-top:14px">' + icon('info') + '<div>' + plan.notes.map(esc).join(' ') + '</div></div>';
    }
    html += '<div id="nutritionRecipe" class="mt-16"></div>';
    return html;
  }

  function recalcMeal(meal) {
    meal.totals = meal.items.reduce(function (a, i) {
      a.kcal += i.kcal; a.protein += i.protein; a.carbs += i.carbs; a.fat += i.fat; return a;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    meal.totals = {
      kcal: Math.round(meal.totals.kcal), protein: Math.round(meal.totals.protein),
      carbs: Math.round(meal.totals.carbs), fat: Math.round(meal.totals.fat)
    };
  }

  async function loadWorkoutPage() {
    const box = document.getElementById('workoutBody');
    if (!box) return;
    try {
      const r = await window.API.getWorkout();
      window.App.workoutPlan = r.plan;
      box.innerHTML = renderWorkout(r.plan);
    } catch (e) {
      box.innerHTML = '<article class="card"><div class="empty">' + icon('info') + '<strong>مقدرتش أجيب الخطة</strong><span>' + esc(e.message) + '</span></div></article>';
    }
  }

  async function loadNutritionPage() {
    const box = document.getElementById('nutritionBody');
    if (!box) return;
    try {
      const r = await window.API.getNutrition();
      window.App.nutritionPlan = r.plan;
      box.innerHTML = renderNutrition(r.plan);
    } catch (e) {
      box.innerHTML = '<article class="card"><div class="empty">' + icon('info') + '<strong>مقدرتش أحسب الخطة</strong><span>' + esc(e.message) + '</span></div></article>';
    }
  }

  function onSwap(select) {
    const plan = window.App.nutritionPlan;
    if (!plan) return;
    const meal = plan.meals.find(m => m.key === select.dataset.meal);
    if (!meal) return;
    const idx = Number(select.dataset.idx);
    const item = meal.items[idx];
    if (!item) return;
    const altId = select.value;
    if (!altId) return;
    const alt = item.alt.find(a => a.id === altId);
    if (!alt) return;
    const grams = Math.min(350, Math.max(5, Math.round((item.targetKcal / alt.kcal) * 100 / 5) * 5));
    item.foodId = alt.id;
    item.name = alt.name;
    item.grams = grams;
    item.kcal = Math.round((alt.kcal * grams) / 100);
    item.protein = Math.round((alt.p * grams) / 10) / 10;
    item.carbs = Math.round((alt.c * grams) / 10) / 10;
    item.fat = Math.round((alt.f * grams) / 10) / 10;
    recalcMeal(meal);
    plan.dayTotal = plan.meals.reduce(function (a, m) {
      a.kcal += m.totals.kcal; a.protein += m.totals.protein; a.carbs += m.totals.carbs; a.fat += m.totals.fat; return a;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    const box = document.getElementById('nutritionBody');
    if (box) box.innerHTML = renderNutrition(plan);
    if (window.App.toast) window.App.toast('تم استبدال ' + item.name + ' — ' + grams + ' ' + item.unit);
  }


  /* ---------- supplements ---------- */
  function isReal(v) {
    const t = (v || '').trim();
    return t !== '' && !/^(لا يوجد|لا|مفيش|none|no)$/i.test(t);
  }

  function evKey(v) {
    if (v === 'قوي') return 'strong';
    if (v === 'متوسط') return 'mid';
    if (v === 'ضعيف') return 'weak';
    return 'mid';
  }

  function supplementsPage() {
    const p = profile();
    const risky = p && (isReal(p.chronicConditions) || isReal(p.medications) || isReal(p.allergies));
    let html = pageHead('الفيتامينات والمكملات',
      'مرجع تثقيفي لكل عنصر: وظيفته، مصادره، أعراض نقصه، وإمتى تحتاج تحليل أو طبيب. الموقع مايوصيش بشراء مكمل ولا بجرعة علاجية.',
      '<a class="btn btn-ghost" href="#/nutrition">' + icon('apple') + 'خطتي الغذائية</a>');

    html += '<div class="notice">' + icon('shield') + '<div><strong>قاعدة ثابتة:</strong> المكمل مش بديل عن أكل متوازن ولا عن تحليل. أي جرعة علاجية يحددها طبيب بعد تحليل، خصوصًا لو في مرض مزمن أو دوا بتاخده.</div></div>';
    if (risky) {
      html += '<div class="notice">' + icon('info') + '<div>في ملفك الصحي أمراض أو أدوية أو حساسية مسجلة. أي مكمل لازم يتراجع مع طبيبك أو الصيدلي قبل ما تبدأه، لأن التداخلات هنا حقيقية.</div></div>';
    }

    html += '<div class="field" style="max-width:420px;margin-bottom:16px">' +
      '<label for="supSearch">دوّر على عنصر</label>' +
      '<input id="supSearch" type="search" placeholder="مثال: حديد، فيتامين D، مغنيسيوم…" autocomplete="off"></div>';

    html += '<div class="grid cols-3" id="supGrid" style="align-items:start">' + window.SUPPLEMENTS.map(function (s) {
      const search = [s.name, s.role, s.tag, s.evidenceNote || ''].concat(s.sources).join(' ');
      return '<article class="card sup-card" data-search="' + esc(search) + '">' +
        '<div class="card-head"><span class="card-icon">' + icon(s.icon) + '</span><h2>' + esc(s.name) + '</h2>' +
        '<span class="chip chip-muted" style="margin-inline-start:auto">' + esc(s.tag) + '</span></div>' +
        '<p style="font-size:12.5px;color:var(--text-2);min-height:44px">' + esc(s.role) + '</p>' +
        (s.evidence ? '<div class="sup-ev"><span class="ev-chip ev-' + esc(evKey(s.evidence)) + '">قوة الدليل: ' + esc(s.evidence) + '</span></div>' : '') +
        '<details class="ex" style="margin-top:10px"><summary>التفاصيل الكاملة<span class="ex-chev">▾</span></summary>' +
          '<div class="ex-body">' +
            (s.evidence ? '<strong>قوة الدليل</strong><p style="margin:4px 0 10px">' + esc(s.evidence) + ' — ' + esc(s.evidenceNote || '') + '</p>' : '') +
            '<strong>المصادر الطبيعية</strong><ul>' + s.sources.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
            '<strong>أعراض النقص المحتملة</strong><ul>' + s.deficiency.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
            '<strong>إمتى تعمل تحليل؟</strong><p style="margin:4px 0 10px">' + esc(s.testWhen) + '</p>' +
            '<strong>إمتى قد تحتاج مكمل؟</strong><p style="margin:4px 0 10px">' + esc(s.supplementWhen) + '</p>' +
            '<strong>تحذيرات وتداخلات</strong><ul>' + s.warnings.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
            '<strong>راجع الطبيب فورًا لو</strong><p style="margin:4px 0 10px">' + esc(s.doctorWhen) + '</p>' +
            (s.source ? '<div class="sup-src">المصدر: <a href="' + esc(s.source.url) + '" target="_blank" rel="noopener nofollow">' + esc(s.source.name) + '</a>' +
              (s.reviewed ? '<span> · آخر مراجعة ' + esc(s.reviewed) + '</span>' : '') + '</div>' : '') +
          '</div></details>' +
      '</article>';
    }).join('') + '</div>';

    html += '<div class="empty mt-16" id="supEmpty" hidden>' + icon('info') + '<strong>مفيش عنصر بالاسم ده</strong><span>جرّب كلمة تانية زي «حديد» أو «فيتامين».</span></div>';
    return html;
  }

  function wireSupplements() {
    const input = document.getElementById('supSearch');
    if (!input) return;
    const cards = Array.prototype.slice.call(document.querySelectorAll('.sup-card'));
    const empty = document.getElementById('supEmpty');
    input.addEventListener('input', function () {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(function (c) {
        const hay = (c.dataset.search || '').toLowerCase();
        const ok = !q || hay.indexOf(q) > -1;
        c.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
  }


  /* ---------- assistant: local bank first, Groq AI only with explicit consent ---------- */
  function assistantPage() {
    let html = pageHead('المساعد المحلي',
      'مساعد جوّه الموقع: بيقرأ اللي أنت سجلته ويجاوب بقواعد ثابتة. ولو سؤال مش موجود في البنك، تقدر تختار تسأل المساعد الذكي اللي بياخد نص سؤالك بس.',
      '<button class="btn btn-ghost" data-action="clear-chat">' + icon('clipboard') + 'امسح المحادثة</button>');

    html += '<div class="notice info">' + icon('shield') + '<div>المساعد تثقيفي: مايشخّصش ولا يوصف أدوية ولا جرعات. لو عندك أعراض خطيرة، الشات مش مكانها: اطلب رعاية طبية فورًا.</div></div>';

    html += '<div class="chat-wrap">' +
      '<div class="chat" id="chatLog"><div class="empty" style="border:0;background:transparent">' + icon('chat') +
        '<strong>اسألني عن بياناتك</strong><span>مثال: «مياه النهارده» أو «متوسط نومي» أو «تمرين النهارده».</span></div></div>' +
      '<div class="sugg" id="chatSugg">' +
        ['مياه النهارده', 'متوسط نومي', 'وزني اتغير قد إيه', 'تمرين النهارده', 'تقييمي العام', 'السعرات والبروتين'].map(function (q) {
          return '<button type="button" data-suggest="' + esc(q) + '">' + esc(q) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="composer">' +
        '<textarea id="chatInput" placeholder="اكتب سؤالك…" rows="1"></textarea>' +
        '<button class="btn btn-primary" id="chatSend">' + icon('arrow') + 'إرسال</button>' +
      '</div>' +
    '</div>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>بنك الأسئلة الأول، والذكاء الاصطناعي بموافقتك</h2></div>' +
      '<p style="font-size:12.5px;color:var(--text-2);line-height:1.9;margin:0 0 12px">' +
        'المساعد هنا بيدوّر الأول في بنك أسئلة وأجوبة مكتوب وموثّق. ولو مالقاش إجابة، بيظهرلك اختيار تسأل مساعد ذكي شغال على خدمة Groq، وده مش بيحصل غير بعد موافقة صريحة منك في أول استخدام، وبيتبعت له نص سؤالك بس (٥٠٠ حرف كحد أقصى).' +
      '</p>' +
      '<p style="font-size:12.5px;color:var(--text-2);line-height:1.9;margin:0 0 12px">' +
        'ملفك الصحي ووزنك وسجلاتك وصورك مبتتبعتش، ومفتاح الخدمة محفوظ على السيرفر مش في المتصفح. وتقدر ترفض أو تسحب موافقتك، والموقع بيفضل شغال ببنك الأسئلة زي الأول. وباقي صفحات الموقع كلها بتشتغل من غير أي خدمة خارجية.' +
      '</p>' +
      '<ul class="feature-list">' +
        '<li>بيجاوب من أرقامك أنت: المياه، النوم، الوزن، النشاط، السعرات، التقييم، اختبارات اللياقة</li>' +
        '<li>معلومات ثابتة مكتوبة ومراجعة: قبل التمرين، تنظيم النوم، الصيام، المكملات بشكل عام</li>' +
        '<li>بيرفض الأسئلة اللي فيها جرعات أو أدوية، ويوجّهك للطبيب أو الصيدلي</li>' +
        '<li>لو البيانات ناقصة بيقول «مفيش بيانات»، ومش بيخمّن رقم</li>' +
      '</ul>' +
    '</article>';
    return html;
  }

  function bubble(role, text, at) {
    const time = at ? new Date(at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
    return '<div class="msg ' + role + '">' + esc(text).replace(/\n/g, '<br>') + (time ? '<span class="meta">' + time + '</span>' : '') + '</div>';
  }

  async function loadChat() {
    const log = document.getElementById('chatLog');
    if (!log) return;
    try {
      const r = await window.API.getMessages();
      if (r.messages && r.messages.length) {
        log.innerHTML = r.messages.map(m => bubble(m.role === 'assistant' ? 'assistant' : 'user', m.content, m.at)).join('');
        log.scrollTop = log.scrollHeight;
      }
    } catch (e) { /* keep the empty state */ }
  }

  async function sendChat(text) {
    const log = document.getElementById('chatLog');
    const input = document.getElementById('chatInput');
    if (!log || !text.trim()) return;
    const empty = log.querySelector('.empty');
    if (empty) empty.remove();
    log.insertAdjacentHTML('beforeend', bubble('user', text));
    log.scrollTop = log.scrollHeight;
    if (input) input.value = '';
    try {
      const r = await window.API.chat(text);
      log.insertAdjacentHTML('beforeend', bubble('assistant', r.reply));
    } catch (err) {
      log.insertAdjacentHTML('beforeend', '<div class="notice" style="margin:0">' + icon('info') + '<div>' + esc(err.message) + '</div></div>');
    }
    log.scrollTop = log.scrollHeight;
  }

  function wireAssistant() {
    loadChat();
    const send = document.getElementById('chatSend');
    const input = document.getElementById('chatInput');
    if (send && input) {
      send.addEventListener('click', function () { sendChat(input.value); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(input.value); }
      });
    }
    document.querySelectorAll('[data-suggest]').forEach(function (b) {
      b.addEventListener('click', function () { sendChat(b.dataset.suggest); });
    });
  }

  /* ---------- reminders ---------- */
  function remindersPage() {
    const plan = (window.App && window.App.workoutPlan) || null;
    let today = '';
    const dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    today = dayNames[new Date().getDay()];
    const todayPlan = plan ? plan.days.find(d => d.day === today) : null;

    const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
    let html = pageHead('التذكيرات', 'تذكيرات بسيطة جوّه الموقع. لو فعّلت إشعارات المتصفح، هتظهر كإشعار على جهازك والموقع مفتوح.',
      '<button class="btn btn-ghost" data-action="enable-notifications">' + icon('bell') + 'فعّل إشعارات المتصفح</button>' +
      (perm === 'granted' ? '<button class="btn btn-primary" data-action="test-notification">' + icon('bell') + 'جرّب إشعار</button>' : ''));

    html += '<div class="notice info">' + icon(perm === 'granted' ? 'check' : 'info') + '<div>' +
      (perm === 'granted'
        ? 'إشعارات المتصفح مفعّلة. التذكيرات اللي هتشغّلها تحت هتوصلك كإشعار على جهازك، والموقع مفتوح.'
        : perm === 'denied'
          ? 'المتصفح رافض الإشعارات للحساب ده. تقدر تسمح بيها من إعدادات الموقع في المتصفح، والتذكيرات هتفضل شغالة جوّه الموقع.'
          : 'لسه مطلبتش إذن الإشعارات. دوس «فعّل إشعارات المتصفح» فوق، والتذكيرات هتشتغل حتى لو مقفلش الإذن (هتظهر جوّه الموقع بس).') +
      '<br>مفيش سيرفر بيبعت إشعارات وأنت مقفّل الموقع.</div></div>';

    const list = [
      { id: 'water', t: 'شرب المياه', s: '١١ الصبح، ٢، ٥، ٨ بالليل', icon: 'drop' },
      { id: 'sleep', t: 'موعد النوم', s: '١٠:٣٠ بالليل', icon: 'moon' },
      { id: 'workout', t: 'مواعيد التمارين', s: '٦ بالليل، في أيام التدريب بس', icon: 'dumbbell' },
      { id: 'meals', t: 'مواعيد الوجبات', s: '٩ الصبح، ١:٣٠، ٥:٣٠، ٨:٣٠ بالليل', icon: 'apple' },
      { id: 'weight', t: 'تسجيل الوزن', s: '٨ الصبح كل يوم', icon: 'scale' },
      { id: 'rest', t: 'أيام الراحة', s: '١١ الصبح، في أيام الراحة بس', icon: 'heart' },
      { id: 'articles', t: 'مقال جديد', s: 'إشعار لما ينزل مقال جديد على الموقع', icon: 'chat' }
    ];

    html += '<article class="card"><div class="card-head"><span class="card-icon">' + icon('bell') + '</span><h2>أنواع التذكيرات</h2>' +
      '<span class="hint">محفوظة على جهازك</span></div>' +
      list.map(function (r) {
        return '<div class="rem-row">' + icon(r.icon) + '<div><div class="t">' + r.t + '</div><div class="s">' + r.s + '</div></div>' +
          '<label class="switch"><input type="checkbox" data-reminder="' + r.id + '"> تشغيل</label></div>';
      }).join('') +
    '</article>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('clipboard') + '</span><h2>النهارده</h2>' +
      '<span class="hint">' + today + '</span></div>' +
      (todayPlan
        ? '<div class="rows">' +
            '<div class="row"><span class="dot" style="background:' + (todayPlan.kind === 'training' ? 'var(--ok)' : 'var(--border-strong)') + '"></span><div><div class="t">' +
            (todayPlan.kind === 'training' ? 'يوم تدريب: ' + todayPlan.title : 'يوم راحة') + '</div><div class="s">' +
            (todayPlan.kind === 'training' ? todayPlan.items.filter(i => i.section === 'أساسي').length + ' تمرين أساسي' : (todayPlan.note || '')) + '</div></div></div>' +
            '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t">المياه</div><div class="s">الهدف ' + waterTargetCups() + ' أكواب</div></div></div>' +
            '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t">النوم</div><div class="s">هدف ٧–٨ ساعات</div></div></div>' +
          '</div>'
        : '<div class="empty">' + icon('info') + '<strong>افتح صفحة التمارين مرة واحدة</strong><span>عشان أقرأ خطتك وأعرض تذكيرات النهارده.</span></div>') +
    '</article>';
    return html;
  }

  function wireReminders() {
    const KEY = 'phai-reminders';
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
    document.querySelectorAll('[data-reminder]').forEach(function (el) {
      el.checked = !!saved[el.dataset.reminder];
      el.addEventListener('change', function () {
        saved[el.dataset.reminder] = el.checked;
        try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
        window.App.toast(el.checked ? 'التذكير اتفعّل' : 'التذكير اتقفل');
      });
    });
  }

  /* ---------- settings ---------- */
  function settings() {
    const st = window.API.storageInfo();
    let html = pageHead('الإعدادات والبيانات', 'المظهر، وبياناتك على الجهاز، والنسخة الاحتياطية.',
      '<a class="btn btn-ghost" href="#/dashboard">' + icon('arrow') + 'رجوع</a>');

    html += '<article class="card" id="accountCard" style="margin-bottom:16px"><div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>الحساب والمزامنة</h2>' +
      '<span class="hint" id="accountHint">بيتحمّل…</span></div><div id="accountBody"><div class="empty">' + icon('lock') + '<strong>بنجهز حالة الحساب…</strong></div></div></article>';

    html += '<article class="card" id="pinCard" style="margin-bottom:16px">' + pinCardHtml() + '</article>';

    html += '<div class="grid cols-2">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('moon') + '</span><h2>المظهر</h2></div>' +
        '<p class="sub" style="font-size:12.5px;color:var(--muted);margin-bottom:12px">الوضع الفاتح والداكن، والاتجاه من اليمين للشمال بشكل دائم.</p>' +
        '<button class="btn btn-ghost" data-action="toggle-theme">' + icon('moon') + 'تبديل الوضع الفاتح/الداكن</button>' +
      '</article>' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('user') + '</span><h2>بياناتك على الجهاز</h2></div>' +
        '<div class="rows">' +
          '<div class="row"><div><div class="t">مكان التخزين</div><div class="s">بيتخزن على جهازك دايمًا · ولو عندك حساب بيترفع كمان على سيرفر Supabase في أوروبا</div></div></div>' +
          '<div class="row"><div><div class="t">اللي متسجل دلوقتي</div><div class="s">' + st.entries + ' يوم · ' + st.tests + ' اختبار لياقة · ' + st.messages + ' رسالة · ' + (Math.round(st.bytes / 102.4) / 10) + ' كيلوبايت</div></div></div>' +
          '<div class="row"><div><div class="t">الملف الصحي</div><div class="s">' + (st.hasProfile ? 'محفوظ على الجهاز' : 'لسه فاضي، ابدأ من صفحة الملف الصحي') + '</div></div></div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn btn-ghost" data-action="export-data">' + icon('download') + 'تصدير نسخة احتياطية</button>' +
          '<button class="btn btn-ghost" data-action="import-data">' + icon('plus') + 'استرجاع نسخة</button>' +
          '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
        '</div>' +
        '<span class="form-msg" id="dataMsg"></span>' +
      '</article>' +
    '</div>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('shield') + '</span><h2>الحماية والخصوصية</h2></div>' +
      '<ul class="feature-list">' +
        '<li>من غير حساب: بياناتك على جهازك بس، ومفيش أي حاجة بتطلع منه</li>' +
        '<li>بحساب: بياناتك بتتزامن مع سيرفر Supabase في أوروبا، ومحمية بسياسات صفوف (RLS) بتخلي حسابك هو الوحيد اللي يشوف بياناته</li>' +
        '<li>مفيش تحليلات. الإعلانات بتظهر في صفحات المقالات العامة بس، وبعد موافقتك على الكوكيز. الخدمة الخارجية الوحيدة اللي بيوصلها كلامك هي Groq، وبتشتغل بس لما تختار تسأل المساعد الذكي، وساعتها بيتبعت نص سؤالك لوحده</li>' +
        '<li>البيانات على الجهاز مش مشفرة، فأي حد يفتح المتصفح بتاعك يقدر يشوفها. اقفل شاشة موبايلك بقفل</li>' +
        '<li>خد نسخة احتياطية بالتصدير كل فترة: مسح بيانات المتصفح بيمسح كل حاجة</li>' +
        '<li>المساعد الصحي بيجاوب محلي بالكامل من الأرقام اللي على جهازك، وأي سؤال بيتبعت للذكاء الاصطناعي بيكون بموافقتك وبنص السؤال بس</li>' +
      '</ul>' +
    '</article>';

    html += '<article class="card mt-16" style="border-color:rgba(192,57,43,.35)"><div class="card-head"><span class="card-icon" style="background:var(--bad-bg);color:var(--bad)">' + icon('shield') + '</span><h2>مسح كل البيانات</h2></div>' +
      '<p class="sub" style="font-size:12.5px;color:var(--muted)">ده بيمسح الملف الصحي والمتابعة اليومية واختبارات اللياقة والمحادثات من المتصفح. مفيش رجوع إلا لو عندك نسخة مصدّرة.</p>' +
      '<div class="form-actions" style="align-items:flex-end">' +
        '<div class="field" style="max-width:200px"><label for="delConfirm">اكتب DELETE للتأكيد</label><input id="delConfirm" type="text" placeholder="DELETE"></div>' +
        '<button class="btn btn-ghost" data-action="clear-data" style="border-color:rgba(192,57,43,.5);color:var(--bad)">امسح بياناتي من الجهاز</button>' +
      '</div>' +
      '<span class="form-msg" id="delMsg"></span>' +
    '</article>';
    return html;
  }

  function sectionShell(route) {
    const s = SECTIONS[route];
    if (!s) return dashboard();
    let html = pageHead(s.title, s.lead, '<a class="btn btn-ghost" href="#/dashboard">' + icon('arrow') + 'رجوع للوحة التحكم</a>');
    html += '<article class="card phase-card">' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
        '<span class="card-icon" style="width:38px;height:38px;flex:0 0 38px">' + icon(s.icon) + '</span>' +
        '<div style="flex:1;min-width:200px"><h2 style="font-size:16px">' + s.title + '</h2>' +
        '<p style="font-size:12.5px;color:var(--muted)">الصفحة جاهزة في التصميم والقائمة، والمحتوى التفاعلي بيتنفذ في المرحلة ' + s.phase + '.</p></div>' +
        '<span class="phase-badge">' + icon('lock') + 'المرحلة ' + s.phase + '</span>' +
      '</div>' +
      '<div style="height:1px;background:var(--border);margin:2px 0"></div>' +
      '<ul class="feature-list">' + s.features.map(f => '<li>' + f + '</li>').join('') + '</ul>' +
      '<div class="empty" style="margin-top:4px">' + icon('info') +
        '<strong>مش هتلاقي أزرار شكلية هنا</strong><span>كل قسم بيتفتح لما وظايفه تبقى شغالة فعلًا على بياناتك المحفوظة.</span></div>' +
    '</article>';
    return html;
  }

  /* ---------- المدرب الشخصي ---------- */
  const PLACE_EQUIP = {
    'البيت': ['بدون أدوات', 'دمبل', 'أشرطة مقاومة', 'سجادة تمرين', 'حبل', 'عقلة'],
    'الجيم': ['بار وأوزان', 'أوزان حرة', 'جهاز كابل', 'تريد ميل', 'دمبل', 'عقلة']
  };

  function coachPage() {
    const p = profile() || {};
    const eq = Array.isArray(p.equipment) ? p.equipment : [];
    const place = p.place || (eq.some(function (e) { return PLACE_EQUIP['الجيم'].indexOf(e) > -1; }) ? 'الجيم' : 'البيت');
    const level = p.fitnessLevel || 'مبتدئ';
    const list = PLACE_EQUIP[place] || PLACE_EQUIP['البيت'];
    let html = pageHead('المدرب الشخصي',
      'قوللي بتتمرن فين ومستواك إيه، والمدرب يبني خطة الأسبوع على أساسهم. الخطة بتتغير لما بياناتك تتغير.',
      '<a class="btn btn-ghost" href="#/profile">' + icon('settings') + 'الملف الصحي</a>');
    if (!p || !p.name) {
      html += '<div class="notice info">' + icon('info') + '<div>الخطة محتاجة ملف صحي: الاسم والسن والطول والوزن والهدف. ' +
        '<a href="#/profile">كمّل الملف الصحي</a> الأول وبعدين ارجع هنا.</div></div>';
    }

    html += '<form id="coachForm">' +
      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('dumbbell') + '</span><h2>هتتمرن فين؟</h2></div>' +
      '<div class="coach-opts">' +
        Object.keys(PLACE_EQUIP).map(function (k) {
          return '<label class="opt-card' + (k === place ? ' on' : '') + '">' +
            '<input type="radio" name="place" value="' + esc(k) + '"' + (k === place ? ' checked' : '') + '>' +
            '<span class="opt-t">' + (k === 'البيت' ? 'البيت' : 'الجيم') + '</span>' +
            '<span class="opt-s">' + (k === 'البيت' ? 'وزن الجسم وأدوات بسيطة' : 'أوزان وأجهزة متاحة') + '</span>' +
          '</label>';
        }).join('') +
      '</div></article>' +

      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('spark') + '</span><h2>الأدوات المتاحة عندك</h2></div>' +
      '<div class="chips" id="coachEquip">' + list.map(function (e) {
        return '<label class="chipcheck"><input type="checkbox" name="equipment" value="' + esc(e) + '"' + (eq.indexOf(e) > -1 || (eq.length === 0 && e === 'بدون أدوات') ? ' checked' : '') + '><span>' + esc(e) + '</span></label>';
      }).join('') + '</div>' +
      '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:8px">لو مش عندك أدوات خالص، سيب «بدون أدوات» متحددة والخطة هتكون بوزن الجسم.</p>' +
      '</article>' +

      '<article class="card"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>مستواك</h2></div>' +
      '<div class="chips">' + FITNESS.map(function (f) {
        return '<label class="chipcheck"><input type="radio" name="level" value="' + esc(f) + '"' + (f === level ? ' checked' : '') + '><span>' + esc(f) + '</span></label>';
      }).join('') + '</div>' +
      '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:8px">عدد أيام التمرين بيتحدد من مستواك: مبتدئ ٣ أيام، متوسط ٤، متقدم ٥. وده مبني على مبدأ إن الجسم محتاج وقت يتعافى.</p>' +
      '</article>' +

      '<div class="form-actions"><button type="submit" class="btn btn-primary" id="coachBtn">' + icon('spark') + 'ابنِ خطتي</button>' +
      '<span class="form-msg" id="coachMsg"></span></div>' +
    '</form>';

    html += '<div id="coachPlan" class="mt-16"><article class="card"><div class="empty">' + icon('dumbbell') + '<strong>اختار واضغط «ابنِ خطتي»</strong></div></article></div>';
    return html;
  }

  function wireCoach() {
    const form = document.getElementById('coachForm');
    if (!form) return;
    form.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'place') {
        const val = e.target.value;
        const list = PLACE_EQUIP[val] || [];
        const box = document.getElementById('coachEquip');
        if (box) {
          box.innerHTML = list.map(function (eq2, i) {
            return '<label class="chipcheck"><input type="checkbox" name="equipment" value="' + esc(eq2) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(eq2) + '</span></label>';
          }).join('');
        }
        Array.prototype.forEach.call(form.querySelectorAll('.opt-card'), function (c) {
          const inp = c.querySelector('input[name="place"]');
          c.classList.toggle('on', !!inp && inp.checked);
        });
      }
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('coachMsg');
      const btn = document.getElementById('coachBtn');
      const fd = new FormData(form);
      const place = (fd.get('place') || 'البيت').toString();
      let equipment = fd.getAll('equipment').map(String);
      if (!equipment.length) equipment = [(PLACE_EQUIP[place] || ['بدون أدوات'])[0]];
      const level = (fd.get('level') || 'مبتدئ').toString();
      let current = null;
      try { current = (await window.API.getProfile()).profile; } catch (e) { current = profile(); }
      if (!current || !current.name) {
        msg.className = 'form-msg err';
        msg.textContent = 'محتاج ملف صحي الأول عشان الخطة تتبني على بياناتك.';
        btn.disabled = false;
        return;
      }
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'ببني الخطة…';
      try {
        await window.API.saveProfile(Object.assign({}, current, { place: place, equipment: equipment, fitnessLevel: level }));
        await window.App.refreshData();
        const r = await window.API.rebuildWorkout();
        window.App.workoutPlan = r.plan;
        const box = document.getElementById('coachPlan');
        if (box) box.innerHTML = renderWorkout(r.plan);
        msg.className = 'form-msg ok'; msg.textContent = 'الخطة جاهزة ✓';
        window.App.toast('اتبنيت خطة جديدة على ' + place + ' ومستوى ' + level);
      } catch (err) {
        msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أبني الخطة.';
      }
      btn.disabled = false;
    });
  }

  /* ---------- الوصفات ---------- */
  const recipeState = { slot: 'all', tag: 'all' };

  function recipeMatches(r) {
    if (recipeState.slot !== 'all' && r.slot !== recipeState.slot) return false;
    if (recipeState.tag !== 'all' && (r.tags || []).indexOf(recipeState.tag) === -1) return false;
    return true;
  }

  function recipeCard(r) {
    return '<button type="button" class="rec-card" data-recipe="' + esc(r.id) + '">' +
      '<span class="rec-name">' + esc(r.name) + '</span>' +
      '<span class="rec-meta">' + r.minutes + ' دقيقة · ' + r.servings + ' حصة</span>' +
      '<span class="rec-kcal">' + r.per.kcal + ' سعرة <i>للحصة</i></span>' +
      '<span class="rec-tags">' + (r.tags || []).map(function (t) { return '<span class="tagx">' + esc(t) + '</span>'; }).join('') + '</span>' +
    '</button>';
  }

  function recipeDetail(r) {
    return '<article class="card rec-detail">' +
      '<div class="card-head"><span class="card-icon">' + icon('apple') + '</span><h2>' + esc(r.name) + '</h2>' +
      '<span class="hint">' + r.minutes + ' دقيقة · ' + r.servings + ' حصة</span></div>' +
      '<div class="macros" style="grid-template-columns:repeat(5,minmax(0,1fr));margin:10px 0 14px">' +
        '<div class="macro"><div class="k">سعرات</div><div class="v">' + r.per.kcal + '</div></div>' +
        '<div class="macro"><div class="k">بروتين</div><div class="v">' + r.per.p + ' <span class="u">جم</span></div></div>' +
        '<div class="macro"><div class="k">كارب</div><div class="v">' + r.per.c + ' <span class="u">جم</span></div></div>' +
        '<div class="macro"><div class="k">دهون</div><div class="v">' + r.per.f + ' <span class="u">جم</span></div></div>' +
        '<div class="macro"><div class="k">ألياف</div><div class="v">' + r.per.fiber + ' <span class="u">جم</span></div></div>' +
      '</div>' +
      '<div class="grid cols-2">' +
        '<div><h3 class="mini-h">المقادير</h3><ul class="ing">' + r.ingredientList.map(function (i) {
          return '<li><span>' + esc(i.name) + '</span><b>' + i.grams + ' جم</b></li>';
        }).join('') + '</ul></div>' +
        '<div><h3 class="mini-h">الخطوات</h3><ol class="steps">' + r.steps.map(function (s) {
          return '<li>' + esc(s) + '</li>';
        }).join('') + '</ol></div>' +
      '</div>' +
      (r.tip ? '<p class="note-line">' + icon('info') + esc(r.tip) + '</p>' : '') +
      '<p class="sub" style="font-size:11.5px;color:var(--muted)">القيم محسوبة من جدول الأطعمة في الموقع لنفس المقادير، وبتختلف شوية حسب الماركة وطريقة الطهي.</p>' +
    '</article>';
  }

  function recipesPage() {
    const RECIPES = (window.LIB && window.LIB.RECIPES) || [];
    const SLOTS = (window.LIB && window.LIB.RECIPE_SLOTS) || [];
    const TAGS = (window.LIB && window.LIB.RECIPE_TAGS) || [];
    let html = pageHead('الوجبات والوصفات',
      'وصفات من المطبخ المصري بمقادير وخطوات وسعرات محسوبة. كل وصفة تقدر تفتحها وتشوف مكوناتها.',
      '<a class="btn btn-ghost" href="#/nutrition">' + icon('apple') + 'خطة التغذية</a>');
    html += '<div class="filters">' +
      '<div class="chips" id="slotChips">' +
        '<button type="button" class="chip on" data-slot="all">الكل</button>' +
        SLOTS.map(function (s) { return '<button type="button" class="chip" data-slot="' + s.key + '">' + s.name + '</button>'; }).join('') +
      '</div>' +
      '<div class="chips" id="tagChips">' +
        '<button type="button" class="chip on" data-tag="all">بدون فلتر</button>' +
        TAGS.map(function (t) { return '<button type="button" class="chip" data-tag="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
      '</div>' +
    '</div>';
    html += '<p class="count-line" id="recipeCount"></p>';
    html += '<div class="rec-grid" id="recipeList"></div>';
    html += '<div id="recipeOpen" class="mt-16"></div>';
    html += '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:12px">الوصفات تعليمية، ولو عندك حالة صحية أو حساسية من مكوّن، راجع طبيب أو أخصائي تغذية قبل ما تعتمد عليها.</p>';
    html += '<div class="mt-16"></div>' + (window.PhaiNutrition ? window.PhaiNutrition.html('recipes') : '');
    return html;
  }

  function renderRecipeList() {
    const RECIPES = (window.LIB && window.LIB.RECIPES) || [];
    const list = RECIPES.filter(recipeMatches);
    const box = document.getElementById('recipeList');
    const cnt = document.getElementById('recipeCount');
    if (cnt) cnt.textContent = list.length + ' وصفة من ' + RECIPES.length;
    if (!box) return;
    box.innerHTML = list.length ? list.map(recipeCard).join('') :
      '<div class="empty">' + icon('info') + '<strong>مفيش وصفة بالفلتر ده</strong><span>جرّب فلتر تاني.</span></div>';
  }

  function wireRecipes() {
    const page = document.getElementById('recipeList');
    if (!page) return;
    renderRecipeList();
    document.getElementById('slotChips').addEventListener('click', function (e) {
      const b = e.target.closest('[data-slot]');
      if (!b) return;
      recipeState.slot = b.getAttribute('data-slot');
      Array.prototype.forEach.call(document.querySelectorAll('#slotChips .chip'), function (c) { c.classList.toggle('on', c === b); });
      renderRecipeList();
    });
    document.getElementById('tagChips').addEventListener('click', function (e) {
      const b = e.target.closest('[data-tag]');
      if (!b) return;
      recipeState.tag = b.getAttribute('data-tag');
      Array.prototype.forEach.call(document.querySelectorAll('#tagChips .chip'), function (c) { c.classList.toggle('on', c === b); });
      renderRecipeList();
    });
    const viewEl = document.getElementById('view');
    if (viewEl && !viewEl.__recipeWire) {
      viewEl.__recipeWire = true;
      viewEl.addEventListener('click', function (e) {
      const b = e.target.closest('[data-recipe]');
      if (!b) return;
      const id = b.getAttribute('data-recipe');
      const r = ((window.LIB && window.LIB.RECIPES) || []).filter(function (x) { return x.id === id; })[0];
      const open = document.getElementById('recipeOpen');
      if (!r || !open) return;
      open.innerHTML = recipeDetail(r);
      open.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* ---------- المقالات ---------- */
  const artState = { cat: 'الكل' };

  function articlesPage() {
    const ARTS = (window.LIB && window.LIB.ARTICLES) || [];
    const CATS = (window.LIB && window.LIB.ARTICLE_CATS) || ['الكل'];
    let html = pageHead('المقالات',
      'شرح مبسط لأساسيات التمرين والتغذية والعادات، مبني على مصادر صحية معروفة، ومكتوب من غير وعود ولا جرعات.',
      '');
    html += '<div class="chips" id="artChips">' + CATS.map(function (c) {
      return '<button type="button" class="chip' + (c === 'الكل' ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '</div>';
    html += '<p class="count-line" id="artCount"></p>';
    html += '<div class="art-list" id="artList"></div>';
    html += '<div id="artOpen" class="mt-16"></div>';
    html += '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:12px">المحتوى تعليمي عام ومش نصيحة طبية شخصية. ' +
      '<a href="/disclaimer.html">إخلاء المسؤولية الطبي</a>.</p>';
    return html;
  }

  function renderArtList() {
    const ARTS = (window.LIB && window.LIB.ARTICLES) || [];
    const list = ARTS.filter(function (a) { return artState.cat === 'الكل' || a.cat === artState.cat; });
    const box = document.getElementById('artList');
    const cnt = document.getElementById('artCount');
    if (cnt) cnt.textContent = list.length + ' مقال';
    if (!box) return;
    box.innerHTML = list.map(function (a) {
      return '<button type="button" class="art-item" data-art="' + esc(a.id) + '">' +
        '<span class="art-thumb"><img src="/img/articles/' + esc(a.id) + '.png" alt="" loading="lazy" width="220" height="124"></span>' +
        '<span class="art-cat">' + esc(a.cat) + '</span>' +
        '<span class="art-t">' + esc(a.title) + '</span>' +
        '<span class="art-s">' + esc(a.summary) + '</span>' +
        '<span class="art-m">قراءة ' + a.minutes + ' دقايق' +
          ((window.PhaiKeep && window.PhaiKeep.isRead(a.id)) ? ' · <b style="color:var(--accent)">مقروء ✓</b>' : '') +
        '</span>' +
      '</button>';
    }).join('');
  }

  function artDetail(a) {
    return '<article class="card art-body">' +
      '<img class="art-cover" src="/img/articles/' + esc(a.id) + '.png" alt="غلاف المقال" width="1200" height="675">' +
      '<div class="card-head"><span class="card-icon">' + icon('chat') + '</span><h2>' + esc(a.title) + '</h2>' +
      '<span class="hint">' + esc(a.cat) + ' · ' + a.minutes + ' دقايق' +
        ((window.PhaiKeep && window.PhaiKeep.isRead(a.id)) ? ' · <b style="color:var(--accent)">مقروء ✓</b>' : '') +
      '</span></div>' +
      a.sections.map(function (s) {
        return '<h3 class="mini-h">' + esc(s.h) + '</h3>' + s.ps.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
      }).join('') +
      '<div class="src-box"><strong>المصادر</strong><ul>' + a.sources.map(function (s) {
        return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener nofollow">' + esc(s.name) + '</a></li>';
      }).join('') + '</ul></div>' +
      '<p class="sub" style="font-size:11.5px;color:var(--muted)">المقال تعليمي عام، ومش بديل عن استشارة طبيب. ' +
        '<a href="/disclaimer.html">إخلاء المسؤولية الطبي</a>.</p>' +
    '</article>';
  }

  function wireArticles() {
    if (!document.getElementById('artList')) return;
    renderArtList();
    document.getElementById('artChips').addEventListener('click', function (e) {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      artState.cat = b.getAttribute('data-cat');
      Array.prototype.forEach.call(document.querySelectorAll('#artChips .chip'), function (c) { c.classList.toggle('on', c === b); });
      renderArtList();
    });
    const viewEl2 = document.getElementById('view');
    if (viewEl2 && !viewEl2.__artWire) {
      viewEl2.__artWire = true;
      viewEl2.addEventListener('click', function (e) {
      const b = e.target.closest('[data-art]');
      if (!b) return;
      const id = b.getAttribute('data-art');
      const a = ((window.LIB && window.LIB.ARTICLES) || []).filter(function (x) { return x.id === id; })[0];
      const open = document.getElementById('artOpen');
      if (!a || !open) return;
      if (window.PhaiKeep) { window.PhaiKeep.markRead(a.id); if (b.querySelector('.art-m')) { b.querySelector('.art-m').innerHTML = 'قراءة ' + a.minutes + ' دقايق · <b style="color:var(--accent)">مقروء ✓</b>'; } }
      open.innerHTML = artDetail(a);
      open.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* ---------- القوة الانفجارية ---------- */
  function powerPage() {
    const p = profile() || {};
    const s = window.LIB.buildPowerSession(p);
    let html = pageHead('القوة الانفجارية',
      'جلسة قصيرة (١٥–٢٠ دقيقة) لتدريب السرعة والقدرة: حركات سريعة، تكرارات قليلة، وراحة كاملة. بتتبني على مكان تمرينك ومستواك.',
      '<a class="btn btn-ghost" href="#/coach">' + icon('spark') + 'غيّر المكان والمستوى</a>');

    if (!p || !p.name) {
      html += '<div class="notice info">' + icon('info') + '<div>لسه مفيش ملف صحي، فالجلسة دي على إعدادات افتراضية (البيت · مبتدئ). ' +
        '<a href="#/profile">كمّل ملفك</a> عشان تتبني على مستواك الحقيقي.</div></div>';
    }

    html += '<div class="macros" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:14px">' +
      '<div class="macro"><div class="k">' + icon('dumbbell') + 'المكان</div><div class="v" style="font-size:17px">' + esc(s.place) + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('activity') + 'المستوى</div><div class="v" style="font-size:17px">' + esc(s.level) + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('flame') + 'مدة الجلسة</div><div class="v">' + s.minutes + ' <span class="u">دقيقة</span></div></div>' +
    '</div>';

    html += '<article class="card"><div class="card-head"><span class="card-icon">' + icon('bolt') + '</span><h2>التسخين</h2><span class="hint">٥ دقايق</span></div>' +
      '<div class="rows">' + s.warmup.map(function (w) {
        return '<div class="row"><div><div class="t">' + esc(w.name) + '</div><div class="s">' + esc(w.cue) + '</div></div>' +
          '<span class="end" style="color:var(--text);font-weight:600">' + esc(w.dose) + '</span></div>';
      }).join('') + '</div></article>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('bolt') + '</span><h2>الجزء الأساسي</h2>' +
      '<span class="hint">' + s.main.length + ' حركات</span></div>' +
      s.main.map(function (m) {
        return '<div class="pow-item"><div class="pow-top"><span class="pow-n">' + esc(m.name) + '</span>' +
          '<span class="pow-dose">' + m.sets + ' مجموعات × ' + esc(m.dose) + '</span></div>' +
          '<div class="pow-meta"><span>' + icon('moon') + 'راحة ' + esc(m.rest) + '</span></div>' +
          (m.cue ? '<p class="pow-cue">' + esc(m.cue) + '</p>' : '') +
          (m.mistake ? '<p class="pow-err">' + icon('info') + 'غلطة شائعة: ' + esc(m.mistake) + '</p>' : '') +
        '</div>';
      }).join('') +
      '<p class="sub" style="font-size:11.5px;color:var(--muted);margin-top:10px">' + esc(s.equipmentNote) + '</p></article>';

    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('heart') + '</span><h2>التهدئة</h2></div>' +
      '<div class="rows">' + s.cooldown.map(function (w) {
        return '<div class="row"><div><div class="t">' + esc(w.name) + '</div><div class="s">' + esc(w.cue) + '</div></div>' +
          '<span class="end" style="color:var(--text);font-weight:600">' + esc(w.dose) + '</span></div>';
      }).join('') + '</div></article>';

    html += '<div class="notice info mt-16">' + icon('info') + '<div>' + s.notes.map(esc).join(' ') + '</div></div>';
    html += '<div class="notice mt-16">' + icon('shield') + '<div>' + esc(s.disclaimer) + ' <a href="/disclaimer.html">إخلاء المسؤولية</a></div></div>';
    return html;
  }

  /* الإعلانات مش بتتحط جوه التطبيق خالص: لا ملف صحي ولا مساعد ولا تتبع ولا حساب ولا لوحة.
     المكان الوحيد للإعلانات هو صفحات المقالات العامة في /blog/. */

  /* ---------- قفل الملف الصحي ---------- */
  var LOCKED_ROUTES = { profile: 1, tracker: 1, body: 1 };
  function pinUnlocked() {
    try { return sessionStorage.getItem('phai-pin-ok') === '1'; } catch (e) { return false; }
  }
  function pinLocked() {
    try { return !!(window.API.lockState && window.API.lockState().enabled) && !pinUnlocked(); } catch (e) { return false; }
  }

  function lockScreen(route) {
    return pageHead('الملف مقفول', 'الملف الصحي والمتابعة محميين برقم سري إنت اللي حطيته.',
      '<a class="btn btn-ghost" href="#/dashboard">' + icon('arrow') + 'رجوع</a>') +
      '<article class="card" style="max-width:460px">' +
        '<div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>اكتب الرقم السري</h2></div>' +
        '<form id="pinUnlockForm">' +
          '<div class="field"><label for="pinInput">الرقم السري</label>' +
            '<input id="pinInput" name="pin" type="password" inputmode="numeric" autocomplete="off" placeholder="٤ أرقام على الأقل" dir="ltr"></div>' +
          '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + 'فتح</button></div>' +
          '<span class="form-msg" id="pinMsg"></span>' +
        '</form>' +
        '<p class="sub" style="font-size:13px;color:var(--muted);margin-top:10px">نسيت الرقم؟ لو عندك حساب مسجل دخول، تقدر تمسح القفل من <a href="#/settings">الإعدادات</a>. لو مفيش حساب، البيانات المحلية مش هتفتح تاني — ده سبب إن القفل اختياري.</p>' +
      '</article>';
  }

  function pinCardHtml() {
    var st = { enabled: false };
    try { st = window.API.lockState(); } catch (e) {}
    if (st.enabled) {
      var signed = false;
      try { signed = !!window.API.accountState && !!window.API.accountState().signedIn; } catch (e) {}
      return '<div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>قفل الملف الصحي</h2>' +
        '<span class="chip chip-ok">مفعّل</span></div>' +
        '<p class="sub" style="font-size:13px;color:var(--muted);margin:0 0 10px">الملف الصحي والمتابعة اليومية بيتطلبوا الرقم السري في كل جلسة جديدة.</p>' +
        '<div class="form-actions">' +
          '<button class="btn btn-ghost" data-pin="change">تغيير الرقم السري</button>' +
          (signed ? '<button class="btn btn-ghost" data-pin="forgot" style="border-color:rgba(192,57,43,.45);color:var(--bad)">نسيت الرقم — امسح القفل</button>' : '') +
        '</div>' +
        (signed ? '' : '<p class="sub" style="font-size:12.5px;color:var(--muted);margin-top:8px">مسح القفل متاح بس لما تكون مسجل دخول، عشان محدش يمسحه من غير حسابك.</p>') +
        '<span class="form-msg" id="pinCardMsg"></span>';
    }
    return '<div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>قفل الملف الصحي</h2><span class="chip">مقفول لأ</span></div>' +
      '<p class="sub" style="font-size:13px;color:var(--muted);margin:0 0 10px">تقدر تحمي الملف الصحي والمتابعة برقم سري من ٤ لـ٨ أرقام. الرقم بيتخزن مشفّر على الجهاز، ومحدش يقدر يقراه — ولا إحنا.</p>' +
      '<div class="notice info" style="margin-bottom:10px">' + icon('info') + '<div><strong>قبل ما تفعّل:</strong> لو نسيت الرقم ومفيش عندك حساب مسجل دخول، مش هتقدر تفتح بياناتك المحلية تاني. الحساب بيسمحلك تمسح القفل لو نسيته.</div></div>' +
      '<form id="pinSetForm">' +
        '<div class="grid cols-2">' +
          '<div class="field"><label for="pinNew">الرقم السري</label><input id="pinNew" name="pin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="٤ لـ٨ أرقام" dir="ltr"></div>' +
          '<div class="field"><label for="pinNew2">تأكيد الرقم</label><input id="pinNew2" name="pin2" type="password" inputmode="numeric" autocomplete="new-password" placeholder="نفس الرقم" dir="ltr"></div>' +
        '</div>' +
        '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('lock') + 'فعّل القفل</button></div>' +
        '<span class="form-msg" id="pinCardMsg"></span>' +
      '</form>';
  }

  function wirePin() {
    var setForm = document.getElementById('pinSetForm');
    if (setForm && !setForm.__wired) {
      setForm.__wired = true;
      setForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var msg = document.getElementById('pinCardMsg');
        var p1 = String((setForm.querySelector('[name=pin]') || {}).value || '').trim();
        var p2 = String((setForm.querySelector('[name=pin2]') || {}).value || '').trim();
        if (p1 !== p2) { msg.className = 'form-msg err'; msg.textContent = 'الرقمين مش متطابقين.'; return; }
        msg.className = 'form-msg'; msg.textContent = 'بيتشفّر…';
        var r = await window.API.setPin(p1);
        if (!r.ok) { msg.className = 'form-msg err'; msg.textContent = r.error || 'مقدرتش أحفظ القفل.'; return; }
        try { sessionStorage.setItem('phai-pin-ok', '1'); } catch (e) {}
        window.App.toast('القفل اتفعّل');
        window.App.rerender();
      });
    }
    var unlock = document.getElementById('pinUnlockForm');
    if (unlock && !unlock.__wired) {
      unlock.__wired = true;
      unlock.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var msg = document.getElementById('pinMsg');
        var pin = String((unlock.querySelector('[name=pin]') || {}).value || '').trim();
        msg.className = 'form-msg'; msg.textContent = 'بنتحقق…';
        var r = await window.API.verifyPin(pin);
        if (!r.ok) { msg.className = 'form-msg err'; msg.textContent = 'الرقم مش صح. جرّب تاني.'; return; }
        try { sessionStorage.setItem('phai-pin-ok', '1'); } catch (e) {}
        window.App.rerender();
      });
    }
    document.querySelectorAll('[data-pin]').forEach(function (b) {
      if (b.__wired) return;
      b.__wired = true;
      b.addEventListener('click', async function () {
        var msg = document.getElementById('pinCardMsg');
        var kind = b.getAttribute('data-pin');
        if (kind === 'change') {
          var np = window.prompt('اكتب الرقم السري الجديد (٤ لـ٨ أرقام):');
          if (!np) return;
          var r = await window.API.setPin(np);
          if (msg) { msg.className = 'form-msg ' + (r.ok ? 'ok' : 'err'); msg.textContent = r.ok ? 'الرقم اتغير.' : (r.error || 'فشل.'); }
          return;
        }
        if (kind === 'forgot') {
          if (!window.confirm('هنمسح قفل الملف الصحي من الحساب. البيانات نفسها مش هتتمسح. تحب نكمل؟')) return;
          window.API.clearPin();
          try { sessionStorage.setItem('phai-pin-ok', '1'); } catch (e) {}
          window.App.toast('القفل اتمسح');
          window.App.rerender();
        }
      });
    });
  }

  function render(route) {
    if (LOCKED_ROUTES[route] && pinLocked()) return lockScreen(route);
    if (route === 'dashboard' && !profile()) return window.App.landing();
    if (route === 'dashboard') return dashboard();
    if (route === 'profile') return profilePage();
    if (route === 'fitness') return fitnessPage();
    if (route === 'coach') return coachPage();
    if (route === 'recipes') return recipesPage();
    if (route === 'articles') return articlesPage();
    if (route === 'nutrition') return nutritionPage();
    if (route === 'food') return foodPage();
    if (route === 'body') return bodyPage();
    if (route === 'challenges') return challengesPage();
    if (route === 'supplements') return supplementsPage();
    if (route === 'power') return powerPage();
    if (route === 'tracker') return trackerPage();
    if (route === 'scores') return scoresPage();
    if (route === 'tests') return testsPage();
    if (route === 'reports') return reportsPage();
    if (route === 'achievements') return achievementsPage();
    if (route === 'assistant') return assistantPage();
    if (route === 'reminders') return remindersPage();
    if (route === 'settings') return settings();
    if (route === 'admin' && window.AdminPage) return window.AdminPage.render();
    if (route === 'academy' && window.AcademyPage) return window.AcademyPage.render();
    return sectionShell(route);
  }

  /* ---------- post-render wiring ---------- */
  function afterRender(route) {
    if (route === 'admin' && window.AdminPage) { window.AdminPage.mount(); return; }
    if (route === 'academy' && window.AcademyPage) { window.AcademyPage.mount(); return; }
    if (route === 'dashboard') {
      const w = document.getElementById('chartWeight');
      const a = document.getElementById('chartActivity');
      const withW = entriesAll().filter(e => e.weight).slice(-30);
      const last14 = lastN(14).slice().sort((x, y) => x.date.localeCompare(y.date));
      if (w) window.Charts.line(w, { height: 230, series: [{ values: withW.map(e => e.weight), color: 'var(--blue-500)' }], emptyText: 'تطور الوزن' });
      if (a) window.Charts.bars(a, { height: 230, values: last14.map(e => e.workouts || 0), emptyText: 'النشاط اليومي' });
    }
    if (document.getElementById('pinSetForm') || document.getElementById('pinUnlockForm') || document.querySelector('[data-pin]')) wirePin();
    if (route === 'tracker') wireEntryForm();
    if (route === 'tests') wireTests();
    if (route === 'reports') {
      const el = document.getElementById('chartReportWeight');
      const withW = entriesAll().filter(e => e.weight);
      if (el) window.Charts.line(el, { height: 240, series: [{ values: withW.map(e => e.weight), color: 'var(--blue-500)' }], emptyText: 'تطور الوزن' });
    }
    if (route === 'profile') wireProfileForm();
    if (route === 'fitness') { loadWorkoutPage(); if (window.PhaiTraining) window.PhaiTraining.mount(); }
    if (route === 'coach') wireCoach();
    if (route === 'recipes') { wireRecipes(); if (window.PhaiNutrition) window.PhaiNutrition.mount('recipes'); }
    if (route === 'articles') wireArticles();
    if (route === 'supplements') wireSupplements();
    if (route === 'assistant') wireAssistant();
    if (route === 'reminders') wireReminders();
    if (route === 'food') { loadFoodPage(); wireFoodPage(); if (window.PhaiNutrition) window.PhaiNutrition.mount('plate'); }
    if (route === 'body') { loadBodyPage(); wireBodyPage(); }
    if (route === 'settings') { loadAccountCard(); wireAccountCard(); }
    if (route === 'nutrition') {
      loadNutritionPage();
      if (window.PhaiNutrition) window.PhaiNutrition.mount('basics');
      const box = document.getElementById('nutritionBody');
      if (box) box.addEventListener('change', function (e) {
        const sel = e.target.closest('select[data-swap]');
        if (sel) onSwap(sel);
      });
      if (box) box.addEventListener('click', function (e) {
        const b = e.target.closest('[data-recopen]');
        if (!b) return;
        const id = b.getAttribute('data-recopen');
        const r = ((window.LIB && window.LIB.RECIPES) || []).filter(function (x) { return x.id === id; })[0];
        const open = document.getElementById('nutritionRecipe');
        if (!r || !open) return;
        open.innerHTML = recipeDetail(r);
        open.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* صورة البروفايل: بتتحفظ لوحدها من غير ما تحتاج باقي الاستمارة،
     وبتقرا صور الموبايل (HEIC) على أكتر من طريقة، وأي فشل بيظهر للمستخدم. */
  function readImageForAvatar(file) {
    return new Promise(function (resolve, reject) {
      if (window.createImageBitmap) {
        window.createImageBitmap(file).then(function (bmp) { resolve(bmp); }).catch(function () { fromFile(); });
      } else { fromFile(); }
      function fromFile() {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('مقدرتش أقرا الملف ده.')); };
        reader.onload = function () {
          var img = new Image();
          img.onload = function () { resolve(img); };
          img.onerror = function () { reject(new Error('الصورة دي مش مقروءة في المتصفح. جرّب صورة JPG من الكاميرا أو من لقط الشاشة.')); };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  function wireAvatar() {
    const input = document.getElementById('avatarFile');
    if (!input) return;
    input.addEventListener('change', async function () {
      const file = input.files && input.files[0];
      const msg = document.getElementById('avatarMsg');
      const setMsg = function (text, ok) {
        if (!msg) return;
        msg.textContent = text;
        msg.className = 'hint' + (ok ? ' ok' : '');
        msg.style.color = ok ? 'var(--ok)' : '';
      };
      if (!file) return;
      if (!/^image\//.test(file.type)) { setMsg('الملف لازم يكون صورة.'); input.value = ''; return; }
      setMsg('بيترفع…');
      try {
        const img = await readImageForAvatar(file);
        const size = 240;
        const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
        const r = Math.min(size / iw, size / ih, 1);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(iw * r));
        c.height = Math.max(1, Math.round(ih * r));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        let data = c.toDataURL('image/jpeg', 0.82);
        for (let q = 0.7; data.length > 330000 && q >= 0.4; q -= 0.1) data = c.toDataURL('image/jpeg', q);
        const res = await window.API.saveAvatar(data);
        const saved = (res && res.avatar) || data;
        const prev = document.getElementById('avatarPreview');
        if (prev) {
          prev.textContent = '';
          prev.style.backgroundImage = 'url(' + saved + ')';
          prev.style.backgroundSize = 'cover';
          prev.style.backgroundPosition = 'center';
        }
        if (window.App && window.App.updateChrome) window.App.updateChrome();
        setMsg('اتحفظت صورتك ✓', true);
        if (window.App && window.App.toast) window.App.toast('اتحفظت صورتك ✓');
      } catch (err) {
        setMsg((err && err.message) || 'مقدرتش أرفع الصورة، جرّب تاني.');
      }
      input.value = '';
    });
  }

  function wireProfileForm() {
    const form = document.getElementById('profileForm');
    if (!form) return;
    wireAvatar();
    const hEl = form.querySelector('[name="heightCm"]');
    const wEl = form.querySelector('[name="weightKg"]');
    const live = document.getElementById('bmiLive');
    function updateBmi() {
      const h = parseFloat(hEl.value), w = parseFloat(wEl.value);
      if (h > 0 && w > 0) {
        const b = w / Math.pow(h / 100, 2);
        const c = bmiCat(b);
        live.innerHTML = icon('activity') + '<span>مؤشر كتلة الجسم: ' + b.toFixed(1) + ' — ' + c.t + '</span>';
      } else {
        live.innerHTML = icon('activity') + '<span>مؤشر كتلة الجسم: — (يظهر لما تدخل الطول والوزن)</span>';
      }
    }
    if (hEl && wEl) { hEl.addEventListener('input', updateBmi); wEl.addEventListener('input', updateBmi); updateBmi(); }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('profileMsg');
      const btn = document.getElementById('saveProfileBtn');
      const fail = function (field, text) {
        msg.className = 'form-msg err'; msg.setAttribute('role', 'alert'); msg.textContent = text;
        if (field) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', msg.id); field.focus(); }
      };
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      const fd = new FormData(form);
      const data = {};
      ['name', 'birthDate', 'sex', 'heightCm', 'weightKg', 'waistCm', 'activityLevel', 'workNature', 'fitnessLevel', 'goal',
       'chronicConditions', 'injuries', 'medications', 'allergies', 'notes', 'sleepHours', 'sleepQuality', 'currentDiet'].forEach(function (k) {
        data[k] = (fd.get(k) || '').toString().trim();
      });
      data.equipment = fd.getAll('equipment');

      if (!data.name) { fail(form.querySelector('[name="name"]'), 'الاسم مطلوب.'); return; }
      if (!data.birthDate) { fail(form.querySelector('[name="birthDate"]'), 'تاريخ الميلاد مطلوب.'); return; }
      if (!data.sex) { fail(form.querySelector('[name="sex"]'), 'اختر الجنس.'); return; }

      /* حماية الفئات الحساسة: منع هدف النزول لمن هو تحت 18 أو مؤشره أقل من 18.5 */
      const ageNow = ageOf(data.birthDate);
      const hNow = Number(data.heightCm), wNow = Number(data.weightKg);
      const bmiNow = hNow > 0 && wNow > 0 ? wNow / Math.pow(hNow / 100, 2) : null;
      if (data.goal === 'خسارة دهون') {
        if (ageNow != null && ageNow < 18) {
          msg.className = 'form-msg err';
          msg.textContent = 'عندك أقل من 18 سنة، فما بنحسبش أهداف نزول وزن. اختار «لياقة عامة» أو راجع طبيب/أخصائي تغذية مع ولي أمرك.';
          return;
        }
        if (bmiNow != null && bmiNow < 18.5) {
          msg.className = 'form-msg err';
          msg.textContent = 'مؤشر كتلة جسمك ' + (Math.round(bmiNow * 10) / 10) + '، وده أقل من 18.5، فهدف النزول مش مناسب. راجع أخصائي تغذية الأول.';
          return;
        }
      }

      btn.disabled = true;
      msg.className = 'form-msg';
      msg.textContent = 'بيتحفظ…';
      try {
        const screenAns = (fd.get('screenAny') || '').toString().trim();
        if (window.API && window.API.saveScreen) window.API.saveScreen({ any: screenAns === 'أيوه' });
        const res = await window.API.saveProfile(data);
        window.App.profile = res.profile;
        window.App.me.hasProfile = true;
        msg.className = 'form-msg ok';
        let signedNow = false;
        try { signedNow = !!localStorage.getItem('phai.v1.session'); } catch (e) {}
        msg.textContent = signedNow ? 'اتحفظ في قاعدة البيانات ✓' : 'اتحفظ على جهازك ✓';
        window.App.toast('ملفك الصحي اتحفظ');
        window.App.updateChrome();
      } catch (err) {
        msg.className = 'form-msg err';
        msg.textContent = err.message || 'مقدرتش أحفظ، جرّب تاني.';
      } finally {
        btn.disabled = false;
      }
    });
  }

    function wireEntryForm() {
    const form = document.getElementById('entryForm');
    if (!form) return;
    if (form.__wired) return;
    form.__wired = true;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('entryMsg');
      const btn = document.getElementById('saveEntryBtn');
      const fail = function (field, text) {
        msg.className = 'form-msg err'; msg.setAttribute('role', 'alert'); msg.textContent = text;
        if (field) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', msg.id); field.focus(); }
      };
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      const fd = new FormData(form);
      const pick = k => { const v = (fd.get(k) || '').toString(); return v === '' ? null : v; };
      const num = k => { const v = pick(k); if (v == null) return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
      const lvl = k => { const v = pick(k); return v == null ? null : Number(String(v).split(' ')[0]); };
      const payload = {
        date: pick('date'),
        weight: num('weight'), water: num('water'), sleep: num('sleep'),
        workouts: num('workouts'), meals: num('meals'), steps: num('steps'),
        activity: lvl('activity'), energy: lvl('energy'), mood: lvl('mood'),
        symptoms: pick('symptoms') || '', notes: pick('notes') || ''
      };
      if (!payload.date) { fail(form.querySelector('[name="date"]'), 'اختار التاريخ.'); return; }
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'بيتحفظ…';
      try {
        await window.API.saveEntry(payload);
        await window.App.refreshData();
        msg.className = 'form-msg ok'; msg.textContent = 'اتحفظ ✓';
        window.App.toast('اتسجل اليوم — التقييم اتحدث');
        window.App.rerender();
      } catch (err) {
        msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أحفظ.';
        btn.disabled = false;
      }
    });
  }

  /* ---------- قاعدة الأكل المصري ---------- */
  const FD_SLOTS = ['فطار', 'غدا', 'عشا', 'سناك'];
  const fdState = { q: '', cat: 'الكل', targets: null, meals: [], pick: null };

  function foodPage() {
    const cats = (window.LIB && window.LIB.FOOD_CATS) || ['الكل'];
    let html = pageHead('قاعدة الأكل المصري',
      'دوّر على الأكل بالعربي أو الإنجليزي، حدّد الكمية بالجرام أو بالمقدار، وسجّله في يومك.',
      '<a class="btn btn-ghost" href="#/nutrition">' + icon('apple') + 'خطة التغذية</a>');
    html += '<div class="notice info">' + icon('info') + '<div>القيم الغذائية تقديرية لكل ١٠٠ جرام، مبنية على قواعد بيانات غذائية عامة، ومش قياس للمطبخ بتاعك. لو عايز دقة أعلى زن الأكل أو استخدم الأرقام المكتوبة على العلبة.</div></div>';
    html += '<div id="fdTotals"><article class="card"><div class="empty">' + icon('bowl') + '<strong>بحسب سجل النهارده…</strong></div></article></div>';
    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('search') + '</span><h2>دوّر على أكلة</h2>' +
      '<span class="hint" id="fdCount"></span></div>' +
      '<input id="fdSearch" class="fd-input" type="search" placeholder="مثال: فول، كشري، فراخ، rice، falafel…" autocomplete="off" aria-label="بحث في الأكل">' +
      '<div class="fd-chips" id="fdCats">' + cats.map(function (c) { return fdChip(c, 'الكل'); }).join('') + '</div>' +
      '<div id="fdAdd" class="fd-add" hidden></div>' +
      '<ul class="fd-list" id="fdList"><li class="fd-empty">بيتحمّل…</li></ul></article>';
    html += '<div id="fdLog" class="mt-16"></div>';
    html += '<div class="mt-16"></div>' + (window.PhaiNutrition ? window.PhaiNutrition.html('plate') : '');
    return html;
  }

  function fdChip(c, active) {
    return '<button type="button" class="fd-chip' + (c === active ? ' on' : '') + '" data-fcat="' + esc(c) + '">' + esc(c) + '</button>';
  }

  async function loadFoodPage() {
    if (!document.getElementById('fdList')) return;
    try {
      const r = await window.API.getNutrition();
      fdState.targets = r.plan && r.plan.available ? r.plan.targets : null;
    } catch (e) { fdState.targets = null; }
    await fdRefresh();
  }

  async function fdRefresh() {
    const r = await window.API.getMeals({ date: todayKey() });
    fdState.meals = r.meals || [];
    fdRenderTotals(r.totals || { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
    fdRenderList();
    fdRenderLog();
  }

  function fdBar(label, got, target, unit, cls) {
    const pct = target ? Math.min(100, Math.round((got / target) * 100)) : 0;
    return '<div class="fd-bar"><div class="fd-bar-top"><span>' + label + '</span><span>' +
      '<b>' + Math.round(got) + '</b>' + (target ? ' من ' + Math.round(target) : '') + ' ' + unit + '</span></div>' +
      '<div class="progress"><span class="' + (cls || '') + '" style="width:' + pct + '%"></span></div></div>';
  }

  function fdRenderTotals(t) {
    const box = document.getElementById('fdTotals');
    if (!box) return;
    const g = fdState.targets;
    const left = g ? Math.max(0, Math.round(g.kcal - t.kcal)) : null;
    let html = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('flame') + '</span><h2>سجل النهارده</h2>' +
      '<span class="hint">' + (fdState.meals.length ? fdState.meals.length + ' صنف مسجل' : 'لسه مفيش أصناف مسجلة') + '</span></div>';
    html += '<div class="macros">' +
      '<div class="macro"><div class="k">' + icon('flame') + 'السعرات</div><div class="v">' + Math.round(t.kcal) + ' <span class="u">سعرة</span></div>' +
      (left != null ? '<div class="fd-sub">فاضل ' + left + ' من ' + Math.round(g.kcal) + '</div>' : '') + '</div>' +
      '<div class="macro"><div class="k">' + icon('dumbbell') + 'البروتين</div><div class="v">' + (t.protein == null ? '—' : Math.round(t.protein) + ' <span class="u">جم</span>') + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('apple') + 'الكارب</div><div class="v">' + Math.round(t.carbs) + ' <span class="u">جم</span></div></div>' +
      '<div class="macro"><div class="k">' + icon('drop') + 'الدهون</div><div class="v">' + Math.round(t.fat) + ' <span class="u">جم</span></div></div>' +
      '</div>';
    if (g) {
      html += '<div class="fd-bars">' +
        fdBar('سعرات', t.kcal, g.kcal, 'سعرة') +
        fdBar('بروتين', t.protein, g.protein, 'جم') +
        fdBar('كارب', t.carbs, g.carbs, 'جم') +
        fdBar('دهون', t.fat, g.fat, 'جم') +
        '</div>';
    } else {
      html += '<p class="hint">كمّل ملفك الصحي (الطول والوزن وتاريخ الميلاد) عشان تشوف أهدافك اليومية جنب اللي سجلته.</p>';
    }
    html += '</article>';
    box.innerHTML = html;
  }

  function fdFiltered() {
    const all = (window.LIB && window.LIB.searchFoods) ? window.LIB.searchFoods(fdState.q, 60) : [];
    const list = fdState.cat && fdState.cat !== 'الكل' ? all.filter(function (f) { return f.cat === fdState.cat; }) : all;
    return list.slice(0, 40);
  }

  function fdRenderList() {
    const ul = document.getElementById('fdList');
    const count = document.getElementById('fdCount');
    if (!ul) return;
    const list = fdFiltered();
    if (count) count.textContent = list.length + ' نتيجة';
    if (!list.length) {
      ul.innerHTML = '<li class="fd-empty">مفيش نتيجة للبحث ده. جرّب كلمة تانية زي «فول» أو «rice».</li>';
      return;
    }
    ul.innerHTML = list.map(function (f) {
      const p = f.per100;
      return '<li class="fd-item"><div class="fd-main"><strong>' + esc(f.ar) + '</strong>' +
        '<span class="fd-en" dir="ltr">' + esc(f.en) + '</span>' +
        '<span class="fd-meta">لكل ١٠٠ جم: ' + Math.round(p.kcal) + ' سعرة · بروتين ' + p.protein + ' · كارب ' + p.carbs + ' · دهون ' + p.fat + '</span></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add="' + esc(f.id) + '">' + icon('plus') + 'سجّل</button></li>';
    }).join('');
  }

  function fdOpenAdd(id) {
    const f = (window.LIB && window.LIB.foodById) ? window.LIB.foodById(id) : null;
    const box = document.getElementById('fdAdd');
    if (!f || !box) return;
    fdState.pick = id;
    const portions = f.portions || [];
    box.hidden = false;
    box.innerHTML = '<div class="fd-add-head"><strong>' + esc(f.ar) + '</strong><span class="fd-en" dir="ltr">' + esc(f.en) + '</span>' +
      '<button type="button" class="icon-btn" id="fdClose" aria-label="اقفل">✕</button></div>' +
      '<div class="fd-portions">' + portions.map(function (p) {
        return '<button type="button" class="fd-chip" data-grams="' + p.grams + '">' + esc(p.label) + ' (' + p.grams + ' جم)</button>';
      }).join('') + '</div>' +
      '<div class="fd-add-row">' +
      '<label class="fd-lbl">الكمية بالجرام<input id="fdGrams" type="number" min="1" max="3000" step="5" value="' + (portions[0] ? portions[0].grams : 100) + '"></label>' +
      '<label class="fd-lbl">الوجبة<select id="fdSlot">' + FD_SLOTS.map(function (s, i) { return '<option value="' + s + '"' + (i === 1 ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="btn btn-primary" id="fdSave">' + icon('check') + 'أضف للسجل</button>' +
      '</div><div class="fd-preview" id="fdPreview"></div>';
    fdPreview();
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function fdPreview() {
    const el = document.getElementById('fdPreview');
    const gEl = document.getElementById('fdGrams');
    if (!el || !gEl || !fdState.pick) return;
    const nut = window.LIB.forGrams(fdState.pick, Number(gEl.value));
    el.textContent = nut ? (nut.grams + ' جم ≈ ' + nut.kcal + ' سعرة · بروتين ' + nut.protein + ' جم · كارب ' + nut.carbs + ' جم · دهون ' + nut.fat + ' جم') : 'اكتب كمية صحيحة.';
  }

  function fdRenderLog() {
    const box = document.getElementById('fdLog');
    if (!box) return;
    if (!fdState.meals.length) {
      box.innerHTML = '<article class="card"><div class="empty">' + icon('bowl') + '<strong>لسه مسجلتش أكل النهارده</strong><span>ابحث فوق واضغط «سجّل» على أي أكلة، والسجل ده هو اللي بيغذي لوحة التحكم والتقارير.</span></div></article>';
      return;
    }
    const groups = FD_SLOTS.map(function (slot) {
      const items = fdState.meals.filter(function (m) { return m.slot === slot; });
      if (!items.length) return '';
      const kcal = items.reduce(function (s, m) { return s + (Number(m.kcal) || 0); }, 0);
      return '<div class="fd-group"><div class="fd-group-t"><strong>' + slot + '</strong><span>' + Math.round(kcal) + ' سعرة</span></div>' +
        items.map(function (m) {
          return '<div class="fd-log-row"><div><strong>' + esc(m.name) + '</strong> <span class="fd-meta">' + m.grams + ' جم · ' +
            m.kcal + ' سعرة · بروتين ' + m.protein + ' جم</span></div>' +
            '<button type="button" class="icon-btn" data-del="' + esc(m.id) + '" aria-label="امسح">✕</button></div>';
        }).join('') + '</div>';
    }).join('');
    box.innerHTML = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('clipboard') + '</span><h2>سجل أكل النهارده</h2>' +
      '<span class="hint">' + todayKey() + '</span></div>' + groups + '</article>';
  }

  function wireFoodPage() {
    const input = document.getElementById('fdSearch');
    const cats = document.getElementById('fdCats');
    const list = document.getElementById('fdList');
    const add = document.getElementById('fdAdd');
    const log = document.getElementById('fdLog');
    if (input) {
      input.addEventListener('input', function () { fdState.q = input.value; fdRenderList(); });
    }
    if (cats) {
      cats.addEventListener('click', function (e) {
        const b = e.target.closest('[data-fcat]');
        if (!b) return;
        fdState.cat = b.dataset.fcat;
        Array.prototype.forEach.call(cats.querySelectorAll('[data-fcat]'), function (x) { x.classList.toggle('on', x === b); });
        fdRenderList();
      });
    }
    if (list) {
      list.addEventListener('click', function (e) {
        const b = e.target.closest('[data-add]');
        if (b) fdOpenAdd(b.dataset.add);
      });
    }
    if (add) {
      add.addEventListener('click', async function (e) {
        if (e.target.closest('#fdClose')) { add.hidden = true; fdState.pick = null; return; }
        const por = e.target.closest('[data-grams]');
        if (por) {
          const gEl = document.getElementById('fdGrams');
          if (gEl) { gEl.value = por.dataset.grams; fdPreview(); }
          return;
        }
        if (e.target.closest('#fdSave')) {
          const gEl = document.getElementById('fdGrams');
          const sEl = document.getElementById('fdSlot');
          const btn = e.target.closest('#fdSave');
          btn.disabled = true;
          try {
            await window.API.addMeal({ foodId: fdState.pick, grams: Number(gEl.value), slot: sEl.value, date: todayKey() });
            window.App.toast('اتسجل في يومك ✓');
            add.hidden = true; fdState.pick = null;
            await fdRefresh();
            window.App.refreshData();
          } catch (err) {
            window.App.toast(err.message || 'مقدرتش أسجل', 'err');
          }
          btn.disabled = false;
        }
      });
      add.addEventListener('input', function (e) { if (e.target.id === 'fdGrams') fdPreview(); });
    }
    if (log) {
      log.addEventListener('click', async function (e) {
        const b = e.target.closest('[data-del]');
        if (!b) return;
        await window.API.deleteMeal(b.dataset.del);
        await fdRefresh();
      });
    }
  }

  /* ---------- تتبع الجسم ---------- */
  const MEAS_LABELS = { chest: 'الصدر', arm: 'الذراع', waist: 'الوسط', thigh: 'الفخذ', shoulder: 'الكتف', hip: 'الأرداف' };
  const bodyState = { photos: [], measurements: [], measKey: 'waist', compare: [] };

  function bodyPage() {
    const e = entriesAll().filter(x => x.weight).sort((a, b) => a.date.localeCompare(b.date));
    const last = e.length ? e[e.length - 1] : null;
    const monthAgo = e.filter(x => {
      const d = new Date(x.date + 'T00:00:00');
      return (Date.now() - d.getTime()) <= 30 * 864e5;
    });
    const first30 = monthAgo.length ? monthAgo[0] : null;
    const diff30 = last && first30 && first30.date !== last.date ? (last.weight - first30.weight) : null;

    let html = pageHead('تطور الجسم',
      'الوزن والقياسات وصور التقدم في مكان واحد، مع مقارنة بين الفترات ورسوم من بياناتك الحقيقية.',
      '<a class="btn btn-ghost" href="#/tracker">' + icon('clipboard') + 'التسجيل اليومي</a>');

    html += '<div class="grid cols-3" style="margin-bottom:16px">' +
      '<div class="macro"><div class="k">' + icon('scale') + 'آخر وزن</div><div class="v">' + (last ? fmtNum(last.weight) : '—') + ' <span class="u">كجم</span></div>' +
      '<div class="fd-sub">' + (last ? last.date : 'لسه مفيش وزن مسجل') + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('chart') + 'التغير في ٣٠ يوم</div><div class="v">' + (diff30 == null ? '—' : (diff30 > 0 ? '+' : '') + fmtNum(diff30)) + ' <span class="u">كجم</span></div>' +
      '<div class="fd-sub">' + (monthAgo.length > 1 ? 'من ' + monthAgo[0].date : 'محتاج تسجيلين على الأقل') + '</div></div>' +
      '<div class="macro"><div class="k">' + icon('activity') + 'أيام فيها وزن</div><div class="v">' + e.length + ' <span class="u">يوم</span></div></div>' +
      '</div>';

    /* weight */
    html += '<article class="card"><div class="card-head"><span class="card-icon">' + icon('scale') + '</span><h2>الوزن</h2>' +
      '<span class="hint">سجّل مرة كل يوم أو كل أسبوع، في نفس الوقت الصبح أفضل</span></div>' +
      '<form id="bodyWeightForm" novalidate><div class="form-grid">' +
      field({ name: 'date', label: 'التاريخ', type: 'date', value: todayKey(), req: true }) +
      field({ name: 'weight', label: 'الوزن', hint: 'كجم', type: 'number', step: '0.1', min: 25, max: 350, req: true, value: last ? last.weight : (profile() ? profile().weightKg : '') }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit" id="bodyWeightBtn">' + icon('check') + 'حفظ الوزن</button>' +
      '<span class="form-msg" id="bodyWeightMsg"></span></div></form>' +
      '<div class="mt-16" id="bodyWeightChart"></div></article>';

    /* measurements */
    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('activity') + '</span><h2>القياسات</h2>' +
      '<span class="hint">بالسنتيمتر، في نفس الظروف كل مرة</span></div>' +
      '<form id="bodyMeasForm" novalidate><div class="form-grid">' +
      field({ name: 'date', label: 'التاريخ', type: 'date', value: todayKey(), req: true }) +
      field({ name: 'chest', label: MEAS_LABELS.chest, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      field({ name: 'arm', label: MEAS_LABELS.arm, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      field({ name: 'waist', label: MEAS_LABELS.waist, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      field({ name: 'thigh', label: MEAS_LABELS.thigh, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      field({ name: 'shoulder', label: MEAS_LABELS.shoulder, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      field({ name: 'hip', label: MEAS_LABELS.hip, hint: 'سم', type: 'number', step: '0.5', min: 20, max: 250 }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit" id="bodyMeasBtn">' + icon('check') + 'حفظ القياسات</button>' +
      '<span class="form-msg" id="bodyMeasMsg"></span></div></form>' +
      '<div class="fd-chips mt-16" id="measKeys">' + Object.keys(MEAS_LABELS).map(k => '<button type="button" class="fd-chip' + (k === 'waist' ? ' on' : '') + '" data-mkey="' + k + '">' + MEAS_LABELS[k] + '</button>').join('') + '</div>' +
      '<div id="bodyMeasChart"></div><div id="bodyMeasTable"></div></article>';

    /* photos */
    html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>صور التقدم</h2>' +
      '<span class="hint">لو سجلت دخول بتتزامن مع حسابك، ومحدش غيرك يقدر يشوفها</span></div>' +
      '<div class="notice info">' + icon('info') + '<div>الصور بتتحفظ على جهازك، ولو مسجل دخول بتتزامن مع حسابك على سيرفر Supabase في مساحة خاصة بيك وحدك (مفيش رابط عام ليها). اختار صورتين بترتيب مختلف للمقارنة بينهم. الصور لوحدها مش بتقيس نسبة الدهون أو العضل، هي بس للمقارنة بالعين.</div></div>' +
      '<div class="fd-add-row"><label class="fd-lbl">تاريخ الصورة<input id="bodyPhotoDate" type="date" value="' + todayKey() + '"></label>' +
      '<label class="btn btn-ghost" for="bodyPhotoFile" style="cursor:pointer">' + icon('plus') + 'ارفع صورة</label>' +
      '<input id="bodyPhotoFile" type="file" accept="image/*" style="display:none">' +
      '<span class="form-msg" id="bodyPhotoMsg"></span></div>' +
      '<div id="bodyGallery" class="mt-16"></div></article>';

    return html;
  }

  function photoSrc(p) { return p.data || p.url || ''; }

  function bodyPhotoRow(p) {
    const sel = bodyState.compare.indexOf(p.id) > -1;
    return '<figure class="fd-photo' + (sel ? ' sel' : '') + '" data-photo="' + esc(p.id) + '">' +
      '<img src="' + photoSrc(p) + '" alt="صورة تقدم بتاريخ ' + esc(p.date) + '" loading="lazy">' +
      '<figcaption><span>' + esc(p.date) + '</span>' +
      '<button type="button" class="icon-btn" data-delphoto="' + esc(p.id) + '" aria-label="امسح الصورة">✕</button></figcaption></figure>';
  }

  async function loadBodyPage() {
    const [m, ph] = await Promise.all([window.API.getMeasurements(), window.API.getPhotos()]);
    bodyState.measurements = m.measurements || [];
    bodyState.photos = ph.photos || [];
    bodyState.fields = m.fields || Object.keys(MEAS_LABELS);
    bodyChartWeight();
    bodyChartMeas();
    bodyTableMeas();
    bodyGallery();
  }

  function bodyChartWeight() {
    const el = document.getElementById('bodyWeightChart');
    if (!el) return;
    const rows = entriesAll().filter(x => x.weight).sort((a, b) => a.date.localeCompare(b.date)).slice(-90);
    window.Charts.line(el, { height: 230, series: [{ values: rows.map(r => r.weight), color: 'var(--blue-500)' }], emptyText: 'تطور الوزن' });
  }

  function bodyChartMeas() {
    const el = document.getElementById('bodyMeasChart');
    if (!el) return;
    const k = bodyState.measKey;
    const rows = bodyState.measurements.filter(m => m[k] != null);
    window.Charts.line(el, { height: 210, series: [{ values: rows.map(r => r[k]), color: 'var(--sky-400)' }], emptyText: 'قياس ' + MEAS_LABELS[k] });
  }

  function bodyTableMeas() {
    const box = document.getElementById('bodyMeasTable');
    if (!box) return;
    if (!bodyState.measurements.length) {
      box.innerHTML = '<div class="empty">' + icon('activity') + '<strong>لسه مفيش قياسات</strong><span>سجّل قياس واحد على الأقل من الفورم فوق.</span></div>';
      return;
    }
    const rows = bodyState.measurements.slice().reverse();
    box.innerHTML = '<div class="fd-table"><table><thead><tr><th>التاريخ</th>' +
      Object.keys(MEAS_LABELS).map(k => '<th>' + MEAS_LABELS[k] + '</th>').join('') + '<th></th></tr></thead><tbody>' +
      rows.map(m => '<tr><td>' + esc(m.date) + '</td>' +
        Object.keys(MEAS_LABELS).map(k => '<td>' + (m[k] == null ? '—' : fmtNum(m[k])) + '</td>').join('') +
        '<td><button type="button" class="icon-btn" data-delmeas="' + esc(m.date) + '" aria-label="امسح">✕</button></td></tr>').join('') +
      '</tbody></table></div>';
  }

  function bodyGallery() {
    const box = document.getElementById('bodyGallery');
    if (!box) return;
    if (!bodyState.photos.length) {
      box.innerHTML = '<div class="empty">' + icon('lock') + '<strong>لسه مفيش صور</strong><span>ارفع أول صورة تقدم، والأفضل صورة بنفس الإضاءة والوضع كل مرة.</span></div>';
      return;
    }
    let html = '<div class="fd-gallery">' + bodyState.photos.map(bodyPhotoRow).join('') + '</div>';
    const picked = bodyState.photos.filter(p => bodyState.compare.indexOf(p.id) > -1);
    if (picked.length === 2) {
      const [a, b] = picked[0].date <= picked[1].date ? [picked[0], picked[1]] : [picked[1], picked[0]];
      html += '<div class="fd-compare"><figure><img src="' + a.data + '" alt="صورة ' + esc(a.date) + '"><figcaption>' + esc(a.date) + '</figcaption></figure>' +
        '<figure><img src="' + photoSrc(b) + '" alt="صورة ' + esc(b.date) + '"><figcaption>' + esc(b.date) + '</figcaption></figure></div>';
    } else {
      html += '<p class="hint">اختار صورتين من المعرض (بالضغط عليهم) عشان تظهر المقارنة جنب بعض.</p>';
    }
    box.innerHTML = html;
  }

  /* ضغط تدريجي: لازم النتيجة تفضل صغيرة عشان تتحفظ وتترفع من غير ما تفشل */
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      const LIMIT = 330000;
      function draw(img, maxSide, quality) {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        return cv.toDataURL('image/jpeg', quality);
      }
      function shrink(img) {
        let out = '';
        const sides = [900, 760, 640, 520];
        const quals = [0.72, 0.6, 0.5];
        for (let i = 0; i < sides.length; i++) {
          for (let j = 0; j < quals.length; j++) {
            out = draw(img, sides[i], quals[j]);
            if (out.length <= LIMIT) return out;
          }
        }
        return out;
      }
      function start() {
        if (window.createImageBitmap) {
          window.createImageBitmap(file).then(function (bmp) { resolve(shrink(bmp)); }).catch(legacy);
        } else { legacy(); }
      }
      function legacy() {
        const reader = new FileReader();
        reader.onerror = function () { reject(new Error('مقدرتش أقرا الصورة.')); };
        reader.onload = function () {
          const img = new Image();
          img.onerror = function () { reject(new Error('الصورة دي مش مقروءة في المتصفح. جرّب صورة JPG.')); };
          img.onload = function () { resolve(shrink(img)); };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      }
      start();
    });
  }

  function wireBodyPage() {
    const wf = document.getElementById('bodyWeightForm');
    if (wf) {
      wf.addEventListener('submit', async function (e) {
        e.preventDefault();
        const msg = document.getElementById('bodyWeightMsg');
        const btn = document.getElementById('bodyWeightBtn');
        const date = wf.querySelector('[name="date"]').value;
        const weight = wf.querySelector('[name="weight"]').value;
        btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'بيتحفظ…';
        try {
          await window.API.saveWeight(date, weight);
          await window.App.refreshData();
          window.App.toast('اتسجل الوزن');
          window.App.rerender();
          const m2 = document.getElementById('bodyWeightMsg');
          if (m2) { m2.className = 'form-msg ok'; m2.textContent = 'اتحفظ ✓'; }
        } catch (err) {
          msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أحفظ.';
          btn.disabled = false;
        }
      });
    }

    const mf = document.getElementById('bodyMeasForm');
    if (mf) {
      mf.addEventListener('submit', async function (e) {
        e.preventDefault();
        const msg = document.getElementById('bodyMeasMsg');
        const btn = document.getElementById('bodyMeasBtn');
        const payload = { date: mf.querySelector('[name="date"]').value };
        Object.keys(MEAS_LABELS).forEach(function (k) {
          const v = mf.querySelector('[name="' + k + '"]').value;
          if (v !== '') payload[k] = Number(v);
        });
        btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'بيتحفظ…';
        try {
          const r = await window.API.saveMeasurement(payload);
          bodyState.measurements = r.measurements || [];
          msg.className = 'form-msg ok'; msg.textContent = 'اتحفظ ✓';
          window.App.toast('اتسجلت القياسات');
          bodyChartMeas(); bodyTableMeas();
        } catch (err) {
          msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أحفظ.';
        }
        btn.disabled = false;
      });
    }

    const keys = document.getElementById('measKeys');
    if (keys) {
      keys.addEventListener('click', function (e) {
        const b = e.target.closest('[data-mkey]');
        if (!b) return;
        bodyState.measKey = b.dataset.mkey;
        Array.prototype.forEach.call(keys.querySelectorAll('[data-mkey]'), x => x.classList.toggle('on', x === b));
        bodyChartMeas();
      });
    }

    const table = document.getElementById('bodyMeasTable');
    if (table) {
      table.addEventListener('click', async function (e) {
        const b = e.target.closest('[data-delmeas]');
        if (!b) return;
        const r = await window.API.deleteMeasurement(b.dataset.delmeas);
        if (r.ok) {
          const m = await window.API.getMeasurements();
          bodyState.measurements = m.measurements || [];
          bodyChartMeas(); bodyTableMeas();
          window.App.toast('اتمسح القياس');
        }
      });
    }

    const file = document.getElementById('bodyPhotoFile');
    if (file) {
      file.addEventListener('change', async function () {
        const msg = document.getElementById('bodyPhotoMsg');
        if (!file.files || !file.files[0]) return;
        msg.className = 'form-msg'; msg.textContent = 'بيرفع…';
        try {
          const data = await compressImage(file.files[0]);
          const res = await window.API.addPhoto({ date: document.getElementById('bodyPhotoDate').value, data: data });
          if (!res || res.error) throw new Error((res && res.error) || 'مقدرتش أرفع الصورة.');
          const ph = await window.API.getPhotos();
          bodyState.photos = ph.photos || [];
          bodyGallery();
          msg.className = 'form-msg ok'; msg.textContent = 'اتحفظت ✓';
        } catch (err) {
          msg.className = 'form-msg err'; msg.textContent = err.message || 'مقدرتش أرفع الصورة.';
        }
        file.value = '';
      });
    }

    const gal = document.getElementById('bodyGallery');
    if (gal) {
      gal.addEventListener('click', async function (e) {
        const del = e.target.closest('[data-delphoto]');
        if (del) {
          await window.API.deletePhoto(del.dataset.delphoto);
          const ph = await window.API.getPhotos();
          bodyState.photos = ph.photos || [];
          bodyState.compare = [];
          bodyGallery();
          return;
        }
        const fig = e.target.closest('[data-photo]');
        if (!fig) return;
        const id = fig.dataset.photo;
        const i = bodyState.compare.indexOf(id);
        if (i > -1) bodyState.compare.splice(i, 1);
        else { bodyState.compare.push(id); if (bodyState.compare.length > 2) bodyState.compare.shift(); }
        bodyGallery();
      });
    }
  }

  /* ---------- التحديات والمكافآت ---------- */
  function challengesPage() {
    const L = window.LIB;
    const entries = entriesAll();
    const meals = (window.App && window.App.meals) || [];
    const tests = (window.App && window.App.tests) || [];
    const targets = (window.App && window.App.nutritionPlan && window.App.nutritionPlan.available) ? window.App.nutritionPlan.targets : null;
    const stk = L.streak(entries, meals);
    const xp = L.xpBreakdown(entries, meals, tests);
    const ch = L.challenges({
      entries: entries, meals: meals, tests: tests,
      waterGoal: waterTargetCups(), stepGoal: 8000,
      proteinTarget: targets ? targets.protein : null
    });
    const badges = (window.App && window.App.achievements) || [];
    const unlocked = badges.filter(b => b.done).length;

    let html = pageHead('التحديات والمكافآت',
      'نقاط وتحديات محسوبة من اللي سجلته فعلًا. مفيش مكافأة على مجرد فتح الموقع.',
      '<a class="btn btn-ghost" href="#/achievements">' + icon('trophy') + 'الشارات (' + unlocked + '/' + badges.length + ')</a>');

    html += '<div class="grid cols-3" style="margin-bottom:16px">' +
      '<div class="macro"><div class="k">' + icon('spark') + 'نقاطك (XP)</div><div class="v">' + xp.total + '</div>' +
        '<div class="fd-bar" style="margin-top:8px"><div class="fd-bar-top"><span>المستوى ' + xp.level + '</span><span><b>' + xp.intoLevel + '</b> من ' + xp.levelNeed + '</span></div>' +
        '<div class="progress"><span style="width:' + Math.round((xp.intoLevel / xp.levelNeed) * 100) + '%"></span></div></div></div>' +
      '<div class="macro"><div class="k">' + icon('flame') + 'السلسلة الحالية</div><div class="v">' + stk.current + ' <span class="u">يوم</span></div>' +
        '<div class="fd-sub">أطول سلسلة: ' + stk.best + ' يوم</div></div>' +
      '<div class="macro"><div class="k">' + icon('trophy') + 'تحديات مكتملة</div><div class="v">' + ch.list.filter(c => c.done).length + ' <span class="u">من ' + ch.list.length + '</span></div></div>' +
    '</div>';

    html += '<div class="grid cols-2">' + ch.list.map(function (c) {
      return '<article class="card"><div class="card-head"><span class="card-icon"' + (c.done ? ' style="background:var(--ok-bg);color:var(--ok)"' : '') + '>' + icon(c.done ? 'check' : 'flame') + '</span>' +
        '<h2 style="font-size:14.5px">' + esc(c.name) + '</h2>' +
        '<span class="chip ' + (c.done ? 'chip-ok' : 'chip-muted') + '" style="margin-inline-start:auto">' + (c.done ? 'خلصته' : c.pct + '٪') + '</span></div>' +
        '<p style="font-size:12.5px;color:var(--muted);margin:0 0 10px">' + esc(c.desc) + '</p>' +
        '<div class="fd-bar"><div class="fd-bar-top"><span>' + esc(c.hint) + '</span><span><b>' + c.progress + '</b> من ' + c.target + ' ' + esc(c.unit) + '</span></div>' +
        '<div class="progress"><span style="width:' + c.pct + '%"></span></div></div></article>';
    }).join('') + '</div>';

    if (ch.strength && ch.strength.gains.length) {
      html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('bolt') + '</span><h2>تطور القوة</h2>' +
        '<span class="hint">من ' + esc(ch.strength.from) + ' لـ ' + esc(ch.strength.to) + '</span></div><div class="rows">' +
        ch.strength.gains.map(function (g) {
          return '<div class="row"><span class="dot" style="background:var(--ok)"></span><div><div class="t" style="font-weight:400">' +
            esc(g.label) + ': تحسنت ' + (Math.round(g.gain * 10) / 10) + '</div></div></div>';
        }).join('') + '</div></article>';
    } else {
      html += '<article class="card mt-16"><div class="empty">' + icon('bolt') + '<strong>تطور القوة محتاج اختبارين</strong>' +
        '<span>اعمل اختبار لياقة النهارده، وكرره بعد ٤ أسابيع، وهتشوف الفرق هنا.</span></div>' +
        '<div class="form-actions" style="justify-content:center"><a class="btn btn-primary" href="#/tests">اعمل اختبار لياقة</a></div></article>';
    }

    if (xp.items.length) {
      html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + icon('chart') + '</span><h2>من فين النقاط؟</h2></div><div class="rows">' +
        xp.items.map(function (i) {
          return '<div class="row"><span class="dot" style="background:var(--sky-400)"></span><div><div class="t" style="font-weight:400">' +
            esc(i.label) + ': ' + i.count + ' × ' + i.each + ' = ' + i.xp + ' نقطة</div></div></div>';
        }).join('') + '</div></article>';
    }
    return html;
  }

  /* ---------- كارت الحساب في الإعدادات ---------- */
  function accFmt(iso) {
    if (!iso) return 'لسه محصلش';
    try {
      const d = new Date(iso);
      const p = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return '—'; }
  }

  async function loadAccountCard() {
    const body = document.getElementById('accountBody');
    const hint = document.getElementById('accountHint');
    if (!body) return;
    let st = { signedIn: false };
    try { st = await window.API.accountState(); } catch (e) {}
    if (st.signedIn) {
      if (hint) hint.textContent = 'متزامن مع السيرفر';
      let claimHtml = '';
      try {
        if (window.API.hasDeviceData && window.API.hasDeviceData()) {
          claimHtml =
            '<div class="row"><div><div class="t">بيانات على الجهاز</div>' +
            '<div class="s">فيه بيانات اتسجلت على الجهاز قبل ما تعمل الحساب، ولسه مش مرتبطة بيه.</div></div>' +
            '<button class="btn btn-ghost" data-acc="claim">' + icon('plus') + 'استورد بيانات الجهاز</button></div>';
        }
      } catch (e) {}
      body.innerHTML =
        '<div class="rows">' +
          '<div class="row"><div><div class="t">الإيميل</div><div class="s">' + esc(st.email || '') + '</div></div><span class="chip chip-ok">مسجل</span></div>' +
          '<div class="row"><div><div class="t">آخر مزامنة</div><div class="s">' + esc(accFmt(st.last && st.last.at)) + (st.last ? ' · اترفع ' + st.last.pushed + ' واتنزل ' + st.last.pulled : '') + '</div></div></div>' +
          claimHtml +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn btn-primary" data-acc="sync">' + icon('check') + 'زامن دلوقتي</button>' +
          '<button class="btn btn-ghost" data-acc="logout">' + icon('lock') + 'تسجيل الخروج</button>' +
          '<button class="btn btn-ghost" data-acc="wipe" style="border-color:rgba(192,57,43,.45);color:var(--bad)">احذف حسابي وكل بياناتي من السيرفر</button>' +
        '</div><span class="form-msg" id="accMsg"></span>';
    } else {
      if (hint) hint.textContent = 'الحساب اختياري';
      body.innerHTML =
        '<p style="font-size:12.5px;color:var(--muted);margin:0 0 10px">الموقع شغال من غير حساب وكل حاجة بتتخزن على جهازك. الحساب بيفيدك لو عايز بياناتك تتزامن وتفضل موجودة لو غيّرت الجهاز.</p>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="accEmail">الإيميل</label><input id="accEmail" type="email" autocomplete="email" placeholder="name@example.com" dir="ltr"></div>' +
          '<div class="field"><label for="accPass">كلمة السر</label><input id="accPass" type="password" autocomplete="current-password" placeholder="٦ حروف على الأقل" dir="ltr"></div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn btn-primary" data-acc="signup">' + icon('plus') + 'أنشئ حساب</button>' +
          '<button class="btn btn-ghost" data-acc="login">' + icon('arrow') + 'عندي حساب · دخول</button>' +
        '</div><span class="form-msg" id="accMsg"></span>';
    }
  }

  function wireAccountCard() {
    const card = document.getElementById('accountCard');
    if (!card) return;
    card.addEventListener('click', async function (e) {
      const b = e.target.closest('[data-acc]');
      if (!b) return;
      const msg = document.getElementById('accMsg');
      const kind = b.dataset.acc;
      const setMsg = (text, cls) => { if (msg) { msg.className = 'form-msg ' + (cls || ''); msg.textContent = text; } };
      if (kind === 'signup' || kind === 'login') {
        const email = (document.getElementById('accEmail') || {}).value || '';
        const pass = (document.getElementById('accPass') || {}).value || '';
        b.disabled = true; setMsg('بنتواصل بالسيرفر…');
        try {
          if (kind === 'signup') await window.API.signup(email, pass);
          else {
            try {
              await window.API.login(email, pass);
            } catch (e1) {
              if (!(e1 && e1.mfa)) throw e1;
              const code1 = window.prompt('الحساب محمي بكود تحقق. اكتب الكود من تطبيق المصادقة:');
              if (!code1) throw new Error('الدخول محتاج كود التحقق.');
              await window.API.mfaVerify(e1.mfa, code1);
            }
          }
          setMsg('اتسجل الدخول ✓ بندمج بياناتك…', 'ok');
          const r = await window.API.syncNow();
          await window.App.refreshData();
          window.App.toast('الحساب متزامن: ' + r.result.pushed + ' سجل');
          window.App.rerender();
        } catch (err) {
          setMsg(err.message || 'مقدرتش أكمل.', 'err');
          b.disabled = false;
        }
        return;
      }
      if (kind === 'claim') {
        const ok = window.confirm('هننقل بيانات الجهاز (المتابعة اليومية، القياسات، الصور، الملف الصحي) لحسابك، وهنزامنها على السيرفر على طول. بعد النقل نسخة الجهاز هتتشال — البيانات هتفضل موجودة في حسابك بس. تحب نكمل؟');
        if (!ok) return;
        b.disabled = true;
        try {
          const r = await window.API.claimDeviceData();
          if (!r || !r.ok) throw new Error((r && r.error) || 'الاستيراد فشل.');
          await window.App.refreshData();
          window.App.toast('اتنقل ' + r.moved + ' عنصر من بيانات الجهاز');
          await loadAccountCard();
        } catch (err) {
          setMsg(err.message || 'الاستيراد فشل. جرّب تاني.', 'err');
          b.disabled = false;
        }
        return;
      }

      if (kind === 'sync') {
        b.disabled = true; setMsg('بزامن…');
        try {
          const r = await window.API.syncNow();
          await window.App.refreshData();
          setMsg('اتزامن ✓ اترفع ' + r.result.pushed + ' واتنزل ' + r.result.pulled, 'ok');
          window.App.rerender();
        } catch (err) { setMsg(err.message || 'المزامنة فشلت.', 'err'); b.disabled = false; }
        return;
      }
      if (kind === 'logout') {
        await window.API.logout();
        window.App.toast('اتسجل الخروج، بياناتك على الجهاز زي ما هي');
        loadAccountCard();
        return;
      }
      if (kind === 'wipe') {
        if (!window.confirm('ده هيحذف حسابك نفسه من السيرفر، ومعاه كل بياناتك وصور التقدم. مش هتقدر تدخل بنفس الحساب تاني.\n\nبيانات جهازك هتفضل زي ما هي، وتقدر تمسحها من «مسح كل البيانات» تحت. تكمل؟')) return;
        b.disabled = true; setMsg('بيمسح…');
        try { await window.API.deleteServerData(); setMsg('اتحذف الحساب وكل بياناته من السيرفر ✓', 'ok'); window.App.rerender(); }
        catch (err) { setMsg(err.message || 'مقدرتش أمسح.', 'err'); b.disabled = false; }
        return;
      }
    });
  }

  window.Pages = { render, afterRender, loadWorkoutPage, loadNutritionPage, loadFoodPage, loadBodyPage, loadAccountCard, loadChat, sendChat, helpers: { bmiOf, bmiCat, ageOf, completeness } };
})();
