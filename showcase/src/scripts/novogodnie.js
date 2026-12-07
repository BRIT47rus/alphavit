/* Новогодние страницы витрины: адвент (/novogodniy-advent/) и письмо Деду Морозу
   (/pismo-dedu-morozu/). Отметки адвента хранятся в localStorage этого устройства;
   письмо собирается в браузере и никуда не отправляется. */
(function () {
  'use strict';

  var ADVENT_KEY = 'bukvosha_advent_2026';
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
      });
    });
    paint();
  }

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
    letter.addEventListener('input', function () {
      var child = letter.elements.child.value.trim();
      var age = letter.elements.age.value.trim();
      var wish = letter.elements.wish.value.trim();
      mirror('child', child);
      mirror('child-sign', child);
      mirror('age', age);
      mirror('wish', wish);
    });
    letter.addEventListener('submit', function (event) {
      event.preventDefault();
    });
  }
})();
