/* المساعد الذكي (Groq) — اختياري ومقفول افتراضيًا.
   بيتفعّل بس لما PHAI_CONFIG.AI_ENABLED = true وتكون الدالة ai-ask متفعّلة،
   وبيتبعت نص السؤال بس (من غير الملف الصحي ولا أي بيانات شخصية). */
(function () {
  'use strict';
  var CONSENT_KEY = 'phai.ai-consent.v1';
  var cfg = window.PHAI_CONFIG || {};
  var SB = { url: 'https://ivhgwqfjwsttslbocapz.supabase.co', key: 'sb_publishable_NCfok04xWbDv8DZX2VnEAw_PN_MBNGz' };

  function enabled() { return !!(cfg.AI_ENABLED === true && cfg.AI_FUNCTION_URL); }
  function consent() {
    try { return localStorage.getItem(CONSENT_KEY) === 'yes'; } catch (e) { return false; }
  }
  function setConsent(v) {
    try { localStorage.setItem(CONSENT_KEY, v ? 'yes' : 'no'); } catch (e) {}
  }
  function revokeConsent() { setConsent(false); }

  /* نافذة الموافقة الصريحة قبل أول استخدام */
  function askConsent() {
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.className = 'modal-back show';
      wrap.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="aiConsentTitle">' +
          '<h2 id="aiConsentTitle">المساعد الذكي</h2>' +
          '<p>بنك الأسئلة مالوش إجابة للسؤال ده. لو موافق، سؤالك هيتبعت لخدمة <strong>Groq</strong> عشان تجاوب عليه.</p>' +
          '<ul><li>اللي بيتبعت: <strong>نص سؤالك بس</strong>.</li>' +
          '<li>اللي مش بيتبعت: ملفك الصحي، وزنك، سجلاتك، صورتك، أو أي بيانات شخصية.</li>' +
          '<li>تقدر ترفض، والموقع هيشتغل عادي ببنك الأسئلة.</li></ul>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-ghost" data-ai="no">لأ، بلاش</button>' +
            '<button type="button" class="btn btn-primary" data-ai="yes">موافق، ابعت السؤال</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(wrap);
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ai]');
        if (!b) return;
        var ok = b.getAttribute('data-ai') === 'yes';
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        setConsent(ok);
        resolve(ok);
      });
    });
  }

  async function ask(question) {
    if (!enabled()) return { error: 'off' };
    if (!consent()) {
      var ok = await askConsent();
      if (!ok) return { error: 'declined' };
    }
    try {
      var r = await fetch(cfg.AI_FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SB.key, Authorization: 'Bearer ' + SB.key },
        body: JSON.stringify({ message: String(question || '').slice(0, 500) })
      });
      var j = await r.json().catch(function () { return {}; });
      if (j && j.answer) return { answer: String(j.answer).slice(0, 900) };
      return { error: j && j.error ? j.error : 'unavailable' };
    } catch (e) {
      return { error: 'unavailable' };
    }
  }

  window.PhaiAI = { enabled: enabled, ask: ask, consent: consent, revoke: revokeConsent };
})();
