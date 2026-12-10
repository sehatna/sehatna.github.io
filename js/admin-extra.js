/* لوحة التحكم — تابات إضافية: المدونة، الإعلانات، محتوى الموقع.
   كل الكتابة بتمر على RLS: المدير بس (is_admin) اللي يقدر يكتب. */
(function () {
  'use strict';
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS = 'phai.v1.session';
  var TABS = ['posts', 'ads', 'content'];

  var st = {
    posts: [], q: '', status: 'all', editing: null, busy: false, msg: '', err: '',
    ads: [], adEditing: null, blocks: [], blockPage: '', blockEditing: null,
    preview: null, revisions: null
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function sess() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function icon(n) { return (window.UI && window.UI.icon) ? window.UI.icon(n) : ''; }
  function fmtDate(s) { return s ? String(s).slice(0, 16).replace('T', ' ') : ''; }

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
      localStorage.setItem(LS, JSON.stringify(s));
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
    if (init && init.headers) for (var k in init.headers) headers[k] = init.headers[k];
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: (init && init.method) || 'GET', headers: headers, body: init && init.body
    });
    var txt = await r.text();
    var data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
    if (!r.ok) {
      var m = (data && (data.message || data.error)) || ('HTTP ' + r.status);
      throw new Error(String(m).slice(0, 160));
    }
    return data;
  }

  /* ماركداون مبسط (نفس اللي بيستخدمه العرض العام) */
  function inlineMd(s) {
    return s
      .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, function (m, alt, src) { return '<img src="' + src + '" alt="' + alt + '" loading="lazy">'; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  function md(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [], i = 0, list = null, inCode = false, code = [];
    function closeList() { if (list) { out.push('</' + list + '>'); list = null; } }
    while (i < lines.length) {
      var line = lines[i];
      if (/^```/.test(line)) {
        if (inCode) { out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); code = []; inCode = false; }
        else { closeList(); inCode = true; }
        i++; continue;
      }
      if (inCode) { code.push(line); i++; continue; }
      var t = line.trim();
      if (!t) { closeList(); i++; continue; }
      if (/^---+$/.test(t)) { closeList(); out.push('<hr>'); i++; continue; }
      var h = t.match(/^(#{1,4})\s+(.*)$/);
      if (h) { closeList(); var lv = h[1].length + 1; out.push('<h' + lv + '>' + inlineMd(esc(h[2])) + '</h' + lv + '>'); i++; continue; }
      if (/^>\s?/.test(t)) {
        closeList();
        var buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        out.push('<blockquote>' + inlineMd(esc(buf.join(' '))) + '</blockquote>');
        continue;
      }
      var ul = t.match(/^[-*]\s+(.*)$/), ol = t.match(/^\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        var want = ul ? 'ul' : 'ol';
        if (list !== want) { closeList(); out.push('<' + want + '>'); list = want; }
        out.push('<li>' + inlineMd(esc((ul || ol)[1])) + '</li>');
        i++; continue;
      }
      closeList();
      var para = [t]; i++;
      while (i < lines.length) {
        var n = lines[i].trim();
        if (!n || /^(#{1,4}\s|[-*]\s|\d+[.)]\s|>|```|---+$)/.test(n)) break;
        para.push(n); i++;
      }
      out.push('<p>' + inlineMd(esc(para.join(' '))) + '</p>');
    }
    if (inCode) out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
    closeList();
    return out.join('\n');
  }

  function slugify(s) {
    return String(s || '').trim().toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || ('post-' + Date.now().toString(36));
  }

  function msgBox() {
    var h = '';
    if (st.msg) h += '<div class="notice info">' + icon('check') + '<div>' + esc(st.msg) + '</div></div>';
    if (st.err) h += '<div class="notice">' + icon('info') + '<div>' + esc(st.err) + '</div></div>';
    return h;
  }

  /* ================= المدونة ================= */
  var CATS = ['التغذية', 'التمرين', 'إنقاص الوزن', 'بناء العضل', 'النوم', 'المكملات', 'الصحة العامة', 'العادات'];

  function postsList() {
    var rows = st.posts.filter(function (p) {
      if (st.status !== 'all' && p.status !== st.status) return false;
      var q = st.q.trim().toLowerCase();
      if (!q) return true;
      return (p.title || '').toLowerCase().indexOf(q) >= 0 || (p.slug || '').toLowerCase().indexOf(q) >= 0 ||
        (p.category || '').toLowerCase().indexOf(q) >= 0;
    });
    var h = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('chat') + '</span>' +
      '<h2>المدونة</h2><span class="hint">' + st.posts.length + ' مقال</span></div>';
    h += '<div class="admin-bar">' +
      '<button type="button" class="btn" data-x="post-new">' + icon('spark') + ' مقال جديد</button>' +
      '<input type="search" id="xPostSearch" class="inp" style="max-width:240px" placeholder="ابحث بالعنوان أو الرابط" value="' + esc(st.q) + '">' +
      '<select id="xPostStatus" class="inp" style="max-width:170px">' +
      ['all|الكل', 'published|منشور', 'draft|مسودة', 'archived|مؤرشف'].map(function (o) {
        var p = o.split('|');
        return '<option value="' + p[0] + '"' + (st.status === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
      }).join('') + '</select>' +
      '<a class="btn btn-ghost" href="/blog/" target="_blank" rel="noopener">افتح المدونة</a>' +
      '</div>';
    if (!rows.length) {
      h += '<div class="empty">' + icon('info') + '<strong>مفيش مقالات هنا</strong><span>ابدأ بمقال جديد من الزرار اللي فوق.</span></div>';
    } else {
      h += '<div class="admin-list">' + rows.map(function (p) {
        var badge = p.status === 'published' ? 'منشور' : (p.status === 'draft' ? 'مسودة' : 'مؤرشف');
        return '<div class="admin-row">' +
          '<div class="admin-row-main"><b>' + esc(p.title) + '</b>' +
          '<span class="sub">' + esc(p.category || 'عام') + ' · ' + badge + ' · ' +
          (p.published_at ? fmtDate(p.published_at) : 'لسه مش منشور') + ' · مشاهدات: ' + (p.views || 0) + '</span></div>' +
          '<div class="admin-row-acts">' +
          '<button type="button" class="btn btn-ghost" data-x="post-edit" data-id="' + esc(p.id) + '">تعديل</button>' +
          (p.status === 'published'
            ? '<a class="btn btn-ghost" href="/blog/?p=' + encodeURIComponent(p.slug) + '" target="_blank" rel="noopener">عرض</a>' +
              '<button type="button" class="btn btn-ghost" data-x="post-unpublish" data-id="' + esc(p.id) + '">إلغاء النشر</button>'
            : '<button type="button" class="btn btn-ghost" data-x="post-publish" data-id="' + esc(p.id) + '">نشر</button>') +
          '<button type="button" class="btn btn-ghost" data-x="post-delete" data-id="' + esc(p.id) + '">حذف</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    h += '</article>';
    return h;
  }

  function postEditor() {
    var p = st.editing || {};
    var isNew = !p.id;
    var h = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('spark') + '</span>' +
      '<h2>' + (isNew ? 'مقال جديد' : 'تعديل: ' + esc(p.title || '')) + '</h2></div>';
    h += '<form id="xPostForm" class="admin-form">';
    h += '<label class="fld"><span>العنوان</span><input name="title" required maxlength="160" value="' + esc(p.title || '') + '"></label>';
    h += '<label class="fld"><span>الرابط (slug) — بالإنجليزي، بيتعمل تلقائي</span>' +
      '<input name="slug" dir="ltr" maxlength="90" value="' + esc(p.slug || '') + '" placeholder="healthy-breakfast"></label>';
    h += '<div class="grid-2">' +
      '<label class="fld"><span>التصنيف</span><input name="category" list="xCatList" maxlength="60" value="' + esc(p.category || '') + '">' +
      '<datalist id="xCatList">' + CATS.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>' +
      '<label class="fld"><span>الوسوم (بينها فاصلة)</span><input name="tags" value="' + esc((p.tags || []).join(', ')) + '"></label>' +
      '</div>';
    h += '<label class="fld"><span>وصف قصير (بيظهر في القائمة وكوصف للسيو)</span><textarea name="excerpt" rows="2" maxlength="300">' + esc(p.excerpt || '') + '</textarea></label>';
    h += '<div class="grid-2">' +
      '<label class="fld"><span>رابط صورة الغلاف</span><input name="cover_url" dir="ltr" value="' + esc(p.cover_url || '') + '" placeholder="https://…"></label>' +
      '<label class="fld"><span>وصف الصورة (alt)</span><input name="cover_alt" maxlength="140" value="' + esc(p.cover_alt || '') + '"></label>' +
      '</div>';
    h += '<label class="fld"><span>المحتوى (ماركداون: ## عنوان، **عريض**، - قائمة، ![وصف](رابط صورة))</span>' +
      '<textarea name="body_md" id="xPostBody" rows="14" dir="auto">' + esc(p.body_md || '') + '</textarea></label>';
    h += '<div class="admin-bar">' +
      '<button type="button" class="btn btn-ghost" data-x="post-img">إدراج صورة بالرابط</button>' +
      '<button type="button" class="btn btn-ghost" data-x="post-preview">معاينة</button>' +
      '<span class="sub" id="xPostCount"></span></div>';
    h += '<div class="grid-2">' +
      '<label class="fld"><span>عنوان السيو (اختياري)</span><input name="seo_title" maxlength="70" value="' + esc(p.seo_title || '') + '"></label>' +
      '<label class="fld"><span>وصف السيو (اختياري)</span><input name="seo_description" maxlength="170" value="' + esc(p.seo_description || '') + '"></label>' +
      '</div>';
    h += '<div class="grid-2">' +
      '<label class="fld"><span>اسم الكاتب</span><input name="author_name" maxlength="60" value="' + esc(p.author_name || 'فريق صحتنا') + '"></label>' +
      '<label class="fld"><span>تاريخ النشر</span><input name="published_at" type="datetime-local" value="' +
      (p.published_at ? String(p.published_at).slice(0, 16) : '') + '"></label>' +
      '</div>';
    h += '<div class="admin-bar">' +
      '<button type="submit" class="btn" data-mode="draft">حفظ كمسودة</button>' +
      '<button type="submit" class="btn" data-mode="publish">نشر</button>' +
      '<button type="button" class="btn btn-ghost" data-x="post-cancel">إلغاء</button>' +
      (!isNew ? '<button type="button" class="btn btn-ghost" data-x="post-revisions" data-id="' + esc(p.id) + '">النسخ السابقة</button>' : '') +
      (!isNew ? '<button type="button" class="btn btn-ghost" data-x="post-delete" data-id="' + esc(p.id) + '">حذف المقال</button>' : '') +
      '</div>';
    h += '</form>';
    if (st.preview) {
      h += '<div class="notice info" style="margin-top:12px"><div><b>معاينة:</b></div></div>' +
        '<div class="bl-body" style="border:1px solid var(--border);border-radius:12px;padding:14px">' + st.preview + '</div>';
    }
    if (st.revisions && st.revisions.length) {
      h += '<div class="admin-list" style="margin-top:12px">' + st.revisions.map(function (r) {
        return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(r.action || 'حفظ') + '</b>' +
          '<span class="sub">' + fmtDate(r.created_at) + '</span></div>' +
          '<div class="admin-row-acts"><button type="button" class="btn btn-ghost" data-x="post-restore" data-id="' + esc(r.id) + '">استرجاع النسخة دي</button></div></div>';
      }).join('') + '</div>';
    }
    h += '</article>';
    return h;
  }

  /* ================= الإعلانات ================= */
  var PLACEMENTS = [
    ['ad-articles', 'صفحة المقالات'],
    ['ad-recipes', 'صفحة الوصفات'],
    ['ad-blog-list', 'قائمة المدونة'],
    ['ad-article', 'داخل صفحة المقال'],
    ['ad-dashboard', 'لوحة التحكم (الرئيسية)']
  ];
  var TYPES = [
    ['banner', 'بانر (Banner)'],
    ['native', 'إعلان أصلي (Native)'],
    ['social-bar', 'شريط اجتماعي (Social Bar)'],
    ['popunder', 'Popunder'],
    ['interstitial', 'Interstitial'],
    ['direct-link', 'Direct Link']
  ];

  function adsTab() {
    var h = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('bolt') + '</span>' +
      '<h2>إعلانات أدسترا</h2><span class="hint">' + st.ads.length + ' وحدة</span></div>';
    h += '<p class="sub">الصق كود أدسترا الحقيقي في المكان اللي تحبه، وشغّله أو اطفيه وقت ما تحب. ' +
      'مفيش أي كود إعلانات جوه الموقع افتراضيًا، ولو مفيش وحدة مفعّلة المكان بيفضل فاضي.</p>';
    h += '<div class="admin-bar"><button type="button" class="btn" data-x="ad-new">' + icon('spark') + ' وحدة إعلانية جديدة</button>' +
      '<a class="btn btn-ghost" href="/blog/" target="_blank" rel="noopener">معاينة مكان الإعلان</a></div>';

    if (st.adEditing) {
      var a = st.adEditing;
      h += '<form id="xAdForm" class="admin-form" style="border:1px solid var(--border);border-radius:12px;padding:12px;margin:10px 0">' +
        '<div class="grid-2">' +
        '<label class="fld"><span>اسم الوحدة</span><input name="name" required maxlength="80" value="' + esc(a.name || '') + '" placeholder="مثال: بانر أعلى المقال"></label>' +
        '<label class="fld"><span>نوع الوحدة</span><select name="unit_type">' + TYPES.map(function (t) {
          return '<option value="' + t[0] + '"' + (a.unit_type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
        }).join('') + '</select></label></div>' +
        '<div class="grid-2">' +
        '<label class="fld"><span>مكان العرض</span><select name="placement">' + PLACEMENTS.map(function (p) {
          return '<option value="' + p[0] + '"' + (a.placement === p[0] ? ' selected' : '') + '>' + p[1] + ' (' + p[0] + ')</option>';
        }).join('') + '</select></label>' +
        '<label class="fld"><span>الترتيب</span><input name="sort_order" type="number" min="0" max="999" value="' + (a.sort_order || 0) + '"></label>' +
        '</div>' +
        '<label class="fld"><span>كود الإعلان (من أدسترا زي ما هو)</span>' +
        '<textarea name="code" rows="6" dir="ltr" placeholder="&lt;script&gt;…&lt;/script&gt;">' + esc(a.code || '') + '</textarea></label>' +
        '<label class="switch"><input type="checkbox" name="enabled"' + (a.enabled ? ' checked' : '') + '> مفعّلة</label>' +
        '<div class="admin-bar">' +
        '<button type="submit" class="btn">حفظ الوحدة</button>' +
        '<button type="button" class="btn btn-ghost" data-x="ad-cancel">إلغاء</button>' +
        (a.id ? '<button type="button" class="btn btn-ghost" data-x="ad-delete" data-id="' + esc(a.id) + '">حذف</button>' : '') +
        '</div></form>';
    }

    if (!st.ads.length) {
      h += '<div class="empty">' + icon('info') + '<strong>مفيش وحدات إعلانية لسه</strong><span>لما يوصلك كود أدسترا، اضغط «وحدة إعلانية جديدة» والصقه.</span></div>';
    } else {
      h += '<div class="admin-list">' + st.ads.map(function (a) {
        return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(a.name) + '</b>' +
          '<span class="sub">' + esc(a.placement) + ' · ' + esc(a.unit_type) + ' · ' +
          (a.enabled ? 'شغالة' : 'مطفية') + ' · كود: ' + (a.code ? (a.code.length + ' حرف') : 'فاضي') + '</span></div>' +
          '<div class="admin-row-acts">' +
          '<button type="button" class="btn btn-ghost" data-x="ad-edit" data-id="' + esc(a.id) + '">تعديل</button>' +
          '<button type="button" class="btn btn-ghost" data-x="ad-toggle" data-id="' + esc(a.id) + '">' + (a.enabled ? 'إطفاء' : 'تشغيل') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-x="ad-delete" data-id="' + esc(a.id) + '">حذف</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    h += '<div class="notice info" style="margin-top:10px">' + icon('info') +
      '<div>أماكن العرض: ' + PLACEMENTS.map(function (p) { return '<b>' + p[1] + '</b>'; }).join(' · ') + '</div></div>';
    h += '</article>';
    return h;
  }

  /* ================= محتوى الموقع ================= */
  function contentTab() {
    var pages = {};
    st.blocks.forEach(function (b) { (pages[b.page] = pages[b.page] || []).push(b); });
    var h = '<article class="card"><div class="card-head"><span class="card-icon">' + icon('grid') + '</span>' +
      '<h2>محتوى الموقع</h2><span class="hint">' + st.blocks.length + ' نص معدّل</span></div>';
    h += '<p class="sub">كل نصوص الموقع بتتعدّل من هنا بس. اضغط «نص جديد»، حدّد الصفحة، وحط مفتاح النص: أول نص في الصفحة مفتاحه i0، اللي بعده i1، وهكذا بالترتيب. النص بيتحفظ في الداتابيز وبيظهر لكل الزوار بعد الريفريش.</p>';
    h += '<div class="admin-bar"><button type="button" class="btn" data-x="blk-new">' + icon('spark') + ' نص جديد</button>' +
      '<a class="btn btn-ghost" href="/" target="_blank" rel="noopener">اعرض الموقع</a></div>';

    if (st.blockEditing) {
      var b = st.blockEditing;
      h += '<form id="xBlkForm" class="admin-form" style="border:1px solid var(--border);border-radius:12px;padding:12px;margin:10px 0">' +
        '<div class="grid-2">' +
        '<label class="fld"><span>الصفحة (اسم المسار)</span><input name="page" required dir="ltr" value="' + esc(b.page || 'dashboard') + '" placeholder="dashboard"></label>' +
        '<label class="fld"><span>مفتاح النص</span><input name="block_key" required dir="ltr" value="' + esc(b.block_key || '') + '" placeholder="i0"></label>' +
        '</div>' +
        '<label class="fld"><span>النص</span><textarea name="value" rows="3">' + esc(b.value || '') + '</textarea></label>' +
        '<label class="switch"><input type="checkbox" name="published"' + (b.published !== false ? ' checked' : '') + '> منشور</label>' +
        '<div class="admin-bar"><button type="submit" class="btn">حفظ</button>' +
        '<button type="button" class="btn btn-ghost" data-x="blk-cancel">إلغاء</button>' +
        (b.id ? '<button type="button" class="btn btn-ghost" data-x="blk-delete" data-id="' + esc(b.id) + '">حذف</button>' : '') +
        '</div></form>';
    }

    if (!st.blocks.length) {
      h += '<div class="empty">' + icon('info') + '<strong>مفيش نصوص معدّلة</strong><span>اضغط «نص جديد» وحدّد الصفحة ومفتاح النص والنص الجديد.</span></div>';
    } else {
      Object.keys(pages).sort().forEach(function (pg) {
        h += '<h3 style="font-size:14px;margin:14px 0 6px">' + esc(pg) + '</h3><div class="admin-list">';
        h += pages[pg].map(function (b) {
          return '<div class="admin-row"><div class="admin-row-main"><b>' + esc(b.block_key) + '</b>' +
            '<span class="sub">' + esc((b.value || '').slice(0, 90)) + (b.published ? '' : ' · مش منشور') + '</span></div>' +
            '<div class="admin-row-acts">' +
            '<button type="button" class="btn btn-ghost" data-x="blk-edit" data-id="' + esc(b.id) + '">تعديل</button>' +
            '<button type="button" class="btn btn-ghost" data-x="blk-toggle" data-id="' + esc(b.id) + '">' + (b.published ? 'إخفاء' : 'نشر') + '</button>' +
            '<button type="button" class="btn btn-ghost" data-x="blk-revert" data-id="' + esc(b.id) + '">رجوع لنسخة قديمة</button>' +
            '</div></div>';
        }).join('');
        h += '</div>';
      });
    }
    h += '</article>';
    return h;
  }

  /* ================= الواجهة ================= */
  function html(tab) {
    var body = '';
    if (tab === 'posts') body = st.editing ? postEditor() : postsList();
    else if (tab === 'ads') body = adsTab();
    else if (tab === 'content') body = contentTab();
    return msgBox() + body;
  }

  /* ================= تحميل البيانات ================= */
  async function load(tab) {
    st.err = ''; st.msg = '';
    try {
      if (tab === 'posts') {
        st.posts = (await rest('posts?select=id,slug,title,category,tags,status,published_at,updated_at,views,excerpt,cover_url,cover_alt,body_md,body_html,seo_title,seo_description,author_name&order=updated_at.desc&limit=200')) || [];
      } else if (tab === 'ads') {
        st.ads = (await rest('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&order=sort_order.asc')) || [];
      } else if (tab === 'content') {
        st.blocks = (await rest('content_blocks?select=id,page,block_key,kind,value,published,updated_at&order=page.asc,block_key.asc&limit=300')) || [];
      }
    } catch (e) { st.err = e.message; }
  }

  /* ================= الأحداث ================= */
  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return null;
  }

  async function savePost(form, mode) {
    var fd = new FormData(form);
    var title = String(fd.get('title') || '').trim();
    if (!title) { st.err = 'العنوان مطلوب.'; repaint('posts'); return; }
    var slug = String(fd.get('slug') || '').trim() || slugify(title);
    slug = slugify(slug);
    var body = String(fd.get('body_md') || '');
    var p = st.editing || {};
    var me = sess();
    var publishedAt = String(fd.get('published_at') || '').trim();
    var payload = {
      title: title,
      slug: slug,
      category: String(fd.get('category') || '').trim() || null,
      tags: String(fd.get('tags') || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
      excerpt: String(fd.get('excerpt') || '').trim() || null,
      cover_url: String(fd.get('cover_url') || '').trim() || null,
      cover_alt: String(fd.get('cover_alt') || '').trim() || null,
      body_md: body,
      body_html: md(body),
      seo_title: String(fd.get('seo_title') || '').trim() || null,
      seo_description: String(fd.get('seo_description') || '').trim() || null,
      author_name: String(fd.get('author_name') || '').trim() || 'فريق صحتنا',
      status: mode === 'publish' ? 'published' : (p.status === 'published' && mode !== 'draft' ? 'published' : 'draft'),
      published_at: publishedAt ? new Date(publishedAt).toISOString() : (mode === 'publish' ? new Date().toISOString() : (p.published_at || null))
    };
    if (mode === 'draft') payload.status = 'draft';
    st.busy = true;
    try {
      var saved;
      if (p.id) {
        /* نسخة قبل التعديل */
        await rest('post_revisions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ post_id: p.id, snapshot: p, action: 'update', created_by: me && me.user_id })
        });
        saved = await rest('posts?id=eq.' + encodeURIComponent(p.id), { method: 'PATCH', body: JSON.stringify(payload) });
      } else {
        payload.created_by = me && me.user_id;
        saved = await rest('posts', { method: 'POST', body: JSON.stringify(payload) });
      }
      st.msg = mode === 'publish' ? 'اتنشر ✓ المقال بقى ظاهر على /blog/.' : 'اتحفظ كمسودة ✓';
      st.err = '';
      st.editing = null; st.preview = null; st.revisions = null;
      st.posts = (await rest('posts?select=id,slug,title,category,tags,status,published_at,updated_at,views,excerpt,cover_url,cover_alt,body_md,body_html,seo_title,seo_description,author_name&order=updated_at.desc&limit=200')) || [];
    } catch (e) {
      st.err = e.message.indexOf('duplicate') >= 0 ? 'الرابط (slug) مستخدم قبل كده، غيّره.' : e.message;
    }
    st.busy = false;
    repaint('posts');
  }

  async function saveAd(form) {
    var fd = new FormData(form);
    var a = st.adEditing || {};
    var payload = {
      name: String(fd.get('name') || '').trim() || 'وحدة إعلانية',
      placement: String(fd.get('placement') || 'ad-articles'),
      unit_type: String(fd.get('unit_type') || 'banner'),
      code: String(fd.get('code') || ''),
      enabled: fd.get('enabled') === 'on',
      sort_order: Number(fd.get('sort_order') || 0)
    };
    try {
      if (a.id) await rest('ad_units?id=eq.' + encodeURIComponent(a.id), { method: 'PATCH', body: JSON.stringify(payload) });
      else await rest('ad_units', { method: 'POST', body: JSON.stringify(payload) });
      st.msg = 'الوحدة اتحفظت ✓';
      st.err = '';
      st.adEditing = null;
      st.ads = (await rest('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&order=sort_order.asc')) || [];
    } catch (e) { st.err = e.message; }
    repaint('ads');
  }

  async function saveBlock(form) {
    var fd = new FormData(form);
    var b = st.blockEditing || {};
    var payload = {
      page: String(fd.get('page') || '').trim(),
      block_key: String(fd.get('block_key') || '').trim(),
      kind: 'text',
      value: String(fd.get('value') || ''),
      published: fd.get('published') === 'on'
    };
    var me = sess();
    try {
      if (b.id) {
        await rest('content_revisions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ block_id: b.id, value: b.value, action: 'update', created_by: me && me.user_id })
        });
        await rest('content_blocks?id=eq.' + encodeURIComponent(b.id), { method: 'PATCH', body: JSON.stringify(payload) });
      } else {
        payload.updated_by = me && me.user_id;
        await rest('content_blocks', { method: 'POST', body: JSON.stringify(payload) });
      }
      st.msg = 'النص اتحفظ ✓';
      st.err = '';
      st.blockEditing = null;
      st.blocks = (await rest('content_blocks?select=id,page,block_key,kind,value,published,updated_at&order=page.asc,block_key.asc&limit=300')) || [];
    } catch (e) { st.err = e.message; }
    repaint('content');
  }

  function repaint(tab) {
    var view = document.getElementById('view');
    if (!view) return;
    view.innerHTML = html(tab);
    wire(tab);
  }

  function wire(tab) {
    var view = document.getElementById('view');
    if (!view) return;

    view.querySelectorAll('[data-x]').forEach(function (btn) {
      btn.addEventListener('click', async function (ev) {
        ev.preventDefault();
        var act = btn.getAttribute('data-x');
        var id = btn.getAttribute('data-id');
        st.msg = ''; st.err = '';

        /* المدونة */
        if (act === 'post-new') { st.editing = { status: 'draft', author_name: 'فريق صحتنا' }; st.preview = null; st.revisions = null; repaint('posts'); return; }
        if (act === 'post-cancel') { st.editing = null; st.preview = null; st.revisions = null; repaint('posts'); return; }
        if (act === 'post-edit') { st.editing = findById(st.posts, id); st.preview = null; st.revisions = null; repaint('posts'); return; }
        if (act === 'post-preview') {
          var bodyEl = view.querySelector('#xPostBody');
          st.preview = md(bodyEl ? bodyEl.value : '');
          repaint('posts'); return;
        }
        if (act === 'post-img') {
          var url = prompt('رابط الصورة (https://…)');
          if (!url) return;
          var alt = prompt('وصف الصورة (alt)') || '';
          var ta = view.querySelector('#xPostBody');
          if (ta) {
            var ins = '\n![' + alt + '](' + url.trim() + ')\n';
            var pos = ta.selectionStart || ta.value.length;
            ta.value = ta.value.slice(0, pos) + ins + ta.value.slice(pos);
            ta.focus();
          }
          return;
        }
        if (act === 'post-publish' || act === 'post-unpublish') {
          var p = findById(st.posts, id);
          if (!p) return;
          try {
            var upd = act === 'post-publish'
              ? { status: 'published', published_at: p.published_at || new Date().toISOString() }
              : { status: 'draft' };
            await rest('posts?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(upd) });
            st.msg = act === 'post-publish' ? 'اتنشر ✓' : 'اتلغى نشره، رجع مسودة.';
            st.posts = (await rest('posts?select=id,slug,title,category,tags,status,published_at,updated_at,views,excerpt,cover_url,cover_alt,body_md,body_html,seo_title,seo_description,author_name&order=updated_at.desc&limit=200')) || [];
          } catch (e) { st.err = e.message; }
          repaint('posts'); return;
        }
        if (act === 'post-delete') {
          if (!confirm('متأكد إنك عايز تحذف المقال؟ الخطوة دي مش بترجع.')) return;
          try {
            await rest('posts?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            st.msg = 'اتحذف.';
            st.editing = null;
            st.posts = (await rest('posts?select=id,slug,title,category,tags,status,published_at,updated_at,views,excerpt,cover_url,cover_alt,body_md,body_html,seo_title,seo_description,author_name&order=updated_at.desc&limit=200')) || [];
          } catch (e) { st.err = e.message; }
          repaint('posts'); return;
        }
        if (act === 'post-revisions') {
          try {
            st.revisions = (await rest('post_revisions?select=id,action,created_at&post_id=eq.' + encodeURIComponent(id) + '&order=created_at.desc&limit=10')) || [];
            if (!st.revisions.length) st.msg = 'مفيش نسخ قديمة للمقال ده.';
          } catch (e) { st.err = e.message; }
          repaint('posts'); return;
        }
        if (act === 'post-restore') {
          try {
            var rev = await rest('post_revisions?select=snapshot&id=eq.' + encodeURIComponent(id) + '&limit=1');
            var snap = rev && rev[0] && rev[0].snapshot;
            if (!snap) { st.err = 'النسخة دي مش موجودة.'; repaint('posts'); return; }
            var restore = {
              title: snap.title, slug: snap.slug, category: snap.category, tags: snap.tags,
              excerpt: snap.excerpt, cover_url: snap.cover_url, cover_alt: snap.cover_alt,
              body_md: snap.body_md, body_html: snap.body_html, seo_title: snap.seo_title,
              seo_description: snap.seo_description, author_name: snap.author_name,
              status: snap.status, published_at: snap.published_at
            };
            await rest('posts?id=eq.' + encodeURIComponent(snap.id), { method: 'PATCH', body: JSON.stringify(restore) });
            st.msg = 'رجعت النسخة القديمة ✓';
            st.editing = null; st.revisions = null;
            st.posts = (await rest('posts?select=id,slug,title,category,tags,status,published_at,updated_at,views,excerpt,cover_url,cover_alt,body_md,body_html,seo_title,seo_description,author_name&order=updated_at.desc&limit=200')) || [];
          } catch (e) { st.err = e.message; }
          repaint('posts'); return;
        }

        /* الإعلانات */
        if (act === 'ad-new') { st.adEditing = { enabled: false, placement: 'ad-articles', unit_type: 'banner', sort_order: 0 }; repaint('ads'); return; }
        if (act === 'ad-cancel') { st.adEditing = null; repaint('ads'); return; }
        if (act === 'ad-edit') { st.adEditing = findById(st.ads, id); repaint('ads'); return; }
        if (act === 'ad-toggle') {
          var a = findById(st.ads, id);
          if (!a) return;
          try {
            await rest('ad_units?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ enabled: !a.enabled }) });
            st.msg = a.enabled ? 'الوحدة اتطفت.' : 'الوحدة اتشغلت.';
            st.ads = (await rest('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&order=sort_order.asc')) || [];
          } catch (e) { st.err = e.message; }
          repaint('ads'); return;
        }
        if (act === 'ad-delete') {
          if (!confirm('حذف الوحدة الإعلانية؟')) return;
          try {
            await rest('ad_units?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            st.msg = 'الوحدة اتحذفت.';
            st.adEditing = null;
            st.ads = (await rest('ad_units?select=id,name,placement,code,unit_type,enabled,sort_order&order=sort_order.asc')) || [];
          } catch (e) { st.err = e.message; }
          repaint('ads'); return;
        }

        /* محتوى الموقع */
        if (act === 'blk-new') { st.blockEditing = { page: 'dashboard', published: true }; repaint('content'); return; }
        if (act === 'blk-cancel') { st.blockEditing = null; repaint('content'); return; }
        if (act === 'blk-edit') { st.blockEditing = findById(st.blocks, id); repaint('content'); return; }
        if (act === 'blk-toggle') {
          var b = findById(st.blocks, id);
          if (!b) return;
          try {
            await rest('content_blocks?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ published: !b.published }) });
            st.msg = b.published ? 'النص اتخفي.' : 'النص اتنشر.';
            st.blocks = (await rest('content_blocks?select=id,page,block_key,kind,value,published,updated_at&order=page.asc,block_key.asc&limit=300')) || [];
          } catch (e) { st.err = e.message; }
          repaint('content'); return;
        }
        if (act === 'blk-delete') {
          if (!confirm('حذف النص؟ الصفحة هترجع للنص الأصلي.')) return;
          try {
            await rest('content_blocks?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
            st.msg = 'النص اتحذف، والصفحة رجعت لأصلها.';
            st.blockEditing = null;
            st.blocks = (await rest('content_blocks?select=id,page,block_key,kind,value,published,updated_at&order=page.asc,block_key.asc&limit=300')) || [];
          } catch (e) { st.err = e.message; }
          repaint('content'); return;
        }
        if (act === 'blk-revert') {
          try {
            var revs = await rest('content_revisions?select=value&block_id=eq.' + encodeURIComponent(id) + '&order=created_at.desc&limit=1');
            if (!revs || !revs[0]) { st.msg = 'مفيش نسخة قديمة.'; repaint('content'); return; }
            await rest('content_blocks?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ value: revs[0].value }) });
            st.msg = 'رجعت النسخة القديمة ✓';
            st.blocks = (await rest('content_blocks?select=id,page,block_key,kind,value,published,updated_at&order=page.asc,block_key.asc&limit=300')) || [];
          } catch (e) { st.err = e.message; }
          repaint('content'); return;
        }
      });
    });

    var pf = view.querySelector('#xPostForm');
    if (pf) {
      pf.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var mode = (ev.submitter && ev.submitter.getAttribute('data-mode')) || 'draft';
        savePost(pf, mode);
      });
      var ta = pf.querySelector('#xPostBody');
      var cnt = pf.querySelector('#xPostCount');
      if (ta && cnt) {
        var upd = function () { cnt.textContent = (ta.value || '').length + ' حرف'; };
        ta.addEventListener('input', upd); upd();
      }
      var slugEl = pf.querySelector('[name=slug]');
      var titleEl = pf.querySelector('[name=title]');
      if (titleEl && slugEl) titleEl.addEventListener('blur', function () { if (!slugEl.value) slugEl.value = slugify(titleEl.value); });
    }

    var af = view.querySelector('#xAdForm');
    if (af) af.addEventListener('submit', function (ev) { ev.preventDefault(); saveAd(af); });

    var bf = view.querySelector('#xBlkForm');
    if (bf) bf.addEventListener('submit', function (ev) { ev.preventDefault(); saveBlock(bf); });

    var ps = view.querySelector('#xPostSearch');
    if (ps) ps.addEventListener('input', function () {
      st.q = ps.value;
      var host = view.querySelector('.admin-list');
      var card = view.querySelector('.card');
      if (card) { card.outerHTML = postsList(); wire('posts'); var el = document.getElementById('xPostSearch'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    });
    var pst = view.querySelector('#xPostStatus');
    if (pst) pst.addEventListener('change', function () { st.status = pst.value; repaint('posts'); });
  }

  window.AdminExtra = {
    tabs: TABS,
    html: html,
    load: load,
    mount: function (tab) { if (TABS.indexOf(tab) >= 0) wire(tab); },
    _md: md
  };
})();
