/* المدونة — صفحة عامة (blog/index.html) بتقرأ المقالات من قاعدة البيانات.
   المسار: /blog/ للقائمة، و/blog/?p=slug للمقال. مفيش أي محتوى ثابت هنا. */
(function () {
  'use strict';
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS = 'phai.v1.session';
  var st = { posts: [], cat: '', tag: '', q: '', page: 1, per: 12, post: null, rel: [], comments: [], loading: true, err: '', msg: '' };

  var esc = window.PhaiCore.esc;
  function sess() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }

  /* تجديد الجلسة: نفس منطق باقي الموقع — لو التوكن انتهى بنجدده بدل ما الصفحة تقع */
  async function refreshTok() {
    var s = sess();
    if (!s || !s.refresh_token) return null;
    try {
      var r = await fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: SB.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      if (!r.ok) return null;
      var j = await r.json();
      if (!j || !j.access_token) return null;
      var next = {
        access_token: j.access_token,
        refresh_token: j.refresh_token || s.refresh_token,
        user_id: (j.user && j.user.id) || s.user_id,
        email: (j.user && j.user.email) || s.email,
        full_name: s.full_name,
        name: s.name,
        expires_at: Date.now() + (Number(j.expires_in || 3600) - 60) * 1000
      };
      try { localStorage.setItem(LS, JSON.stringify(next)); } catch (e) {}
      return next.access_token;
    } catch (e) { return null; }
  }
  function tokExpiring(s) {
    return !!(s && s.access_token && s.expires_at && Date.now() > (s.expires_at - 60000));
  }

  async function api(path, init) {
    var s = sess();
    /* قبل الطلب: لو التوكن قرّب يخلص، نجدده */
    if (tokExpiring(s)) { await refreshTok(); s = sess(); }
    var headers = {
      apikey: SB.key,
      Authorization: 'Bearer ' + ((init && init._anon) ? SB.key : ((s && s.access_token) || SB.key)),
      'Content-Type': 'application/json'
    };
    if (init && init.headers) for (var k in init.headers) headers[k] = init.headers[k];
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: (init && init.method) || 'GET', headers: headers, body: init && init.body
    });
    /* بعد الطلب: لو السيرفر رفض التوكن، نجدده ونعيد المحاولة مرة واحدة */
    if (r.status === 401 && !(init && init._retried)) {
      var t = await refreshTok();
      var again = {};
      if (init) for (var kk in init) again[kk] = init[kk];
      again._retried = true;
      if (t) return api(path, again);
      /* لو الجلسة خلصت ومفيش تجديد: نكمّل بمفتاح الموقع العام (قراءة بس)
         عشان المقال يفتح عادي بدل ما الصفحة تقع */
      again._anon = true;
      return api(path, again);
    }
    var txt = await r.text();
    var data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
    if (!r.ok) throw new Error((data && (data.message || data.error)) || ('HTTP ' + r.status));
    return data;
  }

  /* ---------- ماركداون مبسط وآمن ---------- */
  function inline(s) {
    return s
      .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, function (m, alt, src) {
        return '<img src="' + src + '" alt="' + alt + '" loading="lazy">';
      })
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
      if (h) { closeList(); var lv = h[1].length + 1; out.push('<h' + lv + '>' + inline(esc(h[2])) + '</h' + lv + '>'); i++; continue; }
      if (/^>\s?/.test(t)) {
        closeList();
        var buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        out.push('<blockquote>' + inline(esc(buf.join(' '))) + '</blockquote>');
        continue;
      }
      var ul = t.match(/^[-*]\s+(.*)$/), ol = t.match(/^\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        var want = ul ? 'ul' : 'ol';
        if (list !== want) { closeList(); out.push('<' + want + '>'); list = want; }
        out.push('<li>' + inline(esc((ul || ol)[1])) + '</li>');
        i++; continue;
      }
      closeList();
      var para = [t];
      i++;
      while (i < lines.length) {
        var n = lines[i].trim();
        if (!n || /^(#{1,4}\s|[-*]\s|\d+[.)]\s|>|```|---+$)/.test(n)) break;
        para.push(n); i++;
      }
      out.push('<p>' + inline(esc(para.join(' '))) + '</p>');
    }
    if (inCode) out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
    closeList();
    return out.join('\n');
  }

  /* ---------- ميتا الصفحة ---------- */
  function setMeta(o) {
    document.title = o.title || 'المدونة — صحتنا';
    function tag(sel, attrs) {
      var el = document.head.querySelector(sel);
      if (!el) { el = document.createElement(sel.indexOf('meta') === 0 ? 'meta' : 'link'); document.head.appendChild(el); }
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    }
    tag('meta[name="description"]', { name: 'description', content: (o.desc || '').slice(0, 300) });
    tag('link[rel="canonical"]', { rel: 'canonical', href: o.url });
    tag('meta[property="og:title"]', { property: 'og:title', content: o.title || '' });
    tag('meta[property="og:description"]', { property: 'og:description', content: (o.desc || '').slice(0, 300) });
    tag('meta[property="og:type"]', { property: 'og:type', content: o.type || 'website' });
    tag('meta[property="og:url"]', { property: 'og:url', content: o.url });
    if (o.image) tag('meta[property="og:image"]', { property: 'og:image', content: o.image });
    tag('meta[name="twitter:card"]', { name: 'twitter:card', content: o.image ? 'summary_large_image' : 'summary' });
    var old = document.getElementById('blogJsonLd');
    if (old) old.parentNode.removeChild(old);
    if (o.jsonld) {
      var s = document.createElement('script');
      s.type = 'application/ld+json';
      s.id = 'blogJsonLd';
      s.textContent = JSON.stringify(o.jsonld);
      document.head.appendChild(s);
    }
  }

  function base() { return location.origin; }

  /* ---------- القائمة ---------- */
  async function loadPosts() {
    st.loading = true; render();
    try {
      var q = 'posts?select=id,slug,title,excerpt,cover_url,cover_alt,category,tags,published_at,author_name,views' +
        '&status=eq.published&order=published_at.desc&limit=200';
      st.posts = (await api(q)) || [];
      st.err = '';
    } catch (e) { st.err = 'مش قادرين نجيب المقالات دلوقتي. جرّب تحديث الصفحة.'; }
    st.loading = false;
    render();
  }

  function cats() {
    var m = {};
    st.posts.forEach(function (p) { if (p.category) m[p.category] = (m[p.category] || 0) + 1; });
    return Object.keys(m);
  }
  function filtered() {
    var q = st.q.trim().toLowerCase();
    return st.posts.filter(function (p) {
      if (st.cat && p.category !== st.cat) return false;
      if (st.tag && !(p.tags || []).some(function (t) { return String(t).toLowerCase() === st.tag.toLowerCase(); })) return false;
      if (!q) return true;
      return (p.title || '').toLowerCase().indexOf(q) >= 0 ||
        (p.excerpt || '').toLowerCase().indexOf(q) >= 0 ||
        (p.tags || []).join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  function postHref(p) { return '/blog/?p=' + encodeURIComponent(p.slug); }

  function cardHtml(p) {
    return '<a class="bl-card" href="' + esc(postHref(p)) + '">' +
      (p.cover_url ? '<span class="bl-cover"><img src="' + esc(p.cover_url) + '" alt="' + esc(p.cover_alt || p.title) + '" loading="lazy"></span>' : '') +
      '<span class="bl-cat">' + esc(p.category || 'عام') + '</span>' +
      '<strong class="bl-t">' + esc(p.title) + '</strong>' +
      (p.excerpt ? '<span class="bl-s">' + esc(p.excerpt) + '</span>' : '') +
      '<span class="bl-meta">' + esc((p.published_at || '').slice(0, 10)) + (p.author_name ? ' · ' + esc(p.author_name) : '') + '</span>' +
      '</a>';
  }

  function listHtml() {
    if (st.loading) return '<div class="bl-empty">بيتحمّل…</div>';
    if (st.err) return '<div class="bl-empty">' + esc(st.err) + '</div>';
    var list = filtered();
    if (!list.length) {
      return '<div class="bl-empty">' + (st.posts.length ? 'مفيش نتايج للبحث ده.' : 'مفيش مقالات منشورة لسه.') + '</div>';
    }
    var pages = Math.ceil(list.length / st.per);
    if (st.page > pages) st.page = 1;
    var slice = list.slice((st.page - 1) * st.per, st.page * st.per);
    var h = '<div class="bl-grid">' + slice.map(cardHtml).join('') + '</div>';
    if (pages > 1) {
      h += '<div class="bl-pager">';
      for (var i = 1; i <= pages; i++) {
        h += '<button type="button" class="bl-pg' + (i === st.page ? ' on' : '') + '" data-page="' + i + '">' + i + '</button>';
      }
      h += '</div>';
    }
    return h;
  }

  function listShell() {
    var h = '<div class="bl-head">' +
      '<h1>المدونة</h1>' +
      '<p class="bl-lead">مقالات عن التمرين والتغذية والنوم والعادات، مكتوبة بالعربي وبمصادر واضحة، من غير وعود ولا جرعات.</p>' +
      '</div>';
    h += '<div class="bl-tools">' +
      '<input type="search" id="blSearch" class="bl-search" placeholder="دوّر في المقالات…" value="' + esc(st.q) + '" aria-label="بحث في المقالات">' +
      '</div>';
    var cs = cats();
    if (cs.length) {
      h += '<div class="bl-chips" id="blChips">' +
        '<button type="button" class="bl-chip' + (st.cat ? '' : ' on') + '" data-cat="">الكل</button>' +
        cs.map(function (c) {
          return '<button type="button" class="bl-chip' + (st.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div>';
    }
    if (st.tag) h += '<p class="bl-tagline">وسم: <b>' + esc(st.tag) + '</b> <button type="button" class="bl-linkbtn" id="blClearTag">مسح</button></p>';
    h += '<div id="blList">' + listHtml() + '</div>';
    return h;
  }

  /* ---------- المقال ---------- */
  async function loadPost(slug) {
    st.loading = true; render();
    try {
      var rows = await api('posts?select=*&status=eq.published&slug=eq.' + encodeURIComponent(slug) + '&limit=1');
      st.post = (rows && rows[0]) || null;
      if (!st.post) { st.err = 'المقال ده مش موجود أو اتشال.'; st.loading = false; render(); return; }
      st.err = '';
      setMeta({
        title: (st.post.seo_title || st.post.title) + ' — صحتنا',
        desc: st.post.seo_description || st.post.excerpt || '',
        url: base() + postHref(st.post),
        type: 'article',
        image: st.post.cover_url || undefined,
        jsonld: {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: st.post.title,
          description: st.post.seo_description || st.post.excerpt || '',
          image: st.post.cover_url ? [st.post.cover_url] : undefined,
          datePublished: st.post.published_at || undefined,
          dateModified: st.post.updated_at || st.post.published_at || undefined,
          author: { '@type': 'Person', name: st.post.author_name || 'فريق صحتنا' },
          publisher: { '@type': 'Organization', name: 'صحتنا', url: base() + '/' },
          mainEntityOfPage: base() + postHref(st.post),
          inLanguage: 'ar'
        }
      });
      /* مقالات ذات صلة: نفس القسم الأول، وبعدين أحدث المقالات (روابط داخلية للزحف وللزائر) */
      st.rel = [];
      try {
        var pool = (await api('posts?select=slug,title,excerpt,cover_url,cover_alt,category,published_at,author_name' +
          '&status=eq.published&order=published_at.desc&limit=24')) || [];
        pool = pool.filter(function (x) { return x.slug !== st.post.slug; });
        var same = pool.filter(function (x) { return st.post.category && x.category === st.post.category; });
        st.rel = same.concat(pool.filter(function (x) { return same.indexOf(x) < 0; })).slice(0, 4);
      } catch (e) { st.rel = []; }
      await loadComments(st.post.id);
      /* عدّاد المشاهدات بقى على السيرفر (دالة increment_post_views) بدل PATCH من المتصفح،
         لأن الزائر مش مسموح له يعدّل جدول المقالات. */
      /* عدّاد المشاهدات: مرة واحدة لكل مقال في الجلسة، عشان الزائر ما يرفعش الرقم
         بتحديث الصفحة كل شوية. */
      try {
        var seenKey = 'phai-viewed';
        var seen = [];
        try { seen = JSON.parse(sessionStorage.getItem(seenKey) || '[]'); } catch (e) { seen = []; }
        if (seen.indexOf(st.post.id) < 0) {
          seen.push(st.post.id);
          try { sessionStorage.setItem(seenKey, JSON.stringify(seen.slice(-50))); } catch (e) {}
          api('rpc/increment_post_views', {
            method: 'POST',
            body: JSON.stringify({ p_id: st.post.id })
          }).catch(function () {});
        }
      } catch (e) {}
    } catch (e) {
      st.err = 'مش قادرين نفتح المقال دلوقتي.';
    }
    st.loading = false;
    render();
  }

  async function loadComments(postId) {
    try {
      st.comments = (await api('comments?select=id,author_name,body,created_at&post_id=eq.' + encodeURIComponent(postId) +
        '&status=eq.approved&order=created_at.desc&limit=100')) || [];
    } catch (e) { st.comments = []; }
  }

  /* مساحات الإعلان في المقال: نيتف بعد أول قسم، وبانر 300×250 بعد آخر فقرة.
     المسافات محجوزة من CSS عشان مفيش قفزة في التخطيط (CLS)، ومفيش إعلان فوق الشاشة الأولى. */
  function adSlot(name) {
    return '<div class="ad-slot" id="' + name + '" data-ad="' + name + '"><span class="ad-tag">مساحة إعلانية</span></div>';
  }
  function withAds(html) {
    var out = String(html || '');
    var first = out.indexOf('<h2');
    var second = first > -1 ? out.indexOf('<h2', first + 4) : -1;
    if (second > -1) out = out.slice(0, second) + adSlot('ad-article-top') + out.slice(second);
    else {
      var lastPEarly = out.lastIndexOf('</p>');
      if (lastPEarly > -1) out = out.slice(0, lastPEarly + 4) + adSlot('ad-article-top') + out.slice(lastPEarly + 4);
    }
    var lastP = out.lastIndexOf('</p>');
    if (lastP > -1) out = out.slice(0, lastP + 4) + adSlot('ad-article-bottom') + out.slice(lastP + 4);
    return out;
  }

  function articleHtml() {
    var p = st.post;
    if (!p) return '<div class="bl-empty">' + esc(st.err || 'المقال مش موجود.') + ' <a href="/blog/">كل المقالات</a></div>';
    var h = '<article class="bl-article">' +
      '<p class="bl-crumb"><a href="/blog/">المدونة</a> › <a href="/blog/?cat=' + encodeURIComponent(p.category || '') + '">' + esc(p.category || 'عام') + '</a></p>' +
      '<h1>' + esc(p.title) + '</h1>' +
      '<p class="bl-meta">' + esc((p.published_at || '').slice(0, 10)) +
      (p.author_name ? ' · ' + esc(p.author_name) : '') + '</p>' +
      (p.cover_url ? '<img class="bl-hero" src="' + esc(p.cover_url) + '" alt="' + esc(p.cover_alt || p.title) + '" loading="lazy">' : '') +
      '<div class="bl-body">' + withAds(p.body_html ? p.body_html : md(p.body_md)) + '</div>';
    if ((p.tags || []).length) {
      h += '<p class="bl-tags">' + p.tags.map(function (t) {
        return '<a class="bl-chip" href="/blog/?tag=' + encodeURIComponent(t) + '">#' + esc(t) + '</a>';
      }).join(' ') + '</p>';
    }
    h += '<p class="bl-note">المحتوى تعليمي عام ومش نصيحة طبية شخصية. <a href="/disclaimer.html">إخلاء المسؤولية</a>.</p>';
    h += commentsHtml(p);
    h += '</article>';
    if (st.rel && st.rel.length) {
      h += '<h2>مقالات ذات صلة</h2><div class="bl-grid">' + st.rel.map(cardHtml).join('') + '</div>';
    }
    return h;
  }

  function commentsHtml(p) {
    var s = sess();
    var canRep = !!(s && s.access_token);
    var h = '<section class="bl-comments" id="blComments"><h2>التعليقات (' + st.comments.length + ')</h2>';
    if (st.comments.length) {
      h += '<ul class="bl-clist">' + st.comments.map(function (c) {
        return '<li><strong>' + esc(c.author_name || 'مستخدم') + '</strong>' +
          '<span class="bl-cdate">' + esc((c.created_at || '').slice(0, 10)) + '</span>' +
          '<p>' + esc(c.body) + '</p>' +
          (canRep ? '<button type="button" class="bl-creport" data-rep="' + esc(c.id) + '">بلّغ عن التعليق</button>' : '') +
          '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<p class="bl-empty">مفيش تعليقات لسه.</p>';
    }
    if (!s || !s.access_token) {
      h += '<p class="bl-note">عايز تعلّق؟ <a href="/#/account">سجّل دخول</a> الأول. التعليقات بتراجع قبل النشر.</p>';
    } else {
      h += '<form class="bl-cform" id="blCommentForm">' +
        '<label class="bl-fl">تعليقك<textarea id="blCommentBody" rows="3" maxlength="1200" required placeholder="اكتب تعليقك…"></textarea></label>' +
        '<button type="submit" class="bl-btn">ابعت التعليق</button>' +
        '<span class="bl-cmsg" id="blCommentMsg">' + esc(st.msg) + '</span>' +
        '</form>';
    }
    h += '</section>';
    return h;
  }

  /* ---------- الرسم ---------- */
  function render() {
    var root = document.getElementById('blogRoot');
    if (!root) return;
    var slug = new URLSearchParams(location.search).get('p');
    if (slug) { root.innerHTML = st.loading ? '<div class="bl-empty">بيتحمّل…</div>' : articleHtml(); }
    else { root.innerHTML = listShell(); }
    wire();
    /* المساحات الإعلانية بتتولد مع المقال، فبنطلب تحميلها بعد الرسم */
    try { if (window.Ads && window.Ads.load) window.Ads.load(); } catch (e) {}
  }

  function wire() {
    var root = document.getElementById('blogRoot');
    if (!root) return;
    var sr = root.querySelector('#blSearch');
    if (sr) sr.addEventListener('input', function () { st.q = sr.value; st.page = 1; var l = root.querySelector('#blList'); if (l) l.innerHTML = listHtml(); });
    root.querySelectorAll('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.cat = b.getAttribute('data-cat'); st.page = 1;
        root.innerHTML = listShell(); wire();
        setUrl();
      });
    });
    root.querySelectorAll('[data-page]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.page = Number(b.getAttribute('data-page')) || 1;
        var l = root.querySelector('#blList'); if (l) { l.innerHTML = listHtml(); wire(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });
    });
    var ct = root.querySelector('#blClearTag');
    if (ct) ct.addEventListener('click', function () { st.tag = ''; setUrl(); render(); });
    root.querySelectorAll('[data-rep]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var s = sess();
        if (!s || !s.access_token) return;
        b.disabled = true;
        try {
          await api('comment_reports', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({ comment_id: b.getAttribute('data-rep'), user_id: s.user_id, reason: 'inappropriate' })
          });
          b.textContent = 'تم التبليغ، شكرًا';
        } catch (e) {
          var em = (e && e.message) ? String(e.message) : '';
          if (/duplicate|unique|مكرر/i.test(em)) { b.textContent = 'إنت بلّغت عنه قبل كده'; }
          else { b.textContent = 'مش قادرين نبلّغ دلوقتي'; b.disabled = false; }
        }
      });
    });
    var cf = root.querySelector('#blCommentForm');
    if (cf) cf.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var body = (root.querySelector('#blCommentBody').value || '').trim();
      var m = root.querySelector('#blCommentMsg');
      if (body.length < 3) { if (m) m.textContent = 'التعليق قصير جدًا.'; return; }
      var s = sess();
      var btn = cf.querySelector('button');
      if (btn) btn.disabled = true;
      try {
        await api('comments', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            post_id: st.post.id,
            user_id: s.user_id,
            author_name: s.full_name || s.name || 'زائر',
            body: body.slice(0, 1200),
            status: 'pending'
          })
        });
        st.msg = 'تعليقك وصل ومستني موافقة.';
        render();
      } catch (e) {
        var em = (e && e.message) ? String(e.message) : '';
        if (m) m.textContent = /تمهّل|تعليقات/.test(em) ? em : 'مش قادرين نبعت التعليق. جرّب تاني.';
        if (btn) btn.disabled = false;
      }
    });
  }

  function setUrl() {
    var u = new URL(location.href);
    if (st.cat) u.searchParams.set('cat', st.cat); else u.searchParams.delete('cat');
    if (st.tag) u.searchParams.set('tag', st.tag); else u.searchParams.delete('tag');
    history.replaceState(null, '', u.pathname + (u.search || ''));
  }

  function boot() {
    var qs = new URLSearchParams(location.search);
    st.cat = qs.get('cat') || '';
    st.tag = qs.get('tag') || '';
    var slug = qs.get('p');
    if (slug) loadPost(slug);
    else {
      setMeta({
        title: 'المدونة — صحتنا',
        desc: 'مقالات عن التمرين والتغذية والنوم والعادات بالعربي، بمصادر واضحة ومن غير وعود.',
        url: base() + '/blog/',
        jsonld: {
          '@context': 'https://schema.org', '@type': 'Blog', name: 'مدونة صحتنا',
          url: base() + '/blog/', inLanguage: 'ar',
          publisher: { '@type': 'Organization', name: 'صحتنا', url: base() + '/' }
        }
      });
      loadPosts();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
