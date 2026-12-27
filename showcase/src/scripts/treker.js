/* Трекер букв (2026-12-08): 33 чекбокса, прогресс в localStorage браузера.
   «Следующая буква» - первая неотмеченная: рядом сразу ссылка на пропись.
   Без JS страница остаётся списком букв с чекбоксами (стандартные input). */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}
  var grid = document.querySelector('[data-treker-grid]');
  if (!grid) return;

  var KEY = 'bukwosha_treker'+familySuffix;
  /* Формат 2026-12-09: { "А": "2026-12-05", ... } - буква = дата отметки.
     Даты нужны отчёту для родителей (/otchet/). Старый формат - массив ["А", ...]:
     читается без дат (в отчёте попадают в «всего», но не в неделю), при первой
     же отметке сохраняется уже новым форматом. */
  var boxes = grid.querySelectorAll('input[type="checkbox"]');
  var countEl = document.querySelector('[data-treker-count]');
  var nextWrap = document.querySelector('[data-treker-next]');
  var nextLetterEl = document.querySelector('[data-treker-next-letter]');
  var nextLink = document.querySelector('[data-treker-next-link]');
  var allDoneEl = document.querySelector('[data-treker-done]');
  var resetBtn = document.querySelector('[data-treker-reset]');

  var localDate = function () {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  };

  /* Нормализация: всегда { буква: дата | null }. */
  var load = function () {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); }
    catch (e) { raw = null; }
    var out = {};
    if (Array.isArray(raw)) {
      raw.forEach(function (letter) { out[letter] = null; });
    } else if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach(function (letter) {
        out[letter] = typeof raw[letter] === 'string' ? raw[letter] : null;
      });
    }
    return out;
  };
  var save = function (marks) {
    try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch (e) { /* приватный режим */ }
  };

  var render = function () {
    var known = load();
    var knownCount = 0;
    var firstUnknown = null;
    Array.prototype.forEach.call(boxes, function (box) {
      var letter = box.getAttribute('data-letter');
      var isKnown = known[letter] !== undefined;
      box.checked = isKnown;
       box.setAttribute('aria-label', 'Буква ' + letter + (isKnown ? ' - отмечена в трекере' : ''));
      /* Дублируем :has из CSS классом: старые браузеры без :has тоже видят отметку */
      var cell = box.closest('.treker__cell');
      if (cell) cell.classList.toggle('treker__cell--on', isKnown);
      if (isKnown) knownCount += 1;
      else if (!firstUnknown) firstUnknown = box;
    });
     countEl.textContent = 'Отмечено ' + knownCount + ' из ' + boxes.length + ' букв';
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
      if (box.checked && known[letter] === undefined) known[letter] = localDate();
      if (!box.checked && known[letter] !== undefined) delete known[letter];
      if(box.checked)document.dispatchEvent(new CustomEvent('pet:earn',{detail:{kind:'letter',letter:letter}}));
      save(known);
      var n = render();
      if (n === boxes.length && typeof window.ym === 'function') {
        window.ym(114364041, 'reachGoal', 'treker_all_letters');
      }
    });
  });

  resetBtn.addEventListener('click', function () {
    if (window.confirm('Сбросить все отметки букв?')) {
      save({});
      render();
    }
  });

  render();
})();
