/* Local data layer.
   The site is static: no server, no account, no network call of any kind.
   Everything lives in this browser's localStorage, on this device only. */
(function () {
  'use strict';

  var PREFIX = 'phai.v1.';
  var SESSION_KEY = PREFIX + 'session';
  var LEGACY_OWNER_KEY = PREFIX + '__legacyOwner';

  function rawGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function sessionRaw() { try { return JSON.parse(rawGet(SESSION_KEY) || 'null'); } catch (e) { return null; } }

  /* كل حساب ليه مساحة تخزين مستقلة: phai.v1.u.<user_id>.<key>
     ولو مفيش حساب مسجل دخول، البيانات بتتخزن في مساحة الجهاز phai.v1.<key>. */
  function scopePrefix() {
    var s = sessionRaw();
    return (s && s.user_id) ? (PREFIX + 'u.' + s.user_id + '.') : PREFIX;
  }

  /* نقل بيانات النسخة القديمة (قبل عزل الحسابات) لصاحبها مرة واحدة بس.
     لو مفيش جلسة وقت التحميل، البيانات دي بتفضل بيانات جهاز ومش بتتنقل لأي حساب. */
  function adoptLegacy() {
    try {
      if (rawGet(LEGACY_OWNER_KEY) !== null) return;
      var s = sessionRaw();
      var legacy = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0 && k.indexOf(PREFIX + 'u.') !== 0 && k !== SESSION_KEY && k !== LEGACY_OWNER_KEY) legacy.push(k);
      }
      if (!s || !s.user_id) { rawSet(LEGACY_OWNER_KEY, ''); return; }
      var sp = PREFIX + 'u.' + s.user_id + '.';
      legacy.forEach(function (k) { rawSet(sp + k.slice(PREFIX.length), rawGet(k) || ''); });
      legacy.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      rawSet(LEGACY_OWNER_KEY, s.user_id);
    } catch (e) {}
  }
  adoptLegacy();

  function read(key, dflt) {
    try {
      var raw = key === 'session' ? rawGet(SESSION_KEY) : rawGet(scopePrefix() + key);
      return raw ? JSON.parse(raw) : dflt;
    } catch (e) { return dflt; }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key === 'session' ? SESSION_KEY : (scopePrefix() + key), JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* فشل الحفظ لازم يبان للمستخدم، مش يعدي بصمت (البند 11) */
  function storageFullError() {
    return new Error('مساحة المتصفح امتلت، مقدرتش أحفظ البيانات. امسح صور قديمة من «تطور الجسم» أو نزّل نسخة احتياطية، وجرب تاني.');
  }
  function mustWrite(key, value) {
    if (!write(key, value)) throw storageFullError();
    return true;
  }

  /* أي دالة في الـAPI بترمي خطأ متزامن لازم ترجع Promise مرفوض، عشان الواجهة تمسك الخطأ */
  function guardApi(obj) {
    Object.keys(obj).forEach(function (k) {
      var fn = obj[k];
      if (typeof fn !== 'function') return;
      obj[k] = function () {
        try { return fn.apply(this, arguments); }
        catch (e) { return Promise.reject(e); }
      };
    });
    return obj;
  }
  function scopeKeys() {
    var out = [], sp = scopePrefix();
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(PREFIX) !== 0) continue;
        if (sp === PREFIX) {
          if (k.indexOf(PREFIX + 'u.') === 0) continue;
          if (k === SESSION_KEY || k === LEGACY_OWNER_KEY) continue;
          out.push(k);
        } else if (k.indexOf(sp) === 0) out.push(k);
      }
    } catch (e) {}
    return out;
  }
  function lib() {
    if (!window.LIB) throw new Error('الملف الأساسي مش محمّل. اعمل تحديث للصفحة.');
    return window.LIB;
  }
  function sortByDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }

  /* ---------- profile ---------- */
  var TEXT_FIELDS = ['name', 'birthDate', 'sex', 'activityLevel', 'workNature', 'goal', 'sleepQuality', 'currentDiet', 'fitnessLevel', 'place'];
  var NUM_FIELDS = ['heightCm', 'weightKg', 'waistCm', 'sleepHours'];
  var LONG_FIELDS = ['chronicConditions', 'injuries', 'medications', 'allergies', 'notes'];
  var LIST_FIELDS = ['equipment'];

  function normalizeProfile(input) {
    var out = {};
    var src = input && typeof input === 'object' ? input : {};
    TEXT_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = typeof v === 'string' ? v.trim().slice(0, 200) : '';
    });
    NUM_FIELDS.forEach(function (k) {
      var v = Number(src[k]);
      out[k] = isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : null;
    });
    LONG_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = typeof v === 'string' ? v.trim().slice(0, 2000) : '';
    });
    LIST_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.trim().slice(0, 60); }).slice(0, 30) : [];
    });
    if (out.birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(out.birthDate)) out.birthDate = '';
    if (out.place && out.place !== 'البيت' && out.place !== 'الجيم') out.place = '';
    var av = src.avatar;
    out.avatar = (typeof av === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(av) && av.length < 400000) ? av : '';
    if (out.heightCm && (out.heightCm < 80 || out.heightCm > 250)) out.heightCm = null;
    if (out.weightKg && (out.weightKg < 25 || out.weightKg > 350)) out.weightKg = null;
    if (out.waistCm && (out.waistCm < 40 || out.waistCm > 200)) out.waistCm = null;
    if (out.sleepHours && (out.sleepHours < 0 || out.sleepHours > 24)) out.sleepHours = null;
    return out;
  }

  /* ---------- entries ---------- */
  function clampInt(v, lo, hi) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }
  function clampNum(v, lo, hi) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return Math.round(Math.max(lo, Math.min(hi, n)) * 10) / 10;
  }
  function upsertEntry(body) {
    var date = String(body.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var e = {
      date: date,
      weight: clampNum(body.weight, 25, 350),
      water: clampInt(body.water, 0, 30),
      sleep: clampNum(body.sleep, 0, 24),
      activity: clampInt(body.activity, 1, 5),
      energy: clampInt(body.energy, 1, 5),
      mood: clampInt(body.mood, 1, 5),
      workouts: clampInt(body.workouts, 0, 10) || 0,
      meals: clampInt(body.meals, 0, 10) || 0,
      steps: clampInt(body.steps, 0, 100000),
      symptoms: typeof body.symptoms === 'string' ? body.symptoms.trim().slice(0, 1000) : '',
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : ''
    };
    var all = read('entries', []).filter(function (x) { return x.date !== date; });
    all.push(e);
    all.sort(sortByDate);
    mustWrite('entries', all);
    if (session()) pushEntry(e).catch(function () {});
    return e;
  }
  function listEntries(days) {
    var n = Math.max(1, Math.min(400, Number(days) || 60));
    return read('entries', []).slice().sort(sortByDate).slice(-n);
  }

  /* ---------- fitness tests ---------- */
  function listTests() {
    return read('tests', []).slice().sort(function (a, b) {
      if (a.date === b.date) return (b.id || 0) - (a.id || 0);
      return a.date < b.date ? 1 : -1;
    }).slice(0, 50);
  }
  function addTest(body) {
    var date = String(body.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var all = read('tests', []);
    var maxId = all.reduce(function (m, t) { return Math.max(m, t.id || 0); }, 0);
    all.push({
      id: maxId + 1,
      date: date,
      plankSec: clampInt(body.plankSec, 0, 600),
      pushups: clampInt(body.pushups, 0, 200),
      squats: clampInt(body.squats, 0, 300),
      balanceSec: clampInt(body.balanceSec, 0, 600),
      sitReachCm: clampNum(body.sitReachCm, -30, 60),
      note: typeof body.note === 'string' ? body.note.slice(0, 500) : ''
    });
    mustWrite('tests', all);
    if (session()) pushTestRow(all[all.length - 1]).catch(function () {});
    return listTests();
  }

  /* ---------- الفحص القصير (على الجهاز بس، مش بيتزامن ولا بيتبعت للسيرفر) ---------- */
  function getScreen() {
    var s = read('screen', null);
    if (!s || typeof s !== 'object' || s.v !== 1) return null;
    return { v: 1, any: !!s.any, at: s.at || '' };
  }
  function saveScreen(obj) {
    var val = { v: 1, any: !!(obj && obj.any), at: new Date().toISOString() };
    write('screen', val);
    return val;
  }
  function withScreen(p) {
    var o = {};
    var src = p && typeof p === 'object' ? p : {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) o[k] = src[k];
    o.__screen = getScreen();
    return o;
  }

  /* ---------- plans ---------- */
  function usable(kind, built) {
    // A plan built from an incomplete profile is not worth caching: it would
    // keep showing empty targets after the profile is filled in.
    if (!built) return false;
    var p = read('profile', null);
    if (!p || !p.weightKg) return false; /* مفيش ملف صحي = مفيش خطة تتخزن (مهم بعد مسح البيانات) */
    if (kind === 'nutrition') return built.available !== false;
    return true;
  }
  function plan(kind) {
    var cached = read(kind, null);
    if (cached && usable(kind, cached)) return cached;
    var profile = withScreen(read('profile', null) || {});
    var built = kind === 'workout' ? lib().buildProgram(profile) : lib().buildNutrition(profile);
    if (usable(kind, built)) write(kind, built);
    return built;
  }
  function rebuild(kind) {
    var profile = withScreen(read('profile', null) || {});
    var built = kind === 'workout' ? lib().buildProgram(profile) : lib().buildNutrition(profile);
    if (usable(kind, built)) write(kind, built);
    return built;
  }

  /* ---------- derived ---------- */
  function profileNow() { return read('profile', null) || {}; }
  function scoresNow() {
    return lib().computeScores(profileNow(), listEntries(400), listTests());
  }
  function context() {
    var profile = profileNow();
    var entries = listEntries(120);
    var tests = listTests();
    return {
      profile: profile,
      entries: entries,
      tests: tests,
      scores: lib().computeScores(profile, entries, tests),
      workout: read('workout', null) || lib().buildProgram(withScreen(profile)),
      nutrition: read('nutrition', null) || lib().buildNutrition(withScreen(profile))
    };
  }

  /* ---------- backup ---------- */
  /* ---------- الحساب والمزامنة (Supabase) ---------- */
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };

  function session() { return read('session', null); }
  function setSession(s) { write('session', s); return s; }
  function dropSession() { try { localStorage.removeItem(PREFIX + 'session'); } catch (e) {} }

  function sessionFrom(json) {
    if (!json || !json.access_token) return null;
    return {
      access_token: json.access_token,
      refresh_token: json.refresh_token,
      user_id: (json.user && json.user.id) || (json.id) || null,
      email: (json.user && json.user.email) || json.email || '',
      expires_at: Date.now() + (Number(json.expires_in || 3600) - 60) * 1000
    };
  }

  async function sbAuth(path, body) {
    var r = await fetch(SB.url + '/auth/v1/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    var data = null;
    try { data = await r.json(); } catch (e) { data = null; }
    if (!r.ok) {
      var msg = (data && (data.msg || data.message || data.error_description)) || 'مشكلة في الاتصال بالسيرفر.';
      throw new Error(translateAuthError(msg, r.status));
    }
    return data;
  }

  function translateAuthError(msg, status) {
    var m = String(msg || '');
    if (/already registered|already exists/i.test(m)) return 'الإيميل ده معمول بيه حساب قبل كده. جرّب تسجيل الدخول.';
    if (/Invalid login credentials/i.test(m)) return 'الإيميل أو كلمة السر غلط.';
    if (/Password should be at least/i.test(m)) return 'كلمة السر قصيرة، لازم ٦ حروف على الأقل.';
    if (/Unable to validate email|invalid format/i.test(m)) return 'اكتب إيميل صحيح.';
    if (status === 429) return 'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.';
    return m || 'حصلت مشكلة، جرّب تاني.';
  }

  async function ensureToken() {
    var s = session();
    if (!s) return null;
    if (s.expires_at && Date.now() < s.expires_at) return s;
    if (!s.refresh_token) { dropSession(); return null; }
    try {
      var j = await sbAuth('token?grant_type=refresh_token', { refresh_token: s.refresh_token });
      var next = sessionFrom(j);
      if (next && !next.user_id) next.user_id = s.user_id;
      if (next && !next.email) next.email = s.email;
      setSession(next);
      return next;
    } catch (e) { dropSession(); return null; }
  }

  var USER_TABLES = ['profiles', 'daily_logs', 'meal_logs', 'measurements', 'fitness_tests', 'progress_photos', 'achievements', 'challenge_progress', 'coach_messages'];

  async function sb(path, opts) {
    var s = await ensureToken();
    if (!s) throw new Error('محتاج تسجل الدخول الأول.');
    var o = opts || {};
    /* ربط صريح بالحساب: كل استعلام على جداول المستخدم بيتقيد بـuser_id بتاع الجلسة،
       مش معتمد على الـRLS لوحدها. */
    var table = String(path).split('?')[0];
    if (USER_TABLES.indexOf(table) >= 0 && s.user_id) {
      var method0 = o.method || 'GET';
      if (method0 === 'GET' || method0 === 'DELETE') {
        if (String(path).indexOf('user_id=') < 0) {
          path = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'user_id=eq.' + encodeURIComponent(s.user_id);
        }
      } else if (o.body && typeof o.body === 'object' && !Array.isArray(o.body) && o.body.user_id === undefined) {
        o.body.user_id = s.user_id;
      }
    }
    var headers = Object.assign({
      'apikey': SB.key,
      'Authorization': 'Bearer ' + s.access_token,
      'Content-Type': 'application/json'
    }, o.headers || {});
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: o.method || 'GET', headers: headers,
      body: o.body === undefined ? undefined : JSON.stringify(o.body)
    });
    if (!r.ok) {
      var t = '';
      try { t = await r.text(); } catch (e) {}
      throw new Error('مزامنة: ' + (t ? t.slice(0, 160) : r.status));
    }
    if (o.raw) return r;
    var txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }

  function mergeFlag(on) { write('syncWanted', !!on); }

  async function pushProfile(profile) {
    if (!session()) return;
    await sb('profiles?on_conflict=user_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { full_name: profile && profile.name ? profile.name : '', data: profile || {} }
    });
  }

  async function pushEntry(entry) {
    if (!session() || !entry || !entry.date) return;
    await sb('daily_logs?on_conflict=user_id,log_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { log_date: entry.date, data: entry }
    });
  }

  function mealRowBody(m) {
    return {
      client_id: m.id, log_date: m.date, slot: m.slot, food_id: m.foodId, name_ar: m.name,
      grams: m.grams, kcal: m.kcal, protein_g: m.protein, carbs_g: m.carbs, fat_g: m.fat, fiber_g: m.fiber
    };
  }

  async function pushMealRow(m) {
    if (!session() || !m) return;
    await sb('meal_logs?on_conflict=user_id,client_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: mealRowBody(m)
    });
  }

  /* إرسال الصفوف على دفعات (100 صف في الطلب) بدل طلب لكل صف:
     أسرع بكتير، ولو دفعة فشلت الباقي بيكمل بدل ما المزامنة كلها تقف. */
  async function pushRowsBatched(table, conflict, rows, mapRow, batchSize) {
    var out = { sent: 0, failed: 0 };
    if (!rows || !rows.length) return out;
    var s = await ensureToken();
    if (!s) { out.failed = rows.length; return out; }
    var size = batchSize || 100;
    for (var i = 0; i < rows.length; i += size) {
      var chunk = [];
      for (var j = i; j < Math.min(i + size, rows.length); j++) {
        var row = mapRow(rows[j]);
        if (!row) continue;
        if (row.user_id === undefined) row.user_id = s.user_id;
        chunk.push(row);
      }
      if (!chunk.length) continue;
      try {
        await sb(table + '?on_conflict=' + conflict, {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates' },
          body: chunk
        });
        out.sent += chunk.length;
      } catch (e) {
        out.failed += chunk.length;
      }
    }
    return out;
  }

  async function deleteMealRow(id) {
    if (!session()) return;
    await sb('meal_logs?client_id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
  }

  function measRowBody(m) {
    return {
      log_date: m.date, chest_cm: m.chest, arm_cm: m.arm, waist_cm: m.waist,
      thigh_cm: m.thigh, shoulder_cm: m.shoulder, hip_cm: m.hip, note: m.note || null
    };
  }

  async function pushMeasurementRow(m) {
    if (!session() || !m) return;
    await sb('measurements?on_conflict=user_id,log_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: measRowBody(m)
    });
  }

  async function pushTestRow(t) {
    if (!session() || !t) return;
    await sb('fitness_tests?on_conflict=user_id,test_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { test_date: t.date, data: t }
    });
  }

  async function pushPhoto(p) {
    var s = await ensureToken();
    if (!s) return;
    var bin = atob(String(p.data).split(',')[1] || '');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var path = s.user_id + '/' + p.id + '.jpg';
    var up = await fetch(SB.url + '/storage/v1/object/progress-photos/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
      body: bytes
    });
    if (!up.ok) throw new Error('رفع الصورة للسيرفر فشل.');
    await sb('progress_photos?on_conflict=user_id,storage_path', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { log_date: p.date, storage_path: path, note: p.note || null }
    });
  }

  /* رابط موقّع مؤقت لصورة على السيرفر (الـ bucket خاص، مفيش رابط دائم) */
  async function signedPhotoUrl(path) {
    var s = await ensureToken();
    if (!s) return '';
    var r = await fetch(SB.url + '/storage/v1/object/sign/progress-photos/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 604800 })
    });
   The site is static: no server, no account, no network call of any kind.
   Everything lives in this browser's localStorage, on this device only. */
