/* Каталог листов с фильтрами (/pechat/katalog/, 2026-12-08).
   Карточки несут data-type / data-letter / data-age; три <select> скрывают
   несовпадающие. Без JS каталог остаётся полным списком - фильтры не обязательны. */
(function () {
  'use strict';
  var grid = document.querySelector('[data-katalog-grid]');
  if (!grid) return;
  var selType = document.querySelector('[data-katalog-type]');
  var selLetter = document.querySelector('[data-katalog-letter]');
  var selAge = document.querySelector('[data-katalog-age]');
  var count = document.querySelector('[data-katalog-count]');
  var cards = Array.prototype.slice.call(grid.children);

  function apply() {
    var type = selType ? selType.value : '';
    var letter = selLetter ? selLetter.value : '';
    var age = selAge ? selAge.value : '';
    var shown = 0;
    cards.forEach(function (li) {
      var ok =
        (!type || li.getAttribute('data-type') === type) &&
        (!letter || li.getAttribute('data-letter') === letter) &&
        (!age || (li.getAttribute('data-age') || '').indexOf(age) !== -1);
      li.hidden = !ok;
      if (ok) shown++;
    });
    if (count) {
      count.textContent = shown === cards.length
        ? 'Показаны все листы: ' + shown
        : 'Показано листов: ' + shown + ' из ' + cards.length;
    }
  }

  [selType, selLetter, selAge].forEach(function (sel) {
    if (sel) sel.addEventListener('change', apply);
  });
  apply();
})();
