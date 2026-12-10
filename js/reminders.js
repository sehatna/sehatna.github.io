/* تذكيرات المتصفح + حفظ التقدم.
   كل حاجة هنا على جهازك: الإعدادات، آخر صفحة، والمقالات اللي قريتها.
   التذكيرات بتشتغل والموقع مفتوح (مفيش سيرفر بيبعت إشعارات). */
(function () {
  'use strict';

  var REM_KEY = 'phai-reminders';
  var FIRED_KEY = 'phai-rem-fired';
  var SEEN_KEY = 'phai-art-seen';
  var READ_KEY = 'phai-art-read';
  var ROUTE_KEY = 'phai-last-route';
  var WINDOW_MIN = 90; /* لو فات أكتر من كده من غير ما الموقع يفتح، منزعجش */

  function readJson(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return ('0' + n).slice(-2); }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hhmm(d) { d = d || new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function toMin(t) { var p = t.split(':'); return Number(p[0]) * 60 + Number(p[1]); }

  /* مواعيد التذكيرات (بتوقيت الجهاز) */
  var SCHEDULE = {
    water: { times: ['11:00', '14:00', '17:00', '20:00'], title: 'وقت المياه', body: function () {
      var cups = waterCups();
      return cups ? 'كوباية مية دلوقتي؟ هدفك النهارده ' + cups + ' كوب.' : 'كوباية مية دلوقتي؟';
    } },
    workout: { times: ['18:00'], title: 'وقت التمرين', when: function () { return planKind() === 'training'; }, body: function () { return 'جلسة النهارده مستنياك. ٢٠ دقيقة كفاية للبداية.'; } },
    meals: { times: ['09:00', '13:30', '17:30', '20:30'], title: 'موعد وجبة', body: function () { return 'سجّل وجبتك عشان أرقامك تفضل مظبوطة.'; } },
    weight: { times: ['08:00'], title: 'تسجيل الوزن', body: function () { return 'وزن الصبح أدق. سجّله في ثانية من المتابعة.'; } },
    sleep: { times: ['22:30'], title: 'قرب وقت النوم', body: function () { return 'اقفل الشاشة بدري. النوم جزء من الخطة مش رفاهية.'; } },
    rest: { times: ['11:00'], title: 'يوم راحة', when: function () { return planKind() === 'rest'; }, body: function () { return 'الراحة جزء من الخطة. الجسم بيبني وهو مرتاح.'; } }
  };

  function waterCups() {
    var p = (window.App && window.App.profile) || null;
    var kg = p && Number(p.weightKg);
    if (!kg) return null;
    var ml = Math.round((kg * 35 + 500) / 50) * 50;
    return Math.round(ml / 250);
  }

  /* نوع يوم الخطة النهارده (training / rest / null لو مفيش خطة) */
  function planKind() {
    var plan = (window.App && window.App.workoutPlan) || null;
    if (!plan || !plan.days) return null;
    var names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var today = names[new Date().getDay()];
    var d = plan.days.filter(function (x) { return x.day === today; })[0];
    return d ? d.kind : null;
  }

  function canNotify() { return ('Notification' in window) && Notification.permission === 'granted'; }

  function notify(title, body, tag) {
    if (!canNotify()) return false;
    var opts = {
      body: body, tag: tag, dir: 'rtl', lang: 'ar',
      icon: '/logo-192.png', badge: '/logo-192.png', data: { url: '/' }
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(function (reg) {
        try { reg.showNotification(title, opts); } catch (e) {}
      }).catch(function () {});
    } else {
      try { new Notification(title, opts); } catch (e) {}
    }
    return true;
  }

  /* فحص المواعيد: بيتنادى عند فتح الموقع وكل دقيقة */
  function tick() {
    var prefs = readJson(REM_KEY, {});
    var fired = readJson(FIRED_KEY, {});
    var today = dayKey();
    if (fired.day !== today || !fired.items) fired = { day: today, items: {} };

    var now = new Date();
    var cur = toMin(hhmm(now));
    Object.keys(SCHEDULE).forEach(function (id) {
      if (!prefs[id]) return;
      if (typeof SCHEDULE[id].when === 'function' && !SCHEDULE[id].when()) return;
      SCHEDULE[id].times.forEach(function (time) {
        var key = id + '@' + time;
        if (fired.items[key]) return;
        var diff = cur - toMin(time);
        if (diff >= 0 && diff <= WINDOW_MIN) {
          var body = typeof SCHEDULE[id].body === 'function' ? SCHEDULE[id].body() : SCHEDULE[id].body;
          if (notify(SCHEDULE[id].title, body, key)) fired.items[key] = 1;
        }
      });
    });
    writeJson(FIRED_KEY, fired);
  }

  /* مقال جديد: بنقارن اللي شفناه باللي في الموقع */
  function checkNewArticles() {
    var arts = (window.LIB && window.LIB.ARTICLES) || [];
    if (!arts.length) return;
    var prefs = readJson(REM_KEY, {});
    var seen = readJson(SEEN_KEY, null);
    var ids = arts.map(function (a) { return a.id; });
    if (seen === null) { writeJson(SEEN_KEY, ids); return; } /* أول زيارة: بنسجّل ومش بنبعت */
    var fresh = arts.filter(function (a) { return seen.indexOf(a.id) < 0; });
    if (fresh.length && prefs.articles) {
      notify('مقال جديد على صحتنا', fresh[0].title + (fresh.length > 1 ? ' و' + (fresh.length - 1) + ' كمان' : ''), 'art-new');
    }
    if (fresh.length) writeJson(SEEN_KEY, ids);
  }

  /* المقالات المقروءة */
  function markRead(id) {
    if (!id) return;
    var r = readJson(READ_KEY, []);
    if (r.indexOf(id) < 0) { r.push(id); writeJson(READ_KEY, r); }
  }
  function readList() { return readJson(READ_KEY, []); }
  function readCount() { return readList().length; }
  function isRead(id) { return readList().indexOf(id) > -1; }

  /* آخر صفحة */
  function setLastRoute(hash) {
    var r = String(hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!r || r === 'dashboard') return; /* لوحة التحكم مش «صفحة» نكمّل منها */
    writeJson(ROUTE_KEY, { route: r, at: new Date().toISOString() });
  }
  function lastRoute() { var v = readJson(ROUTE_KEY, null); return v && v.route ? v : null; }

  function requestPermission() {
    if (!('Notification' in window)) return Promise.resolve('unsupported');
    if (Notification.permission === 'granted') return Promise.resolve('granted');
    return Notification.requestPermission().catch(function () { return 'default'; });
  }

  function init() {
    try {
      setLastRoute(location.hash);
      window.addEventListener('hashchange', function () { setLastRoute(location.hash); });
      tick();
      checkNewArticles();
      setInterval(tick, 60000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') { tick(); checkNewArticles(); }
      });
    } catch (e) {}
  }

  window.PhaiKeep = {
    init: init, notify: notify, canNotify: canNotify, requestPermission: requestPermission,
    tick: tick, markRead: markRead, isRead: isRead, readCount: readCount, readList: readList,
    lastRoute: lastRoute, setLastRoute: setLastRoute, checkNewArticles: checkNewArticles,
    schedule: SCHEDULE
  };
})();
