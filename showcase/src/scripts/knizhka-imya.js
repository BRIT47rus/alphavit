/* Именная книжка-малышка (/pechat/knizhki/svoe-imya/, 2026-12-14).
   Имя и пол подставляются во вшитый лист через textContent (имя не может
   сломать разметку), тема - показ одной из трёх вшитых структур (две скрыты
   атрибутом hidden). Выбор хранится в localStorage.bukvosha_knizhka_imya и
   возвращается при следующем визите. Без JS остаётся лист «Миша · Мои звери»,
   вшитый при сборке. Слоговое деление имени - порт scripts/syllables.mjs
   (правило букваря). Печать - общий /js/pechat.js (data-print),
   цель Метрики: knizhka_imya. */
(function () {
  'use strict';
  var YM = 114364041;
  var STORE_KEY = 'bukvosha_knizhka_imya';
  var NAME_RE = /^[А-ЯЁ]{2,12}(-[А-ЯЁ]{2,12})?$/;

  var form = document.querySelector('[data-kn-form]');
  if (!form) return;

  var nameInput = form.querySelector('[data-kn-name-input]');
  var genderEl = form.querySelector('[data-kn-gender]');
  var themeEl = form.querySelector('[data-kn-theme-input]');
  var errorEl = form.querySelector('[data-kn-error]');

  var nameSpots = [].slice.call(document.querySelectorAll('[data-kn-name]'));
  var verbSpots = [].slice.call(document.querySelectorAll('[data-kn-verb]'));
  var sylSpots = [].slice.call(document.querySelectorAll('[data-kn-syl]'));
  var themeBlocks = [].slice.call(document.querySelectorAll('[data-kn-theme]'));

  var VOW = 'АЕЁИОУЫЭЮЯ';
  var SIGNS = 'ЙЪЬ';

  var syllabify = function (word) {
    var s = word.toUpperCase();
    var vi = [];
    var i, k;
    for (i = 0; i < s.length; i++) if (VOW.indexOf(s[i]) !== -1) vi.push(i);
    if (vi.length <= 1) return s;
    var bounds = [];
    for (k = 0; k < vi.length - 1; k++) {
      var a = vi[k];
      var b = vi[k + 1];
      var signs = [], plain = [];
      for (i = a + 1; i < b; i++) (SIGNS.indexOf(s[i]) !== -1 ? signs : plain).push(i);
      var cut;
      if (signs.length) cut = signs[signs.length - 1] + 1;
      else if (plain.length >= 2) cut = plain[0] + 1;
      else if (plain.length === 1) cut = plain[0];
      else cut = b;
      bounds.push(cut);
    }
    var parts = [], prev = 0;
    for (k = 0; k < bounds.length; k++) {
      if (bounds[k] > prev && bounds[k] < s.length) {
        parts.push(s.slice(prev, bounds[k]));
        prev = bounds[k];
      }
    }
    parts.push(s.slice(prev));
    return parts.join('-');
  };

  var showError = function (msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = !msg;
    }
  };

  var build = function () {
    var name = (nameInput.value || '').toUpperCase().replace(/[^А-ЯЁ-]/g, '');
    if (!NAME_RE.test(name)) {
      showError('Введите имя из 2-12 русских букв, например Миша или Анна-Мария.');
      return;
    }
    showError('');
    nameSpots.forEach(function (el) { el.textContent = name; });

    /* Имя по слогам: одна гласная (МАРК) - строка слогов не нужна. */
    var syl = name.split('-').map(syllabify).join('-');
    sylSpots.forEach(function (el) {
      el.textContent = syl;
      el.hidden = syl.indexOf('-') === -1;
    });

    var verb = genderEl && genderEl.value === 'f' ? 'прочитала' : 'прочитал';
    verbSpots.forEach(function (el) { el.textContent = verb; });

    var theme = themeEl ? themeEl.value : 'zveri';
    themeBlocks.forEach(function (block) {
      block.hidden = block.getAttribute('data-kn-theme') !== theme;
    });

    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ n: name, g: genderEl ? genderEl.value : 'm', t: theme }));
    } catch (e) { /* приватный режим - просто не запоминаем */ }
    if (typeof window.ym === 'function') window.ym(YM, 'reachGoal', 'knizhka_imya');
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    build();
  });

  /* Возвращённый выбор - сразу в форму и в лист. */
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved.n === 'string' && NAME_RE.test(saved.n)) {
      nameInput.value = saved.n.toLowerCase().replace(/(^|-)([а-яё])/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
      if (genderEl) genderEl.value = saved.g === 'f' ? 'f' : 'm';
      if (themeEl && saved.t) themeEl.value = saved.t;
      build();
    }
  } catch (e) { /* нет доступа к localStorage - остаётся вшитый лист */ }
})();
