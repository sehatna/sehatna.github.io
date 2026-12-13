/* روابط المقالات القديمة بالشكل /blog/<slug>.html بتحوّل لصفحة المقال الحقيقية */
(function () {
  var m = location.pathname.match(/^\/blog\/([^\/]+?)\.html$/);
  if (m && m[1] && m[1] !== 'index') {
    location.replace('/blog/?p=' + encodeURIComponent(m[1]));
  }
})();
