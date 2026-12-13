/* Shared UI primitives: icon set, navigation model, small helpers */
(function () {
  'use strict';

  const ICONS = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.7-3.6 3.7-5.6 7.2-5.6s6.5 2 7.2 5.6"/>',
    clipboard: '<rect x="6" y="4.5" width="12" height="16" rx="2.5"/><path d="M9.2 4.5V3.6a1.6 1.6 0 0 1 1.6-1.6h2.4a1.6 1.6 0 0 1 1.6 1.6v.9M9.5 11h5M9.5 15h3.2"/>',
    dumbbell: '<path d="M4 9v6M7 7.5v9M17 7.5v9M20 9v6M7 12h10"/>',
    apple: '<path d="M12 8.5c-3.2-1.6-6.2.4-6.2 4.2 0 3.6 2.2 7.3 4.2 7.3 1 0 1.4-.5 2-.5s1 .5 2 .5c2 0 4.2-3.7 4.2-7.3 0-3.8-3-5.8-6.2-4.2z"/><path d="M12 8.5c0-2 1.2-3.6 3-4"/>',
    pill: '<rect x="3.6" y="8.6" width="16.8" height="6.8" rx="3.4" transform="rotate(-40 12 12)"/><path d="M9.2 8.1l5.6 7.8" transform="rotate(0)"/>',
    chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4.6 3.6a.6.6 0 0 1-1-.5V16h-.1A.3.3 0 0 1 4 15.7z"/><path d="M8.4 9.4h7.2M8.4 12.2h4.6"/>',
    bolt: '<path d="M13.4 2.5 5.2 13.2h5.1l-.9 8.3 8.4-11h-5.2z"/>',
    bell: '<path d="M6.4 9.6a5.6 5.6 0 0 1 11.2 0c0 4 1.4 5.6 1.4 5.6H5s1.4-1.6 1.4-5.6z"/><path d="M9.8 18.6a2.4 2.4 0 0 0 4.4 0"/>',
    activity: '<path d="M3 12h3.6l2.2-6 3.4 12 2.4-6H21"/>',
    chart: '<path d="M4 20V9M9.3 20V4.5M14.7 20v-8M20 20V7"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.4a1 1 0 0 0-1 1.1c.2 2 1.5 3.4 3.6 3.6M16 5.5h2.6a1 1 0 0 1 1 1.1c-.2 2-1.5 3.4-3.6 3.6"/><path d="M12 13v3.4M8.6 20h6.8l-.7-3.6H9.3z"/>',
    settings: '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a1.9 1.9 0 1 1-2.7 2.7l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a1.9 1.9 0 1 1-3.8 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a1.9 1.9 0 1 1-2.7-2.7l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3.4a1.9 1.9 0 1 1 0-3.8h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a1.9 1.9 0 1 1 2.7-2.7l.1.1a1.6 1.6 0 0 0 1.8.3H9.3a1.6 1.6 0 0 0 1-1.5V3.4a1.9 1.9 0 1 1 3.8 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a1.9 1.9 0 1 1 2.7 2.7l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a1.9 1.9 0 1 1 0 3.8h-.2a1.6 1.6 0 0 0-1.4 1z"/>',
    drop: '<path d="M12 3.2s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>',
    flame: '<path d="M12 3s5 4.4 5 9a5 5 0 0 1-10 0c0-1.7.8-3.2 1.8-4.4.4 1.3 1.2 2 2.2 2.2C11 8.4 11.4 5.4 12 3z"/>',
    scale: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M8.4 10.6a3.6 3.6 0 0 1 7.2 0l-2.6 4.2h-2z"/>',
    heart: '<path d="M12 20s-7.4-4.6-7.4-9.4A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.4 2.6C19.4 15.4 12 20 12 20z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    shield: '<path d="M12 3.2 5 6v6c0 4.4 3 7.6 7 8.8 4-1.2 7-4.4 7-8.8V6z"/><path d="M9.2 12.2l2 2 3.6-4"/>',
    download: '<path d="M12 4v10.5M8 11l4 4 4-4M5 19.5h14"/>',
    arrow: '<path d="M14.5 6.5 9 12l5.5 5.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.9v.2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.4 10.5V7.8a3.6 3.6 0 0 1 7.2 0v2.7"/>',
    spark: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/>',
    sleep: '<path d="M4 8.5h6l-6 7h6"/><path d="M14 15.5h6l-6 4h6" opacity=".7"/>',
    home: '<path d="M4 10.6 12 4l8 6.6V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.2 4.2"/>',
    bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-8.5 8.5 8.5 8.5 0 0 1-8.5-8.5z"/><path d="M8 8.5c0-1.6 1.6-1.6 1.6-3.2M12 8.5c0-1.6 1.6-1.6 1.6-3.2M16 8.5c0-1.6 1.6-1.6 1.6-3.2"/>'
  };

  const NAV = [
    { group: 'الرئيسية', items: [
      { route: 'home', label: 'الصفحة الرئيسية', icon: 'home' },
      { route: 'dashboard', label: 'لوحة التحكم', icon: 'grid' },
      { route: 'profile', label: 'الملف الصحي', icon: 'user' },
      { route: 'tracker', label: 'المتابعة اليومية', icon: 'clipboard' },
      { route: 'body', label: 'تطور الجسم', icon: 'scale' }
    ]},
    { group: 'البرنامج', items: [
      { route: 'coach', label: 'المدرب الشخصي', icon: 'spark' },
      { route: 'fitness', label: 'خطة التمرين', icon: 'dumbbell' },
      { route: 'nutrition', label: 'التغذية والسعرات', icon: 'apple' },
      { route: 'food', label: 'قاعدة الأكل المصري', icon: 'bowl' },
      { route: 'recipes', label: 'الوجبات والوصفات', icon: 'flame' },
      { route: 'supplements', label: 'الفيتامينات والمكملات', icon: 'pill' },
      { route: 'power', label: 'القوة الانفجارية', icon: 'bolt' }
    ]},
    { group: 'المعرفة', items: [
      { route: 'articles', label: 'المقالات', icon: 'chat' },
      { route: 'blog', label: 'المدونة', icon: 'spark', href: '/blog/' }
    ]},
    { group: 'المتابعة والتحليل', items: [
      { route: 'assistant', label: 'المساعد الصحي', icon: 'chat' },
      { route: 'scores', label: 'التقييم الصحي', icon: 'activity' },
      { route: 'reports', label: 'التقارير', icon: 'chart' },
      { route: 'achievements', label: 'الإنجازات', icon: 'trophy' },
      { route: 'reminders', label: 'التذكيرات', icon: 'bell' }
    ]},
    { group: 'المزيد', items: [
      { route: 'tests', label: 'اختبارات اللياقة', icon: 'spark' },
      { route: 'challenges', label: 'التحديات والنقاط', icon: 'flame' },
      { route: 'academy', label: 'أكاديمية اللياقة', icon: 'trophy' }
    ]},
    { group: 'النظام', items: [
      { route: 'settings', label: 'الإعدادات والبيانات', icon: 'settings' }
    ]}
  ];

  function icon(name, cls) {
    const body = ICONS[name] || '';
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  const TITLES = {
    home: 'الصفحة الرئيسية', dashboard: 'لوحة التحكم', profile: 'الملف الصحي', tracker: 'المتابعة اليومية', body: 'تطور الجسم',
    coach: 'المدرب الشخصي', fitness: 'خطة التمرين', nutrition: 'التغذية والسعرات',
    recipes: 'الوجبات والوصفات', food: 'قاعدة الأكل المصري', articles: 'المقالات', academy: 'أكاديمية اللياقة', supplements: 'الفيتامينات والمكملات',
    power: 'القوة الانفجارية', assistant: 'المساعد الصحي', scores: 'التقييم الصحي', tests: 'اختبارات اللياقة',
    reports: 'التقارير', challenges: 'التحديات والنقاط', achievements: 'الإنجازات', reminders: 'التذكيرات', settings: 'الإعدادات والبيانات', admin: 'إدارة الأسئلة'
  };

  window.UI = { icon, NAV, TITLES };
})();
