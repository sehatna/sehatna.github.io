(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var status = document.getElementById('cf-status');
  var btn = document.getElementById('cf-send');
  var ENDPOINT = 'https://formsubmit.co/ajax/mostafa2027hisham@gmail.com';

  function say(msg, kind) {
    status.textContent = msg;
    status.className = 'cf-status ' + (kind ? 'is-' + kind : '');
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

    btn.disabled = true;
    say('بنبعت رسالتك…', '');
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: name,
        email: email,
        message: message,
        _subject: 'رسالة جديدة من موقع صحتنا',
        _template: 'table'
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j && String(j.success) === 'false') throw new Error('not-delivered');
      form.reset();
      say('وصلت رسالتك، هنرد عليك على الإيميل في أقرب وقت.', 'ok');
    }).catch(function () {
      say('مش قادرين نبعت الرسالة دلوقتي. جرّب تاني بعد شوية أو ابعت على mostafa2027hisham@gmail.com.', 'err');
    }).then(function () {
      btn.disabled = false;
    });
  });
})();
