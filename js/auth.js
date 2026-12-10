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

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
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
    if (params.type !== 'recovery' && params.type !== 'invite' && params.type !== 'signup') return false;
    setSess({
      access_token: params.access_token,
      refresh_token: params.refresh_token || '',
      user_id: params.user_id || null,
      email: params.email || '',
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

  function authForms() {
    var isLogin = st.mode === 'login';
    var tabs = '<div class="chips" style="margin-bottom:16px">' +
      '<button type="button" class="chip' + (isLogin ? ' on' : '') + '" data-authmode="login">دخول</button>' +
      '<button type="button" class="chip' + (!isLogin ? ' on' : '') + '" data-authmode="signup">حساب جديد</button>' +
      '</div>';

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
      '<label class="fld span2"><span>كلمة السر</span><input name="password" type="password" required minlength="6" autocomplete="' + (isLogin ? 'current-password' : 'new-password') + '" placeholder="٦ حروف على الأقل" dir="ltr"></label>' +
      (!isLogin ? '<label class="fld span2"><span>تأكيد كلمة السر</span><input name="password2" type="password" required minlength="6" autocomplete="new-password" dir="ltr"></label>' : '') +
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
          '<label class="fld"><span>كلمة السر الجديدة</span><input name="password" type="password" required minlength="6" autocomplete="new-password" dir="ltr"></label>' +
          '<label class="fld"><span>تأكيدها</span><input name="password2" type="password" required minlength="6" autocomplete="new-password" dir="ltr"></label>' +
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

  function render() {
    grabRecovery();
    var html = pageHead('الحساب', 'حسابك في صحتنا بيخلي بياناتك تفضل معاك على أي جهاز. الموقع مجاني بالكامل ومفيش أي اشتراك.');
    html += notices();
    if (st.recovery) {
      html += card('كلمة سر جديدة', (st.showPwForm
        ? '<form id="pwForm" class="form-grid">' +
            '<label class="fld"><span>كلمة السر الجديدة</span><input name="password" type="password" required minlength="6" autocomplete="new-password" dir="ltr"></label>' +
            '<label class="fld"><span>تأكيدها</span><input name="password2" type="password" required minlength="6" autocomplete="new-password" dir="ltr"></label>' +
            '<div class="form-actions span2"><button class="btn btn-primary" type="submit">حفظ كلمة السر</button></div>' +
          '</form>'
        : '<p class="sub">اللينك مش صالح. جرّب تطلب لينك جديد من صفحة الدخول.</p>'), 'lock');
      return html;
    }
    if (sess()) return html + signedInView();
    return html + card('تسجيل الدخول أو حساب جديد', authForms(), 'lock');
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
            if (p1.length < 6) throw new Error('كلمة السر لازم ٦ حروف على الأقل.');
            await window.API.signup(email, p1);
            await saveName(String(fd.get('name') || '').trim());
            st.msg = 'الحساب اتعمل، وإنت داخل دلوقتي.';
            repaint();
            refreshChrome();
            return;
          }
          await window.API.login(email, String(fd.get('password') || ''));
          st.msg = 'تم تسجيل الدخول.';
          repaint();
          refreshChrome();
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
        repaint();
        refreshChrome();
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
      ['avatarTop', 'avatarSide'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.style.cursor = 'pointer';
        el.setAttribute('title', 'الحساب');
        el.addEventListener('click', function () { location.hash = '#/account'; });
      });
      var chip = document.querySelector('.userchip');
      if (chip) { chip.style.cursor = 'pointer'; chip.addEventListener('click', function () { location.hash = '#/account'; }); }
    });
  }

  installEntryPoints();

  /* ربط الراوت بالصفحة: pages.js مش عارف route اسمه account، فبنلف دالة العرض بتاعته */
  (function hookPages() {
    var P = window.Pages;
    if (!P || P.__accountHook) return;
    var r0 = P.render, a0 = P.afterRender;
    P.render = function (route) {
      if (route === 'account') return window.AuthPage.render();
      return r0.apply(P, arguments);
    };
    P.afterRender = function (route) {
      if (route === 'account') { window.AuthPage.mount(); return; }
      return a0.apply(P, arguments);
    };
    P.__accountHook = true;
  })();
})();
