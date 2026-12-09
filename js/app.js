/* App shell: boot, auth, routing, theme, chrome */
(function () {
  'use strict';
  const { icon, NAV, TITLES } = window.UI;

  const routes = new Set();
  NAV.forEach(g => g.items.forEach(i => routes.add(i.route)));
  routes.add('admin'); /* صفحة إدارة بنك الأسئلة — مش ظاهرة في القائمة */

  function currentRoute() {
    const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return routes.has(h) ? h : 'dashboard';
  }

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('phai-theme', t); } catch (e) {}
  }
  function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function toggleTheme() {
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    if (window.App && window.App.authenticated) window.Pages.afterRender(currentRoute());
  }
  function initTheme() {
    const q = new URLSearchParams(location.search).get('theme');
    let t = q;
    if (!t) { try { t = localStorage.getItem('phai-theme'); } catch (e) {} }
    if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    setTheme(t === 'dark' ? 'dark' : 'light');
  }

  let toastTimer = null;
  function toast(text, kind) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.className = 'toast show' + (kind === 'err' ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  var LEGAL_NAV = [
    { label: 'مين إحنا', href: '/about.html' },
    { label: 'منهجية الحساب', href: '/methodology.html' },
    { label: 'تواصل معنا', href: '/contact.html' },
    { label: 'سياسة الخصوصية', href: '/privacy.html' },
    { label: 'شروط الاستخدام', href: '/terms.html' },
    { label: 'إخلاء المسؤولية الطبي', href: '/disclaimer.html' }
  ];

  function buildNav(active) {
    var legal = '<div class="nav-group"><div class="nav-group-title">معلومات وقانوني</div>' +
      LEGAL_NAV.map(function (l) {
        return '<a class="nav-item" href="' + l.href + '"><span>' + l.label + '</span></a>';
      }).join('') +
      '<a class="nav-item" href="#" onclick="window.PhaiConsent && window.PhaiConsent.open(); return false;"><span>إعدادات الكوكيز</span></a>' +
      '</div>';
    document.getElementById('nav').innerHTML = '<button type="button" class="sidebar-close" id="sidebarClose" aria-label="اقفل القائمة">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      NAV.map(function (g) {
      return '<div class="nav-group"><div class="nav-group-title">' + g.group + '</div>' +
        g.items.map(function (i) {
          return '<a class="nav-item' + (i.route === active ? ' active' : '') + '" href="#/' + i.route + '">' +
            icon(i.icon) + '<span>' + i.label + '</span>' + (i.badge ? '<span class="badge">' + i.badge + '</span>' : '') + '</a>';
        }).join('') + '</div>';
    }).join('') + legal;
  }

  function updateChrome() {
    const p = (window.App && window.App.profile) || null;
    const me = (window.App && window.App.me) || {};
    const name = (p && p.name) ? p.name : (me.user ? me.user.email.split('@')[0] : 'لم يُنشأ ملف بعد');
    const initial = (p && p.name) ? p.name.trim().charAt(0) : (me.user ? me.user.email.charAt(0).toUpperCase() : '؟');
    document.getElementById('userName').textContent = name;
    var photo = (p && p.avatar) ? p.avatar : '';
    ['avatarSide', 'avatarTop'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (photo) {
        el.textContent = '';
        el.style.backgroundImage = 'url(' + photo + ')';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
      } else {
        el.textContent = initial;
        el.style.backgroundImage = '';
      }
    });
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('scrim').hidden = true;
  }

  function render() {
    if (!window.App.authenticated) return;
    const route = currentRoute();
    const viewEl = document.getElementById('view');
    viewEl.innerHTML = window.Pages.render(route);
    viewEl.dataset.rendered = '1';
    const landingShown = route === 'dashboard' && !window.App.profile;
    document.getElementById('crumb').textContent = landingShown ? 'ابدأ' : (TITLES[route] || 'لوحة التحكم');
    document.title = (landingShown ? 'صحتنا — خطة أكل وتمرين محسوبة على جسمك ومتابعة يومية' : (TITLES[route] || 'لوحة التحكم') + ' — صحتنا');
    buildNav(route);
    window.Pages.afterRender(route);
    /* المحتوى الثابت للسيو بيظهر على شاشة البداية بس (ولمن الجافاسكريبت مقفول) */
    var seo = document.getElementById('seoStatic');
    if (seo) seo.hidden = !landingShown;
    window.scrollTo(0, 0);
    closeSidebar();
  }

  /* ---------- صفحة الهبوط + إنشاء الحساب ---------- */
  const LANDING_FEATURES = [
    { goto: 'coach', icon: 'dumbbell', t: 'مدرب شخصي بيبني خطتك',
      s: 'بتقولله هتتمرن في البيت ولا الجيم ومستواك إيه، فيطلعلك خطة الأسبوع كاملة: كل يوم فيه إيه، وكل تمرين بمجموعاته وتكراره وراحته.' },
    { goto: 'nutrition', icon: 'apple', t: 'سعراتك وماكروزك بالأرقام',
      s: 'معادلة Mifflin-St Jeor على طولك ووزنك وسنك ونشاطك، وبروتين وكارب ودهون ومياه وألياف. ووجبات من أكل مصري متوفر، وكل صنف تقدر تبدله.' },
    { goto: 'recipes', icon: 'flame', t: 'وصفات بمقاديرها وسعراتها',
      s: 'كل وصفة بمقادير بالجرام وخطوات، وسعراتها محسوبة من نفس جدول الأطعمة — مش رقم مكتوب بالشكل.' },
    { goto: 'tracker', icon: 'chart', t: 'متابعة وتقارير على بياناتك',
      s: 'بتسجل يومك في نص دقيقة، والموقع يحسبلك مؤشراتك وتقرير أسبوعي ومقارنة بالشهر اللي فات.' }
  ];

  function landingHtml(signupOpen) {
    const inApp = !signupOpen;
    const cards = LANDING_FEATURES.map(function (f) {
      return '<a class="feat" href="#/' + f.goto + '" data-goto="' + f.goto + '">' +
        '<span class="feat-ic">' + icon(f.icon) + '</span>' +
        '<span class="feat-t">' + f.t + '</span>' +
        '<span class="feat-s">' + f.s + '</span>' +
        '<span class="feat-go">افتح القسم ←</span>' +
      '</a>';
    }).join('');
    return '<div class="landing">' +
      '<header class="lp-hero">' +
        '<div class="lp-badge">مجاني · بدون اشتراك · بياناتك على جهازك</div>' +
        '<h1>خطة تمرين وأكل <span>محسوبة على جسمك</span>، جاهزة في دقيقتين</h1>' +
        '<p class="lp-sub">بتدخل طولك ووزنك وهدفك، والموقع يطلعلك خطة الأسبوع، وسعراتك وماكروزك، ووجبات مصرية بمقاديرها. ' +
          'مش كلام عام ولا برنامج جاهز لأي حد.</p>' +
        '<div class="lp-cta">' +
          (inApp
            ? '<a class="btn btn-primary btn-lg" href="#/profile">' + icon('spark') + 'ابدأ — كمّل ملفك في دقيقتين</a>'
            : '<a class="btn btn-primary btn-lg" href="#startForm" data-scroll="startForm">' + icon('spark') + 'ابدأ — كمّل ملفك في دقيقتين</a>') +
          '<a class="btn btn-ghost btn-lg" href="#features" data-scroll="features">شوف إيه اللي جوه</a>' +
        '</div>' +
        '<p class="lp-note">مفيش كارت بنك، مفيش إعلانات بتتبعك، ومفيش بيانات بتطلع من جهازك.</p>' +
        '<div class="lp-vitals" aria-hidden="true">' +
          '<div class="vit">' +
            '<svg viewBox="0 0 84 84" class="vit-ring"><circle cx="42" cy="42" r="34" class="vit-track"/>' +
            '<circle cx="42" cy="42" r="34" class="vit-fill" style="--dash:56;stroke-dasharray:213.6;stroke-dashoffset:56"/></svg>' +
            '<span class="vit-ic">' + icon('flame') + '</span><b>٢٥٨٠</b><small>سعرة</small></div>' +
          '<div class="vit">' +
            '<svg viewBox="0 0 84 84" class="vit-ring"><circle cx="42" cy="42" r="34" class="vit-track"/>' +
            '<circle cx="42" cy="42" r="34" class="vit-fill sky" style="--dash:78;stroke-dasharray:213.6;stroke-dashoffset:78"/></svg>' +
            '<span class="vit-ic">' + icon('dumbbell') + '</span><b>١٢٦</b><small>جم بروتين</small></div>' +
          '<div class="vit">' +
            '<svg viewBox="0 0 84 84" class="vit-ring"><circle cx="42" cy="42" r="34" class="vit-track"/>' +
            '<circle cx="42" cy="42" r="34" class="vit-fill ok" style="--dash:112;stroke-dasharray:213.6;stroke-dashoffset:112"/></svg>' +
            '<span class="vit-ic">' + icon('drop') + '</span><b>١٢</b><small>كوب مياه</small></div>' +
          '<div class="vit">' +
            '<svg viewBox="0 0 84 84" class="vit-ring"><circle cx="42" cy="42" r="34" class="vit-track"/>' +
            '<circle cx="42" cy="42" r="34" class="vit-fill gold" style="--dash:70;stroke-dasharray:213.6;stroke-dashoffset:70"/></svg>' +
            '<span class="vit-ic">' + icon('moon') + '</span><b>٧:٣٠</b><small>نوم</small></div>' +
        '</div>' +
        '<p class="lp-vitals-cap">ده شكل المؤشرات بعد ما تدخل أرقامك — الأرقام دي مثال، وأرقامك انت بتتحسب من طولك ووزنك وسنك.</p>' +
        '<div class="lp-strip" aria-hidden="true">' +
          '<span class="lp-strip-item">' + icon('dumbbell') + ' خطة تمرين</span>' +
          '<span class="lp-strip-item">' + icon('apple') + ' سعرات وماكروز</span>' +
          '<span class="lp-strip-item">' + icon('moon') + ' نوم ومياه</span>' +
          '<span class="lp-strip-item">' + icon('scale') + ' وزن وقياسات</span>' +
          '<span class="lp-strip-item">' + icon('heart') + ' مؤشرات صحية</span>' +
        '</div>' +
      '</header>' +

      '<section class="lp-feats" id="features"><h2>اللي بتاخده أول ما تبدأ</h2>' +
        '<p class="lp-h2s">كل حاجة هنا شغالة على بياناتك انت، ومش محتاجة اشتراك.</p>' +
        '<div class="feat-grid">' + cards + '</div>' +
      '</section>' +

      '<section class="lp-who"><h2>الموقع ده لمين؟</h2><div class="who-grid">' +
        '<div class="who"><strong>مبتدئ عايز يبدأ</strong><span>مش عارف يبدأ منين ولا عنده فلوس جيم: خطة بيت بوزن الجسم وأدوات بسيطة.</span></div>' +
        '<div class="who"><strong>حد قاعد كتير</strong><span>شغل أو دراسة على الكرسي: حركة منظمة، ومتابعة نوم ومياه ووزن.</span></div>' +
        '<div class="who"><strong>حد عايز ينظم أكله</strong><span>أكل مصري عادي، بس بمقادير وسعرات معروفة بدل التخمين.</span></div>' +
      '</div></section>' +

      '<section class="lp-why"><h2>ليه أحسن من تطبيق تاني؟</h2><ul>' +
        '<li><b>محسوب مش جاهز:</b> الخطة بتتغير لما وزنك أو هدفك أو مستواك يتغير.</li>' +
        '<li><b>بياناتك على جهازك:</b> مفيش سيرفر بيخزن ملفك الصحي، ومفيش مشاركة مع أي طرف.</li>' +
        '<li><b>من غير تحميل:</b> بيفتح من المتصفح على الموبايل والكمبيوتر.</li>' +
        '<li><b>مفيش أزرار فاضية:</b> كل قسم بيفتح لما وظيفته تبقى شغالة على بياناتك، ولو مفيش بيانات بيقولك كده صريح.</li>' +
      '</ul></section>' +

      (inApp
        ? '<section class="lp-start" id="startForm"><div class="auth-card" style="text-align:center">' +
            '<div class="auth-brand" style="justify-content:center">' +
              '<span class="brand-mark"><img src="/logo-192.png" alt="" width="34" height="34"></span>' +
              '<div><h1>جاهز تبدأ؟</h1><p>محتاج ٦ أرقام: السن، الطول، الوزن، النشاط، الهدف، ومكان التمرين</p></div>' +
            '</div>' +
            '<a class="btn btn-primary" href="#/profile" style="width:100%;justify-content:center;margin-top:6px">' + icon('user') + 'كمّل ملفك الصحي</a>' +
            '<p class="auth-foot">بعد الملف، لوحة التحكم بتبان بأرقامك انت: سعراتك، خطة الأسبوع، وتقريرك.</p>' +
          '</div></section>'
        : '<section class="lp-start" id="startForm">' +
            '<div class="auth-card">' +
              '<div class="auth-brand">' +
                '<span class="brand-mark"><img src="/logo-192.png" alt="" width="34" height="34"></span>' +
                '<div><h1>صحتنا</h1><p>خطوتك الأولى: حساب على الجهاز</p></div>' +
              '</div>' +
              '<div class="tabs"><button type="button" class="on" data-tab="signup">حساب جديد</button><button type="button" data-tab="login">عندي حساب</button></div>' +
              '<form id="authForm" novalidate>' +
                '<div class="form-grid" style="grid-template-columns:1fr">' +
                  '<div class="field"><label for="authEmail">البريد الإلكتروني</label><input id="authEmail" type="email" autocomplete="email" placeholder="name@example.com" dir="ltr"></div>' +
                  '<div class="field"><label for="authPass">كلمة السر</label><input id="authPass" type="password" autocomplete="current-password" placeholder="٨ حروف على الأقل" dir="ltr"></div>' +
                  '<div class="field" id="pass2Wrap"><label for="authPass2">تأكيد كلمة السر</label><input id="authPass2" type="password" autocomplete="new-password" dir="ltr"></div>' +
                '</div>' +
                '<div class="form-actions"><button class="btn btn-primary" type="submit" id="authBtn" style="width:100%;justify-content:center">ابدأ الآن</button></div>' +
                '<p class="form-msg err" id="authMsg"></p>' +
              '</form>' +
              '<p class="auth-foot">الحساب ده على جهازك انت. الملف الصحي بعد كده هو اللي بيبني الخطة.</p>' +
            '</div></section>') +
    '</div>';
  }

  function renderAuth(me) {
    document.body.classList.add('auth-mode');
    window.App.authenticated = false;
    const signupOpen = !!(me && me.signupOpen);
    const view = document.getElementById('view');
    view.innerHTML = landingHtml(signupOpen);
    view.dataset.rendered = '1';

    if (!document.getElementById('authForm')) return;
    view.addEventListener('click', function (e) {
      const go = e.target.closest('[data-goto]');
      if (go) { try { sessionStorage.setItem('phai.afterAuth', go.getAttribute('data-goto')); } catch (err) {} }
      const sc = e.target.closest('[data-scroll]');
      if (sc) {
        const el = document.getElementById(sc.getAttribute('data-scroll'));
        if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }
    });

    let mode = signupOpen ? 'signup' : 'login';
    const tabs = view.querySelectorAll('[data-tab]');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.tab;
        tabs.forEach(x => x.classList.toggle('on', x === b));
        document.getElementById('pass2Wrap').style.display = mode === 'signup' ? '' : 'none';
        document.getElementById('authBtn').textContent = mode === 'signup' ? 'إنشاء الحساب' : 'تسجيل الدخول';
        document.getElementById('authMsg').textContent = '';
      });
    });

    const form = document.getElementById('authForm');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = document.getElementById('authEmail').value.trim();
      const pass = document.getElementById('authPass').value;
      const msg = document.getElementById('authMsg');
      const btn = document.getElementById('authBtn');
      msg.textContent = '';
      if (!email || !pass) { msg.textContent = 'اكتب البريد وكلمة السر.'; return; }
      if (mode === 'signup') {
        const p2 = document.getElementById('authPass2').value;
        if (pass.length < 8) { msg.textContent = 'كلمة السر لازم ٨ حروف على الأقل.'; return; }
        if (pass !== p2) { msg.textContent = 'كلمتا السر مش متطابقتين.'; return; }
      }
      btn.disabled = true;
      btn.textContent = 'لحظة…';
      try {
        if (mode === 'signup') await window.API.signup(email, pass);
        else await window.API.login(email, pass);
        await boot();
        let after = '';
        try { after = sessionStorage.getItem('phai.afterAuth') || ''; sessionStorage.removeItem('phai.afterAuth'); } catch (e2) {}
        if (after && routes.has(after)) location.hash = '#/' + after;
      } catch (err) {
        msg.textContent = err.message || 'حصل خطأ، جرّب تاني.';
        btn.disabled = false;
        btn.textContent = mode === 'signup' ? 'إنشاء الحساب' : 'تسجيل الدخول';
      }
    });
  }

  function daysBack(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const p = x => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  async function refreshData() {
    const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { return fallback; } };
    const [en, sc, rp, ac, wk, ts, nu, ml, ms] = await Promise.all([
      safe(() => window.API.getEntries(180), { entries: [] }),
      safe(() => window.API.getScores(), { scores: null }),
      safe(() => window.API.getWeeklyReport(), { report: null }),
      safe(() => window.API.getAchievements(), { achievements: [] }),
      safe(() => window.API.getWorkout(), { plan: null }),
      safe(() => window.API.getTests(), { tests: [] }),
      safe(() => window.API.getNutrition(), { plan: null }),
      safe(() => window.API.getMeals({ from: daysBack(120), to: daysBack(0) }), { meals: [] }),
      safe(() => window.API.getMeasurements(), { measurements: [] })
    ]);
    try {
      const pr = await window.API.getProfile();
      window.App.profile = pr.profile || null;
    } catch (e) { /* keep the last known profile */ }
    window.App.meals = ml.meals || [];
    window.App.measurements = ms.measurements || [];
    window.App.tests = ts.tests || [];
    window.App.workoutPlan = wk.plan || null;
    window.App.nutritionPlan = nu.plan || null;
    window.App.entries = en.entries || [];
    window.App.scores = sc.scores || null;
    window.App.report = rp.report || null;
    window.App.achievements = ac.achievements || [];
  }

  function rerender() { render(); }

  /* ---------- boot ---------- */
  async function boot() {
    let me = null;
    try { me = await window.API.me(); }
    catch (e) { me = { authenticated: false, signupOpen: true }; }

    window.App.me = me;
    window.App.authenticated = !!me.authenticated;

    if (!me.authenticated) { renderAuth(me); return; }

    document.body.classList.remove('auth-mode');
    window.App.profile = null;
    try {
      const r = await window.API.getProfile();
      window.App.profile = r.profile || null;
    } catch (e) { /* keep null */ }
    await refreshData();
    updateChrome();
    render();
  }

  /* ---------- PWA + معالجة أخطاء مش شاشة بيضا ---------- */
  function bootPwa() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  }
  function showCrash(message) {
    var view = document.getElementById('view');
    var box = document.getElementById('crashBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'crashBox';
      box.className = 'crash-box';
      box.setAttribute('role', 'alert');
      document.body.appendChild(box);
    }
    box.innerHTML = '<strong>حصلت مشكلة غير متوقعة</strong>' +
      '<p>الصفحة ما اتحملتش صح. بياناتك على الجهاز زي ما هي، ومفيش حاجة ضاعت.</p>' +
      '<button type="button" class="btn btn-primary" onclick="location.reload()">حدّث الصفحة</button>' +
      '<button type="button" class="btn btn-ghost" onclick="try{localStorage.clear();}catch(e){}location.reload()">ابدأ من جديد</button>' +
      (message ? '<small style="opacity:.7">' + String(message).slice(0, 120) + '</small>' : '');
    box.hidden = false;
    if (view && !view.innerHTML.trim()) view.innerHTML = '';
  }
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target.tagName === 'SCRIPT') return; /* سكربت خارجي فشل تحميله */
    showCrash(e && e.message);
  });
  window.addEventListener('unhandledrejection', function () { /* الفشل في طلب بيانات مش بيوقف الصفحة */ });

  /* ---------- events ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    bootPwa();

    window.App = {
      me: null, profile: null, authenticated: false,
      entries: [], meals: [], measurements: [], scores: null, report: null, achievements: [], tests: [], workoutPlan: null, nutritionPlan: null,
      toast, updateChrome, boot, refreshData, rerender, landing: function () { return landingHtml(false); }
    };

    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('menuBtn').addEventListener('click', function () {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('scrim').hidden = false;
    });
    document.getElementById('scrim').addEventListener('click', closeSidebar);
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#sidebarClose')) closeSidebar();
      const link = e.target.closest && e.target.closest('#nav a.nav-item');
      if (link) closeSidebar();
    });
    window.addEventListener('hashchange', function () { if (window.App.authenticated) render(); });

    document.getElementById('view').addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === 'toggle-theme') return toggleTheme();

      if (action === 'clear-chat') {
        try { await window.API.clearChat(); window.Pages.loadChat(); toast('اتمسحت المحادثة'); } catch (err) { toast('مقدرتش أمسح', 'err'); }
        return;
      }

      if (action === 'enable-notifications') {
        if (!('Notification' in window)) { toast('المتصفح ده مش بيدعم الإشعارات', 'err'); return; }
        const perm = await Notification.requestPermission();
        if (perm === 'granted') { toast('الإشعارات اتفعّلت'); new Notification('صحتنا', { body: 'الإشعارات شغالة. هتوصلك التذكيرات والموقع مفتوح.' }); }
        else toast('الإشعارات مرفوضة من المتصفح', 'err');
        return;
      }

      if (action === 'rebuild-workout') {
        btn.disabled = true;
        try { await window.API.rebuildWorkout(); await window.Pages.loadWorkoutPage(); toast('اتعملت خطة جديدة على بياناتك الحالية'); }
        catch (err) { toast(err.message || 'مقدرتش أبني الخطة', 'err'); }
        btn.disabled = false;
        return;
      }

      if (action === 'rebuild-nutrition') {
        btn.disabled = true;
        try { await window.API.rebuildNutrition(); await window.Pages.loadNutritionPage(); toast('اتحسبت الخطة من جديد'); }
        catch (err) { toast(err.message || 'مقدرتش أحسب الخطة', 'err'); }
        btn.disabled = false;
        return;
      }

      if (action === 'remove-avatar') {
        try {
          const cur = (await window.API.getProfile()).profile || {};
          await window.API.saveAvatar('');
          await window.App.refreshData();
          window.App.updateChrome();
          window.App.rerender();
          toast('اتمسحت الصورة');
        } catch (err) { toast('مقدرتش أمسح الصورة', 'err'); }
        return;
      }

      if (action === 'log-session') {
        btn.disabled = true;
        try {
          const d = new Date();
          const pad = n => String(n).padStart(2, '0');
          const key = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
          const cur = (window.App.entries || []).filter(x => x.date === key)[0] || { date: key };
          const next = Object.assign({}, cur, { workouts: Math.min(4, (cur.workouts || 0) + 1) });
          await window.API.saveEntry(next);
          await window.App.refreshData();
          await window.Pages.loadWorkoutPage();
          toast('اتسجلت جلسة النهاردة ✓');
        } catch (err) { toast(err.message || 'مقدرتش أسجل الجلسة', 'err'); }
        btn.disabled = false;
        return;
      }

      if (action === 'export-data') {
        try { await window.API.exportData(); toast('اتنزلت نسخة احتياطية على جهازك'); }
        catch (err) { toast('مقدرتش أصدّر النسخة', 'err'); }
        return;
      }

      if (action === 'import-data') {
        const f = document.getElementById('importFile');
        if (f) f.click();
        return;
      }

      if (action === 'clear-data') {
        const conf = document.getElementById('delConfirm').value.trim();
        const msg = document.getElementById('delMsg');
        if (conf !== 'DELETE') { msg.className = 'form-msg err'; msg.textContent = 'اكتب DELETE بالحروف الكبيرة للتأكيد.'; return; }
        btn.disabled = true;
        window.API.clearAll();
        window.App.profile = null;
        toast('اتمسحت كل البيانات من الجهاز');
        await boot();
        return;
      }
    });

    document.addEventListener('change', async function (e) {
      if (!e.target || e.target.id !== 'importFile' || !e.target.files || !e.target.files[0]) return;
      const file = e.target.files[0];
      const msg = document.getElementById('dataMsg');
      try {
        const text = await file.text();
        const r = await window.API.importData(text);
        toast('اتسترجعت النسخة: ' + r.counts.entries + ' يوم و' + r.counts.tests + ' اختبار');
        await window.App.refreshData();
        window.App.rerender();
      } catch (err) {
        if (msg) { msg.className = 'form-msg err'; msg.textContent = err.message || 'الملف مش صالح.'; }
        else toast(err.message || 'الملف مش صالح', 'err');
      }
      e.target.value = '';
    });

    if (!location.hash) location.replace('#/dashboard');

    // Never leave the page blank: if anything throws before the first render,
    // or the bundle never runs, say so in Arabic instead of showing an empty screen.
    function showFatal(msg) {
      const view = document.getElementById('view');
      if (!view) return;
      if (view.dataset.rendered === '1') return;
      view.innerHTML = '<div class="card" style="max-width:560px;margin:40px auto;padding:22px;line-height:1.9">' +
        '<h2 style="margin:0 0 8px;font-size:18px">الموقع مش قادر يشتغل على المتصفح ده</h2>' +
        '<p style="margin:0 0 10px;font-size:13.5px">جرّب تحديث الصفحة، أو افتح اللينك في Chrome أو متصفح محدّث.</p>' +
        '<p style="margin:0;font-size:11.5px;opacity:.75;direction:ltr;text-align:left">' + String(msg || '').slice(0, 300) + '</p>' +
        '<p style="margin:12px 0 0"><button class="btn btn-primary" onclick="location.reload()">تحديث الصفحة</button></p>' +
        '</div>';
    }
    window.addEventListener('error', function (e) { showFatal((e && e.message) || 'script error'); });
    window.addEventListener('unhandledrejection', function (e) { showFatal((e && e.reason && e.reason.message) || e.reason); });
    setTimeout(function () { if (!document.getElementById('view').dataset.rendered) showFatal('لم يتم التحميل'); }, 6000);

    boot().catch(function (err) { showFatal(err && err.message); });
  });
})();