(function () {
  'use strict';

  var PREFIX = 'phai.v1.';
  var SESSION_KEY = PREFIX + 'session';
  var LEGACY_OWNER_KEY = PREFIX + '__legacyOwner';

  function rawGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function sessionRaw() { try { return JSON.parse(rawGet(SESSION_KEY) || 'null'); } catch (e) { return null; } }

  /* كل حساب ليه مساحة تخزين مستقلة: phai.v1.u.<user_id>.<key>
     ولو مفيش حساب مسجل دخول، البيانات بتتخزن في مساحة الجهاز phai.v1.<key>. */
  function scopePrefix() {
    var s = sessionRaw();
    return (s && s.user_id) ? (PREFIX + 'u.' + s.user_id + '.') : PREFIX;
  }

  /* نقل بيانات النسخة القديمة (قبل عزل الحسابات) لصاحبها مرة واحدة بس.
     لو مفيش جلسة وقت التحميل، البيانات دي بتفضل بيانات جهاز ومش بتتنقل لأي حساب. */
  function adoptLegacy() {
    try {
      if (rawGet(LEGACY_OWNER_KEY) !== null) return;
      var s = sessionRaw();
      var legacy = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0 && k.indexOf(PREFIX + 'u.') !== 0 && k !== SESSION_KEY && k !== LEGACY_OWNER_KEY) legacy.push(k);
      }
      if (!s || !s.user_id) { rawSet(LEGACY_OWNER_KEY, ''); return; }
      var sp = PREFIX + 'u.' + s.user_id + '.';
      legacy.forEach(function (k) { rawSet(sp + k.slice(PREFIX.length), rawGet(k) || ''); });
      legacy.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      rawSet(LEGACY_OWNER_KEY, s.user_id);
    } catch (e) {}
  }
  adoptLegacy();

  function read(key, dflt) {
    try {
      var raw = key === 'session' ? rawGet(SESSION_KEY) : rawGet(scopePrefix() + key);
      return raw ? JSON.parse(raw) : dflt;
    } catch (e) { return dflt; }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key === 'session' ? SESSION_KEY : (scopePrefix() + key), JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  /* فشل الحفظ لازم يبان للمستخدم، مش يعدي بصمت (البند 11) */
  function storageFullError() {
    return new Error('مساحة المتصفح امتلت، مقدرتش أحفظ البيانات. امسح صور قديمة من «تطور الجسم» أو نزّل نسخة احتياطية، وجرب تاني.');
  }
  function mustWrite(key, value) {
    if (!write(key, value)) throw storageFullError();
    return true;
  }

  /* أي دالة في الـAPI بترمي خطأ متزامن لازم ترجع Promise مرفوض، عشان الواجهة تمسك الخطأ */
  function guardApi(obj) {
    Object.keys(obj).forEach(function (k) {
      var fn = obj[k];
      if (typeof fn !== 'function') return;
      obj[k] = function () {
        try { return fn.apply(this, arguments); }
        catch (e) { return Promise.reject(e); }
      };
    });
    return obj;
  }
  function scopeKeys() {
    var out = [], sp = scopePrefix();
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(PREFIX) !== 0) continue;
        if (sp === PREFIX) {
          if (k.indexOf(PREFIX + 'u.') === 0) continue;
          if (k === SESSION_KEY || k === LEGACY_OWNER_KEY) continue;
          out.push(k);
        } else if (k.indexOf(sp) === 0) out.push(k);
      }
    } catch (e) {}
    return out;
  }
  function lib() {
    if (!window.LIB) throw new Error('الملف الأساسي مش محمّل. اعمل تحديث للصفحة.');
    return window.LIB;
  }
  function sortByDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }

  /* ---------- profile ---------- */
  var TEXT_FIELDS = ['name', 'birthDate', 'sex', 'activityLevel', 'workNature', 'goal', 'sleepQuality', 'currentDiet', 'fitnessLevel', 'place'];
  var NUM_FIELDS = ['heightCm', 'weightKg', 'waistCm', 'sleepHours'];
  var LONG_FIELDS = ['chronicConditions', 'injuries', 'medications', 'allergies', 'notes'];
  var LIST_FIELDS = ['equipment'];

  function normalizeProfile(input) {
    var out = {};
    var src = input && typeof input === 'object' ? input : {};
    TEXT_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = typeof v === 'string' ? v.trim().slice(0, 200) : '';
    });
    NUM_FIELDS.forEach(function (k) {
      var v = Number(src[k]);
      out[k] = isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : null;
    });
    LONG_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = typeof v === 'string' ? v.trim().slice(0, 2000) : '';
    });
    LIST_FIELDS.forEach(function (k) {
      var v = src[k];
      out[k] = Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.trim().slice(0, 60); }).slice(0, 30) : [];
    });
    if (out.birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(out.birthDate)) out.birthDate = '';
    if (out.place && out.place !== 'البيت' && out.place !== 'الجيم') out.place = '';
    var av = src.avatar;
    out.avatar = (typeof av === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(av) && av.length < 400000) ? av : '';
    if (out.heightCm && (out.heightCm < 80 || out.heightCm > 250)) out.heightCm = null;
    if (out.weightKg && (out.weightKg < 25 || out.weightKg > 350)) out.weightKg = null;
    if (out.waistCm && (out.waistCm < 40 || out.waistCm > 200)) out.waistCm = null;
    if (out.sleepHours && (out.sleepHours < 0 || out.sleepHours > 24)) out.sleepHours = null;
    return out;
  }

  /* ---------- entries ---------- */
  function clampInt(v, lo, hi) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }
  function clampNum(v, lo, hi) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return Math.round(Math.max(lo, Math.min(hi, n)) * 10) / 10;
  }
  function upsertEntry(body) {
    var date = String(body.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var e = {
      date: date,
      weight: clampNum(body.weight, 25, 350),
      water: clampInt(body.water, 0, 30),
      sleep: clampNum(body.sleep, 0, 24),
      activity: clampInt(body.activity, 1, 5),
      energy: clampInt(body.energy, 1, 5),
      mood: clampInt(body.mood, 1, 5),
      workouts: clampInt(body.workouts, 0, 10) || 0,
      meals: clampInt(body.meals, 0, 10) || 0,
      steps: clampInt(body.steps, 0, 100000),
      symptoms: typeof body.symptoms === 'string' ? body.symptoms.trim().slice(0, 1000) : '',
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : ''
    };
    var all = read('entries', []).filter(function (x) { return x.date !== date; });
    all.push(e);
    all.sort(sortByDate);
    mustWrite('entries', all);
    if (session()) pushEntry(e).catch(function () {});
    return e;
  }
  function listEntries(days) {
    var n = Math.max(1, Math.min(400, Number(days) || 60));
    return read('entries', []).slice().sort(sortByDate).slice(-n);
  }

  /* ---------- fitness tests ---------- */
  function listTests() {
    return read('tests', []).slice().sort(function (a, b) {
      if (a.date === b.date) return (b.id || 0) - (a.id || 0);
      return a.date < b.date ? 1 : -1;
    }).slice(0, 50);
  }
  function addTest(body) {
    var date = String(body.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var all = read('tests', []);
    var maxId = all.reduce(function (m, t) { return Math.max(m, t.id || 0); }, 0);
    all.push({
      id: maxId + 1,
      date: date,
      plankSec: clampInt(body.plankSec, 0, 600),
      pushups: clampInt(body.pushups, 0, 200),
      squats: clampInt(body.squats, 0, 300),
      balanceSec: clampInt(body.balanceSec, 0, 600),
      sitReachCm: clampNum(body.sitReachCm, -30, 60),
      note: typeof body.note === 'string' ? body.note.slice(0, 500) : ''
    });
    mustWrite('tests', all);
    if (session()) pushTestRow(all[all.length - 1]).catch(function () {});
    return listTests();
  }

  /* ---------- الفحص القصير (على الجهاز بس، مش بيتزامن ولا بيتبعت للسيرفر) ---------- */
  function getScreen() {
    var s = read('screen', null);
    if (!s || typeof s !== 'object' || s.v !== 1) return null;
    return { v: 1, any: !!s.any, at: s.at || '' };
  }
  function saveScreen(obj) {
    var val = { v: 1, any: !!(obj && obj.any), at: new Date().toISOString() };
    write('screen', val);
    return val;
  }
  function withScreen(p) {
    var o = {};
    var src = p && typeof p === 'object' ? p : {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) o[k] = src[k];
    o.__screen = getScreen();
    return o;
  }

  /* ---------- plans ---------- */
  function usable(kind, built) {
    // A plan built from an incomplete profile is not worth caching: it would
    // keep showing empty targets after the profile is filled in.
    if (!built) return false;
    var p = read('profile', null);
    if (!p || !p.weightKg) return false; /* مفيش ملف صحي = مفيش خطة تتخزن (مهم بعد مسح البيانات) */
    if (kind === 'nutrition') return built.available !== false;
    return true;
  }
  function plan(kind) {
    var cached = read(kind, null);
    if (cached && usable(kind, cached)) return cached;
    var profile = withScreen(read('profile', null) || {});
    var built = kind === 'workout' ? lib().buildProgram(profile) : lib().buildNutrition(profile);
    if (usable(kind, built)) write(kind, built);
    return built;
  }
  function rebuild(kind) {
    var profile = withScreen(read('profile', null) || {});
    var built = kind === 'workout' ? lib().buildProgram(profile) : lib().buildNutrition(profile);
    if (usable(kind, built)) write(kind, built);
    return built;
  }

  /* ---------- derived ---------- */
  function profileNow() { return read('profile', null) || {}; }
  function scoresNow() {
    return lib().computeScores(profileNow(), listEntries(400), listTests());
  }
  function context() {
    var profile = profileNow();
    var entries = listEntries(120);
    var tests = listTests();
    return {
      profile: profile,
      entries: entries,
      tests: tests,
      scores: lib().computeScores(profile, entries, tests),
      workout: read('workout', null) || lib().buildProgram(withScreen(profile)),
      nutrition: read('nutrition', null) || lib().buildNutrition(withScreen(profile))
    };
  }

  /* ---------- backup ---------- */
  /* ---------- الحساب والمزامنة (Supabase) ---------- */
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };

  function session() { return read('session', null); }
  function setSession(s) { write('session', s); return s; }
  function dropSession() { try { localStorage.removeItem(PREFIX + 'session'); } catch (e) {} }

  function sessionFrom(json) {
    if (!json || !json.access_token) return null;
    return {
      access_token: json.access_token,
      refresh_token: json.refresh_token,
      user_id: (json.user && json.user.id) || (json.id) || null,
      email: (json.user && json.user.email) || json.email || '',
      expires_at: Date.now() + (Number(json.expires_in || 3600) - 60) * 1000
    };
  }

  async function sbAuth(path, body) {
    var r = await fetch(SB.url + '/auth/v1/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    var data = null;
    try { data = await r.json(); } catch (e) { data = null; }
    if (!r.ok) {
      var msg = (data && (data.msg || data.message || data.error_description)) || 'مشكلة في الاتصال بالسيرفر.';
      throw new Error(translateAuthError(msg, r.status));
    }
    return data;
  }

  function translateAuthError(msg, status) {
    var m = String(msg || '');
    if (/already registered|already exists/i.test(m)) return 'الإيميل ده معمول بيه حساب قبل كده. جرّب تسجيل الدخول.';
    if (/Invalid login credentials/i.test(m)) return 'الإيميل أو كلمة السر غلط.';
    if (/Password should be at least/i.test(m)) return 'كلمة السر قصيرة، لازم ٦ حروف على الأقل.';
    if (/Unable to validate email|invalid format/i.test(m)) return 'اكتب إيميل صحيح.';
    if (status === 429) return 'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.';
    return m || 'حصلت مشكلة، جرّب تاني.';
  }

  async function ensureToken() {
    var s = session();
    if (!s) return null;
    if (s.expires_at && Date.now() < s.expires_at) return s;
    if (!s.refresh_token) { dropSession(); return null; }
    try {
      var j = await sbAuth('token?grant_type=refresh_token', { refresh_token: s.refresh_token });
      var next = sessionFrom(j);
      if (next && !next.user_id) next.user_id = s.user_id;
      if (next && !next.email) next.email = s.email;
      setSession(next);
      return next;
    } catch (e) { dropSession(); return null; }
  }

  var USER_TABLES = ['profiles', 'daily_logs', 'meal_logs', 'measurements', 'fitness_tests', 'progress_photos', 'achievements', 'challenge_progress', 'coach_messages'];

  async function sb(path, opts) {
    var s = await ensureToken();
    if (!s) throw new Error('محتاج تسجل الدخول الأول.');
    var o = opts || {};
    /* ربط صريح بالحساب: كل استعلام على جداول المستخدم بيتقيد بـuser_id بتاع الجلسة،
       مش معتمد على الـRLS لوحدها. */
    var table = String(path).split('?')[0];
    if (USER_TABLES.indexOf(table) >= 0 && s.user_id) {
      var method0 = o.method || 'GET';
      if (method0 === 'GET' || method0 === 'DELETE') {
        if (String(path).indexOf('user_id=') < 0) {
          path = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'user_id=eq.' + encodeURIComponent(s.user_id);
        }
      } else if (o.body && typeof o.body === 'object' && !Array.isArray(o.body) && o.body.user_id === undefined) {
        o.body.user_id = s.user_id;
      }
    }
    var headers = Object.assign({
      'apikey': SB.key,
      'Authorization': 'Bearer ' + s.access_token,
      'Content-Type': 'application/json'
    }, o.headers || {});
    var r = await fetch(SB.url + '/rest/v1/' + path, {
      method: o.method || 'GET', headers: headers,
      body: o.body === undefined ? undefined : JSON.stringify(o.body)
    });
    if (!r.ok) {
      var t = '';
      try { t = await r.text(); } catch (e) {}
      throw new Error('مزامنة: ' + (t ? t.slice(0, 160) : r.status));
    }
    if (o.raw) return r;
    var txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }

  function mergeFlag(on) { write('syncWanted', !!on); }

  async function pushProfile(profile) {
    if (!session()) return;
    await sb('profiles?on_conflict=user_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { full_name: profile && profile.name ? profile.name : '', data: profile || {} }
    });
  }

  async function pushEntry(entry) {
    if (!session() || !entry || !entry.date) return;
    await sb('daily_logs?on_conflict=user_id,log_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { log_date: entry.date, data: entry }
    });
  }

  function mealRowBody(m) {
    return {
      client_id: m.id, log_date: m.date, slot: m.slot, food_id: m.foodId, name_ar: m.name,
      grams: m.grams, kcal: m.kcal, protein_g: m.protein, carbs_g: m.carbs, fat_g: m.fat, fiber_g: m.fiber
    };
  }

  async function pushMealRow(m) {
    if (!session() || !m) return;
    await sb('meal_logs?on_conflict=user_id,client_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: mealRowBody(m)
    });
  }

  /* إرسال الصفوف على دفعات (100 صف في الطلب) بدل طلب لكل صف:
     أسرع بكتير، ولو دفعة فشلت الباقي بيكمل بدل ما المزامنة كلها تقف. */
  async function pushRowsBatched(table, conflict, rows, mapRow, batchSize) {
    var out = { sent: 0, failed: 0 };
    if (!rows || !rows.length) return out;
    var s = await ensureToken();
    if (!s) { out.failed = rows.length; return out; }
    var size = batchSize || 100;
    for (var i = 0; i < rows.length; i += size) {
      var chunk = [];
      for (var j = i; j < Math.min(i + size, rows.length); j++) {
        var row = mapRow(rows[j]);
        if (!row) continue;
        if (row.user_id === undefined) row.user_id = s.user_id;
        chunk.push(row);
      }
      if (!chunk.length) continue;
      try {
        await sb(table + '?on_conflict=' + conflict, {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates' },
          body: chunk
        });
        out.sent += chunk.length;
      } catch (e) {
        out.failed += chunk.length;
      }
    }
    return out;
  }

  async function deleteMealRow(id) {
    if (!session()) return;
    await sb('meal_logs?client_id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
  }

  function measRowBody(m) {
    return {
      log_date: m.date, chest_cm: m.chest, arm_cm: m.arm, waist_cm: m.waist,
      thigh_cm: m.thigh, shoulder_cm: m.shoulder, hip_cm: m.hip, note: m.note || null
    };
  }

  async function pushMeasurementRow(m) {
    if (!session() || !m) return;
    await sb('measurements?on_conflict=user_id,log_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: measRowBody(m)
    });
  }

  async function pushTestRow(t) {
    if (!session() || !t) return;
    await sb('fitness_tests?on_conflict=user_id,test_date', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { test_date: t.date, data: t }
    });
  }

  async function pushPhoto(p) {
    var s = await ensureToken();
    if (!s) return;
    var bin = atob(String(p.data).split(',')[1] || '');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var path = s.user_id + '/' + p.id + '.jpg';
    var up = await fetch(SB.url + '/storage/v1/object/progress-photos/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
      body: bytes
    });
    if (!up.ok) throw new Error('رفع الصورة للسيرفر فشل.');
    await sb('progress_photos?on_conflict=user_id,storage_path', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates' },
      body: { log_date: p.date, storage_path: path, note: p.note || null }
    });
  }

  /* رابط موقّع مؤقت لصورة على السيرفر (الـ bucket خاص، مفيش رابط دائم) */
  async function signedPhotoUrl(path) {
    var s = await ensureToken();
    if (!s) return '';
    var r = await fetch(SB.url + '/storage/v1/object/sign/progress-photos/' + path, {
      method: 'POST',
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 604800 })
    });
    if (!r.ok) return '';
    var j = null;
    try { j = await r.json(); } catch (e) { return ''; }
    var rel = (j && (j.signedURL || j.signedUrl)) || '';
    if (!rel) return '';
    return rel.charAt(0) === '/' ? SB.url + '/storage/v1' + rel : rel;
  }

  /* full sync: push everything on this device, then pull what this device is missing */
  async function syncNow() {
    var s = await ensureToken();
    if (!s) throw new Error('محتاج تسجل الدخول الأول.');
    var result = { pushed: 0, pulled: 0, at: new Date().toISOString() };

    var prof = read('profile', null);
    if (prof) { await pushProfile(prof); result.pushed++; }

    result.failed = 0;
    var entries = read('entries', []);
    if (entries.length) {
      var rEnt = await pushRowsBatched('daily_logs', 'user_id,log_date', entries, function (e) { return { log_date: e.date, data: e }; });
      result.pushed += rEnt.sent; result.failed += rEnt.failed;
    }

    var meals = read('meals', []);
    if (meals.length) {
      var rMeal = await pushRowsBatched('meal_logs', 'user_id,client_id', meals, mealRowBody);
      result.pushed += rMeal.sent; result.failed += rMeal.failed;
    }

    var meas = read('measurements', []);
    if (meas.length) {
      var rMeas = await pushRowsBatched('measurements', 'user_id,log_date', meas, measRowBody);
      result.pushed += rMeas.sent; result.failed += rMeas.failed;
    }

    var tests = read('tests', []);
    if (tests.length) {
      var rTest = await pushRowsBatched('fitness_tests', 'user_id,test_date', tests, function (t) { return { test_date: t.date, data: t }; });
      result.pushed += rTest.sent; result.failed += rTest.failed;
    }

    var photos = read('photos', []);
    for (var p = 0; p < photos.length; p++) { try { await pushPhoto(photos[p]); result.pushed++; } catch (e) {} }

    // pull: rows the server has and this device does not
    var remoteProfile = await sb('profiles?select=full_name,data&limit=1');
    if (Array.isArray(remoteProfile) && remoteProfile[0] && remoteProfile[0].data && Object.keys(remoteProfile[0].data).length) {
      var rp = normalizeProfile(remoteProfile[0].data);
      if (!prof) {
        write('profile', rp);
        result.pulled++;
      } else if (!prof.avatar && rp.avatar) {
        /* الصورة موجودة على السيرفر وجهاز جديد: بننزّلها لوحدها من غير ما نلمس باقي بياناته */
        prof.avatar = rp.avatar;
        write('profile', prof);
        result.pulled++;
      }
    }
    var remoteEntries = await sb('daily_logs?select=log_date,data');
    if (Array.isArray(remoteEntries)) {
      var local = read('entries', []);
      var have = {};
      local.forEach(function (e) { have[e.date] = true; });
      var added = 0;
      remoteEntries.forEach(function (row) {
        if (!have[row.log_date] && row.data) { local.push(row.data); added++; }
      });
      if (added) { local.sort(sortByDate); write('entries', local); result.pulled += added; }
    }
    var remoteMeals = await sb('meal_logs?select=*');
    if (Array.isArray(remoteMeals)) {
      var lmeal = read('meals', []);
      var ids = {};
      lmeal.forEach(function (m) { ids[m.id] = true; });
      var madded = 0;
      remoteMeals.forEach(function (r) {
        if (!ids[r.client_id]) {
          lmeal.push({
            id: r.client_id, date: r.log_date, slot: r.slot, foodId: r.food_id, name: r.name_ar,
            grams: Number(r.grams), kcal: Number(r.kcal), protein: Number(r.protein_g),
            carbs: Number(r.carbs_g), fat: Number(r.fat_g), fiber: Number(r.fiber_g), at: r.created_at
          });
          madded++;
        }
      });
      if (madded) { write('meals', lmeal); result.pulled += madded; }
    }
    var remoteMeas = await sb('measurements?select=*');
    if (Array.isArray(remoteMeas)) {
      var lmeas = read('measurements', []);
      var mdates = {};
      lmeas.forEach(function (m) { mdates[m.date] = true; });
      var xadded = 0;
      remoteMeas.forEach(function (r) {
        if (!mdates[r.log_date]) {
          lmeas.push({ date: r.log_date, chest: r.chest_cm, arm: r.arm_cm, waist: r.waist_cm, thigh: r.thigh_cm, shoulder: r.shoulder_cm, hip: r.hip_cm, note: r.note || '' });
          xadded++;
        }
      });
      if (xadded) { lmeas.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); write('measurements', lmeas); result.pulled += xadded; }
    }
    /* الصور: بتتنزّل كروابط موقّعة عشان تظهر على أي جهاز بعد الرفع */
    var remotePhotos = await sb('progress_photos?select=log_date,storage_path,note&order=log_date.desc');
    if (Array.isArray(remotePhotos) && remotePhotos.length) {
      var lph = read('photos', []);
      var byId = {};
      lph.forEach(function (p) { byId[p.id] = p; });
      var pad = 0;
      for (var pi = 0; pi < remotePhotos.length; pi++) {
        var row = remotePhotos[pi];
        var pid = String(row.storage_path || '').split('/').pop().replace(/\.jpg$/, '');
        if (!pid || byId[pid]) continue;
        var link = await signedPhotoUrl(row.storage_path);
        if (!link) continue;
        lph.push({ id: pid, date: row.log_date, data: '', url: link, path: row.storage_path, urlAt: Date.now(), note: row.note || '' });
        byId[pid] = true;
        pad++;
      }
      if (pad) { write('photos', lph); result.pulled += pad; }
    }
    write('lastSync', result);
    return result;
  }

  function syncState() {
    var s = session();
    var last = read('lastSync', null);
    return { signedIn: !!s, email: s ? s.email : '', userId: s ? s.user_id : '', last: last };
  }

  /* ---------- meal log ---------- */
  var MEAL_SLOTS = ['فطار', 'غدا', 'عشا', 'سناك'];

  function mealKey() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function listMeals() {
    var all = read('meals', []);
    return Array.isArray(all) ? all : [];
  }

  function addMeal(body) {
    var b = body || {};
    var date = String(b.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var slot = MEAL_SLOTS.indexOf(b.slot) > -1 ? b.slot : 'غدا';
    var grams = Number(b.grams);
    if (!isFinite(grams) || grams < 1 || grams > 3000) return null;
    var nut = lib().forGrams(String(b.foodId || ''), grams);
    if (!nut) return null;
    var entry = {
      id: mealKey(), date: date, slot: slot, foodId: nut.id, name: nut.name,
      grams: nut.grams, kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs,
      fat: nut.fat, fiber: nut.fiber, at: new Date().toISOString()
    };
    var all = listMeals();
    all.push(entry);
    // keep the log bounded: newest 4000 meals is years of use
    if (all.length > 4000) all = all.slice(all.length - 4000);
    mustWrite('meals', all);
    if (session()) pushMealRow(entry).catch(function () {});
    return entry;
  }

  function deleteMeal(id) {
    var all = listMeals();
    var next = all.filter(function (m) { return m.id !== id; });
    mustWrite('meals', next);
    if (session()) deleteMealRow(id).catch(function () {});
    return { ok: true, removed: all.length - next.length };
  }

  function mealsBetween(from, to) {
    return listMeals().filter(function (m) { return (!from || m.date >= from) && (!to || m.date <= to); });
  }

  function mealTotals(meals) {
    return meals.reduce(function (a, m) {
      a.kcal += Number(m.kcal) || 0;
      a.protein += Number(m.protein) || 0;
      a.carbs += Number(m.carbs) || 0;
      a.fat += Number(m.fat) || 0;
      a.fiber += Number(m.fiber) || 0;
      return a;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  }


  /* ---------- body tracking: weight, measurements, photos ---------- */
  function entryFor(date) {
    var all = read('entries', []);
    for (var i = 0; i < all.length; i++) if (all[i].date === date) return all[i];
    return null;
  }

  // weight is stored on the daily entry; merge so the rest of that day is kept
  function saveWeight(date, weight) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return null;
    var w = clampNum(weight, 25, 350);
    if (w == null) return null;
    var cur = entryFor(date) || { date: date };
    var merged = Object.assign({}, cur, { weight: w });
    return upsertEntry(merged);
  }

  var MEAS_FIELDS = ['chest', 'arm', 'waist', 'thigh', 'shoulder', 'hip'];

  function normalizeMeas(input) {
    var src = input || {};
    var out = { date: String(src.date || '') };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(out.date)) return null;
    var any = false;
    MEAS_FIELDS.forEach(function (k) {
      var v = clampNum(src[k], 20, 250);
      out[k] = v;
      if (v != null) any = true;
    });
    out.note = typeof src.note === 'string' ? src.note.trim().slice(0, 300) : '';
    return any ? out : null;
  }

  function listMeasurements() {
    var all = read('measurements', []);
    return Array.isArray(all) ? all.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }) : [];
  }

  function saveMeasurement(input) {
    var m = normalizeMeas(input);
    if (!m) return null;
    var all = listMeasurements().filter(function (x) { return x.date !== m.date; });
    all.push(m);
    all.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    mustWrite('measurements', all);
    if (session()) pushMeasurementRow(m).catch(function () {});
    return m;
  }

  async function deleteMeasurementRow(date) {
    if (!session()) return;
    await sb('measurements?log_date=eq.' + encodeURIComponent(date), { method: 'DELETE' });
  }

  function deleteMeasurement(date) {
    var all = listMeasurements();
    var next = all.filter(function (x) { return x.date !== date; });
    mustWrite('measurements', next);
    if (session()) deleteMeasurementRow(date).catch(function () {});
    return { ok: true, removed: all.length - next.length };
  }

  /* الصور على السيرفر: الـbucket خاص، وسياسة storage.objects بتسمح لصاحب الحساب
     يقرأ صوره هو بس. فبنجيب الصورة بالتوكن بتاع صاحبها ونعرضها كـblob، والرابط
     ده مش بيخلص زي الروابط الموقّعة. */
  var PHOTO_OBJ = {};
  async function photoObjectUrl(path) {
    if (!path) return '';
    var cached = PHOTO_OBJ[path];
    if (cached && cached.url && (Date.now() - cached.at) < 30 * 60 * 1000) return cached.url;
    var s = await ensureToken();
    if (!s) return '';
    var r = await fetch(SB.url + '/storage/v1/object/authenticated/progress-photos/' + path, {
      headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token }
    });
    if (!r.ok) return '';
    var blob = await r.blob();
    var url = URL.createObjectURL(blob);
    if (cached && cached.url) { try { URL.revokeObjectURL(cached.url); } catch (e) {} }
    PHOTO_OBJ[path] = { url: url, at: Date.now() };
    return url;
  }

  async function refreshPhotoLinks() {
    if (!session()) return;
    var all = read('photos', []);
    if (!Array.isArray(all) || !all.length) return;
    var changed = false;
    var now = Date.now();
    for (var i = 0; i < all.length; i++) {
      var ph = all[i];
      if (!ph || !ph.path || ph.data) continue;
      if (ph.url && String(ph.url).indexOf('blob:') === 0) continue;
      try {
        var link = await photoObjectUrl(ph.path);
        if (link) { ph.url = link; ph.urlAt = now; changed = true; }
      } catch (e) {}
    }
    if (changed) write('photos', all);
  }

  function listPhotos() {
    var all = read('photos', []);
    return Array.isArray(all) ? all.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }) : [];
  }

  function addPhoto(input) {
    var b = input || {};
    var date = String(b.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'التاريخ مش صح.' };
    var data = String(b.data || '');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(data)) return { error: 'الصورة مش مقروءة. جرّب صورة تانية بصيغة JPG أو PNG.' };
    if (data.length > 400000) return { error: 'الصورة لسه كبيرة بعد الضغط. جرّب صورة تانية أو صوّر بدقة أقل.' };
    var all = listPhotos();
    if (all.length >= 16) return { error: 'الحد الأقصى ١٦ صورة على الجهاز. امسح صورة قديمة الأول.' };
    var rec = { id: 'p' + Date.now().toString(36), date: date, data: data, note: String(b.note || '').slice(0, 200) };
    all.push(rec);
    if (!write('photos', all)) {
      all.pop();
      return { error: 'مساحة المتصفح امتلت. امسح صورة قديمة وجرب تاني.' };
    }
    if (session()) pushPhoto(rec).catch(function () {});
    return { photo: rec };
  }

  async function deletePhotoRemote(p) {
    var s = await ensureToken();
    if (!s) return;
    var path = s.user_id + '/' + p.id + '.jpg';
    /* الملف من الـstorage الأول، وبعده الصف من الجدول */
    try {
      await fetch(SB.url + '/storage/v1/object/progress-photos/' + path, {
        method: 'DELETE',
        headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token }
      });
    } catch (e) {}
    await sb('progress_photos?storage_path=eq.' + encodeURIComponent(path), { method: 'DELETE' });
  }

  function deletePhoto(id) {
    var all = listPhotos();
    var target = null;
    for (var i = 0; i < all.length; i++) { if (all[i].id === id) target = all[i]; }
    var next = all.filter(function (p) { return p.id !== id; });
    mustWrite('photos', next);
    if (session() && target) deletePhotoRemote(target).catch(function () {});
    return { ok: true, removed: all.length - next.length };
  }

  function exportPayload() {
    return {
      app: 'personal-health-ai',
      exportedAt: new Date().toISOString(),
      storage: 'local-browser',
      profile: read('profile', null),
      dailyEntries: read('entries', []),
      fitnessTests: read('tests', []),
      workoutPlan: read('workout', null),
      nutritionPlan: read('nutrition', null),
      messages: read('messages', []),
      meals: read('meals', []),
      measurements: read('measurements', []),
      photos: read('photos', []),
      screen: read('screen', null),
      keep: {
        reminders: (function () { try { return JSON.parse(localStorage.getItem('phai-reminders') || '{}'); } catch (e) { return {}; } })(),
        readArticles: (function () { try { return JSON.parse(localStorage.getItem('phai-art-read') || '[]'); } catch (e) { return []; } })(),
        lastRoute: (function () { try { return JSON.parse(localStorage.getItem('phai-last-route') || 'null'); } catch (e) { return null; } })()
      }
    };
  }
  function storageBytes() {
    var n = 0;
    try {
      scopeKeys().forEach(function (k) { n += (k.length + (localStorage.getItem(k) || '').length) * 2; });
    } catch (e) { return 0; }
    return n;
  }
  function clearAll() {
    var keys = scopeKeys();
    try { keys.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* ignore */ }
    return { ok: true, removed: keys.length };
  }
  function importPayload(obj) {
    if (!obj || obj.app !== 'personal-health-ai') throw new Error('الملف ده مش نسخة احتياطية من الموقع.');
    if (obj.profile) write('profile', normalizeProfile(obj.profile));
    if (Array.isArray(obj.dailyEntries)) {
      var list = obj.dailyEntries.map(function (e) { return upsertEntry(e); }).filter(Boolean);
      write('entries', list.slice().sort(sortByDate));
    }
    if (Array.isArray(obj.fitnessTests)) {
      write('tests', obj.fitnessTests.map(function (t, i) { return Object.assign({}, t, { id: t.id || i + 1 }); }));
    }
    if (obj.workoutPlan) write('workout', obj.workoutPlan);
    if (obj.nutritionPlan) write('nutrition', obj.nutritionPlan);
    if (Array.isArray(obj.messages)) write('messages', obj.messages);
    if (Array.isArray(obj.measurements)) write('measurements', obj.measurements.filter(function (m) { return m && /^\d{4}-\d{2}-\d{2}$/.test(m.date); }));
    if (Array.isArray(obj.photos)) write('photos', obj.photos.filter(function (p) { return p && p.id && p.date && /^data:image\//.test(String(p.data || '')); }).slice(0, 40));
    if (Array.isArray(obj.meals)) {
      var meals = obj.meals.filter(function (m) { return m && m.id && m.date && m.foodId; }).map(function (m) {
        var nut = null;
        try { nut = lib().forGrams(m.foodId, Number(m.grams)); } catch (e) { nut = null; }
        return nut ? Object.assign({}, m, { name: nut.name, grams: nut.grams, kcal: nut.kcal, protein: nut.protein, carbs: nut.carbs, fat: nut.fat, fiber: nut.fiber }) : m;
      });
      write('meals', meals.slice(-4000));
    }
    if (obj.keep && typeof obj.keep === 'object') {
      try {
        if (obj.keep.reminders && typeof obj.keep.reminders === 'object') localStorage.setItem('phai-reminders', JSON.stringify(obj.keep.reminders));
        if (Array.isArray(obj.keep.readArticles)) localStorage.setItem('phai-art-read', JSON.stringify(obj.keep.readArticles));
        if (obj.keep.lastRoute && obj.keep.lastRoute.route) localStorage.setItem('phai-last-route', JSON.stringify(obj.keep.lastRoute));
      } catch (e) {}
    }
    return {
      ok: true,
      counts: {
        entries: (obj.dailyEntries || []).length,
        tests: (obj.fitnessTests || []).length,
        profile: !!obj.profile
      }
    };
  }

  /* ---------- public API (same shapes the pages already use) ---------- */
  window.API = guardApi({
    me: function () {
      var s = session();
      return Promise.resolve({ authenticated: true, signupOpen: false, local: !s, user: s ? { email: s.email, id: s.user_id } : null });
    },
    signup: async function (email, password) {
      var e = String(email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return Promise.reject(new Error('اكتب إيميل صحيح.'));
      if (String(password || '').length < 6) return Promise.reject(new Error('كلمة السر لازم ٦ حروف على الأقل.'));
      var j = await sbAuth('signup', { email: e, password: password });
      var s = sessionFrom(j);
      if (!s) return Promise.reject(new Error('الحساب اتعمل بس محتاج تأكيد الإيميل.'));
      setSession(s);
      return { ok: true, session: syncState() };
    },
    login: async function (email, password) {
      var e = String(email || '').trim().toLowerCase();
      var j = await sbAuth('token?grant_type=password', { email: e, password: password });
      var s = sessionFrom(j);
      if (!s) return Promise.reject(new Error('مقدرتش أسجل الدخول.'));
      setSession(s);
      return { ok: true, session: syncState() };
    },
    logout: function () {
      var s = session();
      dropSession();
      return Promise.resolve({ ok: true, was: s ? s.email : '' });
    },
    accountState: function () { return Promise.resolve(syncState()); },
    syncNow: async function () {
      var r = await syncNow();
      return { ok: true, result: r, state: syncState() };
    },
    changePassword: async function (password) {
      var s = await ensureToken();
      if (!s) return Promise.reject(new Error('محتاج تسجل الدخول الأول.'));
      if (String(password || '').length < 6) return Promise.reject(new Error('كلمة السر لازم ٦ حروف على الأقل.'));
      var r = await fetch(SB.url + '/auth/v1/user', {
        method: 'PUT',
        headers: { 'apikey': SB.key, 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password })
      });
      if (!r.ok) return Promise.reject(new Error('مقدرتش أغيّر كلمة السر.'));
      return { ok: true };
    },
    deleteServerData: async function () {
      var s = await ensureToken();
      if (!s) return Promise.reject(new Error('محتاج تسجل الدخول الأول.'));
      var tables = ['daily_logs', 'meal_logs', 'measurements', 'fitness_tests', 'progress_photos', 'achievements', 'challenge_progress', 'coach_messages'];
      for (var i = 0; i < tables.length; i++) {
        await sb(tables[i] + '?user_id=eq.' + s.user_id, { method: 'DELETE' });
      }
      await sb('profiles?user_id=eq.' + s.user_id, { method: 'DELETE' });
      return { ok: true };
    },

    getProfile: function () { return Promise.resolve({ profile: read('profile', null) }); },
    saveProfile: function (profile) {
      /* الاستمارة مش فيها حقل الصورة، فلو الحفظ جاي منها من غير avatar
         بنحافظ على الصورة المحفوظة بدل ما نمسحها */
      var src = (profile && typeof profile === 'object') ? Object.assign({}, profile) : {};
      if (src.avatar === undefined) {
        var prev = read('profile', null) || {};
        src.avatar = prev.avatar || '';
      }
      var p = normalizeProfile(src);
      if (!p.name) return Promise.reject(new Error('الاسم مطلوب.'));
      if (!write('profile', p)) return Promise.reject(new Error('مساحة المتصفح امتلت، مقدرتش أحفظ. امسح صور قديمة من «تطور الجسم» وجرب تاني.'));
      if (session()) pushProfile(p).catch(function () {});
      // the plans are built from the profile, so drop them and rebuild on next view
      try { localStorage.removeItem(PREFIX + 'workout'); localStorage.removeItem(PREFIX + 'nutrition'); } catch (e) {}
      return Promise.resolve({ profile: p, updatedAt: new Date().toISOString() });
    },
    /* الصورة لوحدها: مش محتاجة باقي الاستمارة، ومش بترفض لو الاسم لسه فاضي */
    saveAvatar: function (dataUrl) {
      var av = String(dataUrl || '');
      if (av === '') { /* مسح الصورة */ }
      else if (!/^data:image\/(png|jpeg|webp);base64,/.test(av)) return Promise.reject(new Error('الصيغة مش مدعومة. جرّب صورة JPG أو PNG.'));
      if (av.length > 380000) return Promise.reject(new Error('الصورة كبيرة. جرّب صورة تانية.'));
      var cur = read('profile', null) || {};
      cur.avatar = av;
      if (!write('profile', cur)) return Promise.reject(new Error('مساحة المتصفح امتلت، مقدرتش أحفظ الصورة.'));
      if (session()) pushProfile(cur).catch(function () {});
      return Promise.resolve({ avatar: av });
    },
    deleteAccount: function () { return Promise.resolve(clearAll()); },

    getEntries: function (days) { return Promise.resolve({ entries: listEntries(days) }); },
    saveEntry: function (entry) {
      var e = upsertEntry(entry || {});
      if (!e) return Promise.reject(new Error('التاريخ غير صحيح.'));
      return Promise.resolve({ entry: e });
    },

    getTests: function () { return Promise.resolve({ tests: listTests() }); },
    saveTest: function (t) {
      var tests = addTest(t || {});
      if (!tests) return Promise.reject(new Error('التاريخ غير صحيح.'));
      return Promise.resolve({ tests: tests });
    },

    getScores: function () { return Promise.resolve({ scores: scoresNow() }); },
    getWeeklyReport: function () {
      return Promise.resolve({ report: lib().weeklyReport(profileNow(), listEntries(120)) });
    },
    getAchievements: function () {
      return Promise.resolve({ achievements: lib().achievements(profileNow(), listEntries(365)) });
    },

    getWorkout: function () { var cached = !!read('workout', null); return Promise.resolve({ plan: plan('workout'), cached: cached }); },
    rebuildWorkout: function () { return Promise.resolve({ plan: rebuild('workout'), cached: false }); },
    getNutrition: function () { var cached = !!read('nutrition', null); return Promise.resolve({ plan: plan('nutrition'), cached: cached }); },
    rebuildNutrition: function () { return Promise.resolve({ plan: rebuild('nutrition'), cached: false }); },

    getMessages: function () { return Promise.resolve({ messages: read('messages', []), mode: 'local' }); },
    chat: function (message) {
      var text = String(message || '').trim().slice(0, 2000);
      if (!text) return Promise.reject(new Error('اكتب سؤالك الأول.'));
      var out = lib().assistantReply(text, context());
      var all = read('messages', []);
      var now = new Date().toISOString();
      all.push({ role: 'user', content: text, at: now });
      all.push({ role: 'assistant', content: out.text, at: new Date().toISOString() });
      write('messages', all.slice(-200));
      return Promise.resolve({ reply: out.text, intent: out.intent });
    },
    clearChat: function () { write('messages', []); return Promise.resolve({ ok: true }); },

    exportData: function () {
      var blob = new Blob([JSON.stringify(exportPayload(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'personal-health-export.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return Promise.resolve({ ok: true });
    },
    importData: function (text) {
      var obj;
      try { obj = JSON.parse(text); } catch (e) { return Promise.reject(new Error('الملف مش JSON صالح.')); }
      try { return Promise.resolve(importPayload(obj)); }
      catch (e) { return Promise.reject(e); }
    },
    saveWeight: function (date, weight) {
      var e = saveWeight(date, weight);
      if (!e) return Promise.reject(new Error('اختار تاريخ ووزن صحيح.'));
      return Promise.resolve({ entry: e });
    },
    getMeasurements: function () { return Promise.resolve({ measurements: listMeasurements(), fields: MEAS_FIELDS }); },
    saveMeasurement: function (m) {
      var r = saveMeasurement(m);
      if (!r) return Promise.reject(new Error('سجّل قياس واحد على الأقل.'));
      return Promise.resolve({ measurement: r, measurements: listMeasurements() });
    },
    deleteMeasurement: function (date) { return Promise.resolve(deleteMeasurement(date)); },
    getPhotos: function () { return refreshPhotoLinks().then(function () { return { photos: listPhotos() }; }); },
    addPhoto: function (p) {
      var r = addPhoto(p);
      if (!r) return Promise.reject(new Error('الصورة مش صالحة. جرّب صورة تانية.'));
      if (r.error) return Promise.reject(new Error(r.error));
      return Promise.resolve(r);
    },
    deletePhoto: function (id) { return Promise.resolve(deletePhoto(id)); },

    getMeals: function (opts) {
      var o = opts || {};
      var list = o.date ? mealsBetween(o.date, o.date) : mealsBetween(o.from, o.to);
      return Promise.resolve({ meals: list, totals: mealTotals(list), slots: MEAL_SLOTS });
    },
    addMeal: function (body) {
      var e = addMeal(body || {});
      if (!e) return Promise.reject(new Error('اختار أكلة وكمية صحيحة.'));
      return Promise.resolve({ meal: e });
    },
    deleteMeal: function (id) { return Promise.resolve(deleteMeal(id)); },
    mealTotals: function (date) { return mealTotals(mealsBetween(date, date)); },

    storageInfo: function () { return { bytes: storageBytes(), entries: read('entries', []).length, tests: read('tests', []).length, messages: read('messages', []).length, hasProfile: !!read('profile', null) }; },
    clearAll: clearAll,
    getScreen: getScreen,
    saveScreen: saveScreen
  });
})();
