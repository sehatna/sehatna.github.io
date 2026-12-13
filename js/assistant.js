/* المساعد الصحي: بحث في قاعدة أسئلة وأجوبة محلية (مش ذكاء اصطناعي) */
(function () {
  'use strict';
  var DATA_URL = '/data/qa.json';
  var LS = {
    open: 'phai-ai-open', favs: 'phai-ai-favs', rates: 'phai-ai-rates', hist: 'phai-ai-hist'
  };
  var CATS = {
    nutrition: 'التغذية', exercise: 'التمرين', weightloss: 'إنقاص الوزن', muscle: 'بناء العضل',
    sleep: 'النوم', supplements: 'المكملات', hydration: 'المياه والترطيب', general: 'الصحة العامة',
    injury: 'الإصابات والوقاية', progress: 'القياسات والتقدم', energy: 'الطاقة', medical: 'متى تروح لدكتور'
  };
  var db = null, state = { view: 'home', q: '', cat: '', item: null, tab: 'cats' };

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\w\u0600-\u06FF ]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  var esc = window.PhaiCore.esc;

  /* كلمات شائعة مش بتدل على موضوع — مش بنطابق بيها عشان مطلّعش نتائج وهمية */
  var STOP = {};
  ('ازاي ازاى إزاي إزاى ايه إيه تمام هو هي انا أنا ممكن عايز عاوز في من على عن ليه ليش ده دي دا دة اللي اللي ' +
   'موقع موقعك شرحت شرحولي شرح يا ولا او أو مع كده بس مش لا شكرا فيه فيها انت أنت حضرتك بتاع بتاعة حاجة شيء كمان ' +
   'برضه جدا قوي لو عشان علشان اشتغل بشتغل يعمل بتعمل اعمل قولي قول ازيك ازيكم السلام عليكم صباح مساء الخير النور ' +
   'عايزة عاوزة محتاج محتاجة ممكنة تاني كده اكتر اقل حلو وحش').split(/\s+/).forEach(function (w) { if (w) STOP[w] = 1; });

  function tok(w) {
    var t = norm(w);
    if (!t) return '';
    if (t.indexOf('ال') === 0 && t.length > 3) t = t.slice(2);
    return t;
  }
  function toks(str) {
    return norm(str).split(' ').filter(Boolean).map(tok).filter(Boolean);
  }

  function search(q, cat) {
    if (!db) return [];
    var items = db.items.filter(function (i) { return i.published !== false; });
    if (cat) items = items.filter(function (i) { return i.cat === cat; });
    var all = toks(q);
    if (!all.length) return items;
    var words = all.filter(function (w) { return !STOP[w] && w.length > 1; });
    /* لو السؤال كله كلمات شائعة، مفيش مطابقة حقيقية — منرجّعش نتائج وهمية */
    if (!words.length) return [];
    var scored = [];
    items.forEach(function (i) {
      var hay = toks(i.q_ar + ' ' + i.q_en + ' ' + i.a_ar);
      var title = toks(i.q_ar + ' ' + i.q_en);
      var hitTitle = 0, hitBody = 0;
      words.forEach(function (w) {
        var inT = title.some(function (t) { return t === w || (w.length >= 3 && t.indexOf(w) === 0) || (t.length >= 4 && w.indexOf(t) === 0); });
        var inB = hay.some(function (t) { return t === w || (w.length >= 3 && t.indexOf(w) === 0) || (t.length >= 4 && w.indexOf(t) === 0); });
        if (inT) hitTitle++;
        else if (inB) hitBody++;
      });
      var matched = hitTitle + hitBody;
      var coverage = matched / words.length;
      /* لازم تغطية معقولة للكلمات، وعلى الأقل كلمة واحدة في العنوان */
      if (matched >= 1 && hitTitle >= 1 && coverage >= 0.5) {
        scored.push({ i: i, s: hitTitle * 6 + hitBody * 2 + coverage * 4 });
      }
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.map(function (x) { return x.i; });
  }


  function itemById(id) { return db ? db.items.filter(function (i) { return i.id === id; })[0] : null; }

  /* ---------- markup ---------- */
  var root, btn, panel, bodyEl;

  function build() {
    root = document.createElement('div');
    root.className = 'aiw';
    root.innerHTML =
      '<button type="button" class="aiw-btn" id="aiwBtn" aria-label="افتح مساعد صحتنا" aria-expanded="false">' +
        '<svg class="aiw-glyph" viewBox="0 0 24 24" width="27" height="27" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6c0 3.9-3.8 7-8.5 7-1 0-2-.1-2.9-.4l-4.6 1.6 1.3-3.4c-1.4-1.3-2.3-3-2.3-4.8 0-3.9 3.8-7 8.5-7s8.5 3.1 8.5 7z"/><circle cx="8.6" cy="11.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="11.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="15.4" cy="11.6" r="1.05" fill="currentColor" stroke="none"/></svg>' +
      '</button>' +
      '<span class="aiw-tip" id="aiwTip">' +
        '<span class="aiw-tipav"><svg class="aiw-face" viewBox="0 0 64 64" width="34" height="34" aria-hidden="true" focusable="false"><defs><linearGradient id="aiwBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E86C8"/><stop offset="1" stop-color="#0B2545"/></linearGradient><clipPath id="aiwClip"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#aiwClip)"><rect width="64" height="64" fill="url(#aiwBg)"/><path d="M32 12.5c10.6 0 18.6 6.3 18.6 14.6S42.6 41.7 32 41.7c-1.8 0-3.5-.2-5.1-.5L18.4 46l2.1-6.3c-2.9-2.4-4.7-5.7-4.7-9.6 0-8.3 5.6-17.6 16.2-17.6z" fill="#FFFFFF"/><path d="M23 26.6h4.7l2.4-4.7 3.9 9.6 2.2-4.9H41" fill="none" stroke="#0B2545" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg></span>' +
        '<span class="aiw-tiptx">عايز تعرف سعراتك؟ اسألني</span>' +
        '<button type="button" class="aiw-tipx" data-act="tipx" aria-label="اقفل الرسالة">×</button>' +
      '</span>' +
      '<section class="aiw-panel" id="aiwPanel" aria-label="مساعد صحتنا" aria-hidden="true">' +
        '<header class="aiw-head">' +
          '<span class="aiw-avatar"><svg class="aiw-face" viewBox="0 0 64 64" width="34" height="34" aria-hidden="true" focusable="false"><defs><linearGradient id="aiwBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E86C8"/><stop offset="1" stop-color="#0B2545"/></linearGradient><clipPath id="aiwClip"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#aiwClip)"><rect width="64" height="64" fill="url(#aiwBg)"/><path d="M32 12.5c10.6 0 18.6 6.3 18.6 14.6S42.6 41.7 32 41.7c-1.8 0-3.5-.2-5.1-.5L18.4 46l2.1-6.3c-2.9-2.4-4.7-5.7-4.7-9.6 0-8.3 5.6-17.6 16.2-17.6z" fill="#FFFFFF"/><path d="M23 26.6h4.7l2.4-4.7 3.9 9.6 2.2-4.9H41" fill="none" stroke="#0B2545" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg></span>' +
          '<div class="aiw-titles"><strong>مساعد صحتنا</strong><span class="aiw-status"><i></i>' + STATUS_TXT + '</span></div>' +
          '<button type="button" class="aiw-icon" data-act="min" aria-label="صغّر">–</button>' +
          '<button type="button" class="aiw-icon" data-act="close" aria-label="اقفل">×</button>' +
        '</header>' +
        '<div class="aiw-search"><input id="aiwInput" type="search" placeholder="اسأل أو دوّر… (عربي أو English)" autocomplete="off"><button type="button" class="aiw-go" data-act="search">دوّر</button></div>' +
        '<div class="aiw-tabs"><button type="button" data-tab="cats" class="on">الأقسام</button><button type="button" data-tab="favs">المفضلة</button><button type="button" data-tab="hist">آخر أسئلتي</button></div>' +
        '<div class="aiw-body" id="aiwBody"></div>' +
        '<footer class="aiw-foot">معلومة تثقيفية مش تشخيص. لو عندك أعراض خطيرة كلّم دكتور.</footer>' +
      '</section>';
    document.body.appendChild(root);
    btn = root.querySelector('#aiwBtn');
    panel = root.querySelector('#aiwPanel');
    bodyEl = root.querySelector('#aiwBody');
    btn.addEventListener('click', function () { toggle(); });
    panel.addEventListener('click', onClick);
    panel.querySelector('#aiwInput').addEventListener('input', function (e) {
      state.q = e.target.value; state.view = 'results'; state.aiAnswer = ''; state.aiError = ''; render();
    });
    panel.querySelector('#aiwInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); askNow(); }
    });
    setOpen(read(LS.open, false), true);
    /* كارت نداء مرة واحدة في الجلسة: بيظهر لوحده وبيختفي، ومش بيفتح اللوحة */
    try {
      if (!sessionStorage.getItem('phai.aiwTip')) {
        sessionStorage.setItem('phai.aiwTip', '1');
        setTimeout(function () { if (root && !panel.classList.contains('open')) root.classList.add('tip-on'); }, 1800);
        setTimeout(function () { if (root) root.classList.remove('tip-on'); }, 12000);
      }
    } catch (e) {}
  }

  function onClick(e) {
    var b = e.target.closest('[data-act],[data-tab],[data-cat],[data-item],[data-fav],[data-rate]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'tipx') { root.classList.remove('tip-on'); return; }
    if (act === 'close') { setOpen(false); return; }
    if (act === 'min') { setOpen(false); return; }
    if (act === 'back') { state.view = 'home'; state.item = null; render(); return; }
    if (act === 'home') { state.view = 'home'; state.item = null; state.q = ''; var inp = panel.querySelector('#aiwInput'); if (inp) inp.value = ''; render(); return; }
    if (act === 'search') { askNow(); return; }
    if (act === 'ai') { askAI(); return; }
    var tab = b.getAttribute('data-tab');
    if (tab) { state.tab = tab; state.view = 'home'; render(); return; }
    var cat = b.getAttribute('data-cat');
    if (cat) { state.cat = state.cat === cat ? '' : cat; state.view = 'results'; render(); return; }
    var it = b.getAttribute('data-item');
    if (it) { openItem(it); return; }
    var fav = b.getAttribute('data-fav');
    if (fav) { toggleFav(fav); return; }
    var rate = b.getAttribute('data-rate');
    if (rate) {
      var rates = read(LS.rates, {});
      rates[state.item.id] = Number(rate);
      write(LS.rates, rates);
      render();
      return;
    }
  }

  function toggleFav(id) {
    var favs = read(LS.favs, []);
    var i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.push(id);
    write(LS.favs, favs);
    render();
  }

  function openItem(id) {
    var it = itemById(id);
    if (!it) return;
    state.item = it; state.view = 'item';
    var hist = read(LS.hist, []);
    hist = hist.filter(function (x) { return x !== id; });
    hist.unshift(id);
    write(LS.hist, hist.slice(0, 20));
    render();
  }

  function setOpen(open, silent) {
    if (!panel) return;
    panel.classList.toggle('open', !!open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.classList.toggle('hidden', !!open);
    if (!silent) write(LS.open, !!open);
    if (open) {
      if (!db) load();
      startModalWatch();
      var i = panel.querySelector('#aiwInput');
      if (i && window.innerWidth > 480) setTimeout(function () { i.focus(); }, 220);
    } else {
      stopModalWatch();
    }
  }
  function toggle() { setOpen(!panel.classList.contains('open')); }

  /* ---------- render ---------- */
  function itemRow(it) {
    return '<button type="button" class="aiw-item" data-item="' + it.id + '">' +
      '<span class="aiw-item-q">' + esc(it.q_ar) + '</span>' +
      '<span class="aiw-item-c">' + esc(CATS[it.cat] || '') + '</span></button>';
  }

  /* السطر اللي تحت الاسم بيوصف الحقيقة الحالية: الذكاء الاصطناعي مقفول ولا شغال */
  var STATUS_TXT = (window.PHAI_CONFIG && window.PHAI_CONFIG.AI_ENABLED === true)
    ? 'متصل · بنك أسئلة موثقة + مساعد ذكي'
    : 'مساعد محلي · بيقرا بياناتك على جهازك';
  var AV_SMALL = '<svg class="aiw-face" viewBox="0 0 64 64" width="28" height="28" aria-hidden="true" focusable="false"><defs><linearGradient id="aiwBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E86C8"/><stop offset="1" stop-color="#0B2545"/></linearGradient><clipPath id="aiwClip"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#aiwClip)"><rect width="64" height="64" fill="url(#aiwBg)"/><path d="M32 12.5c10.6 0 18.6 6.3 18.6 14.6S42.6 41.7 32 41.7c-1.8 0-3.5-.2-5.1-.5L18.4 46l2.1-6.3c-2.9-2.4-4.7-5.7-4.7-9.6 0-8.3 5.6-17.6 16.2-17.6z" fill="#FFFFFF"/><path d="M23 26.6h4.7l2.4-4.7 3.9 9.6 2.2-4.9H41" fill="none" stroke="#0B2545" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
  var AI_LIMIT_MSG = 'وصلت لحد الأسئلة المسموح في الوقت ده. جرّب تاني بعد شوية، وبنك الأسئلة شغال عادي.';

  function aiBlock() {
    if (state.foodAnswer) {
      return '<div class="aiw-ai"><div class="aiw-ai-h">من قاعدة الأكل المصرية</div>' +
        '<p class="aiw-ai-p">' + esc(state.foodAnswer) + '</p></div>';
    }
    if (!window.PhaiAI || !window.PhaiAI.enabled()) return '';
    if (state.aiBusy) return '<div class="aiw-ai"><div class="aiw-ai-h">المساعد الذكي</div><p class="aiw-ai-p aiw-typing" role="status" aria-label="بفكر"><i></i><i></i><i></i></p></div>';
    if (state.aiError === 'declined') return '<div class="aiw-ai"><p class="aiw-ai-p">تمام، مفيش إرسال. تقدر ترجع لبنك الأسئلة أو تجرب كلمة تانية.</p></div>';
    if (state.aiError === 'guest_hour' || state.aiError === 'ip_hour' || state.aiError === 'ip_day' || state.aiError === 'user_day' || state.aiError === 'rate' || state.aiError === 'daily') {
      return '<div class="aiw-ai"><p class="aiw-ai-p">' + AI_LIMIT_MSG + '</p></div>';
    }
    if (state.aiError) return '<div class="aiw-ai"><p class="aiw-ai-p">مش لاقي إجابة دلوقتي. جرّب كلمة تانية، أو اسأل دكتور لو الموضوع مقلق.</p></div>';
    if (state.aiAnswer) {
      return '<div class="aiw-ai"><div class="aiw-ai-h">المساعد الذكي <span class="aiw-ai-tag">Groq · مش بديل عن طبيب</span></div>' +
        '<p class="aiw-ai-p">' + esc(state.aiAnswer).replace(/\n/g, '<br>') + '</p></div>';
    }
    return '<div class="aiw-ai"><button type="button" class="aiw-ai-btn" data-act="ai">' +
      'مفيش إجابة في بنك الأسئلة — اسأل المساعد الذكي</button>' +
      '<p class="aiw-ai-note">هيتبعت نص سؤالك بس لخدمة Groq، من غير أي بيانات من ملفك. أول مرة هيظهرلك طلب موافقة.</p></div>';
  }

  function askAI() {
    if (!window.PhaiAI) return;
    state.aiBusy = true; state.aiAnswer = ''; state.aiError = ''; render();
    window.PhaiAI.ask(state.q).then(function (r) {
      state.aiBusy = false;
      if (r && r.answer) state.aiAnswer = r.answer;
      else state.aiError = (r && r.error) || 'unavailable';
      render();
    });
  }

  /* السؤال المكتوب بيروح للمساعد الذكي على طول، وبنك الأسئلة بيبقى اقتراحات تحت */
  /* سؤال عن أكلة معينة: بنجاوب من قاعدة الأكل المصرية نفسها، من غير أي إنترنت */
  function nzText(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه').replace(/[؟?،,.:!\-]/g, ' ');
  }
  function nzWords(s) {
    return nzText(s).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^ال/, ''); });
  }
  function foodAnswer(q) {
    var t = String(q || '').trim();
    if (!t || !window.LIB || !window.LIB.searchFoods) return '';
    var key = /(سعر|سعرة|سعرات|كالوري|kcal|calorie)/i.test(t) ? 'kcal'
      : /(بروتين|protein)/i.test(t) ? 'protein'
      : /(كارب|نشويات|carb)/i.test(t) ? 'carbs'
      : /(دهون|fat)/i.test(t) ? 'fat' : '';
    if (!key) return '';
    var qw = nzWords(t);
    /* بندوّر على اسم الأكلة نفسه: كل كلمة في السؤال بندوّر بيها، وبنجمع النتايج */
    var hits = [];
    var seen = {};
    var words = qw.filter(function (w) { return w.length > 2; });
    for (var i = 0; i < words.length; i++) {
      var part = window.LIB.searchFoods(words[i], 40) || [];
      for (var k = 0; k < part.length; k++) {
        var nm = String(part[k].ar || '');
        if (!nm || seen[nm]) continue;
        seen[nm] = 1;
        hits.push(part[k]);
      }
    }
    /* لازم كل كلمات اسم الأكلة تبقى مذكورة في السؤال، وبنجيب أطول اسم مطابق */
    var f = null;
    var best = 0;
    for (var j = 0; j < hits.length; j++) {
      var fw = nzWords(hits[j].ar);
      if (!fw.length) continue;
      var all = fw.every(function (w) { return qw.indexOf(w) > -1; });
      if (all && fw.length > best) { f = hits[j]; best = fw.length; }
    }
    if (!f) return '';
    var v = f && f.per100 ? Number(f.per100[key]) : NaN;
    if (!isFinite(v)) return '';
    var label = key === 'kcal' ? 'سعرة حرارية' : key === 'protein' ? 'جم بروتين' : key === 'carbs' ? 'جم كارب' : 'جم دهون';
    var out = f.ar + ': كل ١٠٠ جم فيها ' + (Math.round(v * 10) / 10) + ' ' + label + ' تقريبًا.';
    if (f.portions && f.portions.length) {
      var p0 = f.portions[0];
      out += ' و' + p0.label + ' (' + p0.grams + ' جم) فيها حوالي ' + Math.round((v * p0.grams) / 100) + ' ' + (key === 'kcal' ? 'سعرة' : 'جم') + '.';
    }
    return out;
  }

  function askNow() {
    var inp = panel.querySelector('#aiwInput');
    state.q = (inp ? inp.value : '').trim();
    state.aiAnswer = ''; state.aiError = ''; state.foodAnswer = '';
    if (!state.q) { state.view = 'home'; render(); return; }
    var fa = foodAnswer(state.q);
    if (fa) { state.foodAnswer = fa; state.view = 'results'; render(); return; }
    if (!window.PhaiAI || !window.PhaiAI.enabled()) { state.view = 'results'; render(); return; }
    state.view = 'ask';
    render();
    askAI();
  }

  function renderAsk() {
    var res = search(state.q, '');
    var html = '<p class="aiw-ask-q">سؤالك: ' + esc(state.q) + '</p>';
    if (state.aiBusy) {
      html += '<div class="aiw-answer"><div class="aiw-answer-h">المساعد الذكي</div><p class="aiw-answer-p aiw-typing" role="status" aria-label="بفكر في سؤالك"><i></i><i></i><i></i></p></div>';
    } else if (state.aiAnswer) {
      html += '<div class="aiw-answer"><div class="aiw-answer-h">رد المساعد الذكي ' +
        '<span class="aiw-ai-tag">Groq · مش بديل عن طبيب</span></div>' +
        '<p class="aiw-answer-p">' + esc(state.aiAnswer).replace(/\n/g, '<br>') + '</p></div>';
    } else if (state.aiError === 'declined') {
      html += '<div class="aiw-answer"><div class="aiw-answer-h">المساعد الذكي</div>' +
        '<p class="aiw-answer-p">تمام، مفيش إرسال. تقدر تشوف الأسئلة القريبة تحت، أو تدوس «اسأل» تاني لو غيرت رأيك.</p></div>';
    } else if (state.aiError === 'guest_hour' || state.aiError === 'ip_hour' || state.aiError === 'ip_day' || state.aiError === 'user_day' || state.aiError === 'rate' || state.aiError === 'daily') {
      html += '<div class="aiw-answer"><div class="aiw-answer-h">المساعد الذكي</div><p class="aiw-answer-p">' + AI_LIMIT_MSG + '</p></div>';
    } else if (state.aiError) {
      html += '<div class="aiw-answer"><div class="aiw-answer-h">المساعد الذكي</div>' +
        '<p class="aiw-answer-p">مش قادر أجاوب دلوقتي. جرّب تاني بعد شوية، ولو الموضوع صحي ومقلق اسأل دكتور. وفي أسئلة قريبة تحت تقدر تشوفها.</p></div>';
    }
    if (res.length) {
      html += '<div class="aiw-sug"><div class="aiw-sug-t">أسئلة قريبة من بنك الأسئلة</div>' +
        res.slice(0, 5).map(itemRow).join('') + '</div>';
    } else {
      html += '<p class="aiw-ai-note">مفيش أسئلة قريبة من سؤالك في بنك الأسئلة.</p>';
    }
    bodyEl.innerHTML = html;
  }

  function render() {
    if (!bodyEl) return;
    if (!db) { bodyEl.innerHTML = '<div class="aiw-empty">بجيب قاعدة الأسئلة…</div>'; return; }
    panel.querySelectorAll('[data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === (state.view === 'home' ? state.tab : ''));
    });
    if (state.view === 'ask') { renderAsk(); return; }
    if (state.view === 'item' && state.item) { renderItem(); return; }
    if (state.view === 'results') {
      var res = search(state.q, state.cat);
      var head = '<div class="aiw-reshead">' +
        (state.cat ? '<button type="button" class="aiw-chip on" data-cat="' + state.cat + '">' + esc(CATS[state.cat]) + ' ×</button>' : '') +
        '<span>' + res.length + ' نتيجة</span></div>';
      if (!res.length && state.foodAnswer) {
        bodyEl.innerHTML = aiBlock();
        return;
      }
      if (!res.length) {
        bodyEl.innerHTML = head + '<div class="aiw-empty"><strong>مفيش إجابة عندي للسؤال ده.</strong>' +
          '<p>قاعدة الأسئلة بتتوسّع باستمرار، ومفيش عندي إجابة موثوقة للسؤال ده دلوقتي. جرّب كلمة تانية أو اختار قسم. ولو الموضوع صحي ومقلق، اسأل دكتور.</p>' +
          '<button type="button" class="aiw-link" data-act="home">رجوع للأقسام</button></div>' + aiBlock();
        return;
      }
      bodyEl.innerHTML = head + '<div class="aiw-list">' + res.slice(0, 40).map(itemRow).join('') + '</div>';
      return;
    }
    if (state.view === 'home') {
      if (state.tab === 'favs') {
        var favs = read(LS.favs, []).map(itemById).filter(Boolean);
        bodyEl.innerHTML = favs.length ? '<div class="aiw-list">' + favs.map(itemRow).join('') + '</div>'
          : '<div class="aiw-empty">مفيش أسئلة في المفضلة. اضغط النجمة في أي إجابة.</div>';
        return;
      }
      if (state.tab === 'hist') {
        var hist = read(LS.hist, []).map(itemById).filter(Boolean);
        bodyEl.innerHTML = hist.length ? '<div class="aiw-list">' + hist.map(itemRow).join('') + '</div>'
          : '<div class="aiw-empty">لسه مسألتش حاجة. اكتب سؤالك فوق.</div>';
        return;
      }
      var counts = {};
      db.items.forEach(function (i) { if (i.published !== false) counts[i.cat] = (counts[i.cat] || 0) + 1; });
      var hello = '<div class="aiw-hello"><span class="aiw-hello-av">' + AV_SMALL + '</span>' +
        '<div class="aiw-bubble"><strong>أهلاً بيك</strong>' +
        '<p>اسألني عن سعراتك أو تمرينك، أو اختار قسم من تحت وأنا أوريك الأسئلة اللي عندي.</p></div></div>';
      bodyEl.innerHTML = hello + '<div class="aiw-cats">' + Object.keys(CATS).map(function (k) {
        return '<button type="button" class="aiw-cat" data-cat="' + k + '">' + esc(CATS[k]) +
          '<span>' + (counts[k] || 0) + '</span></button>';
      }).join('') + '</div>';
      return;
    }
  }

  function renderItem() {
    var it = state.item;
    var favs = read(LS.favs, []);
    var rates = read(LS.rates, {});
    var myRate = rates[it.id] || 0;
    var related = db.items.filter(function (x) { return x.cat === it.cat && x.id !== it.id && x.published !== false; }).slice(0, 3);
    bodyEl.innerHTML =
      '<div class="aiw-detail">' +
        '<button type="button" class="aiw-back" data-act="back">→ رجوع</button>' +
        '<h3>' + esc(it.q_ar) + '</h3>' +
        (it.q_en ? '<p class="aiw-en">' + esc(it.q_en) + '</p>' : '') +
        '<p class="aiw-ans">' + esc(it.a_ar) + '</p>' +
        (it.caveat ? '<p class="aiw-caveat">' + esc(it.caveat) + '</p>' : '') +
        '<div class="aiw-src">المصدر: <a href="' + esc(it.source.url) + '" target="_blank" rel="noopener nofollow">' + esc(it.source.name) + '</a>' +
          '<span>آخر مراجعة: ' + esc(it.reviewed) + '</span></div>' +
        '<div class="aiw-actions">' +
          '<button type="button" class="aiw-star' + (favs.indexOf(it.id) > -1 ? ' on' : '') + '" data-fav="' + it.id + '">' +
            (favs.indexOf(it.id) > -1 ? '★ في المفضلة' : '☆ ضيف للمفضلة') + '</button>' +
          '<div class="aiw-rate"><span>قيّم الإجابة:</span>' +
            [1,2,3,4,5].map(function (n) {
              return '<button type="button" class="aiw-r' + (myRate >= n ? ' on' : '') + '" data-rate="' + n + '" aria-label="' + n + ' من 5">★</button>';
            }).join('') + '</div>' +
        '</div>' +
        (related.length ? '<div class="aiw-related"><div class="aiw-related-t">أسئلة قريبة</div>' + related.map(itemRow).join('') + '</div>' : '') +
      '</div>';
    bodyEl.scrollTop = 0;
  }

  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };

  function mapRow(r) {
    return {
      id: r.id, cat: r.cat, q_ar: r.q_ar, q_en: r.q_en || '', a_ar: r.a_ar,
      source: { name: r.source_name || '', url: r.source_url || '#' },
      reviewed: (r.reviewed_on || '').slice(0, 7), published: true, caveat: r.caveat || ''
    };
  }

  /* الأسئلة بتتحمّل من قاعدة البيانات (Supabase) ولو مش متاحة نرجع للملف المحلي */
  /* الكاش في sessionStorage: بنجيب بنك الأسئلة مرة واحدة في الجلسة بدل كل صفحة */
  var QA_CACHE = 'phai-qa-v1', QA_TTL = 6 * 60 * 60 * 1000;
  function cacheGet() {
    try {
      var raw = sessionStorage.getItem(QA_CACHE);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.items) || !d.items.length) return null;
      if (Date.now() - (d.t || 0) > QA_TTL) return null;
      return d.items;
    } catch (e) { return null; }
  }
  function cacheSet(items) {
    try { sessionStorage.setItem(QA_CACHE, JSON.stringify({ t: Date.now(), items: items })); } catch (e) {}
  }

  function load() {
    var cached = cacheGet();
    if (cached) { db = { source: 'cache', items: cached }; render(); return; }
    var q = SB.url + '/rest/v1/qa_questions?select=id,cat,q_ar,q_en,a_ar,source_name,source_url,reviewed_on,caveat' +
      '&published=eq.true&order=sort_order.asc&limit=1000';
    fetch(q, { headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key }, cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('db'); return r.json(); })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) throw new Error('empty');
        db = { source: 'db', items: rows.map(mapRow) };
        cacheSet(db.items);
        render();
      })
      .catch(function () {
        fetch(DATA_URL, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
          db = d; db.source = 'file'; render();
        }).catch(function () {
          if (bodyEl) bodyEl.innerHTML = '<div class="aiw-empty">مش قادر أحمّل قاعدة الأسئلة دلوقتي.</div>';
        });
      });
  }

  /* بيخفي الزرار وهو المودال/الديالوج مفتوح. المؤقت بيشتغل بس واللوحة مفتوحة،
     مش طول ما الصفحة مفتوحة. */
  var modalTimer = null;
  function modalTick() {
    if (!root) return;
    var open = false;
    document.querySelectorAll('[class*="modal"],[class*="Modal"],dialog[open],[aria-modal="true"]').forEach(function (el) {
      if (root.contains(el)) return;
      var cs = getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 40) open = true;
    });
    root.classList.toggle('behind-modal', open);
  }
  function startModalWatch() {
    if (modalTimer) return;
    modalTick();
    modalTimer = setInterval(modalTick, 500);
  }
  function stopModalWatch() {
    if (modalTimer) { clearInterval(modalTimer); modalTimer = null; }
    if (root) root.classList.remove('behind-modal');
  }

  function boot() {
    build();
    render();
    window.PhaiAssistant = { open: function () { setOpen(true); }, close: function () { setOpen(false); }, search: function (q) { state.q = q; state.view = 'results'; render(); setOpen(true); }, source: function () { return db ? db.source : null; }, count: function () { return db ? db.items.length : 0; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
