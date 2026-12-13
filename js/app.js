/* App shell: boot, auth, routing, theme, chrome */
(function () {
  'use strict';
  const { icon, NAV, TITLES } = window.UI;

  const routes = new Set();
  NAV.forEach(g => g.items.forEach(i => routes.add(i.route)));
  routes.add('admin'); /* صفحة إدارة بنك الأسئلة — مش ظاهرة في القائمة */

  function currentRoute() {
    const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!h) return 'home'; /* لينك الموقع الأساسي = الصفحة الرئيسية، مش اللوحة */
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
          return '<a class="nav-item' + (i.route === active ? ' active' : '') + '" href="' + (i.href || ('#/' + i.route)) + '">' +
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
    const isHome = route === 'home';
    viewEl.innerHTML = isHome ? landingHtml(false) : window.Pages.render(route);
    viewEl.dataset.rendered = '1';
    /* المحتوى اترسم: أي شاشة خطأ قديمة تتشال */
    var cb = document.getElementById('crashBox');
    if (cb) cb.hidden = true;
    const landingShown = isHome || (route === 'dashboard' && !window.App.profile);
    document.getElementById('crumb').textContent = isHome ? 'الصفحة الرئيسية' : (landingShown ? 'ابدأ' : (TITLES[route] || 'لوحة التحكم'));
    document.title = (landingShown ? 'صحتنا — خطة أكل وتمرين محسوبة على جسمك ومتابعة يومية' : (TITLES[route] || 'لوحة التحكم') + ' — صحتنا');
    buildNav(route);
    if (!isHome) window.Pages.afterRender(route);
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

  /* رسمة الواجهة: SVG بالكود بألوان الموقع (كحلي + سماوي)، بنفس يد أغلفة المقالات */
  function heroArt() {
    return '<svg class="lp-art-svg" viewBox="34 92 500 330" xmlns="http://www.w3.org/2000/svg" role="img" ' +
      'aria-label="رسم توضيحي: سعرات وبروتين ومياه وخطة أسبوعية محسوبة على جسمك">' +
      '<defs>' +
        '<linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2545"/><stop offset="1" stop-color="#163B69"/></linearGradient>' +
        '<radialGradient id="hglow" cx=".22" cy=".16" r=".8"><stop offset="0" stop-color="#5AC8FA" stop-opacity=".34"/><stop offset="1" stop-color="#5AC8FA" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="hring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5AC8FA"/><stop offset="1" stop-color="#4FA9E8"/></linearGradient>' +
        '<pattern id="hgrid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="#5AC8FA" stroke-opacity=".08"/></pattern>' +
        '<radialGradient id="hcore" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5AC8FA" stop-opacity=".34"/><stop offset=".55" stop-color="#5AC8FA" stop-opacity=".10"/><stop offset="1" stop-color="#5AC8FA" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="560" height="470" rx="24" fill="url(#hbg)"/>' +
      '<rect width="560" height="470" rx="24" fill="url(#hgrid)"/>' +
      '<rect width="560" height="470" rx="24" fill="url(#hglow)"/>' +
      '<g transform="translate(150 236)">' +
        '<circle r="96" fill="url(#hcore)"/>' +
        '<circle r="34" fill="#5AC8FA" fill-opacity=".12"/>' +
        '<circle r="11" fill="#5AC8FA"/>' +
      '</g>' +
      '<g transform="translate(150 236)" fill="none" stroke-linecap="round">' +
        '<circle r="96" stroke="#5AC8FA" stroke-opacity=".16" stroke-width="12"/>' +
        '<circle r="96" stroke="url(#hring)" stroke-width="12" stroke-dasharray="470 132" transform="rotate(-96)"/>' +
        '<circle r="70" stroke="#5AC8FA" stroke-opacity=".13" stroke-width="10"/>' +
        '<circle r="70" stroke="#5AC8FA" stroke-opacity=".85" stroke-width="10" stroke-dasharray="300 140" transform="rotate(-40)"/>' +
        '<circle r="46" stroke="#E3F1FB" stroke-opacity=".12" stroke-width="8"/>' +
        '<circle r="46" stroke="#E3F1FB" stroke-opacity=".7" stroke-width="8" stroke-dasharray="200 90" transform="rotate(20)"/>' +
      '</g>' +
      '<g stroke="#5AC8FA" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 6">' +
        '<path d="M262 96 V386"/><path d="M252 96 h20"/><path d="M252 386 h20"/>' +
      '</g>' +
      '<g font-family="\'IBM Plex Sans Arabic\',sans-serif" direction="rtl">' +
        '<g transform="translate(300 108)">' +
          '<rect width="212" height="66" rx="16" fill="#FFFFFF" fill-opacity=".97"/>' +
          '<circle cx="34" cy="33" r="14" fill="#E3F1FB"/><path d="M28 33h12M34 27v12" stroke="#1F6FB2" stroke-width="2.4" stroke-linecap="round"/>' +
          '<text x="196" y="27" font-size="12.5" fill="#3B4E67" text-anchor="start">سعراتك اليومية</text>' +
          '<text x="196" y="50" font-size="16.5" font-weight="700" fill="#0F1E33" text-anchor="start">٢٠٥٠ سعرة</text>' +
        '</g>' +
        '<g transform="translate(316 190)">' +
          '<rect width="196" height="66" rx="16" fill="#FFFFFF" fill-opacity=".97"/>' +
          '<circle cx="34" cy="33" r="14" fill="#E3F1FB"/><path d="M27 36l6-8 6 8" stroke="#1F6FB2" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<text x="180" y="27" font-size="12.5" fill="#3B4E67" text-anchor="start">البروتين</text>' +
          '<text x="180" y="50" font-size="16.5" font-weight="700" fill="#0F1E33" text-anchor="start">١٢٦ جم</text>' +
        '</g>' +
        '<g transform="translate(300 272)">' +
          '<rect width="212" height="66" rx="16" fill="#FFFFFF" fill-opacity=".97"/>' +
          '<circle cx="34" cy="33" r="14" fill="#E3F1FB"/><path d="M34 26c5 6 8 9 8 12a8 8 0 1 1-16 0c0-3 3-6 8-12z" fill="#1F6FB2"/>' +
          '<text x="196" y="27" font-size="12.5" fill="#3B4E67" text-anchor="start">المياه</text>' +
          '<text x="196" y="50" font-size="16.5" font-weight="700" fill="#0F1E33" text-anchor="start">١٢ كوب</text>' +
        '</g>' +
        '<g transform="translate(330 354)">' +
          '<rect width="182" height="60" rx="16" fill="#5AC8FA" fill-opacity=".16" stroke="#5AC8FA" stroke-opacity=".45"/>' +
          '<text x="164" y="25" font-size="12" fill="#E3F1FB" text-anchor="start">خطة أسبوعية</text>' +
          '<text x="164" y="45" font-size="14" font-weight="700" fill="#FFFFFF" text-anchor="start">وجبات مصرية بمقاديرها</text>' +
        '</g>' +
      '</g>' +
    '</svg>';
  }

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
      '<header class="lp-hero lp-hero-split">' +
        '<div class="lp-hero-grid">' +
          '<div class="lp-copy">' +
            '<div class="lp-badge">مجاني · بدون اشتراك · بياناتك على جهازك</div>' +
            '<h2 class="lp-title">خطة تمرين وأكل <span>محسوبة على جسمك</span>، جاهزة في دقيقتين</h2>' +
            '<p class="lp-sub">بتدخل طولك ووزنك وهدفك، والموقع يطلعلك خطة الأسبوع، وسعراتك وماكروزك، ووجبات مصرية بمقاديرها. ' +
              'مش كلام عام ولا برنامج جاهز لأي حد.</p>' +
            '<div class="lp-cta">' +
              (inApp
                ? '<a class="btn btn-primary btn-lg" href="#/profile">' + icon('spark') + 'ابدأ — كمّل ملفك في دقيقتين</a>'
                : '<a class="btn btn-primary btn-lg" href="#startForm" data-scroll="startForm">' + icon('spark') + 'ابدأ — كمّل ملفك في دقيقتين</a>') +
              '<a class="btn btn-ghost btn-lg" href="#features" data-scroll="features">شوف إيه اللي جوه</a>' +
            '</div>' +
            '<p class="lp-note">مفيش كارت بنك، ومفيش إعلانات بتتبعك. بياناتك بتفضل على جهازك، ولو عملت حساب اختياري بتتزامن مع سيرفر محمي بحسابك.</p>' +
            '<p class="lp-note">عايز بياناتك تتزامن مع جهاز تاني؟ <a href="#/settings">اعمل حساب من الإعدادات</a> — اختياري بالكامل.</p>' +
          '</div>' +
          '<div class="lp-art">' + heroArt() +
            '<p class="lp-vitals-cap">الرسمة دي بتوضّح إيه اللي بيتحسب بعد ما تدخل طولك ووزنك وسنك. الأرقام اللي جواها مثال، وأرقامك انت بتتحسب من بياناتك.</p>' +
          '</div>' +
        '</div>' +
        '<div class="lp-strip" aria-hidden="true">' +
          '<span class="lp-strip-item">' + icon('dumbbell') + ' خطة تمرين</span>' +
          '<span class="lp-strip-item">' + icon('apple') + ' سعرات وماكروز</span>' +
          '<span class="lp-strip-item">' + icon('moon') + ' نوم ومياه</span>' +
          '<span class="lp-strip-item">' + icon('scale') + ' وزن وقياسات</span>' +
          '<span class="lp-strip-item">' + icon('heart') + ' مؤشرات صحية</span>' +
        '</div>' +
      '</header>' +

      '<section class="lp-steps" id="steps"><h2>تلات خطوات وخلاص</h2>' +
        '<p class="lp-h2s">من غير تسجيل، ومن غير أي تعقيد.</p>' +
        '<div class="who-grid">' +
          '<div class="who"><strong>١. احسب أرقامك</strong><span>السن والطول والوزن ومستوى النشاط والهدف — دقيقتين، وبيطلعلك سعراتك وماكروزك ومياهك.</span></div>' +
          '<div class="who"><strong>٢. خد خطتك</strong><span>خطة تمرين الأسبوع ووجبات بمقاديرها، محسوبة على أرقامك انت مش على أرقام عامة.</span></div>' +
          '<div class="who"><strong>٣. سجّل يومك</strong><span>تسجيل سريع للأكل والمياه والنوم، ومؤشراتك وتقرير أسبوعي بيوريك انت فين.</span></div>' +
        '</div></section>' +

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
        '<li><b>بياناتك على جهازك:</b> ملفك الصحي بيتخزن على جهازك، ولو عملت حساب اختياري بيتزامن مع سيرفر Supabase محمي بحسابك. مفيش مشاركة مع أي طرف.</li>' +
        '<li><b>من غير تحميل:</b> بيفتح من المتصفح على الموبايل والكمبيوتر.</li>' +
        '<li><b>مفيش أزرار فاضية:</b> كل قسم بيفتح لما وظيفته تبقى شغالة على بياناتك، ولو مفيش بيانات بيقولك كده صريح.</li>' +
      '</ul></section>' +

      (inApp
        ? '<section class="lp-start" id="startForm"><div class="auth-card" style="text-align:center">' +
            '<div class="auth-brand" style="justify-content:center">' +
              '<span class="brand-mark"><img src="/logo-192.png" alt="" width="34" height="34"></span>' +
              '<div><h2>جاهز تبدأ؟</h2><p>محتاج ٦ أرقام: السن، الطول، الوزن، النشاط، الهدف، ومكان التمرين</p></div>' +
            '</div>' +
            '<a class="btn btn-primary" href="#/profile" style="width:100%;justify-content:center;margin-top:6px">' + icon('user') + 'كمّل ملفك الصحي</a>' +
            '<p class="auth-foot">بعد الملف، لوحة التحكم بتبان بأرقامك انت: سعراتك، خطة الأسبوع، وتقريرك.</p>' +
          '</div></section>'
        : '<section class="lp-start" id="startForm">' +
            '<div class="auth-card">' +
              '<div class="auth-brand">' +
                '<span class="brand-mark"><img src="/logo-192.png" alt="" width="34" height="34"></span>' +
                '<div><h2>صحتنا</h2><p>خطوتك الأولى: حساب على الجهاز</p></div>' +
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

    /* التطبيق محلي-أولًا: me() بترجع authenticated=true دايمًا، فمسار شاشة الدخول القديم
       (renderAuth) اتشال خلاص لأنه كان كود ميت مش بيوصل له أي مستخدم. */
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
      /* لو نسخة SW جديدة خدت السيطرة، الصفحة اللي كانت مفتوحة بتكون لسه شغالة
         على السكربتات القديمة. بنعمل reload مرة واحدة بس عشان الزائر يشوف
         النسخة الجديدة من أول زيارة، وبحماية من الحلقات ومن الإدخال الناقص. */
      var hadController = !!navigator.serviceWorker.controller;
      var reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || reloading) return;      /* أول تثبيت: مفيش نسخة قديمة */
        var already = false;
        try { already = sessionStorage.getItem('phai.sw-reloaded') === '1'; } catch (e) {}
        if (already) return;                          /* مرة واحدة في الجلسة */
        /* حماية تانية مش معتمدة على التخزين: لو المتصفح مانع sessionStorage
           (ويب فيو تليجرام/انستجرام) العلامة دي بتمنع حلقة reload */
        try {
          var u0 = new URL(location.href);
          if (u0.searchParams.get('swr') === '1') return;
        } catch (e) {}
        var el = document.activeElement;
        var tag = el && el.tagName ? el.tagName : '';
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (el && el.isContentEditable)) return; /* نص إدخال */
        var dlg = document.querySelector('[role="dialog"],[aria-modal="true"]');
        if (dlg) return;                              /* فورم/مودال مفتوح */
        if (document.querySelector('[aria-invalid="true"]')) return; /* خطأ تحقق معروض */
        try { sessionStorage.setItem('phai.sw-reloaded', '1'); } catch (e) {}
        reloading = true;
        try {
          var u = new URL(location.href);
          u.searchParams.set('swr', '1');
          location.replace(u.toString());
          return;
        } catch (e) {}
        location.reload();
      });
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(function () {});
      });
    }
    if (window.PhaiKeep) { try { window.PhaiKeep.init(); } catch (e) {} }
  }
  function showCrash(message) {
    var view = document.getElementById('view');
    /* شاشة الخطأ دي للحالة الوحيدة اللي المحتوى نفسه ما اتحملش فيها:
       الصفحة فاضية ومفيش أي حاجة اترسمت. أي خطأ تاني بيتسجل في الكونسول بس
       ومش بيطلع للمستخدم، ومش بيفضل عايم على الشاشة بعد ما المحتوى يترسم. */
    var blank = !view || view.dataset.rendered !== '1' || !view.innerHTML.trim();
    try { console.error('[sehatna]', message); } catch (e) {}
    if (!blank) return;
    var box = document.getElementById('crashBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'crashBox';
      box.className = 'crash-box';
      box.setAttribute('role', 'alert');
      document.body.appendChild(box);
    }
    box.innerHTML = '<strong>الصفحة محتاجة تحديث</strong>' +
      '<p>المحتوى ما اتحملش. بياناتك على الجهاز زي ما هي، ومفيش حاجة ضاعت.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-primary" onclick="location.reload()">حدّث الصفحة</button>' +
      '<button type="button" class="btn btn-ghost" id="crashClose">تمام</button></div>';
    box.hidden = false;
    var cl = document.getElementById('crashClose');
    if (cl) cl.addEventListener('click', function () { box.hidden = true; });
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
        if (!window.PhaiKeep) { toast('الإشعارات مش متاحة دلوقتي', 'err'); return; }
        const perm = await window.PhaiKeep.requestPermission();
        if (perm === 'granted') {
          toast('الإشعارات اتفعّلت');
          window.PhaiKeep.notify('صحتنا', 'الإشعارات شغالة. هتوصلك التذكيرات والموقع مفتوح.');
          window.App.rerender();
        } else if (perm === 'unsupported') toast('المتصفح ده مش بيدعم الإشعارات', 'err');
        else toast('الإشعارات مرفوضة من المتصفح', 'err');
        return;
      }

      if (action === 'test-notification') {
        if (!window.PhaiKeep || !window.PhaiKeep.canNotify()) { toast('فعّل الإشعارات الأول', 'err'); return; }
        window.PhaiKeep.notify('تجربة من صحتنا', 'لو شفت الرسالة دي، يبقى الإشعارات شغالة.');
        toast('بعتنالك إشعار تجربة');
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


    // Never leave the page blank: if anything throws before the first render,
    // or the bundle never runs, say so in Arabic instead of showing an empty screen.
    function fatalCard(title, msg, showDetail) {
      const view = document.getElementById('view');
      if (!view) return;
      if (view.dataset.rendered === '1') return;
      view.innerHTML = '<div class="card" style="max-width:560px;margin:40px auto;padding:22px;line-height:1.9">' +
        '<h2 style="margin:0 0 8px;font-size:18px">' + title + '</h2>' +
        '<p style="margin:0 0 14px;font-size:13.5px">' + msg + '</p>' +
        '<p style="margin:0 0 10px"><button class="btn btn-primary" onclick="location.reload()">تحديث الصفحة</button></p>' +
        '<p style="margin:0;font-size:13px">أو ابدأ من هنا: ' +
          '<a href="/blog/">المدونة</a> · <a href="/methodology.html">المنهجية</a> · <a href="/contact.html">تواصل معنا</a></p>' +
        (showDetail ? '<p style="margin:12px 0 0;font-size:11.5px;opacity:.7;direction:ltr;text-align:left">' + String(msg || '').slice(0, 200) + '</p>' : '') +
        '</div>';
    }

    /* بطيء مش مكسور: بنطمن الزائر ونكمل تحميل في الخلفية، ومفيش رسالة موت */
    function showSlow() {
      fatalCard('الصفحة بتاخد وقت أطول من المعتاد',
        'النت عندك بطيء شوية. استنى لحظة، أو حدّث الصفحة. ولو حابب تقرا حاجة دلوقتي، المقالات مفتوحة في أي وقت.');
    }

    function showFatal(msg) {
      fatalCard('حصلت مشكلة في تحميل الصفحة',
        'جرّب تحديث الصفحة. لو المشكلة كملت، افتح اللينك في Chrome أو متصفح تاني.', true);
    }
    window.addEventListener('error', function (e) {
      var m = (e && e.message) || 'script error';
      if (m === 'Script error.' || m === 'script error') return; /* خطأ من سكربت خارجي مش تبع الموقع */
      showFatal(m);
    });
    window.addEventListener('unhandledrejection', function (e) { showFatal((e && e.reason && e.reason.message) || e.reason); });
    setTimeout(function () { if (!document.getElementById('view').dataset.rendered) showSlow(); }, 20000);

    boot().catch(function (err) { showFatal(err && err.message); });
  });
})();
