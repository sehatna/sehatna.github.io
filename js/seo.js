/* السيو — بيظبط عنوان الصفحة ووصفها والرابط الأساسي والـschema لكل صفحة في التطبيق
   من غير ما نعيد بناء أي حاجة. المقالات ليها ميتا خاصة بيها من js/blog.js. */
(function () {
  'use strict';
  var BASE = 'https://sehatna.github.io';
  var DESC = {
    dashboard: 'لوحة تحكم صحتنا: ملخص يومك من السعرات والمياه والنوم والتمارين، وخطتك الأسبوعية.',
    profile: 'الملف الصحي: السن والطول والوزن والهدف ومستوى النشاط، والأرقام المحسوبة منها.',
    tracker: 'المتابعة اليومية: سجّل الوزن والمياه والنوم والخطوات والوجبات في دقيقة.',
    body: 'تطور الجسم: قياسات الصدر والخصر والذراع ومحيطات الجسم مع مقارنة شهرية.',
    coach: 'المدرب الشخصي: خطة تدريب أسبوعية حسب مستواك والأدوات المتاحة عندك.',
    fitness: 'خطة التمرين: أيام تدريب وراحة، وتمارين بمجموعات وتكرارات وطريقة أداء صحيحة.',
    nutrition: 'التغذية والسعرات: احتياجك التقديري من السعرات والبروتين والكربوهيدرات والدهون والمياه.',
    food: 'قاعدة الأكل المصري: سعرات ومكونات الأطباق المصرية المعروفة بمقادير واضحة.',
    recipes: 'الوجبات والوصفات: وجبات بمقادير وسعرات، وخيارات اقتصادية من السوق المصري.',
    supplements: 'الفيتامينات والمكملات: وظيفة كل عنصر ومصادره الطبيعية وأعراض نقصه ومتى تحتاج طبيب.',
    power: 'القوة الانفجارية واللياقة: تمارين السرعة والقفز والتوازن والتحمل.',
    articles: 'مقالات صحتنا: شرح مبسط لأساسيات التمرين والتغذية والنوم بمصادر معروفة.',
    academy: 'أكاديمية اللياقة: دروس قصيرة عن التمرين والتغذية والعادات.',
    assistant: 'المساعد الصحي: يجاوب من قاعدة أسئلة وأجوبة موثّقة، من غير تشخيص ولا جرعات.',
    scores: 'التقييم الصحي: تسعة مؤشرات توضح نقاط قوتك والجوانب اللي محتاجة تحسين.',
    tests: 'اختبارات اللياقة: اختبارات دورية آمنة لمتابعة تقدمك.',
    reports: 'التقارير: تقرير أسبوعي وشهري لتطور الوزن والقوة والنوم والتغذية.',
    challenges: 'التحديات والنقاط: تحديات بسيطة تحفزك على الاستمرار.',
    achievements: 'الإنجازات: شارات مبنية على بياناتك الحقيقية.',
    reminders: 'التذكيرات: تنبيهات المياه والنوم والتمارين والوجبات جوّه الموقع.',
    settings: 'الإعدادات والبيانات: صدّر بياناتك أو امسحها، وتحكم في حسابك.',
    account: 'الحساب: سجّل دخول أو اعمل حساب مجاني، وعدّل بياناتك وكلمة السر.',
    admin: 'لوحة التحكم — للمدير فقط.',
    blog: 'مدونة صحتنا: مقالات عن التمرين والتغذية والنوم والعادات.'
  };

  function setTag(selector, attrs) {
    var el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(selector.indexOf('meta') === 0 ? 'meta' : 'link');
      document.head.appendChild(el);
    }
    for (var k in attrs) el.setAttribute(k, attrs[k]);
  }

  function route() {
    var h = String(location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return h || 'dashboard';
  }

  function apply() {
    var r = route();
    var titles = (window.UI && window.UI.TITLES) || {};
    var name = titles[r] || 'صحتنا';
    document.title = name + ' — صحتنا';
    var desc = DESC[r] || 'صحتنا: خطة ومتابعة صحية بالعربي، مجانية بالكامل، وبياناتك على جهازك.';
    setTag('meta[name="description"]', { name: 'description', content: desc });
    /* المسارات اللي جوه التطبيق (#/...) مالهاش عنوان حقيقي على السيرفر،
       فمابنحطلهاش canonical ولا og:url، وبنمنع فهرستها. */
    var isAppRoute = r !== 'dashboard';
    if (isAppRoute) {
      var cTag = document.querySelector('link[rel="canonical"]');
      if (cTag && cTag.parentNode) cTag.parentNode.removeChild(cTag);
      var uTag = document.querySelector('meta[property="og:url"]');
      if (uTag && uTag.parentNode) uTag.parentNode.removeChild(uTag);
    } else {
      setTag('link[rel="canonical"]', { rel: 'canonical', href: BASE + '/' });
      setTag('meta[property="og:url"]', { property: 'og:url', content: BASE + '/' });
    }
    setTag('meta[property="og:title"]', { property: 'og:title', content: name + ' — صحتنا' });
    setTag('meta[property="og:description"]', { property: 'og:description', content: desc });
    setTag('meta[property="og:type"]', { property: 'og:type', content: 'website' });
    setTag('meta[name="robots"]', { name: 'robots', content: isAppRoute ? 'noindex,follow' : 'index,follow' });

    var old = document.getElementById('seoJsonLd');
    if (old) old.parentNode.removeChild(old);
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = 'seoJsonLd';
    s.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'صحتنا',
      alternateName: 'Personal Health AI',
      url: BASE + '/',
      inLanguage: 'ar',
      description: 'موقع عربي لمتابعة الصحة واللياقة: سعرات وتمارين ونوم ومتابعة يومية، مجاني بالكامل.',
      publisher: { '@type': 'Organization', name: 'صحتنا', url: BASE + '/' }
    });
    document.head.appendChild(s);
  }

  window.addEventListener('hashchange', function () { setTimeout(apply, 60); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(apply, 300); });
  else setTimeout(apply, 300);
})();
