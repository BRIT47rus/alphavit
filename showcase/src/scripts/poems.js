/* Страница «Стихи и загадки для букв»: аккордеон букв + вкладки «Стих» / «Загадка».
   Аккордеон - нативные <details>; вкладки и «Показать ответ» - только с JS.
   Без JS вкладки скрыты и обе панели видны, отгадка видна сразу. Без зависимостей. */
(function () {
  'use strict';
  var items = document.querySelectorAll('.letter-item');
  if (!items.length) return;

  Array.prototype.forEach.call(items, function (item) {
    var tabs = item.querySelectorAll('.letter-tab');
    var panels = item.querySelectorAll('.letter-panel');
    if (!tabs.length || !panels.length) return;

    var activate = function (name) {
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t.getAttribute('data-tab') === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(panels, function (p) {
        p.classList.toggle('is-hidden', p.getAttribute('data-panel') !== name);
      });
    };

    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener('click', function () {
        activate(t.getAttribute('data-tab'));
      });
    });
    activate('verse');

    var reveal = item.querySelector('.riddle-reveal');
    var answer = item.querySelector('.riddle-answer__text');
    if (reveal && answer) {
      answer.classList.add('is-hidden');
      reveal.addEventListener('click', function () {
        answer.classList.remove('is-hidden');
        reveal.hidden = true;
      });
    }
  });
})();
