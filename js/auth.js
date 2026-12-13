/* صفحة الحساب — تسجيل ودخول وخروج وتغيير كلمة السر على Supabase Auth.
   الجلسة بتتخزن بنفس الشكل اللي api.js بيستخدمه (phai.v1.session) عشان المزامنة تشتغل. */
(function () {
  'use strict';

  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS_SESSION = 'phai.v1.session';

  var st = { mode: 'login', msg: '', err: '', busy: false, recovery: false, showPwForm: false };

  var esc = window.PhaiCore.esc;
  function icon(n, c) { return window.UI && window.UI.icon ? window.UI.icon(n, c) : ''; }
  function sess() {
    try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; }
  }
  function setSess(s) { try { localStorage.setItem(LS_SESSION, JSON.stringify(s)); } catch (e) {} }
  function dropSess() { try { localStorage.removeItem(LS_SESSION); } catch (e) {} }

  /* ---------- استعادة كلمة السر من لينك الإيميل ---------- */
  function grabRecovery() {
    var h = String(location.hash || '');
    if (h.indexOf('access_token=') === -1) return false;
    var params = {};
    h.replace(/^#\/?/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) params[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1));
    });
    if (!params.access_token) return false;
    if (params.type !== 'recovery' && params.type !== 'invite' && params.type !== 'signup' && params.type !== 'magiclink') return false;
    var uid = params.user_id || null, mail = params.email || '';
    if ((!uid || !mail) && params.access_token) {
      try {
        var b64 = params.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        var pl = JSON.parse(decodeURIComponent(escape(atob(b64))));
        uid = uid || pl.sub || null;
        mail = mail || pl.email || '';
      } catch (e) {}
    }
    setSess({
      access_token: params.access_token,
      refresh_token: params.refresh_token || '',
      user_id: uid,
      email: mail,
      expires_at: Date.now() + (Number(params.expires_in || 3600) - 60) * 1000
    });
    st.recovery = true;
    st.showPwForm = true;
    try { history.replaceState(null, '', location.pathname + '#/account'); } catch (e) { location.hash = '#/account'; }
    return true;
  }

  async function apiCall(path, body, method) {
    var r = await fetch(SB.url + '/auth/v1/' + path, {
      method: method || 'POST',
      headers: { apikey: SB.key, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    var j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (!r.ok) {
      var m = (j && (j.msg || j.message || j.error_description || j.error)) || ('HTTP ' + r.status);
      throw new Error(translate(m, r.status));
    }
    return j;
  }

  function translate(m, status) {
    var s = String(m || '');
    if (/already registered|already exists|User already registered/i.test(s)) return 'الإيميل ده معمول بيه حساب قبل كده. جرّب تسجيل الدخول.';
    if (/Invalid login credentials/i.test(s)) return 'الإيميل أو كلمة السر غلط.';
    if (/Password should be at least/i.test(s)) return 'كلمة السر قصيرة، لازم ٦ حروف على الأقل.';
    if (/Unable to validate email|invalid format|is invalid/i.test(s)) return 'اكتب إيميل صحيح.';
    if (/Email not confirmed/i.test(s)) return 'الإيميل ده محتاج تأكيد قبل الدخول.';
    if (/rate limit|too many/i.test(s) || status === 429) return 'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.';
    return s || 'حصلت مشكلة، جرّب تاني.';
  }

  async function saveName(name) {
    var s = sess();
    if (!s || !s.access_token || !name) return;
    try {
      await fetch(SB.url + '/rest/v1/profiles?on_conflict=user_id', {
        method: 'POST',
        headers: {
          apikey: SB.key,
          Authorization: 'Bearer ' + s.access_token,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({ user_id: s.user_id, full_name: name, data: {} })
      });
    } catch (e) {}
  }

  /* ---------- rendering ---------- */
  function pageHead(title, sub) {
    return '<div class="page-head"><h1 class="page-title">' + esc(title) + '</h1>' +
      (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div>';
  }
  function card(title, bodyHtml, ic) {
    return '<article class="card"><div class="card-head"><span class="card-icon">' + icon(ic || 'user') + '</span>' +
      '<h2>' + esc(title) + '</h2></div>' + bodyHtml + '</article>';
  }
  function notices() {
    var h = '';
    if (st.msg) h += '<div class="notice info">' + icon('check') + '<div>' + esc(st.msg) + '</div></div>';
    if (st.err) h += '<div class="notice">' + icon('info') + '<div>' + esc(st.err) + '</div></div>';
    return h;
  }

  function cloudOff() {
    return !!(window.PHAI_CONFIG && window.PHAI_CONFIG.CLOUD_ENABLED === false);
  }

  function authForms() {
    var isLogin = st.mode === 'login' || cloudOff();
    var tabs = '<div class="chips" style="margin-bottom:16px">' +
      '<button type="button" class="chip' + (isLogin ? ' on' : '') + '" data-authmode="login">دخول</button>' +
      (cloudOff() ? '' : '<button type="button" class="chip' + (!isLogin ? ' on' : '') + '" data-authmode="signup">حساب جديد</button>') +
      '</div>';
    if (cloudOff()) {
      tabs += '<div class="notice info" style="margin-bottom:14px"><div>التسجيل الجديد متوقف مؤقتًا. الموقع شغال بالوضع المحلي على جهازك من غير حساب، وبياناتك بتفضل عندك. لو عندك حساب قديم، تقدر تدخل عشان تصدّر بياناتك أو تمسحها.</div></div>';
    }

    if (st.mode === 'forgot') {
      return tabs + '<form id="authForm" class="form-grid">' +
        '<label class="fld span2"><span>الإيميل المسجل بيه</span><input name="email" type="email" required autocomplete="email" placeholder="name@example.com" dir="ltr"></label>' +
        '<div class="form-actions span2"><button class="btn btn-primary" type="submit">ابعتلي لينك إعادة التعيين</button>' +
        '<button class="btn btn-ghost" type="button" data-authmode="login">رجوع</button></div>' +
        '<p class="hint span2">اللينك بيتبعت من خدمة البريد الافتراضية، وممكن يتأخر أو يرفض لو الطلبات كتير. لو مش وصلك، تقدر تدخل بحسابك وتغيّر كلمة السر من صفحة الحساب.</p>' +
        '</form>';
    }

    return tabs + '<form id="authForm" class="form-grid">' +
      (!isLogin ? '<label class="fld span2"><span>الاسم</span><input name="name" autocomplete="name" placeholder="اسمك"></label>' : '') +
      '<label class="fld span2"><span>الإيميل</span><input name="email" type="email" required autocomplete="email" placeholder="name@example.com" dir="ltr"></label>' +
      '<label class="fld span2"><span>كلمة السر</span><input name="password" type="password" required minlength="8" autocomplete="' + (isLogin ? 'current-password' : 'new-password') + '" placeholder="٨ حروف على الأقل" dir="ltr"></label>' +
      (!isLogin ? '<label class="fld span2"><span>تأكيد كلمة السر</span><input name="password2" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>' : '') +
      '<div class="form-actions span2"><button class="btn btn-primary" type="submit">' + (isLogin ? 'دخول' : 'إنشاء الحساب') + '</button>' +
      (isLogin ? '<button class="btn btn-ghost" type="button" data-authmode="forgot">نسيت كلمة السر؟</button>' : '') +
      '</div>' +
      '</form>';
  }

  function signedInView() {
    var s = sess() || {};
    var html = card('حسابك', '<div class="admin-stats" style="grid-template-columns:repeat(2,1fr)">' +
      '<div class="admin-stat"><span>الإيميل</span><b style="font-size:14px;direction:ltr;text-align:left">' + esc(s.email || '—') + '</b></div>' +
      '<div class="admin-stat"><span>الحالة</span><b style="font-size:16px">مسجّل دخول</b></div>' +
      '</div>' +
      '<p class="sub" style="font-size:12.5px;color:var(--muted);margin:12px 0 0">الملف الصحي وبياناتك اليومية محفوظين على جهازك، والحساب بيخليك تزامنهم مع جهاز تاني. ' +
      '<a href="#/settings">المزامنة والنسخ الاحتياطي في الإعدادات</a>.</p>', 'user');

    html += '<div class="mt-16">' + card('كلمة السر', (st.showPwForm
      ? '<form id="pwForm" class="form-grid">' +
          '<label class="fld"><span>كلمة السر الجديدة</span><input name="password" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>' +
          '<label class="fld"><span>تأكيدها</span><input name="password2" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>' +
          '<div class="form-actions span2"><button class="btn btn-primary" type="submit">حفظ كلمة السر</button>' +
          '<button class="btn btn-ghost" type="button" data-pw-cancel="1">إلغاء</button></div>' +
        '</form>'
      : '<p class="sub" style="font-size:13px;color:var(--muted);margin-bottom:12px">تقدر تغيّرها في أي وقت وإنت داخل بحسابك.</p>' +
        '<button class="btn btn-ghost" data-pw-open="1">' + icon('lock') + 'تغيير كلمة السر</button>'), 'lock') + '</div>';

    html += '<div class="mt-16">' + card('خروج', '<p class="sub" style="font-size:13px;color:var(--muted);margin-bottom:12px">' +
      'الخروج بيمسح الجلسة من الجهاز ده بس. بياناتك على الجهاز فضلها زي ما هي.</p>' +
      '<button class="btn btn-ghost danger" data-logout="1">خروج من الحساب</button>', 'arrow') + '</div>';
    return html;
  }


  /* ---------- زرار العين لإظهار/إخفاء كلمة السر ---------- */
  function eyeSvg(open) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (open
        ? '<path d="M2.5 12C3.7 8.6 7.1 6 12 6s8.3 2.6 9.5 6c-1.2 3.4-4.6 6-9.5 6s-8.3-2.6-9.5-6z"/><circle cx="12" cy="12" r="2.7"/>'
        : '<path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.8 2.8"/><path d="M6.7 6.8C4.6 8.2 3 10.2 2.5 12c1.2 3.4 4.6 6 9.5 6 1.6 0 3-.4 4.3-1"/><path d="M9.9 5.2A9.7 9.7 0 0 1 12 5c4.9 0 8.3 2.6 9.5 6-.4 1.1-1 2.1-1.8 3"/>') +
      '</svg>';
  }


  function injectPwStyle() {
    if (document.getElementById('pwEyeStyle')) return;
    var s = document.createElement('style');
    s.id = 'pwEyeStyle';
    s.textContent =
      '.pw-wrap{position:relative;display:block;width:100%}' +
      '.pw-wrap>input{width:100%;padding-right:46px}' +
      '.pw-eye{position:absolute;right:6px;left:auto;top:50%;transform:translateY(-50%);width:34px;height:34px;' +
      'display:grid;place-items:center;border:0;background:transparent;color:var(--muted);border-radius:9px;cursor:pointer;padding:0;overflow:hidden}' +
      '.pw-eye:hover,.pw-eye:focus-visible{background:var(--bg-2);color:var(--text);outline:none}' +
      '.pw-eye:focus-visible{box-shadow:0 0 0 2px var(--sky-400)}' +
      '.pw-eye-ico{position:absolute;inset:0;display:grid;place-items:center;' +
      'transition:opacity .18s ease,transform .3s cubic-bezier(.22,.68,.35,1)}' +
      '.pw-eye-ico svg{width:19px;height:19px}' +
      '.pw-eye-ico[data-state="off"]{opacity:1;transform:rotate(0deg) scale(1)}' +
      '.pw-eye-ico[data-state="on"]{opacity:0;transform:rotate(-30deg) scale(.55)}' +
      '.pw-eye[aria-pressed="true"] .pw-eye-ico[data-state="off"]{opacity:0;transform:rotate(30deg) scale(.55)}' +
      '.pw-eye[aria-pressed="true"] .pw-eye-ico[data-state="on"]{opacity:1;transform:rotate(0deg) scale(1)}' +
      '.pw-eye.pw-pop{animation:pwEyePop .34s cubic-bezier(.22,.68,.35,1)}' +
      '@keyframes pwEyePop{0%{transform:translateY(-50%) scale(1)}45%{transform:translateY(-50%) scale(.88)}100%{transform:translateY(-50%) scale(1)}}' +
      '@media (prefers-reduced-motion:reduce){.pw-eye-ico{transition:none}.pw-eye.pw-pop{animation:none}}';
    document.head.appendChild(s);
  }

  function enhancePasswords(root) {
    var scope = root || document;
    var list = scope.querySelectorAll ? scope.querySelectorAll('input[type="password"]') : [];
    Array.prototype.forEach.call(list, function (inp) {
      if (inp.getAttribute('data-pw-eye') === '1') return;
      inp.setAttribute('data-pw-eye', '1');
      var wrap = document.createElement('span');
      wrap.className = 'pw-wrap';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pw-eye';
      btn.setAttribute('aria-label', 'إظهار كلمة السر');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('title', 'إظهار كلمة السر');
      btn.innerHTML = '<span class="pw-eye-ico" data-state="off">' + eyeSvg(false) + '</span>' +
        '<span class="pw-eye-ico" data-state="on">' + eyeSvg(true) + '</span>';
      btn.addEventListener('click', function () {
        var show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', show ? 'true' : 'false');
        var label = show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.classList.remove('pw-pop');
        void btn.offsetWidth;
        btn.classList.add('pw-pop');
        try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
      });
      wrap.appendChild(btn);
    });
  }

  function watchPasswords() {
    injectPwStyle();
    enhancePasswords(document);
    var view = document.getElementById('view');
    if (!view || view.__pwWatch) return;
    view.__pwWatch = true;
    var obs = new MutationObserver(function () { enhancePasswords(view); });
    obs.observe(view, { childList: true, subtree: true });
  }

  function render() {
    grabRecovery();
    var html = pageHead('الحساب', 'حسابك في صحتنا بيخلي بياناتك تفضل معاك على أي جهاز. الموقع مجاني بالكامل ومفيش أي اشتراك.');
    html += notices();
    if (st.recovery) {
      html += card('كلمة سر جديدة', (st.showPwForm
        ? '<form id="pwForm" class="form-grid">' +
            '<label class="fld"><span>كلمة السر الجديدة</span><input name="password" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>' +
            '<label class="fld"><span>تأكيدها</span><input name="password2" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>' +
            '<div class="form-actions span2"><button class="btn btn-primary" type="submit">حفظ كلمة السر</button></div>' +
          '</form>'
        : '<p class="sub">اللينك مش صالح. جرّب تطلب لينك جديد من صفحة الدخول.</p>'), 'lock');
      return html;
    }
    if (sess()) return html + signedInView();
    return html + card(cloudOff() ? 'تسجيل الدخول' : 'تسجيل الدخول أو حساب جديد', authForms(), 'lock');
  }

  function refreshChrome() {
    try {
      if (window.App && window.App.refreshData) {
        window.App.refreshData().then(function () {
          if (window.App.updateChrome) window.App.updateChrome();
          if (window.App.rerender) window.App.rerender();
        }).catch(function () { location.reload(); });
        return;
      }
    } catch (e) {}
    location.reload();
  }

  function mount() {
    var view = document.getElementById('view');
    if (!view) return;
    watchPasswords();

    view.querySelectorAll('[data-authmode]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.mode = b.getAttribute('data-authmode');
        st.err = ''; st.msg = '';
        repaint();
      });
    });

    var form = view.querySelector('#authForm');
    if (form) {
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var fd = new FormData(form);
        var email = String(fd.get('email') || '').trim().toLowerCase();
        st.err = ''; st.msg = '';
        try {
          if (st.mode === 'forgot') {
            await apiCall('recover', { email: email });
            st.msg = 'لو الإيميل ده مسجل عندنا، هيوصلك لينك لإعادة تعيين كلمة السر. اتفقد السبام كمان.';
            st.mode = 'login';
            repaint();
            return;
          }
          if (st.mode === 'signup') {
            var p1 = String(fd.get('password') || '');
            var p2 = String(fd.get('password2') || '');
            if (p1 !== p2) throw new Error('كلمتين السر مش متطابقين.');
            if (p1.length < 8) throw new Error('كلمة السر لازم ٨ حروف على الأقل.');
            await window.API.signup(email, p1);
            await saveName(String(fd.get('name') || '').trim());
            st.msg = 'الحساب اتعمل، وإنت داخل دلوقتي.';
            /* إعادة تحميل عشان الموقع يقرأ بيانات الحساب الجديد بس (كل حساب مساحة مستقلة) */
            location.reload();
            return;
          }
          try {
            await window.API.login(email, String(fd.get('password') || ''));
          } catch (e1) {
            if (!(e1 && e1.mfa)) throw e1;
            var code1 = window.prompt('الحساب محمي بكود تحقق. اكتب الكود من تطبيق المصادقة:');
            if (!code1) throw new Error('الدخول محتاج كود التحقق.');
            await window.API.mfaVerify(e1.mfa, code1);
          }
          st.msg = 'تم تسجيل الدخول.';
          location.reload();
        } catch (e) {
          st.err = e.message || 'حصلت مشكلة.';
          repaint();
        }
      });
    }

    var pwForm = view.querySelector('#pwForm');
    if (pwForm) {
      pwForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var fd = new FormData(pwForm);
        var p1 = String(fd.get('password') || '');
        var p2 = String(fd.get('password2') || '');
        st.err = ''; st.msg = '';
        if (p1 !== p2) { st.err = 'كلمتين السر مش متطابقين.'; repaint(); return; }
        try {
          await window.API.changePassword(p1);
          st.msg = 'كلمة السر اتغيرت.';
          st.showPwForm = false;
          st.recovery = false;
        } catch (e) { st.err = e.message || 'مقدرتش أغيّر كلمة السر.'; }
        repaint();
      });
    }

    view.querySelectorAll('[data-pw-open]').forEach(function (b) {
      b.addEventListener('click', function () { st.showPwForm = true; st.err = ''; st.msg = ''; repaint(); });
    });
    view.querySelectorAll('[data-pw-cancel]').forEach(function (b) {
      b.addEventListener('click', function () { st.showPwForm = false; repaint(); });
    });
    view.querySelectorAll('[data-logout]').forEach(function (b) {
      b.addEventListener('click', async function () {
        b.disabled = true;
        try { await window.API.logout(); } catch (e) {}
        try { sessionStorage.removeItem('phai.admin'); } catch (e) {}
        document.documentElement.removeAttribute('data-admin');
        st.msg = 'خروج تم.';
        st.err = '';
        /* الخروج بينضّف الجلسة من الذاكرة، وبيانات كل حساب بتفضل معزولة لوحدها */
        location.reload();
      });
    });
  }

  function repaint() {
    var view = document.getElementById('view');
    if (view) { view.innerHTML = render(); mount(); }
  }

  window.AuthPage = { render: render, mount: mount };

  /* رابط الحساب في القائمة + الصورة في الشريط العلوي */
  function installEntryPoints() {
    if (window.UI && window.UI.NAV) {
      var has = false;
      window.UI.NAV.forEach(function (g) { (g.items || []).forEach(function (i) { if (i.route === 'account') has = true; }); });
      if (!has) {
        var sys = null;
        window.UI.NAV.forEach(function (g) { if (g.group === 'النظام') sys = g; });
        if (sys) sys.items.unshift({ route: 'account', label: 'الحساب', icon: 'user' });
        else window.UI.NAV.push({ group: 'النظام', items: [{ route: 'account', label: 'الحساب', icon: 'user' }] });
      }
      window.UI.TITLES.account = 'الحساب';
    }
    document.addEventListener('DOMContentLoaded', function () {
      function makeAccountLink(el) {
        if (!el) return;
        el.style.cursor = 'pointer';
        el.setAttribute('title', 'الحساب');
        el.setAttribute('role', 'button');
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', 'الحساب');
        el.addEventListener('click', function () { location.hash = '#/account'; });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
            ev.preventDefault();
            location.hash = '#/account';
          }
        });
      }
      ['avatarTop', 'avatarSide'].forEach(function (id) { makeAccountLink(document.getElementById(id)); });
      makeAccountLink(document.querySelector('.userchip'));
    });
  }

  installEntryPoints();


  /* ---------- قفل الخطوات اللي بتحفظ بيانات شخصية على غير المسجل ---------- */
  var GATED = { profile: 1, tracker: 1, body: 1, tests: 1 };
  var GATE_TEXT = {
    profile: 'الملف الصحي بيتبني على طولك ووزنك وسنك وأهدافك، ومحتاج حساب عشان يتحفظ ويتزامن معاك.',
    tracker: 'المتابعة اليومية بتسجل وزنك ونومك ومياهك وأكلك، ومحتاج حساب عشان بياناتك تتحفظ.',
    body: 'تطور الجسم فيه قياساتك وصورك، ومحتاج حساب عشان تفضل خاصة بيك.',
    tests: 'اختبارات اللياقة بتتسجل في تاريخك الصحي، ومحتاج حساب عشان تتحفظ.'
  };

  function gateHtml(route) {
    var t = GATE_TEXT[route] || 'الخطوة دي بتحفظ بيانات شخصية، ومحتاج حساب عشان تكمل.';
    return '<div class="page-head"><h1 class="page-title">سجّل الأول</h1>' +
      '<p class="sub">' + esc(t) + '</p></div>' +
      '<article class="card" style="max-width:560px">' +
        '<div class="card-head"><span class="card-icon">' + icon('lock') + '</span><h2>الحساب مطلوب للخطوة دي</h2></div>' +
        '<p class="sub" style="font-size:13px;color:var(--muted);margin-bottom:14px">' +
          'التسجيل مجاني بالكامل، مفيش اشتراك ولا كارت. بتعمل حساب مرة واحدة وبياناتك تفضل معاك على أي جهاز.</p>' +
        '<div class="admin-bar" style="margin-bottom:0">' +
          '<a class="btn btn-primary" href="#/account">إنشاء حساب جديد</a>' +
          '<a class="btn btn-ghost" href="#/account">عندي حساب · دخول</a>' +
        '</div>' +
        '<p class="sub" style="font-size:12px;color:var(--muted);margin:14px 0 0">' +
          'المقالات وأدوات الموقع العامة مفتوحة للزوار من غير حساب.</p>' +
      '</article>';
  }

  /* ربط الراوت بالصفحة: pages.js مش عارف route اسمه account، فبنلف دالة العرض بتاعته */
  (function hookPages() {
    var P = window.Pages;
    if (!P || P.__accountHook) return;
    var r0 = P.render, a0 = P.afterRender;
    P.render = function (route) {
      if (route === 'account') return window.AuthPage.render();
      if (GATED[route] && !sess()) return gateHtml(route);
      return r0.apply(P, arguments);
    };
    P.afterRender = function (route) {
      if (route === 'account') { window.AuthPage.mount(); return; }
      if (GATED[route] && !sess()) { watchPasswords(); return; }
      return a0.apply(P, arguments);
    };
    P.__accountHook = true;
  })();
  /* الدخول بلينك سحري أو استعادة كلمة السر: التوكن بيوصل في الهاش قبل ما الراوتر يشتغل */
  try { if (String(location.hash || '').indexOf('access_token=') !== -1) grabRecovery(); } catch (e) {}

})();
