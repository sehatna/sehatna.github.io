/* نظام البلاغات والاقتراحات — زر ظاهر في الموقع + نافذة كتابة + إرسال مباشر لجدول site_reports.
   أي زائر يقدر يبعت، والقراءة للأدمن بس (RLS على السيرفر). */
(function () {
  'use strict';
  if (window.__phaiReports) return;
  window.__phaiReports = true;

  var SB = (window.PhaiCore && window.PhaiCore.SB) || {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var LS_SESSION = 'phai.v1.session';
  var SENT_KEY = 'phai-reports-sent';
  var MAX_PER_SESSION = 5;
  var MAX_LEN = 2000;
  var KINDS = [
    ['bug', 'مشكلة تقنية'],
    ['feature', 'حاجة ناقصة'],
    ['improve', 'تحسين موجود'],
    ['content', 'محتوى غلط أو ناقص'],
    ['other', 'حاجة تانية']
  ];

  var css = '' +
    '.sr-fab{position:fixed;inset-inline-start:16px;bottom:92px;z-index:1200;display:inline-flex;align-items:center;gap:8px;' +
    'background:#0B2545;color:#fff;border:0;border-radius:999px;padding:11px 16px;font:inherit;font-size:14px;font-weight:700;' +
    'box-shadow:0 8px 24px rgba(11,37,69,.28);cursor:pointer;line-height:1}' +
    '.sr-fab:hover{background:#123a63}.sr-fab svg{width:18px;height:18px;flex:0 0 auto}' +
    '.sr-fab{transition:opacity .18s ease,transform .18s ease}.sr-fab.sr-hide{opacity:0;transform:translateY(10px);pointer-events:none}' +
    '@media(max-width:720px){.sr-fab{bottom:20px;padding:0;width:46px;height:46px;justify-content:center;border-radius:50%}.sr-fab span{display:none}}' +
    '.sr-back{position:fixed;inset:0;background:rgba(8,24,44,.55);z-index:1300;display:none}' +
    '.sr-back.on{display:block}' +
    '.sr-modal{position:fixed;z-index:1400;inset-inline:0;bottom:0;max-height:92vh;overflow:auto;background:#fff;' +
    'border-radius:18px 18px 0 0;padding:18px 18px 22px;display:none;box-shadow:0 -8px 40px rgba(8,24,44,.3)}' +
    '.sr-modal.on{display:block}' +
    '@media(min-width:720px){.sr-modal{inset:auto;top:50%;left:50%;transform:translate(-50%,-50%);width:min(560px,92vw);' +
    'border-radius:18px;max-height:88vh}}' +
    '.sr-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:6px}' +
    '.sr-head h2{font-size:19px;margin:0;color:#0B2545}' +
    '.sr-x{border:0;background:#EEF3F9;color:#0B2545;width:32px;height:32px;border-radius:50%;font-size:18px;line-height:1;cursor:pointer;flex:0 0 auto}' +
    '.sr-sub{font-size:13px;color:#4A5A6A;margin:0 0 14px;line-height:1.6}' +
    '.sr-label{display:block;font-size:13px;font-weight:700;color:#0B2545;margin:0 0 6px}' +
    '.sr-kinds{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}' +
    '.sr-kind{border:1px solid #D6E1EC;background:#fff;color:#0B2545;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}' +
    '.sr-kind.on{background:#0B2545;color:#fff;border-color:#0B2545}' +
    '.sr-ta,.sr-in{width:100%;box-sizing:border-box;border:1px solid #D6E1EC;border-radius:12px;padding:11px 12px;font:inherit;font-size:14px;color:#0B2545;background:#fff}' +
    '.sr-ta{min-height:120px;resize:vertical;line-height:1.6}' +
    '.sr-ta:focus,.sr-in:focus{outline:2px solid #5AC8FA;outline-offset:1px;border-color:#5AC8FA}' +
    '.sr-count{font-size:12px;color:#6B7A89;margin:4px 0 12px;text-align:end}' +
    '.sr-page{font-size:12px;color:#6B7A89;margin:0 0 12px;word-break:break-all}' +
    '.sr-send{width:100%;border:0;border-radius:12px;background:#0B2545;color:#fff;font:inherit;font-weight:700;font-size:15px;padding:13px;cursor:pointer}' +
    '.sr-send[disabled]{opacity:.6;cursor:default}' +
    '.sr-status{font-size:13px;margin:10px 0 0;min-height:18px}' +
    '.sr-status.ok{color:#12694B}.sr-status.err{color:#B4232B}' +
    '.sr-note{font-size:12px;color:#6B7A89;margin:12px 0 0;line-height:1.6}' +
    '.sr-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    'body.sr-open{overflow:hidden}';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function session() {
    try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; }
  }
  function sentCount() {
    try { return Number(sessionStorage.getItem(SENT_KEY) || 0) || 0; } catch (e) { return 0; }
  }
  function bumpSent() {
    try { sessionStorage.setItem(SENT_KEY, String(sentCount() + 1)); } catch (e) {}
  }
  function pagePath() {
    var h = location.hash || '';
    return (location.pathname + (h ? h : '')).slice(0, 200);
  }

  var kind = 'bug';
  var fab, back, modal, ta, contactIn, statusEl, sendBtn, countEl, pageEl, hp;

  function build() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    fab = el('button', 'sr-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', 'عندك مشكلة أو اقتراح؟');
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>عندك مشكلة أو اقتراح؟</span>';

    back = el('div', 'sr-back');
    modal = el('div', 'sr-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'srTitle');

    var head = el('div', 'sr-head');
    head.innerHTML = '<h2 id="srTitle">قولنا إيه اللي مش مظبوط</h2>';
    var x = el('button', 'sr-x', '&times;');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');
    head.appendChild(x);

    var kinds = el('div', 'sr-kinds');
    kinds.setAttribute('role', 'group');
    kinds.setAttribute('aria-label', 'نوع البلاغ');
    KINDS.forEach(function (k) {
      var b = el('button', 'sr-kind' + (k[0] === kind ? ' on' : ''), k[1]);
      b.type = 'button';
      b.setAttribute('data-kind', k[0]);
      b.setAttribute('aria-pressed', k[0] === kind ? 'true' : 'false');
      b.addEventListener('click', function () {
        kind = k[0];
        Array.prototype.forEach.call(kinds.children, function (c) {
          var on = c.getAttribute('data-kind') === kind;
          c.className = 'sr-kind' + (on ? ' on' : '');
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
      kinds.appendChild(b);
    });

    modal.appendChild(head);
    modal.appendChild(el('p', 'sr-sub', 'هنا بتكتب أي حاجة: مشكلة تقنية، صفحة مش عارف توصلها، حاجة ناقصة، أو تحسين نفسك فيه. بنقرا كل بلاغ بنفسه.'));

    var lab1 = el('label', 'sr-label', 'نوع البلاغ');
    lab1.setAttribute('for', 'srKindsGroup');
    kinds.id = 'srKindsGroup';
    modal.appendChild(lab1);
    modal.appendChild(kinds);

    var lab2 = el('label', 'sr-label', 'اكتب التفاصيل');
    lab2.setAttribute('for', 'srMsg');
    modal.appendChild(lab2);

    ta = el('textarea', 'sr-ta');
    ta.id = 'srMsg';
    ta.maxLength = MAX_LEN;
    ta.placeholder = 'مثال: بضغط على «ابدأ التمرين» ومفيش حاجة بتحصل. كنت على الموبايل، كروم.';
    ta.setAttribute('aria-describedby', 'srCount');
    modal.appendChild(ta);

    countEl = el('div', 'sr-count', '0 / ' + MAX_LEN);
    countEl.id = 'srCount';
    modal.appendChild(countEl);

    var lab3 = el('label', 'sr-label', 'وسيلة تواصل (اختياري)');
    lab3.setAttribute('for', 'srContact');
    modal.appendChild(lab3);

    contactIn = el('input', 'sr-in');
    contactIn.id = 'srContact';
    contactIn.type = 'text';
    contactIn.placeholder = 'إيميل أو رقم واتساب، لو عايز نرد عليك';
    modal.appendChild(contactIn);

    pageEl = el('p', 'sr-page');
    modal.appendChild(pageEl);

    hp = el('input', 'sr-hp');
    hp.type = 'text';
    hp.tabIndex = -1;
    hp.setAttribute('autocomplete', 'off');
    hp.setAttribute('aria-hidden', 'true');
    modal.appendChild(hp);

    sendBtn = el('button', 'sr-send', 'ابعت البلاغ');
    sendBtn.type = 'button';
    modal.appendChild(sendBtn);

    statusEl = el('p', 'sr-status');
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    modal.appendChild(statusEl);

    modal.appendChild(el('p', 'sr-note', 'البلاغ بيوصل للإدارة بس، مش بيتنشر ولا بيظهر لحد تاني. لو سبت وسيلة تواصل هنرد عليك.'));

    document.body.appendChild(fab);
    document.body.appendChild(back);
    document.body.appendChild(modal);

    fab.addEventListener('click', open);
    x.addEventListener('click', close);
    back.addEventListener('click', close);
    sendBtn.addEventListener('click', send);
    ta.addEventListener('input', function () {
      countEl.textContent = ta.value.length + ' / ' + MAX_LEN;
      if (statusEl.className === 'sr-status err') { statusEl.textContent = ''; statusEl.className = 'sr-status'; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('on')) close();
    });
  }

  var lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    pageEl.textContent = 'الصفحة: ' + pagePath();
    var s = session();
    if (s && s.email && !contactIn.value) contactIn.value = s.email;
    statusEl.textContent = '';
    statusEl.className = 'sr-status';
    back.classList.add('on');
    modal.classList.add('on');
    document.body.classList.add('sr-open');
    setTimeout(function () { try { ta.focus(); } catch (e) {} }, 60);
  }
  function close() {
    back.classList.remove('on');
    modal.classList.remove('on');
    document.body.classList.remove('sr-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function say(msg, kindCls) {
    statusEl.textContent = msg;
    statusEl.className = 'sr-status' + (kindCls ? ' ' + kindCls : '');
  }

  function send() {
    var message = (ta.value || '').trim();
    var contact = (contactIn.value || '').trim();
    if (hp.value) { say('وصل البلاغ، شكرًا لك.', 'ok'); return; }
    if (message.length < 5) { say('اكتب ٥ حروف على الأقل عشان نفهم المشكلة.', 'err'); ta.focus(); return; }
    if (message.length > MAX_LEN) { say('النص طويل أوي، اختصره شوية.', 'err'); return; }
    if (sentCount() >= MAX_PER_SESSION) {
      say('وصلت لحد البلاغات المسموح في الجلسة دي (' + MAX_PER_SESSION + '). جرّب تاني بعد شوية.', 'err');
      return;
    }
    var s = session();
    var row = {
      kind: kind,
      message: message,
      contact: contact || null,
      page_path: pagePath(),
      user_agent: String(navigator.userAgent || '').slice(0, 300)
    };
    if (s && s.user_id) row.user_id = s.user_id;

    sendBtn.disabled = true;
    say('بنبعت…', '');

    function post(body) {
      return fetch(SB.url + '/rest/v1/site_reports', {
        method: 'POST',
        headers: {
          apikey: SB.key,
          Authorization: 'Bearer ' + SB.key,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(body)
      });
    }

    post(row).then(function (r) {
      if (r.ok) return { ok: true };
      return r.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) {}
        return { ok: false, code: j && j.code, msg: (j && (j.message || j.hint)) || ('http ' + r.status) };
      });
    }).then(function (res) {
      if (res.ok) return res;
      /* لو الحساب مش موجود في جدول المستخدمين، بنبعت البلاغ من غير ربط بالحساب */
      if (row.user_id && (res.code === '23503' || /foreign key/i.test(res.msg || ''))) {
        var anon = Object.assign({}, row);
        delete anon.user_id;
        return post(anon).then(function (r2) {
          if (!r2.ok) throw new Error('http ' + r2.status);
          return { ok: true };
        });
      }
      throw new Error(res.msg || 'send failed');
    }).then(function (res) {
      bumpSent();
      ta.value = '';
      countEl.textContent = '0 / ' + MAX_LEN;
      say('وصل البلاغ، شكرًا لك. لو سبت وسيلة تواصل هنرد عليك.', 'ok');
      sendBtn.disabled = false;
    }).catch(function () {
      say('مش قادرين نبعت البلاغ دلوقتي. جرّب تاني بعد شوية أو ابعتلنا من صفحة «تواصل معنا».', 'err');
      sendBtn.disabled = false;
    });
  }

  /* صفحة المساعد فيها مربع كتابة تحت: نخفي زر البلاغات عشان ما يغطّيهوش */
  function syncComposer() {
    var has = !!document.getElementById('chatInput');
    document.body.classList.toggle('has-composer', has);
  }

  function boot() {
    if (document.querySelector('.sr-fab')) return;
    build();
    syncComposer();
    /* الزر بيختفي وهو بيسكرول ويرجع بعد ما الوقفة، عشان ما يغطّيش المحتوى */
    var hideT = null, lastY = window.pageYOffset || 0;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset || 0;
      if (Math.abs(y - lastY) < 6) return;
      lastY = y;
      if (fab) fab.classList.add('sr-hide');
      clearTimeout(hideT);
      hideT = setTimeout(function () { if (fab) fab.classList.remove('sr-hide'); }, 500);
    }, { passive: true });
    window.addEventListener('hashchange', function () { setTimeout(syncComposer, 300); });
    try {
      var view = document.getElementById('view');
      if (view && window.MutationObserver) {
        new MutationObserver(function () { syncComposer(); }).observe(view, { childList: true });
      }
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
