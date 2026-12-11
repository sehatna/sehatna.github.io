/* فورم التواصل — بيبعت على جدول contact_messages في Supabase مباشرة.
   الإدخال مسموح لأي زائر بالـRLS، والقراءة والتعديل للمدير بس. */
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var status = document.getElementById('cf-status');
  var btn = document.getElementById('cf-send');
  var SB = {
    url: 'https://ivhgwqfjwsttslbocapz.supabase.co',
    key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz'
  };
  var SENT_KEY = 'phai-contact-sent';
  var MAX_PER_SESSION = 3;

  function say(msg, kind) {
    status.textContent = msg;
    status.className = 'cf-status ' + (kind ? 'is-' + kind : '');
  }
  function sentCount() {
    try { return Number(sessionStorage.getItem(SENT_KEY) || 0) || 0; } catch (e) { return 0; }
  }
  function bumpSent() {
    try { sessionStorage.setItem(SENT_KEY, String(sentCount() + 1)); } catch (e) {}
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nameEl = document.getElementById('cf-name'), emailEl = document.getElementById('cf-email'), msgEl = document.getElementById('cf-msg');
    var name = nameEl.value.trim();
    var email = emailEl.value.trim();
    var message = msgEl.value.trim();
    var honey = document.getElementById('cf-honey').value;

    if (honey) { say('تم إرسال رسالتك، شكرًا لك.', 'ok'); form.reset(); return; }
    if (name.length < 2) { say('اكتب اسمك الأول.', 'err'); nameEl.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('الإيميل مش مظبوط. راجعه وجرب تاني.', 'err'); emailEl.focus(); return; }
    if (message.length < 10) { say('الرسالة قصيرة أوي. اكتب 10 حروف على الأقل.', 'err'); msgEl.focus(); return; }
    if (sentCount() >= MAX_PER_SESSION) {
      say('وصلت لحد الرسايل المسموح في الجلسة دي (' + MAX_PER_SESSION + '). جرّب تاني بعد شوية.', 'err');
      return;
    }

    btn.disabled = true;
    say('بنبعت رسالتك…', '');
    fetch(SB.url + '/rest/v1/contact_messages', {
      method: 'POST',
      headers: {
        apikey: SB.key,
        Authorization: 'Bearer ' + SB.key,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ name: name, contact: email, message: message })
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      form.reset();
      bumpSent();
      say('وصلت رسالتك، هنرد عليك على الإيميل في أقرب وقت.', 'ok');
    }).catch(function () {
      say('مش قادرين نبعت الرسالة دلوقتي. جرّب تاني بعد شوية.', 'err');
    }).then(function () {
      btn.disabled = false;
    });
  });
})();
