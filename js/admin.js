/* لوحة إدارة بنك الأسئلة — للمشرفين فقط (جدول admins في قاعدة البيانات) */
(function () {
  'use strict';
  var SB = { url: 'https://ivhgwqfjwsttslbocapz.supabase.co', key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz' };
  var CATS = [
    ['nutrition', 'التغذية'], ['exercise', 'التمرين'], ['weightloss', 'إنقاص الوزن'], ['muscle', 'بناء العضل'],
    ['sleep', 'النوم'], ['supplements', 'المكملات'], ['hydration', 'المياه والترطيب'], ['general', 'الصحة العامة'],
    ['injury', 'الإصابات والوقاية'], ['progress', 'القياسات والتقدم'], ['energy', 'الطاقة'], ['medical', 'متى تروح لدكتور']
  ];
  var st = { rows: [], q: '', filter: 'all', editing: null, msg: '', err: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function sess() { try { return JSON.parse(localStorage.getItem('phai.v1.session') || 'null'); } catch (e) { return null; } }
  function catName(k) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === k) return CATS[i][1]; return k; }

  function req(path, opts) {
    var s = sess();
    if (!s || !s.access_token) return Promise.reject(new Error('محتاج تسجل دخول الأول.'));
    var o = Object.assign({
      headers: {
        apikey: SB.key, Authorization: 'Bearer ' + s.access_token,
        'Content-Type': 'application/json', Prefer: 'return=representation'
      }
    }, opts || {});
    return fetch(SB.url + '/rest/v1/' + path, o).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t.slice(0, 240)); });
      return r.status === 204 ? null : r.json();
    });
  }

  function card(title, body, icon) {
    return '<article class="card"><div class="card-head"><span class="card-icon">' + window.UI.icon(icon || 'info') + '</span><h2>' + title + '</h2></div>' + body + '</article>';
  }

  function render() {
    var s = sess();
    if (!s) {
      return '<h1 class="page-title">إدارة الأسئلة</h1>' +
        card('محتاج تسجيل دخول', '<p class="sub">الإدارة شغالة على حسابك في الموقع. سجّل دخول من صفحة الإعدادات وبعدين ارجع هنا.</p>' +
          '<a class="btn btn-primary" href="#/settings">افتح الإعدادات</a>', 'user');
    }
    if (!st.isAdmin) {
      return '<h1 class="page-title">إدارة الأسئلة</h1>' +
        card('الحساب ده مش مشرف', '<p class="sub">انت مسجل دخول بـ <b>' + esc(s.email || '') + '</b>، لكن الحساب ده مش مضاف في قائمة المشرفين.<br>' +
          'لو انت صاحب الموقع، ضيف الحساب ده في جدول <code>admins</code> في قاعدة البيانات، وبعدين حدّث الصفحة.</p>', 'shield');
    }

    var rows = st.rows.filter(function (r) {
      var okf = st.filter === 'all' || (st.filter === 'pub' ? r.published : !r.published);
      var q = st.q.trim().toLowerCase();
      var okq = !q || (r.q_ar + ' ' + (r.q_en || '') + ' ' + (r.a_ar || '')).toLowerCase().indexOf(q) > -1;
      return okf && okq;
    });
    var pub = st.rows.filter(function (r) { return r.published; }).length;

    var html = '<h1 class="page-title">إدارة بنك الأسئلة</h1>' +
      '<p class="sub">إضافة وتعديل وحذف الأسئلة، وتحديد المصدر وتاريخ المراجعة والنشر. التعديلات بتحصل في قاعدة البيانات مباشرة.</p>' +
      '<div class="admin-stats">' +
        '<div class="admin-stat"><span>كل الأسئلة</span><b>' + st.rows.length + '</b></div>' +
        '<div class="admin-stat"><span>منشور</span><b>' + pub + '</b></div>' +
        '<div class="admin-stat"><span>مخفي</span><b>' + (st.rows.length - pub) + '</b></div>' +
      '</div>';

    if (st.msg) html += '<div class="notice info">' + window.UI.icon('check') + '<div>' + esc(st.msg) + '</div></div>';
    if (st.err) html += '<div class="notice">' + window.UI.icon('info') + '<div>' + esc(st.err) + '</div></div>';

    if (st.editing) {
      var e = st.editing;
      html += '<article class="card mt-16"><div class="card-head"><span class="card-icon">' + window.UI.icon('plus') + '</span><h2>' +
        (e.id ? 'تعديل سؤال' : 'سؤال جديد') + '</h2></div>' +
        '<form id="qaForm" class="form-grid">' +
          '<label class="fld"><span>التصنيف *</span><select name="cat" required>' +
            CATS.map(function (c) { return '<option value="' + c[0] + '"' + (e.cat === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="fld"><span>السؤال بالعربي *</span><input name="q_ar" required value="' + esc(e.q_ar || '') + '"></label>' +
          '<label class="fld"><span>السؤال بالإنجليزي (اختياري)</span><input name="q_en" value="' + esc(e.q_en || '') + '"></label>' +
          '<label class="fld fld-wide"><span>الإجابة *</span><textarea name="a_ar" rows="5" required>' + esc(e.a_ar || '') + '</textarea></label>' +
          '<label class="fld fld-wide"><span>ملاحظة توضيحية (اختياري)</span><input name="caveat" value="' + esc(e.caveat || '') + '" placeholder="مثال: قاعدة تدريبية شائعة، المصدر إرشادات عامة"></label>' +
          '<label class="fld"><span>اسم المصدر</span><input name="source_name" value="' + esc(e.source_name || '') + '" placeholder="NIH ODS – فيتامين د"></label>' +
          '<label class="fld"><span>رابط المصدر</span><input name="source_url" type="url" value="' + esc(e.source_url || '') + '" placeholder="https://…"></label>' +
          '<label class="fld"><span>تاريخ آخر مراجعة</span><input name="reviewed_on" type="date" value="' + esc(e.reviewed_on || '') + '"></label>' +
          '<label class="fld fld-check"><input type="checkbox" name="published"' + (e.published ? ' checked' : '') + '><span>منشور للزوار</span></label>' +
          '<div class="form-actions">' +
            '<button type="submit" class="btn btn-primary">حفظ</button>' +
            '<button type="button" class="btn btn-ghost" data-admin="cancel">إلغاء</button>' +
          '</div>' +
        '</form></article>';
    } else {
      html += '<div class="admin-bar mt-16">' +
        '<button type="button" class="btn btn-primary" data-admin="new">' + window.UI.icon('plus') + 'سؤال جديد</button>' +
        '<input id="adminSearch" type="search" placeholder="دوّر في الأسئلة…" value="' + esc(st.q) + '">' +
        '<div class="admin-filters">' +
          ['all', 'pub', 'hid'].map(function (f) {
            var t = f === 'all' ? 'الكل' : f === 'pub' ? 'منشور' : 'مخفي';
            return '<button type="button" class="admin-chip' + (st.filter === f ? ' on' : '') + '" data-filter="' + f + '">' + t + '</button>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    html += '<div class="admin-list">' + rows.map(function (r) {
      return '<div class="admin-row' + (r.published ? '' : ' is-hidden') + '">' +
        '<div class="admin-row-main"><b>' + esc(r.q_ar) + '</b>' +
          '<span class="admin-meta">' + esc(catName(r.cat)) + ' · ' + (r.source_name ? esc(r.source_name) : 'بدون مصدر') +
          ' · مراجعة ' + esc((r.reviewed_on || '').slice(0, 7) || '—') + '</span></div>' +
        '<div class="admin-row-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-edit="' + r.id + '">تعديل</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-toggle="' + r.id + '">' + (r.published ? 'إخفاء' : 'نشر') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm danger" data-del="' + r.id + '">حذف</button>' +
        '</div></div>';
    }).join('') + '</div>';
    if (!rows.length) html += '<div class="empty">' + window.UI.icon('info') + '<strong>مفيش أسئلة مطابقة</strong><span>جرّب كلمة تانية أو أضف سؤال جديد.</span></div>';
    return html;
  }

  function load() {
    st.err = '';
    /* مسار الصلاحية الوحيد: دالة admin_is_admin على السيرفر (مش قراءة جدول admins) */
    return req('rpc/admin_is_admin', { method: 'POST', body: '{}' }).then(function (ok) {
      st.isAdmin = ok === true;
      if (!st.isAdmin) return null;
      return req('qa_questions?select=*&order=sort_order.asc,created_at.asc&limit=1000').then(function (r) {
        st.rows = r || [];
      });
    }).catch(function (e) {
      st.isAdmin = st.isAdmin || false;
      st.err = 'مش قادر أجيب البيانات: ' + e.message;
    });
  }

  function paint() {
    var view = document.getElementById('view');
    if (view) view.innerHTML = render();
    bind();
  }

  function bind() {
    var view = document.getElementById('view');
    if (!view) return;
    var form = view.querySelector('#qaForm');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(form);
        var body = {
          cat: fd.get('cat'), q_ar: String(fd.get('q_ar') || '').trim(), q_en: String(fd.get('q_en') || '').trim(),
          a_ar: String(fd.get('a_ar') || '').trim(), source_name: String(fd.get('source_name') || '').trim(),
          source_url: String(fd.get('source_url') || '').trim(), reviewed_on: fd.get('reviewed_on') || null,
          published: fd.get('published') === 'on'
        };
        if (!body.q_ar || !body.a_ar) { st.err = 'السؤال والإجابة مطلوبين.'; paint(); return; }
        var id = st.editing.id;
        var p = id ? req('qa_questions?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(body) })
                   : req('qa_questions', { method: 'POST', body: JSON.stringify(body) });
        p.then(function () {
          st.msg = id ? 'تم تعديل السؤال.' : 'تم إضافة السؤال.';
          st.err = ''; st.editing = null;
          return load();
        }).then(paint).catch(function (e) { st.err = 'الحفظ فشل: ' + e.message; paint(); });
      });
    }
    view.querySelectorAll('[data-admin]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-admin');
        if (a === 'new') { st.editing = { cat: 'general', published: false }; st.msg = ''; st.err = ''; paint(); }
        if (a === 'cancel') { st.editing = null; paint(); }
      });
    });
    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-edit');
        st.editing = st.rows.filter(function (r) { return r.id === id; })[0];
        st.msg = ''; st.err = ''; paint();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    view.querySelectorAll('[data-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-toggle');
        var row = st.rows.filter(function (r) { return r.id === id; })[0];
        if (!row) return;
        req('qa_questions?id=eq.' + id, { method: 'PATCH', body: JSON.stringify({ published: !row.published }) })
          .then(function () { st.msg = row.published ? 'تم إخفاء السؤال.' : 'تم نشر السؤال.'; return load(); })
          .then(paint).catch(function (e) { st.err = e.message; paint(); });
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        if (!window.confirm('متأكد إنك عايز تحذف السؤال ده نهائي؟')) return;
        req('qa_questions?id=eq.' + id, { method: 'DELETE' })
          .then(function () { st.msg = 'تم حذف السؤال.'; return load(); })
          .then(paint).catch(function (e) { st.err = e.message; paint(); });
      });
    });
    var sr = view.querySelector('#adminSearch');
    if (sr) sr.addEventListener('input', function () {
      st.q = sr.value;
      var box = view.querySelector('.admin-list');
      var list = st.rows.filter(function (r) {
        var okf = st.filter === 'all' || (st.filter === 'pub' ? r.published : !r.published);
        var q = st.q.trim().toLowerCase();
        return okf && (!q || (r.q_ar + ' ' + (r.q_en || '') + ' ' + (r.a_ar || '')).toLowerCase().indexOf(q) > -1);
      });
      if (box) box.innerHTML = list.map(function (r) {
        return '<div class="admin-row' + (r.published ? '' : ' is-hidden') + '"><div class="admin-row-main"><b>' + esc(r.q_ar) + '</b>' +
          '<span class="admin-meta">' + esc(catName(r.cat)) + ' · ' + (r.source_name ? esc(r.source_name) : 'بدون مصدر') + '</span></div></div>';
      }).join('');
      bind();
    });
    view.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { st.filter = b.getAttribute('data-filter'); paint(); });
    });
  }

  /* الاسم اللي admin-panel.js بينادي عليه في تاب بنك الأسئلة */
  window.QaAdminPage = {
    render: function () { return render(); },
    mount: function () {
      load().then(function () { paint(); });
    }
  };
})();
