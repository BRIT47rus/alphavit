/* Раздел «Распечатай и играй» (/pechat/): кнопка печати листа А4.
   Лист уже полностью размечен в HTML (класс .sheet) и скрыт в @media print -
   остаётся открыть системный диалог печати. Без JS страница остаётся рабочей:
   превью видно, печать доступна через Ctrl+P.

   Цель Метрики pechat_print - нажали «Распечатать» на любом листе раздела
   (создаётся в интерфейсе Метрики, идентификатор счётчика тот же, что в main.js). */
(function () {
  'use strict';
  var YM_ID = 114364041;
  var btn = document.querySelector('[data-print]');
  if (!btn) return;
  btn.addEventListener('click', function () {
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'pechat_print');
    window.print();
  });
})();
