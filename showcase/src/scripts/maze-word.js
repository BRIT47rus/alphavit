/* Лабиринт из своего слова (2026-12-09, волна генераторов): /pechat/labirint-svoe-slovo/.
   Алгоритм - порт mazeSvg из scripts/pechat-pages.mjs (recursive backtracker +
   «расплетение» 12 % стен + BFS-путь, буквы слова вдоль верного пути).
   Отличие от сборки: СИД СЛУЧАЙНЫЙ на каждое нажатие - «Собрать лабиринт»
   каждый раз даёт новый лабиринт (как в primery.js/diktant.js: вариант
   нельзя выучить наизусть). Без JS на странице остаётся вшитый лист «КОТ».
   Печать - общий /js/pechat.js (data-print), цель Метрики: maze_word. */
(function () {
  'use strict';
  var body = document.querySelector('[data-maze-word-body]');
  var form = document.querySelector('[data-maze-word-form]');
  var input = document.querySelector('[data-maze-word-input]');
  var error = document.querySelector('[data-maze-word-error]');
  if (!body || !form || !input) return;
  var YM = 114364041;

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var hashCode = function (s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  };
  var mulberry32 = function (seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* recursive backtracker + расплетение + BFS (порт buildMaze) */
  var buildMaze = function (w, h, rnd) {
    var vw = [], hw = [], vis = [];
    for (var y = 0; y < h; y++) {
      vw.push(new Array(w - 1).fill(true));
      vis.push(new Array(w).fill(false));
    }
    for (y = 0; y < h - 1; y++) hw.push(new Array(w).fill(true));
    var stack = [[0, 0]];
    vis[0][0] = true;
    while (stack.length) {
      var top = stack[stack.length - 1];
      var x = top[0], yy = top[1];
      var nb = [];
      if (x > 0 && !vis[yy][x - 1]) nb.push([x - 1, yy, 'vw', yy, x - 1]);
      if (x < w - 1 && !vis[yy][x + 1]) nb.push([x + 1, yy, 'vw', yy, x]);
      if (yy > 0 && !vis[yy - 1][x]) nb.push([x, yy - 1, 'hw', yy - 1, x]);
      if (yy < h - 1 && !vis[yy + 1][x]) nb.push([x, yy + 1, 'hw', yy, x]);
      if (!nb.length) {
        stack.pop();
        continue;
      }
      var pick = nb[Math.floor(rnd() * nb.length)];
      if (pick[2] === 'vw') vw[pick[3]][pick[4]] = false;
      else hw[pick[3]][pick[4]] = false;
      vis[pick[1]][pick[0]] = true;
      stack.push([pick[0], pick[1]]);
    }
    for (y = 0; y < h; y++) for (x = 0; x < w - 1; x++) if (vw[y][x] && rnd() < 0.12) vw[y][x] = false;
    for (y = 0; y < h - 1; y++) for (x = 0; x < w; x++) if (hw[y][x] && rnd() < 0.12) hw[y][x] = false;
    /* BFS (0,0) → (w-1,h-1) */
    var prev = {};
    var queue = [[0, 0]];
    var seen = { '0,0': true };
    var found = false;
    while (queue.length && !found) {
      var cell = queue.shift();
      x = cell[0]; yy = cell[1];
      if (x === w - 1 && yy === h - 1) { found = true; break; }
      var steps = [];
      if (x > 0 && !vw[yy][x - 1]) steps.push([x - 1, yy]);
      if (x < w - 1 && !vw[yy][x]) steps.push([x + 1, yy]);
      if (yy > 0 && !hw[yy - 1][x]) steps.push([x, yy - 1]);
      if (yy < h - 1 && !hw[yy][x]) steps.push([x, yy + 1]);
      for (var s = 0; s < steps.length; s++) {
        var key = steps[s][0] + ',' + steps[s][1];
        if (seen[key]) continue;
        seen[key] = true;
        prev[key] = x + ',' + yy;
        queue.push(steps[s]);
      }
    }
    var path = [];
    var cur = (w - 1) + ',' + (h - 1);
    while (cur) {
      var p = cur.split(',');
      path.push([+p[0], +p[1]]);
      cur = prev[cur];
    }
    path.reverse();
    return { vw: vw, hw: hw, path: path };
  };

  var mazeSvg = function (word, seedStr) {
    var n = word.length;
    var w = n <= 3 ? 8 : n <= 5 ? 10 : 12;
    var rnd = mulberry32(hashCode(seedStr));
    var m = buildMaze(w, w, rnd);
    var lines = [];
    var y, x, i;
    for (y = 0; y < w; y++) for (x = 0; x < w - 1; x++) if (m.vw[y][x]) lines.push('M' + (x + 1) + ' ' + y + 'v1');
    for (y = 0; y < w - 1; y++) for (x = 0; x < w; x++) if (m.hw[y][x]) lines.push('M' + x + ' ' + (y + 1) + 'h1');
    /* Буквы - в случайных точках верного пути (без старта и финиша), по порядку пути:
       расположение меняется от лабиринта к лабиринту, а не идёт равным шагом. */
    var inner = [];
    for (i = 1; i < m.path.length - 1; i++) inner.push(i);
    for (i = inner.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = inner[i]; inner[i] = inner[j]; inner[j] = t;
    }
    var cells = inner.slice(0, n).sort(function (p, q) { return p - q; }).map(function (idx) { return m.path[idx]; });
    var letters = '';
    for (i = 0; i < cells.length; i++) {
      letters += '<text x="' + (cells[i][0] + 0.5) + '" y="' + (cells[i][1] + 0.68) + '" class="maze__letter">' + esc(word[i]) + '</text>';
    }
    return '<svg class="sheet__maze-img" viewBox="0 0 ' + w + ' ' + w + '" role="img" aria-label="Лабиринт: собери слово ' + esc(word) + '">' +
      '<path class="maze__walls" d="M0 0h' + w + ' M0 ' + w + 'h' + w + ' M0 0v' + w + ' M' + w + ' 0v' + w + ' ' + lines.join(' ') + '"/>' +
      '<text x="0.5" y="0.72" class="maze__mark maze__mark--start">🐱</text>' +
      '<text x="' + (w - 0.5) + '" y="' + (w - 0.32) + '" class="maze__mark maze__mark--finish">⭐</text>' +
      letters +
      '</svg>';
  };

  var showError = function (msg) {
    if (error) {
      error.textContent = msg;
      error.hidden = !msg;
    }
  };

  var build = function () {
    var raw = (input.value || '').toUpperCase().replace(/Ё/g, 'Ё').replace(/\s+/g, '');
    if (!/^[А-ЯЁ]{2,9}$/.test(raw)) {
      showError('Введите слово из 2-9 русских букв (например, КОТ или БАБУШКА).');
      return;
    }
    showError('');
    if (again) again.hidden = false;
    body.innerHTML =
      '<p class="sheet__title">Лабиринт: собери слово ' + esc(raw) + '</p>' +
      '<p class="sheet__sub">Котёнок идёт от старта к звёздочке и собирает буквы по порядку</p>' +
      '<div class="lab__wrap">' + mazeSvg(raw, String(Math.random())) + '</div>' +
      '<p class="lab__note">Слово пишется по пути - вторая попытка станет новым лабиринтом</p>';
    if (typeof window.ym === 'function') window.ym(YM, 'reachGoal', 'maze_word');
  };

  var again = document.querySelector('[data-maze-word-again]');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    build();
  });
  if (again) {
    again.addEventListener('click', function () {
      build();
    });
  }
})();
