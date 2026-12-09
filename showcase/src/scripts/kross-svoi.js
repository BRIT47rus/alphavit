/* Кроссворд из своих слов (2026-12-09, волна генераторов): /pechat/krossvord-svoi-slova/.
   Схема «лесенки» - как у кроссвордов scripts/golovolomki-pages.mjs:
   первое слово (ось) вертикально, остальные - горизонтально, каждое
   НАЧИНАЕТСЯ с буквы оси на своей строке (общая клетка = пересечение).
   Алгоритм подбора и проверка - порт validateCross (конфликтов нет по
   построению: горизонтальные слова не пересекаются между собой, одна
   строка - одно слово).
   Без JS на странице остаётся вшитый лист «КОТ - КОМА, ОСЫ, ТОРТ».
   Печать - общий /js/pechat.js (data-print), цель Метрики: kross_svoi. */
(function () {
  'use strict';
  var body = document.querySelector('[data-kross-svoi-body]');
  var form = document.querySelector('[data-kross-svoi-form]');
  var input = document.querySelector('[data-kross-svoi-input]');
  var error = document.querySelector('[data-kross-svoi-error]');
  if (!body || !form || !input) return;
  var YM = 114364041;

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  var AXIS_X = 0; /* ось у левого края поля: пустых колонок слева нет */
  var MAX_WORD = 6; /* ширина поля: до 6 клеток (ось + слова-строки) */
  var SHEET_MM = 150; /* наибольшая сторона сетки на листе А4 */

  /* Собрать лесенку. Возвращает { width, height, axis, rows, words } или { error }. */
  var buildCross = function (words) {
    var clean = [];
    var seen = {};
    for (var i = 0; i < words.length; i++) {
      var w = (words[i] || '').toUpperCase().replace(/[^А-ЯЁ]/g, '');
      if (w.length < 2 || w.length > MAX_WORD || seen[w]) continue;
      seen[w] = true;
      clean.push(w);
    }
    if (clean.length < 3) {
      return { error: 'Нужно минимум 3 слова из 2-6 букв. Первое слово - вертикальная ось.' };
    }
    /* ось = первое слово (как написано на форме); остальные - слова-строки */
    var axis = clean[0];
    var pool = clean.slice(1);
    var maxLen = 3;
    for (i = 0; i < pool.length; i++) maxLen = Math.max(maxLen, pool[i].length);
    var width = AXIS_X + maxLen;
    /* строки оси: буква → горизонтальное слово, начинающееся с неё */
    var rows = [];
    for (i = 0; i < axis.length; i++) {
      var ch = axis[i];
      var match = -1;
      for (var j = 0; j < pool.length; j++) {
        if (pool[j][0] === ch) { match = j; break; }
      }
      rows.push(match === -1 ? null : { letter: ch, word: pool[match] });
      if (match !== -1) pool.splice(match, 1);
    }
    var usedRows = rows.filter(function (r) { return r; });
    if (usedRows.length < 2) {
      return { error: 'Горизонтальные слова должны начинаться с букв оси «' + axis + '». Подберите минимум 2 таких слова.' };
    }
    return { width: width, height: axis.length, axis: axis, rows: rows, words: clean };
  };

  /* Проверка - порт validateCross (перестраховка выхода за поле). */
  var validateCross = function (k) {
    var grid = {};
    var key = function (r, c) { return r + ':' + c; };
    var r, c, i, row;
    /* клетки оси */
    for (r = 0; r < k.height; r++) {
      grid[key(r, AXIS_X)] = k.axis[r];
    }
    /* клетки горизонталей (первая буква - общая с осью) */
    for (i = 0; i < k.rows.length; i++) {
      row = k.rows[i];
      if (!row) continue;
      for (c = 0; c < row.word.length; c++) {
        var col = AXIS_X + c;
        if (i < 0 || col < 0 || i >= k.height || col >= k.width) {
          return { error: 'Слово «' + row.word + '» не влезает в поле листа.' };
        }
        var ch = row.word[c];
        if (grid[key(i, col)] && grid[key(i, col)] !== ch) {
          return { error: 'Конфликт клеток в «' + row.word + '».' };
        }
        grid[key(i, col)] = ch;
      }
    }
    return { grid: grid };
  };

  /* Номера: по порядку чтения (только строки с горизонтальными словами). */
  var crossNumbers = function (k) {
    var n = 0;
    var num = [];
    for (var i = 0; i < k.rows.length; i++) {
      if (k.rows[i]) { n += 1; num[i] = n; }
    }
    return num;
  };

  var crossSvg = function (k, grid) {
    var num = crossNumbers(k);
    var cell = 10;
    var cellMm = Math.min(13, Math.floor(SHEET_MM / Math.max(k.width, k.height)));
    var w = k.width * cell;
    var h = k.height * cell;
    var parts = [];
    for (var r = 0; r < k.height; r++) {
      for (var c = 0; c < k.width; c++) {
        if (grid[r + ':' + c]) {
          var cls = c === AXIS_X ? ' class="kross__axis"' : '';
          parts.push('<rect x="' + c * cell + '" y="' + r * cell + '" width="' + cell + '" height="' + cell + '" fill="#fff" stroke="#2b2b2b" stroke-width="0.4"' + cls + '/>');
        }
      }
    }
    for (var i = 0; i < k.rows.length; i++) {
      if (!k.rows[i]) continue;
      parts.push('<text x="' + (AXIS_X * cell + 1.2) + '" y="' + (i * cell + 3.4) + '" class="kross__num" font-size="3.2">' + num[i] + '</text>');
    }
    return '<svg class="kross" viewBox="0 0 ' + w + ' ' + h + '" style="height:' + k.height * cellMm + 'mm;width:' + k.width * cellMm + 'mm" role="img" aria-label="Кроссворд из своих слов">' + parts.join('\n') + '</svg>';
  };

  var crossClues = function (k) {
    var num = crossNumbers(k);
    var out = [];
    for (var i = 0; i < k.rows.length; i++) {
      if (!k.rows[i]) continue;
      out.push({ n: num[i], word: k.rows[i].word, len: k.rows[i].word.length });
    }
    return out;
  };

  var showError = function (msg) {
    if (error) {
      error.textContent = msg || '';
      error.hidden = !msg;
    }
  };

  var build = function () {
    var words = (input.value || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var k = buildCross(words);
    if (k.error) {
      showError(k.error);
      return;
    }
    var v = validateCross(k);
    if (v.error) {
      showError(v.error);
      return;
    }
    showError('');
    var clues = crossClues(k);
    var clueLines = clues.map(function (c) {
      return '<p class="kross__clue"><b>' + c.n + '.</b> Слово из ' + c.len + ' букв - начинается с буквы <b>' + esc(c.word[0]) + '</b></p>';
    }).join('\n');
    var key = clues.map(function (c) { return c.n + ' ' + c.word; }).join(', ');
    body.innerHTML =
      '<p class="sheet__title">Кроссворд: впиши слова - соберётся «' + esc(k.axis) + '»</p>' +
      '<p class="sheet__sub">Слова-строки вписывают горизонтально, слово ' + esc(k.axis) + ' читается по вертикали</p>' +
      '<div class="kross__wrap">' + crossSvg(k, v.grid) + '</div>' +
      '<div class="kross__clues">' + clueLines + '</div>' +
      '<p class="kross__key">Ответы: ' + esc(key) + '</p>';
    if (typeof window.ym === 'function') window.ym(YM, 'reachGoal', 'kross_svoi');
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    build();
  });
})();
