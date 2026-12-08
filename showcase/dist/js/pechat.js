/* Раздел «Распечатай и играй» (/pechat/) и календарь: кнопка печати листа А4.
   Лист уже полностью размечен в HTML (класс .sheet) и скрыт в @media print -
   остаётся открыть системный диалог печати. Без JS страница остаётся рабочей:
   превью видно, печать доступна через Ctrl+P.

   Перед диалогом печати - полноэкранный ролик РСЯ (R-A-20510314-9 на телефоне,
   R-A-20510314-10 на компьютере). Печать идёт после закрытия ролика (onClose)
   или сразу, если ролик не загрузился (onError, нет показа за 4 с, нет загрузчика).

   Цель Метрики pechat_print - нажали «Распечатать» на любом листе раздела
   (создаётся в интерфейсе Метрики, идентификатор счётчика тот же, что в main.js). */
(function () {
  'use strict';
  var YM_ID = 114364041;
  var AD_TOUCH = 'R-A-20510314-9';
  var AD_DESKTOP = 'R-A-20510314-10';
  var AD_WAIT_MS = 4000;
  var buttons = document.querySelectorAll('[data-print], [data-kalendar-print]');
  if (!buttons.length) return;

  function printAfterAd() {
    var done = false;
    var rendered = false;
    var timer = null;
    var touch = window.matchMedia('(pointer: coarse)').matches;
    function go() {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      window.print();
    }
    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(function () {
      Ya.Context.AdvManager.render({
        blockId: touch ? AD_TOUCH : AD_DESKTOP,
        type: 'fullscreen',
        platform: touch ? 'touch' : 'desktop',
        onRender: function () { rendered = true; if (timer) clearTimeout(timer); },
        onClose: go,
        onError: go
      });
    });
    timer = setTimeout(function () { if (!rendered) go(); }, AD_WAIT_MS);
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
