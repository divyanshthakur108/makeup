/* Starts the homepage hero download before the app bundle has run (home route only). External file so a strict script-src CSP still works. */
(function () {
  if (location.pathname !== '/') return;
  var l = document.createElement('link');
  l.rel = 'preload'; l.as = 'image'; l.type = 'image/avif';
  l.setAttribute('imagesrcset', '/images/hero-bridal-red-480.avif 480w, /images/hero-bridal-red-960.avif 960w, /images/hero-bridal-red-1600.avif 1600w');
  l.setAttribute('imagesizes', '(min-width:1024px) 520px, 90vw');
  l.setAttribute('fetchpriority', 'high');
  document.head.appendChild(l);
})();
