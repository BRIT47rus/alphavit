/* Хаб /pechat/: категории свёрнуты в <details class="pechat-cat"> и открываются
   по клику. Ссылки с якорем (#pechat-reading, #pechat-school...) ведут на
   закрытые списки - при переходе открываем нужную категорию и прокручиваем
   к ней. Без JS <details> всё равно раскрываются кликом, страница рабочая. */
(function () {
  'use strict';

  function openFromHash() {
    var id = location.hash.replace(/^#/, '');
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    var details = target.closest('details.pechat-cat');
    if (!details) return;
    /* Одна категория за раз: name="pechat-cats" делает это сам, но при смене
       якоря на уже открытой странице подстрахуемся вручную. */
    Array.prototype.forEach.call(document.querySelectorAll('details.pechat-cat[open]'), function (d) {
      if (d !== details) d.open = false;
    });
    if (!details.open) details.open = true;
    /* Раскрытие меняет высоту документа - доводим прокрутку до категории
       сразу после пересчёта раскладки (без rAF: в фоновой вкладке он спит). */
    details.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
