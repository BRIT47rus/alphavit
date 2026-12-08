/* Генератор узоров (/pechat/diktanty/diktant-uzory/): графический диктант
   собирается в браузере - тип узора (волна, лесенка, заборчик, стрелы) и
   случайные параметры шагов, кнопка «Распечатать» из /js/pechat.js печатает
   section[data-sheet-holder].

   Без JS страница остаётся рабочей: при сборке в лист вшит вариант «Волна».

   Цель Метрики diktant_gen - нажали «Собрать узор» (создать в интерфейсе). */
(function () {
  'use strict';
  var YM_ID = 114364041;

  var root = document.querySelector('[data-diktant]');
  if (!root) return;
  var form = document.querySelector('[data-diktant-form]');
  var body = root.querySelector('[data-diktant-body]');
  if (!form || !body) return;

  function ri(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  /* Раппорты: [dx, dy] - dx вправо, dy вниз (вверх - отрицательный). */
  var PATTERNS = {
    volna: function () {
      return [[ri(1, 3), -1], [ri(1, 3), 1]];
    },
    lesenka: function () {
      var a = ri(1, 2); var b = ri(1, 2);
      var rap = [];
      for (var i = 0; i < a; i++) rap.push([1, -b]);
      for (var j = 0; j < a; j++) rap.push([1, b]);
      return rap;
    },
    zaborchik: function () {
      return [[1, -1], [1, 1]];
    },
    strely: function () {
      return [[ri(1, 2), -1], [ri(1, 2), 1]];
    },
  };

  var NAMES = { volna: 'волна', lesenka: 'лесенка', zaborchik: 'заборчик', strely: 'стрелы' };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function build(kind) {
    var rapport = PATTERNS[kind]();
    var rapW = rapport.reduce(function (s, e) { return s + e[0]; }, 0);
    var upMax = Math.max.apply(null, rapport.map(function (e) { return -e[1]; }));
    var downMax = Math.max.apply(null, rapport.map(function (e) { return e[1]; }));
    var cell = 7;
    var maxW = 14; /* ширина сетки в клетках - как у серверного варианта */
    var repeats = Math.max(2, Math.min(5, Math.floor(maxW / rapW)));
    /* штрихи */
    var pts = [[0, 0]];
    var x = 0; var y = 0;
    for (var r = 0; r < repeats; r++) {
      rapport.forEach(function (e) {
        x += e[0]; y += e[1];
        pts.push([x, y]);
      });
    }
    var w = x;
    var gridW = w + 2;
    var gridH = upMax + downMax + 2;
    /* SVG: сетка + старт-точка */
    var lines = [];
    for (var i = 0; i <= gridH; i++) {
      lines.push('<line x1="0" y1="' + (i * cell) + '" x2="' + (gridW * cell) + '" y2="' + (i * cell) + '" stroke="#c9d4de" stroke-width="' + (cell * 0.02) + '"/>');
    }
    for (var jj = 0; jj <= gridW; jj++) {
      lines.push('<line x1="' + (jj * cell) + '" y1="0" x2="' + (jj * cell) + '" y2="' + (gridH * cell) + '" stroke="#c9d4de" stroke-width="' + (cell * 0.02) + '"/>');
    }
    var svg = '<svg viewBox="0 0 ' + (gridW * cell) + ' ' + (gridH * cell) + '" style="height:' + (gridH * cell) + 'mm;width:' + (gridW * cell) + 'mm" role="img" aria-label="Сетка для диктанта">' +
      '<rect x="0" y="0" width="' + (gridW * cell) + '" height="' + (gridH * cell) + '" fill="#fff"/>' +
      lines.join('') +
      '<circle cx="' + cell + '" cy="' + ((upMax + 1) * cell) + '" r="' + (cell * 0.16) + '" fill="#b8443a"/>' +
      '</svg>';
    /* проверка - маленький готовый узор */
    var pcell = 3.2;
    var cpts = pts.map(function (p) { return ((p[0] + 0.5) * pcell) + ',' + ((p[1] + upMax + 0.5) * pcell); }).join(' ');
    var check = '<svg viewBox="0 0 ' + ((w + 1) * pcell) + ' ' + ((upMax + downMax + 1) * pcell) + '" style="height:' + ((upMax + downMax + 1) * pcell) + 'mm;width:' + ((w + 1) * pcell) + 'mm" role="img" aria-label="Проверка">' +
      '<polyline points="' + cpts + '" fill="none" stroke="#2b2b2b" stroke-width="' + (pcell * 0.06) + '" stroke-linejoin="round"/></svg>';
    /* команды */
    var cmds = [];
    var n = 1;
    for (var rr = 0; rr < repeats; rr++) {
      rapport.forEach(function (e) {
        if (e[1] !== 0) cmds.push('<span class="dik__cmd"><b>' + n + '.</b> ' + (Math.abs(e[1]) === 1 ? '' : Math.abs(e[1]) + ' ') + (e[1] < 0 ? 'вверх' : 'вниз') + '</span>');
        cmds.push('<span class="dik__cmd"><b>' + n + '.</b> ' + (e[0] === 1 ? '' : e[0] + ' ') + 'вправо</span>');
        n++;
      });
    }
    var label = NAMES[kind] || 'узор';
    body.innerHTML =
      '<p class="sheet__title">Узор по клеточкам: ' + esc(label) + '</p>' +
      '<p class="sheet__sub">Старт - красная точка. Раппорт повторяется ' + repeats + ' раза - получится ряд узора</p>' +
      '<div class="dik__row">' +
      '<div class="dik__grid">' + svg + '</div>' +
      '<div class="dik__cmds"><p class="dik__cmdstitle">Команды:</p>' +
      '<div class="dik__cmdslist">' + cmds.join('') + '</div></div>' +
      '</div>' +
      '<p class="dik__check">Проверка (не подглядывать!):</p>' +
      check;
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'diktant_gen');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    build(form.elements.kind.value);
  });
})();
