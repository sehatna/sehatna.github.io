/* لو نسخة service worker جديدة خدت السيطرة، الصفحة اللي مفتوحة بتكون لسه على السكربتات
   القديمة. بنعمل reload مرة واحدة بس، ومش بنعمله لو المستخدم بيكتب أو فيه فورم/مودال مفتوح. */
(function () {
  try {
    if (!('serviceWorker' in navigator)) return;
    var had = !!navigator.serviceWorker.controller;
    /* أول زيارة خالص: مفيش تسجيل سابق، فمفيش نسخة قديمة نستبدلها */
    var hadReg = false;
    try { navigator.serviceWorker.getRegistration().then(function (r) { hadReg = !!r; }).catch(function () {}); } catch (e) {}
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had && !hadReg) return;
      try { if (sessionStorage.getItem('phai.sw-reloaded') === '1') return; } catch (e) {}
      var el = document.activeElement;
      var tag = el && el.tagName ? el.tagName : '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (el && el.isContentEditable)) return;
      if (document.querySelector('[role="dialog"],[aria-modal="true"],[aria-invalid="true"]')) return;
      try { sessionStorage.setItem('phai.sw-reloaded', '1'); } catch (e) {}
      location.reload();
    });
  } catch (e) {}
})();
