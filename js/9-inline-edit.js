/* تعديل المحتوى المباشر — صحتنا
   المدير بس هو اللي بيشوف أدوات التعديل. القراءة والكتابة كلها على جدول content_blocks
   بـRLS: أي حد يقدر يقرأ المحتوى المنشور، والكتابة للمدير بس من جهة الخادم.
   النسخ القديمة بتتخزن في content_revisions قبل كل حفظ، فتقدر ترجع لأي نسخة. */
(function () {
  'use strict';

  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS_SESSION = 'phai.v1.session';
  var SEL = '.page-title, .page-head .sub, #view .card > h2, #view .card > p';

  var st = {
    admin: false,
    editing: false,
    original: {},
    route: '',
    overrides: {},      /* route -> { block_key: value } */
    fetched: {},
    busy: false,
    msg: '',
    err: ''
  };

  function sess() {
    try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function icon(name) {
    return window.UI && window.UI.icon ? window.UI.icon(name) : '';
  }
  function routeNow() {
    var h = String(location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return h || 'dashboard';
  }

  async function token() {
    var s = sess();
    if (!s || !s.access_token) return null;
    if (!s.expires_at || Date.now() < s.expires_at - 30000) return s.access_token;
    if (!s.refresh_token) return null;
    try {
      var r = await fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SB.key },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!r.ok) return null;
      var j = await r.json();
      s.access_token = j.access_token;
      s.refresh_token = j.refresh_token || s.refresh_token;
      s.expires_at = Date.now() + (Number(j.expires_in || 3600) - 60) * 1000;
      localStorage.setItem(LS_SESSION, JSON.stringify(s));
      return s.access_token;
    } catch (e) { return null; }
  }

  async function rest(path, init) {
    var tok = await token();
    var headers = {
      apikey: SB.key,
      Authorization: 'Bearer ' + (tok || SB.key),
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    };
    if (init && init.headers) {
      for (var k in init.headers) headers[k] = init.headers[k];
    }
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: (init && init.method) || 'GET',
      headers: headers,
      body: init && init.body
    });
    var txt = await r.text();
    var data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
    return { ok: r.ok, status: r.status, data: data };
  }

  /* ---------- هل الحساب مدير؟ ---------- */
  async function checkAdmin() {
    var me = sess();
    if (!me) return false;
    var ck = 'phai-admin-' + (me.user_id || me.user && me.user.id || '');
    try {
      var c = sessionStorage.getItem(ck);
      if (c === '1') return true;
      if (c === '0') return false;
    } catch (e) {}
    try {
      /* مسار الصلاحية الوحيد: دالة admin_is_admin على السيرفر */
      var r = await rest('rpc/admin_is_admin', { method: 'POST', body: '{}' });
      var ok = r.ok && r.data === true;
      try { sessionStorage.setItem(ck, ok ? '1' : '0'); } catch (e2) {}
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- تحميل المحتوى المعدّل ---------- */
  /* استعلام واحد لكل الجلسة (كل الصفحات) وبيتخزن في sessionStorage،
     بدل استعلام على content_blocks مع كل تنقّل. */
  var CB_CACHE = 'phai-cb-v1', CB_TTL = 10 * 60 * 1000;
  var allBlocks = null;   /* { page: { block_key: value } } */

  function cbCacheGet() {
    try {
      var raw = sessionStorage.getItem(CB_CACHE);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !d.map || Date.now() - (d.t || 0) > CB_TTL) return null;
      return d.map;
    } catch (e) { return null; }
  }
  function cbCacheSet(map) {
    try { sessionStorage.setItem(CB_CACHE, JSON.stringify({ t: Date.now(), map: map })); } catch (e) {}
  }
  function cbCacheDrop() { try { sessionStorage.removeItem(CB_CACHE); } catch (e) {} }

  async function loadAllBlocks() {
    if (allBlocks) return allBlocks;
    var cached = cbCacheGet();
    if (cached) { allBlocks = cached; return allBlocks; }
    var r = await rest('content_blocks?select=page,block_key,value&published=is.true&limit=500');
    var map = {};
    if (r.ok && Array.isArray(r.data)) {
      r.data.forEach(function (row) {
        if (!row || !row.page) return;
        if (!map[row.page]) map[row.page] = {};
        map[row.page][row.block_key] = row.value;
      });
    }
    allBlocks = map;
    cbCacheSet(map);
    return map;
  }

  async function loadOverrides(route) {
    if (st.fetched[route]) return st.overrides[route] || {};
    var all = await loadAllBlocks();
    var map = (all && all[route]) || {};
    st.overrides[route] = map;
    st.fetched[route] = true;
    return map;
  }

  function nodes() {
    var view = document.getElementById('view');
    if (!view) return [];
    return Array.prototype.slice.call(view.querySelectorAll(SEL));
  }

  function applyOverrides(route, map) {
    if (!map) return;
    nodes().forEach(function (el, i) {
      var v = map['i' + i];
      if (typeof v === 'string' && v !== '' && el.textContent !== v) el.textContent = v;
    });
  }

  /* ---------- شريط الأدوات ---------- */
  function ensureStyle() {
    if (document.getElementById('ieStyle')) return;
    var s = document.createElement('style');
    s.id = 'ieStyle';
    s.textContent =
      '.ie-bar{position:fixed;inset-inline-start:50%;transform:translateX(-50%);bottom:18px;z-index:9999;' +
      'display:flex;gap:8px;align-items:center;background:var(--card);border:1px solid var(--border);' +
      'border-radius:14px;box-shadow:0 10px 30px rgba(11,37,69,.18);padding:8px 10px;max-width:calc(100vw - 24px);flex-wrap:wrap}' +
      '.ie-bar .ie-msg{font-size:12px;color:var(--muted)}' +
      '.ie-btn{border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:10px;' +
      'padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}' +
      '.ie-btn.primary{background:var(--navy-900);border-color:var(--navy-900);color:#fff}' +
      '.ie-btn[disabled]{opacity:.55;cursor:default}' +
      '[contenteditable="true"]{outline:2px dashed var(--sky-400);outline-offset:4px;border-radius:6px;cursor:text}' +
      '[contenteditable="true"]:focus{outline-style:solid}';
    document.head.appendChild(s);
  }

  function bar() {
    /* شريط التعديل العائم اتشال خلاص: التعديل بقى من لوحة التحكم بس (تاب محتوى الموقع) */
    var old = document.getElementById('ieBar');
    if (old) old.parentNode.removeChild(old);
    return;
    if (!st.admin) return;
    var b = document.createElement('div');
    b.id = 'ieBar';
    b.className = 'ie-bar';
    if (!st.editing) {
      b.innerHTML = '<button type="button" class="ie-btn" data-ie="on">' + icon('spark') + ' تعديل المحتوى</button>';
    } else {
      b.innerHTML =
        '<button type="button" class="ie-btn primary" data-ie="save"' + (st.busy ? ' disabled' : '') + '>' + icon('check') + ' حفظ ونشر</button>' +
        '<button type="button" class="ie-btn" data-ie="revert"' + (st.busy ? ' disabled' : '') + '>' + icon('arrow') + ' رجوع لآخر نسخة</button>' +
        '<button type="button" class="ie-btn" data-ie="off">إلغاء</button>' +
        '<span class="ie-msg">' + esc(st.msg || 'اضغط على أي عنوان أو نص وعدّله') + '</span>';
    }
    if (st.err) {
      var e = document.createElement('span');
      e.className = 'ie-msg';
      e.style.color = '#b42318';
      e.textContent = st.err;
      b.appendChild(e);
    }
    document.body.appendChild(b);
  }

  function setEditable(on) {
    nodes().forEach(function (el) {
      if (on) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
      } else {
        el.removeAttribute('contenteditable');
      }
    });
  }

  function snapshot() {
    return nodes().map(function (el) { return String(el.textContent || '').trim(); });
  }

  /* ---------- الحفظ ---------- */
  async function save() {
    if (st.busy) return;
    st.busy = true; st.msg = ''; st.err = '';
    bar();
    var route = routeNow();
    var values = snapshot();
    var map = st.overrides[route] || {};
    var changed = [];
    values.forEach(function (v, i) {
      if (v !== '' && v !== map['i' + i]) changed.push({ key: 'i' + i, value: v });
    });
    if (!changed.length) {
      st.busy = false; st.msg = 'مفيش تغيير'; setEditable(false); st.editing = false;
      bar(); return;
    }
    try {
      var me = sess();
      for (var c = 0; c < changed.length; c++) {
        var key = changed[c].key, val = changed[c].value;
        var found = await rest('content_blocks?select=id,value&page=eq.' + encodeURIComponent(route) + '&block_key=eq.' + encodeURIComponent(key));
        var row = (found.ok && Array.isArray(found.data) && found.data[0]) ? found.data[0] : null;
        var id = null;
        if (row) {
          id = row.id;
          /* نسخة قديمة قبل التعديل */
          await rest('content_revisions', {
            method: 'POST',
            body: JSON.stringify({ block_id: id, value: row.value, action: 'update', created_by: me && me.user_id })
          });
          await rest('content_blocks?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            body: JSON.stringify({ value: val, published: true, updated_by: me && me.user_id })
          });
        } else {
          var ins = await rest('content_blocks', {
            method: 'POST',
            body: JSON.stringify({
              page: route, block_key: key, kind: 'text', value: val,
              published: true, updated_by: me && me.user_id
            })
          });
          if (ins.ok && Array.isArray(ins.data) && ins.data[0]) {
            id = ins.data[0].id;
            /* بنحفظ النص الأصلي قبل التعديل عشان «رجوع لآخر نسخة» يرجّعه */
            await rest('content_revisions', {
              method: 'POST',
              body: JSON.stringify({ block_id: id, value: st.original[key] || '', action: 'create', created_by: me && me.user_id })
            });
          }
        }
        map[key] = val;
      }
      st.overrides[route] = map;
      if (allBlocks) { allBlocks[route] = map; cbCacheSet(allBlocks); } else { cbCacheDrop(); }
      st.msg = 'اتحفظ واتنشر ✓';
      st.editing = false;
      setEditable(false);
      bar();
    } catch (e) {
      st.err = 'الحفظ فشل. جرّب تاني.';
    }
    st.busy = false;
    bar();
  }

  /* ---------- رجوع لآخر نسخة ---------- */
  async function revert() {
    if (st.busy) return;
    st.busy = true; st.msg = ''; st.err = '';
    bar();
    var route = routeNow();
    try {
      var rows = await rest('content_blocks?select=id,block_key,value&page=eq.' + encodeURIComponent(route));
      var map = st.overrides[route] || {};
      var restored = 0;
      if (rows.ok && Array.isArray(rows.data)) {
        for (var i = 0; i < rows.data.length; i++) {
          var blk = rows.data[i];
          var rev = await rest('content_revisions?select=value&block_id=eq.' + encodeURIComponent(blk.id) + '&order=created_at.desc&limit=1');
          if (rev.ok && Array.isArray(rev.data) && rev.data[0] && typeof rev.data[0].value === 'string' && rev.data[0].value !== '') {
            var prev = rev.data[0].value;
            await rest('content_revisions', {
              method: 'POST',
              body: JSON.stringify({ block_id: blk.id, value: blk.value, action: 'restore' })
            });
            await rest('content_blocks?id=eq.' + encodeURIComponent(blk.id), {
              method: 'PATCH',
              body: JSON.stringify({ value: prev })
            });
            map[blk.block_key] = prev;
            restored++;
          }
        }
      }
      st.overrides[route] = map;
      st.fetched[route] = true;
      if (allBlocks) { allBlocks[route] = map; cbCacheSet(allBlocks); } else { cbCacheDrop(); }
      st.msg = restored ? 'رجعت ' + restored + ' نسخة' : 'مفيش نسخة أقدم';
      st.editing = false;
      applyOverrides(route, map);
      setEditable(false);
    } catch (e) {
      st.err = 'الرجوع فشل. جرّب تاني.';
    }
    st.busy = false;
    bar();
  }

  /* ---------- التشغيل ---------- */
  function wire() {
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-ie]') : null;
      if (!b) return;
      var act = b.getAttribute('data-ie');
      if (act === 'on') {
        st.editing = true; st.msg = ''; st.err = '';
        st.original = {};
        nodes().forEach(function (el, i) { st.original['i' + i] = String(el.textContent || '').trim(); });
        setEditable(true); bar();
      } else if (act === 'off') {
        st.editing = false; st.msg = ''; st.err = '';
        setEditable(false);
        applyOverrides(routeNow(), st.overrides[routeNow()] || {});
        bar();
      } else if (act === 'save') {
        save();
      } else if (act === 'revert') {
        revert();
      }
    });
  }

  async function refresh(route) {
    /* النصوص المعدّلة بتتطبّق على كل الزوار، مش المدير بس */
    var map = await loadOverrides(route);
    if (!st.editing) applyOverrides(route, map);
    bar();
  }

  function hookPages() {
    var P = window.Pages;
    if (!P || P.__ieHook) return;
    P.__ieHook = true;
    var a0 = P.afterRender;
    P.afterRender = function (route) {
      if (a0) a0.apply(this, arguments);
      var r = route || routeNow();
      st.route = r;
      loadOverrides(r).then(function (map) {
        if (!st.editing) applyOverrides(r, map);
        bar();
      });
    };
    var r0 = P.render;
    P.render = function (route) {
      if (st.editing) { st.editing = false; }
      var out = r0.apply(this, arguments);
      return out;
    };
  }

  async function boot() {
    ensureStyle();
    wire();
    /* بنربط الصفحات لكل الزوار عشان النصوص المعدّلة تظهر للجميع.
       مفيش أدوات تعديل في الواجهة خلاص: التعديل من لوحة التحكم بس. */
    hookPages();
    st.admin = await checkAdmin();
    refresh(routeNow());
    window.addEventListener('hashchange', function () { setTimeout(function () { refresh(routeNow()); }, 120); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 500); });
  } else {
    setTimeout(boot, 500);
  }

  window.InlineEdit = {
    enabled: function () { return st.admin; },
    isEditing: function () { return st.editing; }
  };
})();
