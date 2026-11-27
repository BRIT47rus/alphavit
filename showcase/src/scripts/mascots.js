/* Коты-стикеры выползают, когда карточка появляется на экране (для касания, где нет hover).
   Подключается только на страницах с .mascot-wrap. */
(function () {
  var wraps = document.querySelectorAll('.mascot-wrap');
  if (!wraps.length || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-out');
      io.unobserve(en.target);
    });
  }, { threshold: 0.35 });
  Array.prototype.forEach.call(wraps, function (w) { io.observe(w); });
})();
