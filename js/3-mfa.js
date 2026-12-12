/* التحقق بخطوتين (TOTP) — صحتنا
   بيدعم Supabase Auth MFA: تسجيل جهاز، تأكيد بكود، وإزالة.
   بيشتغل لوحده على صفحة «الحساب» وبس لما يكون فيه جلسة مسجّلة. */
(function () {
  'use strict';
  var CORE = window.PhaiCore || {};
  var SB = CORE.SB || { url: 'https://ivhgwqfjwsttslbocapz.supabase.co', key: '' };
  var SESSION_KEY = 'phai.v1.session';

  function sess() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function api(path, opts) {
    var s = sess();
    if (!s || !s.access_token) return Promise.reject(new Error('محتاج تسجل الدخول.'));
    var o = opts || {};
    return fetch(SB.url + '/auth/v1/' + path, {
      method: o.method || 'GET',
      headers: {
        'apikey': SB.key,
        'Authorization': 'Bearer ' + s.access_token,
        'Content-Type': 'application/json'
      },
      body: o.body ? JSON.stringify(o.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (!r.ok) {
          var msg = (j && (j.msg || j.message || j.error_description)) || ('خطأ ' + r.status);
          throw new Error(msg);
        }
        return j;
      });
    });
  }

  var state = { factor: null, pending: null };

  function card(html) {
    return '<div class="card" id="mfaCard" style="margin-top:14px">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
      '<b style="font-size:15px">التحقق بخطوتين</b></div>' + html + '</div>';
  }

  function render(root) {
    var s = sess();
    if (!s || !s.access_token) { var old = document.getElementById('mfaCard'); if (old) old.remove(); return; }
    if (!state.factor && !state.pending) {
      api('factors').then(function (d) {
        var all = (d && (d.all || d)) || [];
        var verified = null;
        for (var i = 0; i < all.length; i++) {
          if (all[i] && all[i].factor_type === 'totp' && all[i].status === 'verified') verified = all[i];
        }
        state.factor = verified;
        paint(root);
      }).catch(function () { paint(root); });
      return;
    }
    paint(root);
  }

  function paint(root) {
    var host = root || document.querySelector('#accountView, [data-view="account"], main');
    if (!host) return;
    var old = document.getElementById('mfaCard');
    if (old) old.remove();

    var body;
    if (state.pending) {
      body = '<p style="font-size:13px;color:var(--text-2);line-height:1.8">امسح الكود ده بتطبيق المصادقة (Google Authenticator أو أي تطبيق TOTP)، وبعدين اكتب الكود اللي هيظهر.</p>' +
        '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;margin:10px 0">' +
        (state.pending.qr ? '<img alt="QR" style="width:150px;height:150px;background:#fff;padding:6px;border-radius:10px;border:1px solid var(--border)" src="' + esc(state.pending.qr) + '">' : '') +
        (state.pending.uri ? '<div style="font-size:12px;color:var(--text-2);line-height:1.9">أو افتح الرابط ده على التليفون:<br><a href="' + esc(state.pending.uri) + '" style="direction:ltr;display:inline-block;font-size:11px;word-break:break-all">otpauth</a></div>' : '') +
        '<div style="font-size:12px;color:var(--text-2);line-height:1.9">أو اكتب المفتاح يدويًا:<br><code style="font-size:12px;direction:ltr;display:inline-block;background:var(--surface);padding:4px 6px;border-radius:6px">' + esc(state.pending.secret || '') + '</code></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
        '<input id="mfaCode" inputmode="numeric" autocomplete="one-time-code" placeholder="الكود ٦ أرقام" style="padding:9px 11px;border:1px solid var(--border);border-radius:10px;font:inherit;max-width:170px">' +
        '<button type="button" class="btn btn-primary" id="mfaVerify">تأكيد</button>' +
        '<button type="button" class="btn btn-ghost" id="mfaCancel">إلغاء</button>' +
        '</div><p id="mfaMsg" style="font-size:12.5px;color:#a33;margin:8px 0 0"></p>';
    } else if (state.factor) {
      body = '<p style="font-size:13px;color:#1c7a52;margin:0 0 8px">مفعّل على حسابك ✅</p>' +
        '<button type="button" class="btn btn-ghost" id="mfaRemove">إلغاء التحقق بخطوتين</button>' +
        '<p id="mfaMsg" style="font-size:12.5px;color:#a33;margin:8px 0 0"></p>';
    } else {
      body = '<p style="font-size:13px;color:var(--text-2);line-height:1.8;margin:0 0 8px">حماية زيادة لحسابك: كود من تطبيق على تليفونك بعد كلمة السر.</p>' +
        '<button type="button" class="btn btn-primary" id="mfaStart">فعّل التحقق بخطوتين</button>' +
        '<p id="mfaMsg" style="font-size:12.5px;color:#a33;margin:8px 0 0"></p>';
    }
    host.insertAdjacentHTML('beforeend', card(body));

    var msg = function (t) { var m = document.getElementById('mfaMsg'); if (m) m.textContent = t || ''; };
    var start = document.getElementById('mfaStart');
    if (start) start.addEventListener('click', function () {
      start.disabled = true; msg('');
      api('factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'صحتنا' } }).then(function (d) {
        var t = (d && d.totp) || {};
        var qr = t.qr_code || '';
        /* سوبابيز بترجع الـQR كـ SVG نصي، مش data URI */
        if (qr && qr.charAt(0) === '<') qr = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qr);
        state.pending = { id: d.id, qr: qr, secret: t.secret || '', uri: t.uri || '' };
        paint(root);
      }).catch(function (e) { start.disabled = false; msg(e.message); });
    });
    var verify = document.getElementById('mfaVerify');
    if (verify) verify.addEventListener('click', function () {
      var codeEl = document.getElementById('mfaCode');
      var code = (codeEl && codeEl.value || '').replace(/\D/g, '');
      if (code.length < 6) { msg('اكتب الكود ٦ أرقام.'); return; }
      verify.disabled = true; msg('');
      api('factors/' + state.pending.id + '/challenge', { method: 'POST', body: {} })
        .then(function (ch) {
          return api('factors/' + state.pending.id + '/verify', { method: 'POST', body: { challenge_id: ch.id, code: code } });
        })
        .then(function (res) {
          /* لو رجع access_token جديد (aal2) بنحدّث الجلسة المحفوظة */
          if (res && res.access_token) {
            var s = sess() || {};
            s.access_token = res.access_token;
            if (res.refresh_token) s.refresh_token = res.refresh_token;
            try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
          }
          state.factor = { status: 'verified' }; state.pending = null;
          paint(root);
        })
        .catch(function (e) { verify.disabled = false; msg(e.message); });
    });
    var cancel = document.getElementById('mfaCancel');
    if (cancel) cancel.addEventListener('click', function () {
      var id = state.pending && state.pending.id;
      state.pending = null;
      if (id) api('factors/' + id, { method: 'DELETE' }).catch(function () {}).then(function () { paint(root); });
      else paint(root);
    });
    var remove = document.getElementById('mfaRemove');
    if (remove) remove.addEventListener('click', function () {
      if (!window.confirm('متأكد إنك عايز تلغي التحقق بخطوتين؟')) return;
      remove.disabled = true;
      api('factors/' + state.factor.id, { method: 'DELETE' }).then(function () {
        state.factor = null; paint(root);
      }).catch(function (e) { remove.disabled = false; msg(e.message); });
    });
  }

  /* بنراقب تغيير الشاشة ونحط الكارت في «الحساب» بس */
  var lastHash = '';
  function tick() {
    var h = location.hash || '';
    if (h.indexOf('/account') === -1) {
      var old = document.getElementById('mfaCard');
      if (old) old.remove();
      lastHash = h; return;
    }
    if (h !== lastHash || !document.getElementById('mfaCard')) { lastHash = h; render(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 700); });
  else setTimeout(tick, 700);
  window.addEventListener('hashchange', function () { setTimeout(tick, 400); });
  setInterval(tick, 1500);
})();
