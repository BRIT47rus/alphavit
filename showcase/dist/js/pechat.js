/* Раздел «Распечатай и играй» (/pechat/): кнопка печати листа А4.
   Лист уже полностью размечен в HTML (класс .sheet) и скрыт в @media print -
   остаётся открыть системный диалог печати. Без JS страница остаётся рабочей:
   превью видно, печать доступна через Ctrl+P. */
(function () {
  'use strict';
  var btn = document.querySelector('[data-print]');
  if (!btn) return;
  btn.addEventListener('click', function () {
    window.print();
  });
})();
