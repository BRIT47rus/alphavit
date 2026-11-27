/* Коты-стикеры на устройствах без hover (телефон, планшет): тап по карточке или коту
   переключает выползание. На компьютере выход делает CSS :hover, скрипт не нужен.
   Подключается только на страницах с .mascot-wrap. */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: none)').matches) return;
  var INTERACTIVE = 'a,button,input,select,textarea,label,summary';
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(INTERACTIVE)) return;
    var w = t.closest('.mascot-wrap');
    if (w) w.classList.toggle('is-out');
  });
})();
