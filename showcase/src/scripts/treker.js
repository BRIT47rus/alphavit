/* Трекер букв (2026-12-08): 33 чекбокса, прогресс в localStorage браузера.
   «Следующая буква» - первая неотмеченная: рядом сразу ссылка на пропись.
   Без JS страница остаётся списком букв с чекбоксами (стандартные input). */
(function () {
  'use strict';
  var grid = document.querySelector('[data-treker-grid]');
  if (!grid) return;

  var KEY = 'bukwosha_treker';
  var boxes = grid.querySelectorAll('input[type="checkbox"]');
  var countEl = document.querySelector('[data-treker-count]');
  var nextWrap = document.querySelector('[data-treker-next]');
  var nextLetterEl = document.querySelector('[data-treker-next-letter]');
  var nextLink = document.querySelector('[data-treker-next-link]');
  var allDoneEl = document.querySelector('[data-treker-done]');
  var resetBtn = document.querySelector('[data-treker-reset]');

  var load = function () {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
    catch (e) { return []; }
  };
  var save = function (list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* приватный режим */ }
  };

  var render = function () {
    var known = load();
    var knownCount = 0;
    var firstUnknown = null;
    Array.prototype.forEach.call(boxes, function (box) {
      var letter = box.getAttribute('data-letter');
      var isKnown = known.indexOf(letter) !== -1;
      box.checked = isKnown;
      box.setAttribute('aria-label', 'Буква ' + letter + (isKnown ? ' - выучена' : ''));
      /* Дублируем :has из CSS классом: старые браузеры без :has тоже видят отметку */
      var cell = box.closest('.treker__cell');
      if (cell) cell.classList.toggle('treker__cell--on', isKnown);
      if (isKnown) knownCount += 1;
      else if (!firstUnknown) firstUnknown = box;
    });
    countEl.textContent = 'Выучено ' + knownCount + ' из ' + boxes.length;
    if (firstUnknown) {
      nextWrap.hidden = false;
      allDoneEl.hidden = true;
      var letter = firstUnknown.getAttribute('data-letter');
      nextLetterEl.textContent = letter;
      nextLink.href = '/pechat/propisi/bukva-' + firstUnknown.getAttribute('data-slug') + '/';
      nextLink.textContent = 'Пропись с буквой ' + letter;
    } else {
      nextWrap.hidden = true;
      allDoneEl.hidden = false;
    }
    return knownCount;
  };

  Array.prototype.forEach.call(boxes, function (box) {
    box.addEventListener('change', function () {
      var letter = box.getAttribute('data-letter');
      var known = load();
      var pos = known.indexOf(letter);
      if (box.checked && pos === -1) known.push(letter);
      if (!box.checked && pos !== -1) known.splice(pos, 1);
      save(known);
      var n = render();
      if (n === boxes.length && typeof window.ym === 'function') {
        window.ym(114364041, 'reachGoal', 'treker_all_letters');
      }
    });
  });

  resetBtn.addEventListener('click', function () {
    if (window.confirm('Сбросить все отметки букв?')) {
      save([]);
      render();
    }
  });

  render();
})();
