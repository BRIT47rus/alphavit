/* Тема витрины: светлая/тёмная.
   Ручной выбор запоминается в localStorage и важнее авторежима; пока выбора
   нет - с 21:00 до 08:00 включается ночная тема (как в разделе «Сказки»).
   Класс на <html> ставится ещё в <head> (THEME_INIT в scripts/build.mjs) -
   до первого кадра, без мигания. Здесь - кнопки и живое переключение, если
   страница открыта на границе 21:00/08:00. */
(function () {
  'use strict';
  var KEY = 'bukwosha_theme';
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-theme-toggle]');
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (stored !== 'light' && stored !== 'dark') stored = null;

  var isNight = function () {
    var h = new Date().getHours();
    return h >= 21 || h < 8;
  };

  var apply = function (theme, persist) {
    var dark = theme === 'dark';
    root.classList.toggle('theme-night', dark);
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1b1a33' : '#a8d8ff');
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
    });
    if (persist) {
      try { localStorage.setItem(KEY, theme); } catch (e) {}
      stored = theme;
    }
  };

  apply(stored || (isNight() ? 'dark' : 'light'), false);

  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener('click', function () {
      apply(root.classList.contains('theme-night') ? 'light' : 'dark', true);
    });
  });

  setInterval(function () {
    /* фонарик сказок (flashlight.js) держит ночную тему сам, пока включён */
    if (stored || root.classList.contains('flash-on')) return;
    apply(isNight() ? 'dark' : 'light', false);
  }, 30000);
})();
