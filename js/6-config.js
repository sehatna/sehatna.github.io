/* إعدادات الموقع — عدّل من هنا بس، والتغيير بيسري على كل الصفحات */
window.PHAI_CONFIG = {
  /* إيميل التواصل: بيتغير هنا في مكان واحد */
  CONTACT_EMAIL: 'mostafa2027hisham@gmail.com',

  /* المراجع الطبي: سيبها null لحد ما يتحدد مراجع فعلي.
     لما تحط الاسم، النص في «مين إحنا» والمنهجية بيتغير لوحده. */
  REVIEWER: null,
  /* مثال لما يتحدد:
     REVIEWER: { name: 'د. ...', title: 'أخصائي تغذية إكلينيكية', date: '2027-01-15' },
  */

  /* رقم خط الدعم النفسي الرسمي: سيبها null لحد ما يتأكد من مصدر رسمي */
  MENTAL_HEALTH_HOTLINE: null,

  /* فلاج الحسابات السحابية: false = التسجيل الجديد والمزامنة وزر المساعد الذكي (Groq) مقفولين،
     والموقع شغال بالوضع المحلي على الجهاز + بنك الأسئلة. الرجوع: خليه true.
     مفيش أي مسح تلقائي لبيانات — الحسابات والبيانات اللي موجودة بتفضل زي ما هي. */
  CLOUD_ENABLED: false,

  /* المساعد الذكي (Groq): مقفول مع فلاج الحسابات السحابية */
  AI_ENABLED: false,
  AI_FUNCTION_URL: 'https://ivhgwqfjwsttslbocapz.supabase.co/functions/v1/ai-ask',

  /* رقم الإصدار المعروض: بيتغير هنا في مكان واحد بس */
  APP_VERSION: 'الإصدار ١.٢ · ١١ ديسمبر ٢٠٢٦',

  /* الإسعاف في مصر */
  AMBULANCE: '123'
};

(function () {
  'use strict';
  var cfg = window.PHAI_CONFIG || {};

  function apply() {
    /* إيميل التواصل */
    if (cfg.CONTACT_EMAIL) {
      var nodes = document.querySelectorAll('[data-contact-email]');
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].setAttribute('href', 'mailto:' + cfg.CONTACT_EMAIL);
        nodes[i].textContent = cfg.CONTACT_EMAIL;
      }
    }
    /* حالة مراجعة المحتوى */
    var rev = document.getElementById('reviewStatus');
    if (rev) {
      if (cfg.REVIEWER && cfg.REVIEWER.name) {
        rev.innerHTML = 'المحتوى الصحي في الموقع مراجعه <strong>' + cfg.REVIEWER.name + '</strong>' +
          (cfg.REVIEWER.title ? ' — ' + cfg.REVIEWER.title : '') +
          (cfg.REVIEWER.date ? ' · آخر مراجعة: ' + cfg.REVIEWER.date : '') + '.';
      }
      /* لو مفيش مراجع، النص الافتراضي اللي في الصفحة بيفضل زي ما هو */
    }
    /* رقم الإصدار */
    var pill = document.getElementById('phasePill');
    if (pill && cfg.APP_VERSION) pill.textContent = cfg.APP_VERSION;

    /* رقم الدعم النفسي */
    if (cfg.MENTAL_HEALTH_HOTLINE) {
      var hot = document.querySelectorAll('[data-hotline]');
      for (var j = 0; j < hot.length; j++) hot[j].textContent = cfg.MENTAL_HEALTH_HOTLINE;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
