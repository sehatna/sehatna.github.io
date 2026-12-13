# -*- coding: utf-8 -*-
"""SEO-only patch: internal links from home + blog index to all 24 articles, and related-articles block inside each article."""
import json, html, re, sys

R = '/tmp/repo2'
posts = json.load(open(R + '/posts.json', encoding='utf-8'))
ordered = sorted(posts, key=lambda p: p.get('published_at') or '', reverse=True)


def e(s):
    return html.escape(s or '', quote=False)


def a(s):
    return html.escape(s or '', quote=True)


def clip(s, n):
    s = re.sub(r'\s+', ' ', (s or '')).strip()
    if len(s) <= n:
        return s
    cut = s[:n]
    k = cut.rfind(' ')
    if k > n * 0.6:
        cut = cut[:k]
    return cut.rstrip('،,.') + '…'


def href(p):
    return '/blog/?p=' + p['slug']


def card(p):
    return ('<a class="bl-card" href="%s">' % a(href(p)) +
            ('<span class="bl-cover"><img src="%s" alt="%s" loading="lazy"></span>' % (a(p['cover_url']), a(p['title'])) if p.get('cover_url') else '') +
            '<span class="bl-cat">%s</span>' % e(p.get('category') or 'عام') +
            '<strong class="bl-t">%s</strong>' % e(p['title']) +
            ('<span class="bl-s">%s</span>' % e(p['excerpt']) if p.get('excerpt') else '') +
            '<span class="bl-meta">%s%s</span>' % ((p.get('published_at') or '')[:10],
                                                  (' · ' + e(p['author_name'])) if p.get('author_name') else '') +
            '</a>')


# ---------- 1) index.html: block of all 24 article links ----------
idx = open(R + '/index.html', encoding='utf-8').read()
anchor = '      </div>\n    </section>\n<script src="/js/acc.js'
assert idx.count(anchor) == 1, 'index.html anchor'
block = ['        <h3>مقالات المدونة</h3>', '        <ul>']
for p in ordered:
    block.append('          <li><a href="%s">%s</a> — %s</li>' % (a(href(p)), e(p['title']), e(clip(p.get('excerpt') or '', 90))))
block.append('        </ul>')
idx = idx.replace(anchor, '\n'.join(block) + '\n' + anchor, 1)
open(R + '/index.html', 'w', encoding='utf-8').write(idx)

# ---------- 2) blog/index.html: static crawlable list inside #blogRoot ----------
bi = open(R + '/blog/index.html', encoding='utf-8').read()
old_root = '<div id="blogRoot"><h1 class="bl-h1">المدونة</h1><div class="bl-empty">بيتحمّل…</div></div>'
assert bi.count(old_root) == 1, 'blog root anchor'
static = ('<div id="blogRoot">\n      <div class="bl-head"><h1>المدونة</h1>'
          '<p class="bl-tagline">مقالات عن التمرين والتغذية والنوم والعادات بالعربي، بمصادر واضحة ومن غير وعود.</p></div>\n'
          '      <div class="bl-grid">\n' + '\n'.join('        ' + card(p) for p in ordered) + '\n      </div>\n    </div>')
bi = bi.replace(old_root, static, 1)
assert '/js/blog.js?v=20261220q' in bi
bi = bi.replace('/js/blog.js?v=20261220q', '/js/blog.js?v=20261221a', 1)
open(R + '/blog/index.html', 'w', encoding='utf-8').write(bi)

# ---------- 3) js/blog.js: related articles inside each article ----------
bj = open(R + '/js/blog.js', encoding='utf-8').read()

old_st = "var st = { posts: [], cat: '', tag: '', q: '', page: 1, per: 12, post: null, comments: [], loading: true, err: '', msg: '' };"
assert bj.count(old_st) == 1
bj = bj.replace(old_st, "var st = { posts: [], cat: '', tag: '', q: '', page: 1, per: 12, post: null, rel: [], comments: [], loading: true, err: '', msg: '' };", 1)

old_rel = "      await loadComments(st.post.id);"
assert bj.count(old_rel) == 1
new_rel = """      /* مقالات ذات صلة: نفس القسم الأول، وبعدين أحدث المقالات (روابط داخلية للزحف وللزائر) */
      st.rel = [];
      try {
        var pool = (await api('posts?select=slug,title,excerpt,cover_url,cover_alt,category,published_at,author_name' +
          '&status=eq.published&order=published_at.desc&limit=24')) || [];
        pool = pool.filter(function (x) { return x.slug !== st.post.slug; });
        var same = pool.filter(function (x) { return st.post.category && x.category === st.post.category; });
        st.rel = same.concat(pool.filter(function (x) { return same.indexOf(x) < 0; })).slice(0, 4);
      } catch (e) { st.rel = []; }
      await loadComments(st.post.id);"""
bj = bj.replace(old_rel, new_rel, 1)

old_end = """    h += commentsHtml(p);
    h += '</article>';
    return h;"""
assert bj.count(old_end) == 1
new_end = """    h += commentsHtml(p);
    h += '</article>';
    if (st.rel && st.rel.length) {
      h += '<h2>مقالات ذات صلة</h2><div class="bl-grid">' + st.rel.map(cardHtml).join('') + '</div>';
    }
    return h;"""
bj = bj.replace(old_end, new_end, 1)
open(R + '/js/blog.js', 'w', encoding='utf-8').write(bj)

print('index.html links:', len(ordered))
print('blog static cards:', len(ordered))
print('blog.js patched')
