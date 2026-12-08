/* «Поделиться» на статьях «Полезного» (2026-12-08): Web Share API, без
   поддержки - копирование ссылки в буфер с короткой подсветкой кнопки.
   Тот же обработчик на листах /pechat/ живёт в pechat.js - статьи его не
   грузят, поэтому здесь маленькая независимая копия. Без JS страница
   остаётся полноценной, кнопка прячется классом js-only (main.js). */
(function () {
  'use strict';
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
