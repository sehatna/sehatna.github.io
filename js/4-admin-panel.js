/* لوحة تحكم المدير — صحتنا
   الصلاحيات كلها من جهة الخادم: RLS على الجداول + دالة admin على Edge Function.
   الواجهة دي بتخفي نفسها لو الحساب مش مدير، لكن الحماية الحقيقية في قاعدة البيانات. */
(function () {
  'use strict';

  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS_SESSION = 'phai.v1.session';

  var st = {
    ready: false,
    admin: false,
    tab: 'overview',
    busy: '',
    msg: '',
    err: '',
    stats: null,
    users: [],
    userQuery: '',
    comments: [],
    commentFilter: 'pending',
    reports: [],
    srReports: [],
    srFilter: 'new',
    settings: {}
  };

  /* ---------- helpers ---------- */
  var esc = window.PhaiCore.esc;
  function icon(name, cls) {
    return window.UI && window.UI.icon ? window.UI.icon(name, cls) : '';
  }
  function sess() {
    try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; }
  }
  function setSess(s) {
    try { localStorage.setItem(LS_SESSION, JSON.stringify(s)); } catch (e) {}
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function fmtNum(n) {
    if (n == null) return '—';
    try { return Number(n).toLocaleString('ar-EG'); } catch (e) { return String(n); }
  }

  async function ensureToken() {
    var s = sess();
    if (!s || !s.access_token) return null;
    if (!s.expires_at || Date.now() < s.expires_at) return s.access_token;
    if (!s.refresh_token) return null;
    try {
      var r = await fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: SB.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!r.ok) return null;
      var j = await r.json();
      var next = {
        access_token: j.access_token,
        refresh_token: j.refresh_token,
        user_id: (j.user && j.user.id) || s.user_id,
        email: (j.user && j.user.email) || s.email,
        expires_at: Date.now() + (Number(j.expires_in || 3600) - 60) * 1000
      };
      setSess(next);
      return next.access_token;
    } catch (e) { return null; }
  }

  async function rest(path, opts) {
    var tok = await ensureToken();
    if (!tok) throw new Error('محتاج تسجل الدخول الأول.');
    var o = opts || {};
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: o.method || 'GET',
      headers: Object.assign({
        apikey: SB.key,
        Authorization: 'Bearer ' + tok,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }, o.headers || {}),
      body: o.body === undefined ? undefined : JSON.stringify(o.body)
    });
    var txt = await r.text();
    if (!r.ok) {
      var msg = txt;
      try { var j = JSON.parse(txt); msg = j.message || j.hint || txt; } catch (e) {}
      throw new Error(String(msg).slice(0, 200));
    }
    if (!txt) return null;
    try { return JSON.parse(txt); } catch (e) { return null; }
  }

  async function checkAdmin() {
    if (!sess()) return false;
    /* الفحص الأساسي: دالة SQL على السيرفر بتقول آه/لأ */
    try {
      var ok = await rest('rpc/admin_is_admin', { method: 'POST', body: {} });
      if (ok === true) return true;
      if (ok === false) return false;
    } catch (e) { /* لو الدالة نفسها فشلت، مفيش أي مسار بديل: مش مدير */ }
    return false;
  }

  /* ---------- nav + title ---------- */
  /* رابط اللوحة في القائمة بيظهر للمدير بس، وبعد ما السيرفر يأكد إنه مدير */
  function addAdminNav() {
    if (!window.UI || !window.UI.NAV) return;
    var has = false;
    window.UI.NAV.forEach(function (g) {
      (g.items || []).forEach(function (i) { if (i.route === 'admin') has = true; });
    });
    if (has) return;
    window.UI.NAV.push({ group: 'الإدارة', items: [{ route: 'admin', label: 'لوحة التحكم', icon: 'shield' }] });
  }
  function removeAdminNav() {
    if (!window.UI || !window.UI.NAV) return;
    for (var i = window.UI.NAV.length - 1; i >= 0; i--) {
      var g = window.UI.NAV[i];
      g.items = (g.items || []).filter(function (x) { return x.route !== 'admin'; });
      if (!g.items.length) window.UI.NAV.splice(i, 1);
    }
  }
  function installNav() {
    if (!window.UI) return;
    window.UI.TITLES = window.UI.TITLES || {};
    window.UI.TITLES.admin = 'لوحة التحكم';
  }

  /* ---------- rendering ---------- */
  function pageHead(title, sub) {
    return '<div class="page-head"><h1 class="page-title">' + esc(title) + '</h1>' +
      (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div>';
  }
  function card(title, body, ic, hint) {
    return '<article class="card"><div class="card-head"><span class="card-icon">' + icon(ic || 'info') + '</span>' +
      '<h2>' + esc(title) + '</h2>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>' + body + '</article>';
  }
  function msgBox() {
    var h = '';
    if (st.msg) h += '<div class="notice info">' + icon('check') + '<div>' + esc(st.msg) + '</div></div>';
    if (st.err) h += '<div class="notice">' + icon('info') + '<div>' + esc(st.err) + '</div></div>';
    return h;
  }

  var TABS = [
    ['overview', 'نظرة عامة', 'grid'],
    ['users', 'المستخدمون', 'user'],
    ['comments', 'التعليقات', 'chat'],
    ['posts', 'المدونة', 'chat'],
    ['ads', 'الإعلانات', 'bolt'],
    ['content', 'محتوى الموقع', 'grid'],
    ['messages', 'الرسايل', 'chat'],
    ['reports', 'البلاغات', 'info'],
    ['settings', 'الإعدادات', 'settings'],
    ['qa', 'بنك الأسئلة', 'info']
  ];

  function tabsHtml() {
    return '<div class="chips" id="admTabs">' + TABS.map(function (t) {
      return '<button type="button" class="chip' + (st.tab === t[0] ? ' on' : '') + '" data-admtab="' + t[0] + '">' +
        esc(t[1]) + '</button>';
    }).join('') + '</div>';
  }

  function statBox(label, value, sub) {
    return '<div class="admin-stat"><span>' + esc(label) + '</span><b>' + esc(value) + '</b>' +
      (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
  }

  function overviewTab() {
    var s = st.stats;
    if (!s) return '<div class="card"><div class="empty">' + icon('info') + '<strong>بيتحمّل…</strong></div></div>';
    var html = '<div class="admin-stats">' +
      statBox('المستخدمون', fmtNum(s.users), 'جديد في ٧ أيام: ' + fmtNum(s.users_new_7d)) +
      statBox('نشِط في ٧ أيام', fmtNum(s.users_active_7d), 'دخلوا الموقع') +
      statBox('ملفات صحية', fmtNum(s.profiles), 'مستخدم كمّل ملفه') +
      statBox('مقالات منشورة', fmtNum(s.posts_published), 'مسودات: ' + fmtNum(s.posts_draft)) +
      statBox('تعليقات مستنية', fmtNum(s.comments_pending), 'محتاجة موافقة') +
      statBox('وحدات إعلانية شغالة', fmtNum(s.ads_enabled), 'أدسترا') +
      '</div>';
    html += '<div class="admin-stats" style="grid-template-columns:repeat(2,1fr)">' +
      statBox('أسئلة في البنك', fmtNum(s.qa_questions), 'بنك الأسئلة') +
      statBox('حالة الموقع', 'شغال', 'sehatna.github.io') +
      '</div>';
    html += card('اختصارات', '<div class="admin-bar">' +
      '<a class="btn btn-ghost" href="#/admin" data-admtab="users">إدارة المستخدمين</a>' +
      '<a class="btn btn-ghost" href="#/admin" data-admtab="comments">مراجعة التعليقات</a>' +
      '<a class="btn btn-ghost" href="#/admin" data-admtab="settings">إعدادات الموقع</a>' +
      '<a class="btn btn-ghost" href="https://sehatna.github.io/" target="_blank" rel="noopener">افتح الموقع</a>' +
      '</div>', 'spark');
    return html;
  }

  function usersTab() {
    var q = st.userQuery.trim().toLowerCase();
    var rows = st.users.filter(function (u) {
      return !q || (u.email || '').toLowerCase().indexOf(q) > -1 || (u.full_name || '').toLowerCase().indexOf(q) > -1;
    });
    var html = '<div class="admin-bar">' +
      '<input id="admUserSearch" type="search" placeholder="دوّر بالإيميل أو الاسم…" value="' + esc(st.userQuery) + '">' +
      '<span class="hint">' + fmtNum(rows.length) + ' من ' + fmtNum(st.users.length) + '</span>' +
      '</div>';
    if (!st.users.length) {
      return html + '<div class="empty">' + icon('user') + '<strong>مفيش مستخدمين مسجلين لسه</strong>' +
        '<span>أول ما حد يعمل حساب من صفحة الإعدادات هيظهر هنا.</span></div>';
    }
    html += '<div class="admin-list">' + rows.map(function (u) {
      return '<div class="admin-row"><div class="admin-row-main">' +
        '<b>' + esc(u.email || '(بدون إيميل)') + '</b>' +
        '<span class="admin-meta">' + esc(u.full_name || 'بدون اسم') + ' · انضم ' + esc(fmtDate(u.created_at)) +
        ' · آخر دخول ' + esc(u.last_sign_in_at ? fmtDate(u.last_sign_in_at) : 'ولا مرة') +
        (u.is_admin ? ' · <b style="color:var(--accent)">مدير</b>' : '') + '</span>' +
        '</div><div class="admin-row-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-usr-role="' + esc(u.id) + '" data-to="' + (u.is_admin ? '0' : '1') + '">' +
          (u.is_admin ? 'اسحب دور المدير' : 'خليه مدير') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm danger" data-usr-del="' + esc(u.id) + '">حذف</button>' +
        '</div></div>';
    }).join('') + '</div>';
    /* ترقيم الصفحات: من غير كده أي مستخدم بعد أول 50 مش بيظهر ولا بيتدار */
    var per = 50;
    var total = st.usersTotal || st.users.length;
    var pages = Math.max(1, Math.ceil(total / per));
    var page = st.userPage || 1;
    if (pages > 1) {
      html += '<div class="admin-bar" style="justify-content:space-between;margin-top:10px">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-users-page="prev"' + (page <= 1 ? ' disabled' : '') + '>السابق</button>' +
        '<span class="hint">صفحة ' + fmtNum(page) + ' من ' + fmtNum(pages) + ' · ' + fmtNum(total) + ' مستخدم</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-users-page="next"' + (page >= pages ? ' disabled' : '') + '>التالي</button>' +
        '</div>';
    }
    return html;
  }

  function commentsTab() {
    var f = st.commentFilter;
    var rows = st.comments.filter(function (c) { return f === 'all' || c.status === f; });
    var html = '<div class="admin-bar">' +
      ['pending', 'approved', 'spam', 'all'].map(function (k) {
        var label = k === 'pending' ? 'مستنية' : k === 'approved' ? 'منشورة' : k === 'spam' ? 'سبام' : 'الكل';
        return '<button type="button" class="admin-chip' + (f === k ? ' on' : '') + '" data-cmt-filter="' + k + '">' + label + '</button>';
      }).join('') + '</div>';
    if (!rows.length) {
      return html + '<div class="empty">' + icon('chat') + '<strong>مفيش تعليقات هنا</strong><span>التعليقات بتظهر بعد ما تتحول لصفحات المقالات.</span></div>';
    }
    html += '<div class="admin-list">' + rows.map(function (c) {
      var reps = reportsFor(c.id);
      return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(c.author_name || 'زائر') + '</b>' +
        '<span class="admin-meta">' + esc(fmtDate(c.created_at)) + ' · ' + esc(c.status) +
        (reps.length ? ' · <b style="color:#b4232a">' + fmtNum(reps.length) + ' بلاغ</b>' : '') + '</span>' +
        '<p style="margin:6px 0 0;font-size:13px">' + esc(c.body) + '</p></div>' +
        '<div class="admin-row-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-cmt-ok="' + esc(c.id) + '">موافقة</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-cmt-spam="' + esc(c.id) + '">سبام</button>' +
        (reps.length ? '<button type="button" class="btn btn-ghost btn-sm" data-rep-clear="' + esc(c.id) + '">تجاهل البلاغات</button>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm danger" data-cmt-del="' + esc(c.id) + '">حذف</button>' +
        '</div></div>';
    }).join('') + '</div>';
    return html;
  }

  function settingsTab() {
    var site = st.settings.site || {};
    var blog = st.settings.blog || {};
    var ads = st.settings.ads || {};
    return '<form id="admSettings" class="form-grid">' +
      '<label class="fld"><span>اسم الموقع</span><input name="site_name" value="' + esc(site.name || '') + '"></label>' +
      '<label class="fld"><span>إيميل التواصل</span><input name="site_email" type="email" value="' + esc(site.contact_email || '') + '"></label>' +
      '<label class="fld span2"><span>وصف الموقع (سطر واحد)</span><input name="site_tagline" value="' + esc(site.tagline || '') + '"></label>' +
      '<label class="fld"><span>عدد المقالات في صفحة المدونة</span><input name="blog_per_page" type="number" min="3" max="60" value="' + esc(blog.per_page || 12) + '"></label>' +
      '<label class="fld"><span>مسار المدونة</span><input name="blog_base" value="' + esc(blog.base || '/blog') + '" dir="ltr"></label>' +
      '<label class="fld fld-check span2"><input type="checkbox" name="ads_enabled"' + (ads.enabled ? ' checked' : '') + '><span>تشغيل مساحات الإعلانات في الموقع</span></label>' +
      '<div class="form-actions span2"><button type="submit" class="btn btn-primary">حفظ الإعدادات</button></div>' +
      '</form>';
  }

  /* أي حد مش مدير بيتعامل كأن الصفحة مش موجودة: تحويل هادي للرئيسية من غير أي رسالة */
  function isAdminNow() {
    try { return sessionStorage.getItem('phai.admin') === '1'; } catch (e) { return false; }
  }
  function body() {
    if (!st.admin) {
      if (!sess() || st.checked) {
        setTimeout(function () {
          if (location.hash.indexOf('admin') >= 0) location.replace('#/dashboard');
        }, 30);
      }
      return '<div class="empty">' + icon('info') + '<strong>بيتحمّل…</strong></div>';
    }
    var html = pageHead('لوحة التحكم', 'إدارة الموقع والمحتوى والمستخدمين');
    html += msgBox();
    html += tabsHtml() + '<div class="mt-16"></div>';
    if (st.tab === 'overview') html += overviewTab();
    else if (st.tab === 'users') html += usersTab();
    else if (st.tab === 'comments') html += commentsTab();
    else if (st.tab === 'messages') html += messagesTab();
    else if (st.tab === 'reports') html += reportsTab();
    else if (st.tab === 'settings') html += card('إعدادات الموقع', settingsTab(), 'settings');
    else if (st.tab === 'qa') html += '<div id="admQa"></div>';
    else if (window.AdminExtra && window.AdminExtra.tabs.indexOf(st.tab) >= 0) html += window.AdminExtra.html(st.tab);
    return html;
  }

  /* ---------- data ---------- */
  async function loadStats() {
    /* الأرقام بتيجي من دالة SQL آمنة على السيرفر (بتتحقق إن اللي بيطلب مدير) */
    try {
      st.stats = await rest('rpc/admin_stats', { method: 'POST', body: {} });
    } catch (e) {
      st.err = 'مش قادرين نجيب الأرقام دلوقتي. جرّب تحديث الصفحة.';
    }
  }
  async function loadUsers() {
    try {
      var per = 50;
      var rows = await rest('rpc/admin_users', { method: 'POST', body: { q: '', p_page: st.userPage || 1, p_per: per } });
      st.users = Array.isArray(rows) ? rows : [];
      st.usersTotal = (st.users[0] && st.users[0].total) || st.users.length;
      st.err = '';
    } catch (e) {
      st.err = 'قائمة المستخدمين مش راجعة من السيرفر دلوقتي (' + String(e.message || '').slice(0, 80) + ').';
    }
  }
  async function loadMessages() {
    try {
      st.messages = (await rest('contact_messages?select=id,name,contact,message,is_read,created_at&order=created_at.desc&limit=300')) || [];
    } catch (e) { st.err = e.message; }
  }

  function messagesTab() {
    var rows = st.messages || [];
    var unread = rows.filter(function (m) { return !m.is_read; }).length;
    var html = '<div class="admin-bar"><span class="hint">' + fmtNum(rows.length) + ' رسالة · ' + fmtNum(unread) + ' غير مقروءة</span>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-msg-all="1">علّم الكل مقروء</button></div>';
    if (!rows.length) {
      return html + '<div class="empty">' + icon('chat') + '<strong>مفيش رسايل لسه</strong><span>أي رسالة من صفحة «تواصل معنا» هتظهر هنا.</span></div>';
    }
    html += '<div class="admin-list">' + rows.map(function (m) {
      return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(m.name || 'بدون اسم') +
        (m.is_read ? '' : ' <span class="chip chip-warn">جديدة</span>') + '</b>' +
        '<span class="admin-meta">' + esc(fmtDate(m.created_at)) + ' · ' + esc(m.contact || '') + '</span>' +
        '<p style="margin:6px 0 0;font-size:13px;white-space:pre-wrap">' + esc(m.message) + '</p></div>' +
        '<div class="admin-row-actions">' +
        (m.is_read ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-msg-read="' + esc(m.id) + '">علّم مقروء</button>') +
        '<button type="button" class="btn btn-ghost btn-sm danger" data-msg-del="' + esc(m.id) + '">حذف</button>' +
        '</div></div>';
    }).join('') + '</div>';
    return html;
  }

  var SR_KIND = { bug: 'مشكلة تقنية', feature: 'حاجة ناقصة', improve: 'تحسين', content: 'محتوى', other: 'تانية' };
  var SR_STATUS = { 'new': 'جديد', seen: 'اتشاف', working: 'شغال عليه', done: 'خلص', rejected: 'مرفوض' };
  async function loadReports() {
    try {
      st.srReports = (await rest('site_reports?select=id,created_at,kind,page_path,message,contact,status,admin_note,resolved_at&order=created_at.desc&limit=300')) || [];
      st.err = '';
    } catch (e) { st.err = e.message; st.srReports = []; }
  }
  function reportsTab() {
    var all = st.srReports || [];
    var filt = st.srFilter || 'new';
    var rows = filt === 'all' ? all : all.filter(function (r) { return r.status === filt; });
    var open = all.filter(function (r) { return r.status === 'new' || r.status === 'working'; }).length;
    var html = '<div class="admin-bar"><span class="hint">' + fmtNum(all.length) + ' بلاغ · ' + fmtNum(open) + ' محتاج شغل</span></div>';
    html += '<div class="chips" style="margin-bottom:12px">' +
      [['new', 'جديد'], ['working', 'شغال عليه'], ['done', 'خلص'], ['rejected', 'مرفوض'], ['all', 'الكل']].map(function (f) {
        return '<button type="button" class="chip' + (filt === f[0] ? ' on' : '') + '" data-sr-filter="' + f[0] + '">' + esc(f[1]) + '</button>';
      }).join('') + '</div>';
    if (!rows.length) {
      return html + '<div class="empty">' + icon('info') + '<strong>مفيش بلاغات في الفلتر ده</strong><span>أي بلاغ من زر «عندك مشكلة أو اقتراح؟» في الموقع هيظهر هنا.</span></div>';
    }
    html += '<div class="admin-list">' + rows.map(function (r) {
      var stChip = r.status === 'new' ? ' <span class="chip chip-warn">جديد</span>' : '';
      return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(SR_KIND[r.kind] || r.kind) + stChip + '</b>' +
        '<span class="admin-meta">' + esc(fmtDate(r.created_at)) + ' · ' + esc(SR_STATUS[r.status] || r.status) + (r.contact ? ' · ' + esc(r.contact) : '') + '</span>' +
        '<p style="margin:6px 0 0;font-size:13px;white-space:pre-wrap">' + esc(r.message) + '</p>' +
        (r.page_path ? '<span class="admin-meta" style="word-break:break-all">' + esc(r.page_path) + '</span>' : '') +
        '</div><div class="admin-row-actions">' +
        (r.status === 'new' ? '<button type="button" class="btn btn-ghost btn-sm" data-sr-status="working" data-sr-id="' + esc(r.id) + '">شغال عليه</button>' : '') +
        (r.status !== 'done' ? '<button type="button" class="btn btn-ghost btn-sm" data-sr-status="done" data-sr-id="' + esc(r.id) + '">خلص</button>' : '') +
        (r.status !== 'rejected' ? '<button type="button" class="btn btn-ghost btn-sm" data-sr-status="rejected" data-sr-id="' + esc(r.id) + '">مرفوض</button>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm danger" data-sr-del="' + esc(r.id) + '">حذف</button>' +
        '</div></div>';
    }).join('') + '</div>';
    return html;
  }

  async function loadComments() {
    try {
      st.comments = (await rest('comments?select=id,post_id,author_name,body,status,created_at&order=created_at.desc&limit=200')) || [];
    } catch (e) { st.err = e.message; }
    try {
      st.reports = (await rest('comment_reports?select=id,comment_id,reason,created_at&handled=eq.false&order=created_at.desc&limit=500')) || [];
    } catch (e) { st.reports = []; }
  }
  function reportsFor(cid) {
    return (st.reports || []).filter(function (r) { return r.comment_id === cid; });
  }
  async function loadSettings() {
    try {
      var rows = (await rest('site_settings?select=key,value')) || [];
      var out = {};
      rows.forEach(function (r) { out[r.key] = r.value || {}; });
      st.settings = out;
    } catch (e) { st.err = e.message; }
  }

  async function loadTab() {
    st.err = ''; st.msg = '';
    if (st.tab === 'overview') await loadStats();
    else if (st.tab === 'users') await loadUsers();
    else if (st.tab === 'comments') await loadComments();
    else if (st.tab === 'messages') await loadMessages();
    else if (st.tab === 'reports') await loadReports();
    else if (st.tab === 'settings') await loadSettings();
    else if (window.AdminExtra && window.AdminExtra.tabs.indexOf(st.tab) >= 0) await window.AdminExtra.load(st.tab);
  }

  function paint() {
    var view = document.getElementById('view');
    if (!view) return;
    view.innerHTML = body();
    wire();
    if (st.tab === 'qa' && window.QaAdminPage && window.QaAdminPage.mount) window.QaAdminPage.mount();
    if (window.AdminExtra && window.AdminExtra.tabs.indexOf(st.tab) >= 0) window.AdminExtra.mount(st.tab);
  }

  function setBusy(b) { st.busy = b; }
  function toastMsg(t) {
    if (window.App && window.App.toast) window.App.toast(t);
  }

  /* ---------- wiring ---------- */
  function wire() {
    var view = document.getElementById('view');
    if (!view) return;

    view.querySelectorAll('[data-admtab]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        var t = b.getAttribute('data-admtab');
        if (!t || t === st.tab) return;
        st.tab = t; st.msg = ''; st.err = '';
        paint();
        loadTab().then(paint);
      });
    });

    var sr = view.querySelector('#admUserSearch');
    if (sr) sr.addEventListener('input', function () {
      st.userQuery = sr.value;
      var list = view.querySelector('.admin-list');
      var tmp = document.createElement('div');
      tmp.innerHTML = usersTab();
      var fresh = tmp.querySelector('.admin-list');
      if (list && fresh) list.replaceWith(fresh);
      else if (list && !fresh) { list.innerHTML = ''; }
    });

    view.querySelectorAll('[data-users-page]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var dir = b.getAttribute('data-users-page');
        var next = (st.userPage || 1) + (dir === 'next' ? 1 : -1);
        if (next < 1) return;
        st.userPage = next;
        await loadUsers();
        paint();
      });
    });

    view.querySelectorAll('[data-usr-role]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-usr-role');
        var makeAdmin = b.getAttribute('data-to') === '1';
        b.disabled = true;
        try {
          await rest('rpc/admin_set_role', { method: 'POST', body: { p_user: id, p_admin: makeAdmin } });
          st.msg = makeAdmin ? 'الحساب بقى مدير.' : 'اتسحب دور المدير من الحساب.';
          st.err = '';
          await loadUsers();
        } catch (e) { st.err = e.message; }
        paint();
      });
    });

    view.querySelectorAll('[data-usr-del]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-usr-del');
        if (!window.confirm('حذف الحساب نهائي؟ ده بيمسح حساب الدخول بتاعه.')) return;
        b.disabled = true;
        try {
          await rest('rpc/admin_delete_user', { method: 'POST', body: { p_user: id } });
          st.msg = 'الحساب اتحذف.';
          st.err = '';
          await loadUsers();
        } catch (e) { st.err = e.message; }
        paint();
      });
    });

    view.querySelectorAll('[data-cmt-filter]').forEach(function (b) {
      b.addEventListener('click', function () { st.commentFilter = b.getAttribute('data-cmt-filter'); paint(); });
    });

    view.querySelectorAll('[data-msg-read]').forEach(function (b) {
      b.addEventListener('click', async function () {
        b.disabled = true;
        try { await rest('contact_messages?id=eq.' + b.getAttribute('data-msg-read'), { method: 'PATCH', body: { is_read: true } }); st.msg = 'اتعلمت مقروءة.'; await loadMessages(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });

    view.querySelectorAll('[data-msg-del]').forEach(function (b) {
      b.addEventListener('click', async function () {
        if (!window.confirm('حذف الرسالة نهائي؟')) return;
        b.disabled = true;
        try { await rest('contact_messages?id=eq.' + b.getAttribute('data-msg-del'), { method: 'DELETE' }); st.msg = 'الرسالة اتحذفت.'; await loadMessages(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });

    view.querySelectorAll('[data-msg-all]').forEach(function (b) {
      b.addEventListener('click', async function () {
        b.disabled = true;
        try { await rest('contact_messages?is_read=eq.false', { method: 'PATCH', body: { is_read: true } }); st.msg = 'كل الرسايل اتعلمت مقروءة.'; await loadMessages(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });

    view.querySelectorAll('[data-cmt-ok]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-cmt-ok');
        b.disabled = true;
        try { await rest('comments?id=eq.' + id, { method: 'PATCH', body: { status: 'approved' } }); st.msg = 'التعليق اتنشر.'; await loadComments(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });
    view.querySelectorAll('[data-sr-filter]').forEach(function (b) {
      b.addEventListener('click', function () { st.srFilter = b.getAttribute('data-sr-filter'); paint(); });
    });
    view.querySelectorAll('[data-sr-status]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-sr-id');
        var next = b.getAttribute('data-sr-status');
        b.disabled = true;
        try {
          await rest('site_reports?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            body: { status: next, resolved_at: next === 'done' ? new Date().toISOString() : null }
          });
          st.msg = 'حالة البلاغ بقت: ' + (SR_STATUS[next] || next) + '.';
          st.err = '';
          await loadReports();
        } catch (e) { st.err = e.message; }
        paint();
      });
    });
    view.querySelectorAll('[data-sr-del]').forEach(function (b) {
      b.addEventListener('click', async function () {
        if (!window.confirm('حذف البلاغ نهائي؟')) return;
        b.disabled = true;
        try {
          await rest('site_reports?id=eq.' + encodeURIComponent(b.getAttribute('data-sr-del')), { method: 'DELETE' });
          st.msg = 'البلاغ اتحذف.';
          st.err = '';
          await loadReports();
        } catch (e) { st.err = e.message; }
        paint();
      });
    });
    view.querySelectorAll('[data-rep-clear]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var cid = b.getAttribute('data-rep-clear');
        b.disabled = true;
        try {
          await rest('comment_reports?comment_id=eq.' + encodeURIComponent(cid) + '&handled=eq.false', { method: 'PATCH', body: { handled: true } });
          st.msg = 'البلاغات اتجاهلت.';
          await loadComments();
        } catch (e) { st.err = e.message; }
        paint();
      });
    });
    view.querySelectorAll('[data-cmt-spam]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-cmt-spam');
        b.disabled = true;
        try { await rest('comments?id=eq.' + id, { method: 'PATCH', body: { status: 'spam' } }); st.msg = 'اتحط في السبام.'; await loadComments(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });
    view.querySelectorAll('[data-cmt-del]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-cmt-del');
        if (!window.confirm('حذف التعليق نهائي؟')) return;
        b.disabled = true;
        try { await rest('comments?id=eq.' + id, { method: 'DELETE' }); st.msg = 'التعليق اتحذف.'; await loadComments(); }
        catch (e) { st.err = e.message; }
        paint();
      });
    });

    var form = view.querySelector('#admSettings');
    if (form) {
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var fd = new FormData(form);
        var site = {
          name: String(fd.get('site_name') || '').trim(),
          contact_email: String(fd.get('site_email') || '').trim(),
          tagline: String(fd.get('site_tagline') || '').trim()
        };
        var blog = {
          per_page: Math.max(3, Math.min(60, Number(fd.get('blog_per_page')) || 12)),
          base: String(fd.get('blog_base') || '/blog').trim() || '/blog'
        };
        /* دمج مع القيمة المتخزنة بدل استبدالها، عشان أي إعداد تاني في نفس المفتاح ما يتمسحش */
        var prevAds = (st.settings && st.settings.ads) || {};
        var ads = Object.assign({}, prevAds, {
          enabled: fd.get('ads_enabled') === 'on',
          provider: prevAds.provider || 'adsterra'
        });
        var btn = form.querySelector('button[type=submit]');
        if (btn) btn.disabled = true;
        try {
          await rest('site_settings?on_conflict=key', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: [{ key: 'site', value: site }, { key: 'blog', value: blog }, { key: 'ads', value: ads }]
          });
          st.msg = 'الإعدادات اتحفظت.';
          st.err = '';
          await loadSettings();
        } catch (e) { st.err = e.message; }
        paint();
      });
    }
  }

  /* ---------- public ---------- */
  window.AdminPanel = {
    render: function () { return body(); },
    mount: async function () {
      st.err = ''; st.msg = '';
      var view = document.getElementById('view');
      if (view) view.innerHTML = body();
      st.admin = await checkAdmin();
      st.checked = true;
      if (st.admin) {
        document.documentElement.setAttribute('data-admin', '1');
      } else {
        document.documentElement.removeAttribute('data-admin');
      }
      if (!st.admin) {
        try { sessionStorage.setItem('phai.admin', '0'); } catch (e) {}
        location.replace('#/dashboard');
        return;
      }
      paint();
      await loadTab().then(paint);
    }
  };

  /* المدخل القديم (بنك الأسئلة) بيفضل شغال: الصفحة الجديدة بتستدعيه في تاب لوحده */
  window.AdminPage = {
    render: function () { return body(); },
    mount: function () { window.AdminPanel.mount(); }
  };

  installNav();

  /* إظهار رابط اللوحة في القائمة للمدير بس، من غير ما نلمس app.js */
  function __bootAdminPanel() {
    setTimeout(async function () {
      if (!sess()) return;
      var cached = null;
      try { cached = sessionStorage.getItem('phai.admin'); } catch (e) {}
      var isAdmin = cached === '1' ? true : await checkAdmin();
      try { sessionStorage.setItem('phai.admin', isAdmin ? '1' : '0'); } catch (e) {}
      if (isAdmin) {
        document.documentElement.setAttribute('data-admin', '1');
        addAdminNav();
        if (window.App && window.App.rerender) window.App.rerender();
      } else {
        removeAdminNav();
        if (window.App && window.App.rerender) window.App.rerender();
      }
    }, 400);
  }
  /* نفس السلوك بالظبط، بس بيشتغل كمان لو الملف اتحمّل بعد DOMContentLoaded
     (لما نأجل تحميل سكربتات الأدمن لغير المدير). */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', __bootAdminPanel);
  else __bootAdminPanel();
})();
