/* «Зашумлённые буквы» (2026-12-16): тренажёр узнавания буквы и слова целиком
   (профилактика дислексии). Буква или слово спрятаны под покрытием четырёх
   видов: цветные кляксы, веточки, цветная шторка сверху или снизу, мозаика.
   Покрытие и его расположение задаются сидом задания - при повторном показе
   всё на месте. После двух ошибок подсказка подсвечивает верный вариант.
   Звук: буква из /audio/bukvi/ и /audio/zvuki/ (есть не для всех букв -
   тогда синтез), слово из /audio/words/. Без зависимостей; без JS - описание. */
(function () {
  'use strict';
  var root = document.querySelector('[data-shum]');
  if (!root) return;

  /* Буквы, для которых на сайте есть запись. b - название буквы (bukvi),
     zvuki - звук буквы (согласные). */
  var LETTERS = [
    { l: 'Б', src: '/audio/bukvi/b.mp3' },
    { l: 'Д', src: '/audio/bukvi/d.mp3' },
    { l: 'Е', src: '/audio/bukvi/e.mp3' },
    { l: 'И', src: '/audio/bukvi/i.mp3' },
    { l: 'П', src: '/audio/bukvi/pe.mp3' },
    { l: 'Т', src: '/audio/bukvi/t.mp3' },
    { l: 'В', src: '/audio/bukvi/v.mp3' },
    { l: 'З', src: '/audio/bukvi/ze.mp3' },
    { l: 'Л', src: '/audio/zvuki/l.mp3' },
    { l: 'М', src: '/audio/zvuki/m.mp3' },
    { l: 'Р', src: '/audio/zvuki/r.mp3' },
    { l: 'С', src: '/audio/zvuki/s.mp3' },
    { l: 'Ш', src: '/audio/zvuki/sh.mp3' },
    { l: 'Х', src: '/audio/zvuki/kh.mp3' },
    { l: 'Г', src: '/audio/zvuki/g.mp3' },
    { l: 'К', src: '/audio/zvuki/ka.mp3' },
    { l: 'Н', src: '/audio/zvuki/n.mp3' },
    { l: 'Ф', src: '/audio/zvuki/f.mp3' },
    { l: 'Ч', src: '/audio/zvuki/ch.mp3' },
    { l: 'Ц', src: '/audio/zvuki/ts.mp3' },
    { l: 'У', src: '/audio/zvuki/u.mp3' },
    { l: 'О', src: '/audio/zvuki/o.mp3' },
    { l: 'А', src: '/audio/zvuki/a.mp3' },
    { l: 'Я', src: '/audio/zvuki/ya.mp3' },
    { l: 'Ю', src: '/audio/zvuki/yu.mp3' },
    { l: 'Ё', src: '/audio/zvuki/yo.mp3' },
  ];
  /* Слова с записями (/audio/words/). Буквы слова выводятся по одной. */
  var WORDS = [
    { d: 'КОТ', f: 'kot' },
    { d: 'ДОМ', f: 'dom' },
    { d: 'МЯЧ', f: 'myach' },
    { d: 'СЫР', f: 'syr' },
    { d: 'ШАР', f: 'shar' },
    { d: 'ГРИБ', f: 'grib' },
    { d: 'СТУЛ', f: 'stul' },
    { d: 'ТИГР', f: 'tigr' },
    { d: 'СЛОН', f: 'slon' },
  ];
  var COLORS = ['ch-1', 'ch-2', 'ch-3', 'ch-4', 'ch-5', 'ch-6', 'ch-7'];
  var BLOT_COLORS = ['--letter-б', '--letter-у', '--letter-к', '--letter-в', '--letter-о', '--letter-ш', '--letter-а'];
  var RUN_LEN = 7;
  var LETTER_TASKS = 4;

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    intro: q('[data-shum-intro]'),
    start: q('[data-shum-start]'),
    game: q('[data-shum-game]'),
    count: q('[data-shum-count]'),
    prompt: q('[data-shum-prompt]'),
    card: q('[data-shum-card]'),
    options: q('[data-shum-options]'),
    feedback: q('[data-shum-feedback]'),
    live: q('[data-shum-live]'),
    result: q('[data-shum-result]'),
    score: q('[data-shum-score]'),
    restart: q('[data-shum-restart]'),
  };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var dots = null;
  var stars = null;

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
  var speak = function (text, done) {
    if (!window.speechSynthesis || !text) { if (done) done(); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85;
      if (done) { u.onend = done; u.onerror = done; }
      window.speechSynthesis.speak(u);
    } catch (e) { if (done) done(); }
  };
  var stopAudio = function () {
    token += 1;
    if (currentAudio) { try { currentAudio.pause(); } catch (e) { /* ок */ } }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  };
  var playOne = function (src, text, done) {
    var my = token;
    var fall = function () { if (my === token) speak(text, done); };
    if (!src) { fall(); return; }
    var a = getAudio(src);
    currentAudio = a;
    try {
      a.currentTime = 0;
      a.onended = function () { if (done && my === token) done(); };
      a.onerror = fall;
      var p = a.play();
      if (p && p.catch) p.catch(fall);
    } catch (e) { fall(); }
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

  /* ── Детерминированный псевдослучай: покрытие одно и то же при повторе ── */
  var mulberry32 = function (a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  var shuffle = function (list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  var announce = function (text) { els.live.textContent = text; };

  /* ── Состояние ── */
  var run = [];
  var idx = 0;
  var solved = 0;
  var busy = false;
  var wrongHere = 0;

  var buildTasks = function () {
    var tasks = [];
    var letterCover = shuffle(['blot', 'half-top', 'twigs', 'half-bottom']);
    var letterPool = shuffle(LETTERS);
    for (var i = 0; i < LETTER_TASKS; i++) {
      tasks.push({ kind: 'letter', cover: letterCover[i], answer: letterPool[i], seed: 101 + i * 37 });
    }
    var wordPool = shuffle(WORDS);
    for (var j = 0; j < RUN_LEN - LETTER_TASKS; j++) {
      tasks.push({ kind: 'word', cover: 'tiles', answer: wordPool[j], seed: 301 + j * 53 });
    }
    return tasks;
  };

  /* Точки прогресса */
  var renderDots = function () {
    if (!dots) {
      dots = document.createElement('div');
      dots.className = 'chtenie-dots';
      els.count.parentNode.insertBefore(dots, els.count);
    }
    dots.innerHTML = '';
    run.forEach(function (t, i) {
      var d = document.createElement('span');
      var cls = 'chtenie-dot';
      if (i < idx) cls += t.missed ? ' is-miss' : ' is-on ' + COLORS[i % COLORS.length];
      if (i === idx) cls += ' is-on';
      d.className = cls;
      dots.appendChild(d);
    });
  };

  /* Покрытия: каждый вид - свой DOM, все цвета из палитры сайта */
  var coverHtml = function (type, rng) {
    var color = function () { return BLOT_COLORS[Math.floor(rng() * BLOT_COLORS.length)]; };
    if (type === 'tiles') {
      /* Плитки поверх слова: 2-3 цветные накладки, часть букв закрыта */
      var tiles = '';
      var n = 1 + Math.floor(rng() * 2);
      for (var t = 0; t < n; t++) {
        var tl = 10 + rng() * 66;
        var tt = 6 + rng() * 30;
        var tw = 14 + Math.round(rng() * 8);
        var th = 30 + Math.round(rng() * 12);
        var tr = Math.round(rng() * 20 - 10);
        tiles += '<span class="shum__tile" style="left:' + tl.toFixed(0) + '%;top:' + tt.toFixed(0) +
          '%;width:' + tw + '%;height:' + th + '%;transform:rotate(' + tr + 'deg);background:var(' + color() + ')"></span>';
      }
      return tiles;
    }
    if (type === 'blot') {
      var blots = '';
      var count = 3 + Math.floor(rng() * 2);
      for (var i = 0; i < count; i++) {
        var size = 62 + Math.round(rng() * 40);
        var left = 6 + rng() * 70;
        var top = 4 + rng() * 40;
        var rot = Math.round(rng() * 180);
        blots += '<span class="shum__blot" style="width:' + size + 'px;height:' + Math.round(size * 0.85) +
          'px;left:' + left.toFixed(0) + '%;top:' + top.toFixed(0) + '%;transform:rotate(' + rot +
          'deg);background:var(' + color() + ')"></span>';
      }
      return blots;
    }
    if (type === 'twigs') {
      var paths = '';
      for (var k = 0; k < 6; k++) {
        var x1 = Math.round(rng() * 100), y1 = Math.round(rng() * 100);
        var x2 = Math.round(rng() * 100), y2 = Math.round(rng() * 100);
        var cx = Math.round((x1 + x2) / 2 + (rng() - 0.5) * 40);
        var cy = Math.round((y1 + y2) / 2 + (rng() - 0.5) * 40);
        paths += '<path d="M' + x1 + ' ' + y1 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 +
          '" fill="none" stroke="var(--accent-green-dark)" stroke-width="' + (1.6 + rng() * 1.2).toFixed(1) +
          '" stroke-linecap="round" opacity="0.7"/>';
        paths += '<circle cx="' + x2 + '" cy="' + y2 + '" r="4" fill="var(--letter-у)" opacity="0.9"/>';
      }
      return '<svg class="shum__twigs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + paths + '</svg>';
    }
    if (type === 'half-top') {
      return '<span class="shum__half shum__half--top" style="background:var(' + color() + ')"></span>';
    }
    if (type === 'half-bottom') {
      return '<span class="shum__half shum__half--bottom" style="background:var(' + color() + ')"></span>';
    }
    /* mosaic: 12 клеток, часть закрыта */
    var cells = '';
    for (var m = 0; m < 12; m++) {
      if (rng() < 0.65) cells += '<i style="background:var(' + color() + ')"></i>';
      else cells += '<i style="background:transparent"></i>';
    }
    return '<span class="shum__mosaic" aria-hidden="true">' + cells + '</span>';
  };

  var letterCardHtml = function (task, rng) {
    return '<span class="shum__letter" aria-hidden="true">' + task.answer.l + '</span>' +
      coverHtml(task.cover, rng);
  };

  var wordCardHtml = function (task, rng) {
    var letters = task.answer.d.split('').map(function (ch) {
      return '<span class="shum__letter shum__letter--word shum__letter--cell" aria-hidden="true">' + ch + '</span>';
    }).join('');
    /* Покрытие ложится на всё слово: шторка/кляксы поверх букв */
    return '<span class="shum__wordrow">' + letters + '</span>' + coverHtml(task.cover, rng);
  };

  var renderTask = function () {
    var task = run[idx];
    var rng = mulberry32(task.seed + idx * 11);
    wrongHere = 0;
    els.options.innerHTML = '';
    els.card.innerHTML = '';
    els.card.className = 'shum__card';
    els.feedback.textContent = '';
    els.feedback.className = 'shum__feedback';
    busy = false;

    var options;
    if (task.kind === 'letter') {
      els.prompt.textContent = 'Какая буква спряталась?';
      var pool = LETTERS.filter(function (x) { return x.l !== task.answer.l; });
      options = shuffle([task.answer.l].concat(shuffle(pool).slice(0, 3).map(function (x) { return x.l; })));
      els.card.innerHTML = letterCardHtml(task, rng);
    } else {
      els.prompt.textContent = 'Какое слово спряталось?';
      var others = WORDS.filter(function (w) { return w.d !== task.answer.d; });
      options = shuffle([task.answer.d].concat(shuffle(others).slice(0, 2).map(function (w) { return w.d; })));
      els.card.innerHTML = wordCardHtml(task, rng);
    }

    options.forEach(function (opt, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'shum__option ' + COLORS[i % COLORS.length];
      b.textContent = opt;
      b.setAttribute('aria-label', 'Вариант ' + opt.toLowerCase());
      b.setAttribute('data-answer', opt);
      b.addEventListener('click', function () { onAnswer(b, opt, task); });
      els.options.appendChild(b);
    });
    els.count.textContent = 'Задание ' + (idx + 1) + ' из ' + RUN_LEN;
    renderDots();
  };

  var rightOf = function (task) {
    return task.kind === 'letter' ? task.answer.l : task.answer.d;
  };

  var onAnswer = function (btn, opt, task) {
    if (busy || btn.classList.contains('is-ok')) return;
    var right = rightOf(task);
    if (opt === right) {
      busy = true;
      btn.classList.add('is-ok');
      Array.prototype.forEach.call(els.options.children, function (c) { c.disabled = true; });
      els.card.classList.add('is-open');
      if (!task.missed) solved += 1;
      var word = task.kind === 'letter' ? 'Буква ' + right : 'Слово ' + right.toLowerCase();
      els.feedback.textContent = '';
      var note = document.createElement('p');
      note.className = 'chtenie-note';
      note.textContent = '✅ ' + word;
      els.feedback.appendChild(note);
      els.feedback.className = 'shum__feedback shum__feedback--ok';
      announce('Верно! ' + word);
      stopAudio();
      var my = token;
      var after = function () {
        if (my !== token) return;
        window.setTimeout(function () {
          idx += 1;
          if (idx >= RUN_LEN) finish(); else renderTask();
        }, 700);
      };
      if (task.kind === 'letter') {
        playOne(task.answer.src, task.answer.l.toLowerCase(), after);
      } else {
        playOne(task.answer.f ? '/audio/words/' + task.answer.f + '.mp3' : null, right.toLowerCase(), after);
      }
    } else {
      task.missed = true;
      wrongHere += 1;
      btn.classList.add('is-err');
      window.setTimeout(function () { btn.classList.remove('is-err'); }, reduceMotion ? 200 : 450);
      if (wrongHere >= 2) {
        Array.prototype.forEach.call(els.options.children, function (c) {
          if (c.getAttribute('data-answer') === right) c.classList.add('is-hint');
        });
        els.feedback.textContent = 'Подсказка: ищи подсвеченный вариант.';
      } else {
        els.feedback.textContent = task.kind === 'letter'
          ? 'Присмотрись: буква спряталась, но её форма видна.'
          : 'Прочитай буквы по одной и вспомни слово.';
      }
      els.feedback.className = 'shum__feedback shum__feedback--err';
      stopAudio();
      playOne('/audio/frazy/horoshaya-popytka.mp3', 'Хорошая попытка!', null);
    }
  };

  var renderStars = function (count) {
    if (!stars) {
      stars = document.createElement('p');
      stars.className = 'chtenie-stars';
      els.score.parentNode.insertBefore(stars, els.score);
    }
    var filled = count >= RUN_LEN - 1 ? 3 : count >= Math.ceil(RUN_LEN * 0.6) ? 2 : 1;
    stars.innerHTML = '';
    [0, 1, 2].forEach(function (i) {
      var s = document.createElement('span');
      s.textContent = '⭐';
      if (i < filled) s.className = 'is-on';
      s.style.transitionDelay = (i * 200) + 'ms';
      stars.appendChild(s);
    });
  };

  var finish = function () {
    stopAudio();
    els.game.hidden = true;
    els.result.hidden = false;
    els.score.textContent = 'Узнал с первого раза: ' + solved + ' из ' + RUN_LEN;
    renderStars(solved);
    var file = solved >= RUN_LEN - 1 ? 'otlichno' : solved >= Math.ceil(RUN_LEN * 0.6) ? 'molodec' : 'horoshaya-popytka';
    var text = file === 'otlichno' ? 'Отлично!' : file === 'molodec' ? 'Молодец!' : 'Хорошая попытка!';
    playOne('/audio/frazy/' + file + '.mp3', text, null);
    goal('shum_done');
    if (window.BukwoshaTropa) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  };

  var startRun = function () {
    run = buildTasks();
    idx = 0;
    solved = 0;
    stopAudio();
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    goal('shum_start');
    renderTask();
  };

  els.start.addEventListener('click', startRun);
  els.restart.addEventListener('click', startRun);

  window.addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAudio();
  });
})();
