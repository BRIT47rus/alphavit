/* Полноэкранный видеоролик РСЯ перед действием (2026-12-11).
   Общий модуль: определяет window.showFullscreenAd(callback).
   Используется в pechat.js, raskraska.js, trenazher-scheta.js, trenazher.js.

   Как работает:
   - callback выполняется после закрытия ролика (onClose);
   - если ролик не загрузился (onError, нет показа за 4 с, нет загрузчика) —
     callback выполняется сразу, чтобы не блокировать пользователя;
   - если РСЯ не подключён (нет Ya.Context.AdvManager) — callback сразу. */
(function () {
  'use strict';
  var AD_TOUCH = 'R-A-20510314-9';
  var AD_DESKTOP = 'R-A-20510314-10';
  var AD_WAIT_MS = 4000;

  window.showFullscreenAd = function (callback) {
    if (typeof callback !== 'function') return;
    /* РСЯ не загружен — сразу выполняем действие. */
    if (!window.Ya || !window.Ya.Context || !window.Ya.Context.AdvManager) {
      callback();
      return;
    }
    var done = false;
    var rendered = false;
    var timer = null;
    var touch = window.matchMedia('(pointer: coarse)').matches;
    function go() {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      callback();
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
  };
})();
