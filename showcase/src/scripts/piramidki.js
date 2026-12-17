/* «Слоговые пирамидки» (2026-12-16): тренажёр плавного чтения.
   Слово растёт по одной букве сверху вниз: К, КО, КОТ, КОТИК. Ступенька
   на каждый рядок, свой цвет у каждого рядка. Нажатие на рядок: если
   рядок - слог из /audio/slogi/ или полное слово из /audio/words/, звучит
   запись, иначе синтез (согласная без гласной не читается - только
   подсветка). Дочитанное слово - салют. Печать - отдельный генератор
   /pechat/piramidki-slov/ (piramidki-slov.js). */
(function () {
  'use strict';
  var root = document.querySelector('[data-piramidki]');
  if (!root) return;

  var WORDS_BASE = '/audio/words/';
  var SLOGI_BASE = '/audio/slogi/';
  var COLORS = ['ch-1', 'ch-2', 'ch-3', 'ch-4', 'ch-5', 'ch-6', 'ch-7'];
  var VOWELS = 'АОУЫЭЯЁЮИЕ';

  /* Слоги с записями (ключ - рядок заглавными, значение - файл /audio/slogi/) */
  var SLOG_FILE = {
    'КО': 'ko', 'КОТ': 'kot', 'КА': 'ka', 'КЕ': 'ke',
    'ГА': 'ga', 'ГО': 'go', 'ГРУ': 'gru',
    'ЛА': 'la', 'ЛИ': 'li', 'ЛО': 'lo', 'ЛУ': 'lu',
    'МА': 'ma', 'МО': 'mo', 'МИ': 'mii',
    'НА': 'na', 'НИ': 'ni', 'НО': 'no', 'НУ': 'nu',
    'ПА': 'pa', 'РА': 'ra', 'РО': 'ro',
    'СА': 'sa', 'СИ': 'si', 'СО': 'so', 'СЫ': 'syi',
    'ША': 'sha', 'ШИ': 'shi', 'ШУ': 'shu',
    'ТА': 'ta', 'ВА': 'va', 'ЗА': 'za', 'ЗИ': 'zi',
    'МАШ': 'mash', 'ЗВЕЗ': 'zvez', 'РАК': 'rak',
    'КОТИ': 'koti', 'РЫ': 'ry', 'РЫБ': 'ryb', 'ЛИС': 'lis', 'СЛ': 'sl', 'СЛО': 'slo', 'ГР': 'gr', 'ГРИ': 'gri',
    'МАШИ': 'mashi', 'МАШИН': 'mashin', 'ЗВ': 'zv', 'ЗВЕ': 'zve', 'ЗВЕЗД': 'zvezd', 'РАКЕ': 'rake', 'РАКЕТ': 'raket',
  };
  /* Одиночная согласная - звук из /audio/zvuki/ (там же записи звуков Р, Л, М, С...) */
  var ZVUKI_BASE = '/audio/zvuki/';
  var ZVUKI_FILE = { 'Г': 'g', 'К': 'ka', 'Л': 'l', 'М': 'm', 'Р': 'r', 'С': 's', 'Ш': 'sh', 'Х': 'kh', 'З': 'ze', 'П': 'pe' };
  /* Слова-пирамидки: w - слово, f - запись целого слова (если есть) */
  var WORDS = [
    { w: 'КОТИК', f: 'kotik' },
    { w: 'РЫБА', f: 'ryba' },
    { w: 'ЛИСА', f: 'lisa' },
    { w: 'СЛОН', f: 'slon' },
    { w: 'ГРИБ', f: 'grib' },
    { w: 'МАШИНА', f: 'mashina' },
    { w: 'ЗВЕЗДА', f: 'zvezda' },
    { w: 'РАКЕТА', f: 'raketa' },
  ];

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    chips: q('[data-piramidki-chips]'),
    pyramid: q('[data-piramidki-pyramid]'),
    hint: q('[data-piramidki-hint]'),
    counter: q('[data-piramidki-counter]'),
    live: q('[data-piramidki-live]'),
  };
  var current = null;
  var readWords = {};
  var dots = null;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── Озвучка ── */
  var audioCache = {};
  var currentAudio = null;
  var token = 0;
  var getAudio = function (src) {
    if (!audioCache[src]) {
      var a = new Audio(src);
      a.preload = 'auto';
      audioCache[src] = a;
    }
    return audioCache[src];
  };
  var speak = function (text) {
    if (!window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.8;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ок */ }
  };
  var stopAudio = function () {
    token += 1;
    if (currentAudio) { try { currentAudio.pause(); } catch (e) { /* ок */ } }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  };
  var playRow = function (row, full) {
    stopAudio();
    var my = token;
    var src = null;
    if (full) src = full.f ? WORDS_BASE + full.f + '.mp3' : null;
    else if (row.length === 1 && ZVUKI_FILE[row]) src = ZVUKI_BASE + ZVUKI_FILE[row] + '.mp3';
    else if (SLOG_FILE[row]) src = SLOGI_BASE + SLOG_FILE[row] + '.mp3';
    var fall = function () { if (my === token) speak(row.toLowerCase()); };
    if (!src) { if (hasVowel(row)) fall(); return; }
    var a = getAudio(src);
    currentAudio = a;
    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) p.catch(fall);
      a.onerror = fall;
    } catch (e) { fall(); }
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

  var hasVowel = function (row) {
    for (var i = 0; i < row.length; i++) {
      if (VOWELS.indexOf(row[i]) !== -1) return true;
    }
    return false;
  };
  var fullWord = function (w) { return w.w; };

  /* Слоги в последнем рядке: по слогам, цвета чередуются (как в карточках) */
  var splitWord = function (word) {
    var chars = word.split('');
    var parts = [];
    var cur = '';
    var closed = false;
    for (var i = 0; i < chars.length; i++) {
      cur += chars[i];
      if (VOWELS.indexOf(chars[i]) !== -1) closed = true;
      var next = chars[i + 1];
      if (!next) break;
      if (closed && VOWELS.indexOf(next) === -1) {
        if (chars[i + 2] === 'Ь') continue;
        parts.push(cur); cur = ''; closed = false;
      }
    }
    if (cur) parts.push(cur);
    return parts;
  };

  var renderDots = function (count) {
    if (!dots) {
      dots = document.createElement('div');
      dots.className = 'chtenie-dots';
      els.counter.parentNode.insertBefore(dots, els.counter);
    }
    dots.innerHTML = '';
    WORDS.forEach(function (w, i) {
      var d = document.createElement('span');
      d.className = 'chtenie-dot' + (i < count ? ' is-on ' + COLORS[i % COLORS.length] : '');
      dots.appendChild(d);
    });
  };

  var renderChips = function () {
    els.chips.innerHTML = '';
    WORDS.forEach(function (w, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'piramidki__chip ' + COLORS[i % COLORS.length] + (w === current ? ' is-active' : '');
      b.textContent = w.w.toLowerCase();
      b.setAttribute('aria-label', 'Пирамидка слова ' + w.w.toLowerCase());
      b.setAttribute('aria-pressed', w === current ? 'true' : 'false');
      b.addEventListener('click', function () { selectWord(i); });
      els.chips.appendChild(b);
    });
  };

  var renderPyramid = function () {
    els.pyramid.innerHTML = '';
    if (!current) return;
    var w = current.w;
    var rows = [];
    for (var i = 1; i <= w.length; i++) rows.push(w.slice(0, i));
    rows.forEach(function (row, i) {
      var li = document.createElement('li');
      var last = i === rows.length - 1;
      li.className = 'piramidki__row' + (last ? ' piramidki__row--full' : '');
      li.style.setProperty('--i', String(i));
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'piramidki__row-btn ' + COLORS[i % COLORS.length];
      b.setAttribute('aria-label', 'Рядок ' + row.toLowerCase());
      if (last) {
        b.innerHTML = splitWord(w).map(function (p, k) {
          return '<span class="pir__syl' + (k % 2 ? ' pir__syl--alt' : '') + '">' + p + '</span>';
        }).join('');
      } else {
        b.textContent = row;
      }
      b.addEventListener('click', function () { onRow(b, i, rows); });
      li.appendChild(b);
      els.pyramid.appendChild(li);
    });
    els.hint.textContent = 'Читай рядки сверху вниз и нажимай на каждый: услышишь его. Последний рядок - всё слово «' + w.toLowerCase() + '».';
  };

  var sparkle = function (btn) {
    if (reduceMotion) return;
    var symbols = ['✨', '⭐', '🌟', '💫'];
    for (var i = 0; i < 8; i++) {
      var s = document.createElement('span');
      s.className = 'chtenie-spark';
      s.textContent = symbols[i % symbols.length];
      s.style.left = (10 + Math.random() * 80) + '%';
      s.style.top = (-10 + Math.random() * 40) + '%';
      s.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px');
      s.style.setProperty('--dy', (-30 - Math.random() * 70) + 'px');
      s.style.setProperty('--rot', (Math.random() * 200 - 100) + 'deg');
      btn.parentNode.appendChild(s);
      window.setTimeout(function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; }(s), 1400);
    }
  };

  var onRow = function (btn, i, rows) {
    if (!current) return;
    var row = rows[i];
    var last = i === rows.length - 1;
    var all = els.pyramid.querySelectorAll('.piramidki__row-btn');
    Array.prototype.forEach.call(all, function (r, j) {
      r.classList.toggle('is-read', j < i || (last && j === i));
      r.classList.toggle('is-current', j === i);
    });
    announce('Рядок ' + row.toLowerCase());
    playRow(row, last ? current : null);
    if (last && !readWords[current.w]) {
      readWords[current.w] = true;
      goal('piramidka_read');
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.step('read'); } catch (e) { /* ок */ }
      }
      var n = Object.keys(readWords).length;
      els.counter.textContent = 'Дочитано слов: ' + n + ' из ' + WORDS.length;
      renderDots(n);
      sparkle(btn);
      if (n >= WORDS.length) announce('Все пирамидки дочитаны! Молодец!');
    }
  };

  var announce = function (text) { els.live.textContent = text; };

  var selectWord = function (i) {
    stopAudio();
    current = WORDS[i];
    renderChips();
    renderPyramid();
    goal('piramidka_start');
    announce('Пирамидка слова ' + fullWord(current).toLowerCase());
  };

  renderChips();
  renderDots(0);
  selectWord(0);

  window.addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAudio();
  });
})();
