/* Раздел «Распечатай и играй» (/pechat/) и календарь: кнопка печати листа А4.
   Лист уже полностью размечен в HTML (класс .sheet) и скрыт в @media print -
   остаётся открыть системный диалог печати. Без JS страница остаётся рабочей:
   превью видно, печать доступна через Ctrl+P.

   Перед диалогом печати - полноэкранный ролик РСЯ (через window.showFullscreenAd
   из ad-fullscreen.js). Печать идёт после закрытия ролика или сразу,
   если ролик не загрузился.

   Цель Метрики pechat_print - нажали «Распечатать» на любом листе раздела
   (создаётся в интерфейсе Метрики, идентификатор счётчика тот же, что в main.js). */
(function () {
  'use strict';
  var YM_ID = 114364041;

  /* Переключатель листов (2026-12-24): вкладки «Лабиринт-буква» на страницах
     /pechat/labirinty/ (по одной букве) - как у «Рабочих листов по буквам». */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-lab-tab]'));
  var panes = Array.prototype.slice.call(document.querySelectorAll('[data-lab-pane]'));
  if (tabs.length && panes.length) {
    tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-lab-tab');
        tabs.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panes.forEach(function (pane) {
          pane.hidden = pane.getAttribute('data-lab-pane') !== id;
        });
      });
    });
  }

  var buttons = document.querySelectorAll('[data-print], [data-kalendar-print]');
  if (!buttons.length) return;

  function printAfterAd() {
    window.showFullscreenAd(function () {
      window.print();
    });
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'pechat_print');
      printAfterAd();
    });
  });

  /* «Поделиться» (2026-12-08): Web Share API, без поддержки - копирование ссылки
     в буфер с короткой подсветкой кнопки. Работает и без JS - страница остаётся
     полноценной, кнопка просто прячется классом js-only. */
  document.querySelectorAll('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = location.origin + location.pathname;
      if (navigator.share) {
        navigator.share({ title: document.title, url: url }).catch(function () {});
        return;
      }
      var done = function () {
        var t = btn.textContent;
        btn.textContent = 'Ссылка скопирована ✓';
        setTimeout(function () { btn.textContent = t; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        done();
      }
    });
  });
})();
