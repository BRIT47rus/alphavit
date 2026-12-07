/* Новогодние и сезонные страницы витрины: адвент (/novogodniy-advent/), письмо
   Деду Морозу (/pismo-dedu-morozu/), открытки папе и маме (/pechat/23-fevralya/,
   /pechat/8-marta/). Отметки адвента хранятся в localStorage этого устройства;
   письмо и открытки собираются в браузере и никуда не отправляются.

   Цели Яндекс.Метрики (создаются в интерфейсе, идентификатор счётчика тот же,
   что в main.js): advent_check - отметка дня адвента, pismo_fill - любое
   письмо/открытка начали заполнять. */
(function () {
  'use strict';

  var ADVENT_KEY = 'bukvosha_advent_2026';
  var YM_ID = 114364041;

  var goal = function (name) {
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name);
  };

  var boxes = document.querySelectorAll('[data-advent]');
  if (boxes.length) {
    var state = {};
    try {
      state = JSON.parse(localStorage.getItem(ADVENT_KEY) || '{}') || {};
    } catch (e) {
      state = {};
    }
    var counter = document.querySelector('[data-advent-count]');
    var bar = document.querySelector('[data-advent-bar]');
    var progress = document.querySelector('[data-advent-progress]');

    var paint = function () {
      var done = 0;
      boxes.forEach(function (box) {
        var on = !!state[box.getAttribute('data-advent')];
        box.checked = on;
        box.closest('.advent-day').classList.toggle('advent-day--done', on);
        if (on) done++;
      });
      if (counter) counter.textContent = done + ' из ' + boxes.length;
      if (bar) bar.style.width = (done / boxes.length) * 100 + '%';
      if (progress) progress.setAttribute('aria-valuenow', String(done));
    };

    boxes.forEach(function (box) {
      box.addEventListener('change', function () {
        state[box.getAttribute('data-advent')] = box.checked;
        try {
          localStorage.setItem(ADVENT_KEY, JSON.stringify(state));
        } catch (e) {
          /* приватный режим: отметки живут до перезагрузки */
        }
        paint();
        if (box.checked) goal('advent_check');
      });
    });
    paint();
  }

  /* Письмо и открытки: одно поле формы -> все узлы листа с data-pismo="<имя поля>".
     Подпись ребёнка (data-pismo="child-sign") дублирует поле child - имя не
     вводят дважды. Поля открыток (to/child/wish) подхватываются сами. */
  var letter = document.querySelector('[data-pismo-form]');
  if (letter) {
    var fills = {};
    document.querySelectorAll('[data-pismo]').forEach(function (node) {
      var key = node.getAttribute('data-pismo');
      (fills[key] = fills[key] || []).push(node);
    });
    var mirror = function (key, value) {
      (fills[key] || []).forEach(function (node) {
        node.textContent = value;
      });
    };
    var goalSent = false;
    letter.addEventListener('input', function () {
      var filled = false;
      Array.prototype.forEach.call(letter.elements, function (el) {
        if (!el.name) return;
        var value = el.value.trim();
        mirror(el.name, value);
        if (value) filled = true;
      });
      if (letter.elements.child) mirror('child-sign', letter.elements.child.value.trim());
      if (filled && !goalSent) {
        goalSent = true;
        goal('pismo_fill');
      }
    });
    letter.addEventListener('submit', function (event) {
      event.preventDefault();
    });
  }
})();
