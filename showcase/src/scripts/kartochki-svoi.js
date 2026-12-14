/* Карточки для чтения из своих слов (2026-12-14): /pechat/kartochki-svoi-slova/.
   Третий генератор «своих слов» - после лабиринта (maze-word.js) и кроссворда
   (kross-svoi.js). Родитель вводит 6-10 слов (имена семьи, клички, игрушки) -
   страница собирает лист А4 с крупными карточками: слово с делением на
   склады по Зайцеву (цвет чередуется - склад видно без дефисов) и эмодзи
   для знакомых слов (словарь - kartochki-emoji.js).
   Без JS на странице остаётся вшитый лист-пример. Печать - общий pechat.js.
   Цель Метрики: kartochki_svoi. */
(function () {
  'use strict';
  var body = document.querySelector('[data-kartochki-body]');
  var form = document.querySelector('[data-kartochki-form]');
  var input = document.querySelector('[data-kartochki-input]');
  var error = document.querySelector('[data-kartochki-error]');
  var splitToggle = document.querySelector('[data-kartochki-split]');
  var emojiToggle = document.querySelector('[data-kartochki-emoji]');
  if (!body || !form || !input) return;
  var YM = 114364041;

  var STORE = 'bukwosha_kartochki_words';
  var MAX_WORDS = 12;
  var MIN_WORDS = 4;

  var emojiMap = (window.KARTOCHKI_EMOJI || {});
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* ── Склады по Зайцеву ─────────────────────────────────────
     Склад = согласные + одна гласная (+Ь/Ъ/Й прилипают к складу).
     Если в слове одна гласная - слово целиком (КОТ, СТОЛ читаются
     одним выдохом, делить нечего). */
  var VOWELS = 'АОУЫЭЯЁЮИЕ';
  var splitZaitsev = function (word) {
    var chars = word.split('');
    var vowelCount = chars.filter(function (c) { return VOWELS.indexOf(c) !== -1; }).length;
    if (vowelCount <= 1) return [word];
    var parts = [];
    var cur = '';
    var closed = false; /* в текущем складе уже есть гласная */
    for (var i = 0; i < chars.length; i++) {
      cur += chars[i];
      if (VOWELS.indexOf(chars[i]) !== -1) closed = true;
      var next = chars[i + 1];
      if (!next) break;
      var sign = (next === 'Ь' || next === 'Ъ' || next === 'Й');
      if (closed && sign) {
        /* Ь/Ъ/Й прилипают к складу: ПАЛЬ-ТО, ПОДЪ-ЕЗД, МОЙ-КА */
        cur += next;
        i += 1;
        parts.push(cur);
        cur = '';
        closed = false;
        continue;
      }
      if (closed && VOWELS.indexOf(next) === -1 && chars[i + 2] === 'Ь') {
        /* согласная + Ь держатся вместе: ПАЛЬ-МА, БОЛЬ-ШОЙ */
        continue;
      }
      if (closed && VOWELS.indexOf(next) === -1) {
        parts.push(cur);
        cur = '';
        closed = false;
      }
    }
    if (cur) {
      var last = parts.length - 1;
      if (last >= 0 && VOWELS.indexOf(cur[0]) === -1 && !/[АОУЫЭЯЁЮИЕ]/.test(cur)) parts[last] += cur;
      else parts.push(cur);
    }
    return parts;
  };

  /* Слово -> HTML: склады чередуют цвет; без деления - один цвет. */
  var wordHtml = function (word, withSplit) {
    if (!withSplit) return esc(word);
    var parts = splitZaitsev(word);
    if (parts.length === 1) return esc(word);
    return parts.map(function (p, i) {
      return '<span class="kart__syl' + (i % 2 ? ' kart__syl--alt' : '') + '">' + esc(p) + '</span>';
    }).join('');
  };

  var gather = function (raw) {
    var seen = {};
    var words = [];
    String(raw || '').split(/[\n,;]+/).forEach(function (w) {
      w = w.toUpperCase().replace(/[^А-ЯЁ]/g, '');
      if (w.length < 2 || w.length > 12 || seen[w]) return;
      seen[w] = true;
      words.push({ raw: w, key: w.replace(/Ё/g, 'Е') }); /* ключ без Ё - для словаря эмодзи */
    });
    return words;
  };

  var render = function (words, withSplit, withEmoji) {
    var cards = words.map(function (w) {
      var emoji = withEmoji ? (emojiMap[w.key] || '') : '';
      return '<div class="kart">' +
        (emoji ? '<span class="kart__emoji" aria-hidden="true">' + emoji + '</span>' : '') +
        '<span class="kart__word">' + wordHtml(w.raw, withSplit) + '</span>' +
      '</div>';
    }).join('\n');
    body.innerHTML =
      '      <p class="sheet__title">Карточки для чтения</p>\n' +
      '      <p class="sheet__sub">Вырежьте по пунктирным линиям - и читайте слово целиком</p>\n' +
      '      <div class="kart__grid">\n' + cards + '\n      </div>';
  };

  var goal = function (name) {
    try { window.ym && window.ym(YM, 'reachGoal', name); } catch (e) { /* счётчик может не загрузиться */ }
  };

  /* Тумблеры перекроивают уже собранный лист сразу, без повторного ввода */
  var lastWords = null;
  var renderLast = function () {
    if (lastWords) render(lastWords, !splitToggle || splitToggle.checked, !emojiToggle || emojiToggle.checked);
  };
  [splitToggle, emojiToggle].forEach(function (t) {
    if (t) t.addEventListener('change', renderLast);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var words = gather(input.value);
    if (words.length < MIN_WORDS) {
      error.textContent = 'Нужны минимум ' + MIN_WORDS + ' слова из 2-12 русских букв. Впишите по одному слову на строку: МАМА, ПАПА, КОТ…';
      error.hidden = false;
      return;
    }
    error.hidden = true;
    lastWords = words;
    try { localStorage.setItem(STORE, input.value); } catch (e2) { /* приватный режим */ }
    render(words, !splitToggle || splitToggle.checked, !emojiToggle || emojiToggle.checked);
    goal('kartochki_svoi');
  });

  /* Примеры-заготовки: одним тапом заполнить форму */
  document.querySelectorAll('[data-kartochki-example]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      input.value = btn.getAttribute('data-kartochki-example');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  /* Сохранённый список - вернуть при загрузке (родитель часто печатает повторно) */
  try {
    var saved = localStorage.getItem(STORE);
    if (saved && gather(saved).length >= MIN_WORDS) input.value = saved;
  } catch (e3) { /* приватный режим */ }
})();
