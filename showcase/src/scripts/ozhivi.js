/* «Оживи картинку словом» (2026-12-16): тренажёр осознанного чтения.
   Три сцены (комната, полянка, двор). Ребёнок читает слово по слогам и
   нажимает на него: предмет появляется на сцене в свою ячейку сетки 3×2,
   поэтому предметы не налипают друг на друга. Звук: слово по слогам
   записями из /audio/slogi/ (если все слоги есть), затем целое слово из
   /audio/words/. Нет записи - синтез речи (ru-RU). Раунд - 4 слова.
   Без зависимостей; без JS остаётся описание игры. */
(function () {
  'use strict';
  var root = document.querySelector('[data-ozhivi]');
  if (!root) return;

  var WORDS_BASE = '/audio/words/';
  var SLOGI_BASE = '/audio/slogi/';
  var ROUND_LEN = 4;
  var EFFECTS = ['pop', 'bounce', 'wiggle'];
  var COLORS = ['ch-1', 'ch-2', 'ch-3', 'ch-4', 'ch-5', 'ch-6', 'ch-7'];

  /* f - запись целого слова (/audio/words), parts - слоги (/audio/slogi), если все есть.
     syl - как показать на кнопке. */
  var SCENES = {
    room: {
      name: 'Комната',
      decor: ['🪟', '🖼️', '🪴', '🧸'],
      words: [
        { w: 'ДОМ', syl: 'ДОМ', f: 'dom', e: '🏠' },
        { w: 'СТУЛ', syl: 'СТУЛ', f: 'stul', e: '🪑' },
        { w: 'ШАПКА', syl: 'ША-ПКА', f: 'shapka', e: '🧢' },
        { w: 'МЯЧ', syl: 'МЯЧ', f: 'myach', e: '⚽' },
        { w: 'СЫР', syl: 'СЫР', f: 'syr', e: '🧀' },
        { w: 'СУП', syl: 'СУП', f: 'sup', e: '🍲' },
        { w: 'ТЕЛЕФОН', syl: 'ТЕ-ЛЕ-ФОН', f: 'telefon', e: '📞' },
        { w: 'ИГРУШКА', syl: 'ИГ-РУШ-КА', f: 'igrushka', e: '🧸' },
        { w: 'ШАР', syl: 'ШАР', f: 'shar', e: '🎈' },
        { w: 'ТОРТ', syl: 'ТОРТ', f: 'tort', e: '🎂' },
      ],
    },
    meadow: {
      name: 'Полянка',
      decor: ['🌞', '☁️', '🌷', '🌳'],
      words: [
        { w: 'КОТ', syl: 'КОТ', f: 'kot', e: '🐱' },
        { w: 'БЕЛКА', syl: 'БЕЛ-КА', f: 'belka', e: '🐿️' },
        { w: 'ЗАЯЦ', syl: 'ЗА-ЯЦ', f: 'zayaz', e: '🐰' },
        { w: 'ЁЖИК', syl: 'Ё-ЖИК', f: 'ejik', e: '🦔' },
        { w: 'СЛОН', syl: 'СЛОН', f: 'slon', e: '🐘' },
        { w: 'ГРИБ', syl: 'ГРИБ', f: 'grib', e: '🍄' },
        { w: 'ЗВЕЗДА', syl: 'ЗВЕЗ-ДА', f: 'zvezda', e: '⭐' },
        { w: 'ЕЛЬ', syl: 'ЕЛЬ', f: 'el', e: '🌲' },
        { w: 'РЫБА', syl: 'РЫ-БА', f: 'ryba', e: '🐟' },
        { w: 'ПЕТУХ', syl: 'ПЕ-ТУХ', f: 'petuh', e: '🐓' },
      ],
    },
    yard: {
      name: 'Двор',
      decor: ['🌳', '🏡', '☁️', '🌻'],
      words: [
        { w: 'МАШИНА', syl: 'МА-ШИ-НА', f: 'mashina', e: '🚗', parts: ['ma', 'shi', 'na'] },
        { w: 'РАКЕТА', syl: 'РА-КЕ-ТА', f: 'raketa', e: '🚀', parts: ['ra', 'ke', 'ta'] },
        { w: 'КОРОВА', syl: 'КО-РО-ВА', f: 'korova', e: '🐄', parts: ['ko', 'ro', 'va'] },
        { w: 'ТУЧА', syl: 'ТУ-ЧА', f: 'tucha', e: '🌧️' },
        { w: 'УТКА', syl: 'УТ-КА', f: 'utka', e: '🦆' },
        { w: 'ВОРОБЕЙ', syl: 'ВО-РО-БЕЙ', f: 'vorobey', e: '🐦' },
        { w: 'ЕНОТ', syl: 'Е-НОТ', f: 'enot', e: '🦝' },
        { w: 'ПАРОВОЗ', syl: 'ПА-РО-ВОЗ', f: 'paravoz', e: '🚂' },
        { w: 'ЗОНТ', syl: 'ЗОНТ', f: 'zont', e: '☂️' },
        { w: 'ЛИМОН', syl: 'ЛИ-МОН', f: 'limon', e: '🍋' },
      ],
    },
  };

  /* Слоги-записи: только если на сайте есть файл для каждого слога */
  var SLOG_SET = {};
  'ba dom ga go grib gru ka ke kit ko kot la li lo lu ma mii mo na ni no nu pa ra ro sa sha shi shu si slon so stul syi syr ta tigr va za zi'
    .split(' ').forEach(function (s) { SLOG_SET[s] = true; });

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    intro: q('[data-ozhivi-intro]'),
    start: q('[data-ozhivi-start]'),
    sceneBtns: Array.prototype.slice.call(root.querySelectorAll('[data-ozhivi-scene]')),
    game: q('[data-ozhivi-game]'),
    stage: q('[data-ozhivi-stage]'),
    stageTitle: q('[data-ozhivi-stage-title]'),
    words: q('[data-ozhivi-words]'),
    live: q('[data-ozhivi-live]'),
    result: q('[data-ozhivi-result]'),
    score: q('[data-ozhivi-score]'),
    again: q('[data-ozhivi-again]'),
    switchScene: q('[data-ozhivi-switch]'),
  };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var dots = null;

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
    if (!window.speechSynthesis) { if (done) done(); return; }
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
  /* Шаги: { src, text } - запись, при ошибке или без src - синтез; после каждого шага следующий */
  var playSteps = function (steps, done) {
    var my = token;
    var run = function (list) {
      if (my !== token) return;
      if (!list.length) { if (done) done(); return; }
      var step = list[0];
      var next = function () { run(list.slice(1)); };
      if (!step.src) { speak(step.text, next); return; }
      var a = getAudio(step.src);
      currentAudio = a;
      var fall = function () { speak(step.text, next); };
      try {
        a.currentTime = 0;
        a.onended = next;
        a.onerror = fall;
        var p = a.play();
        if (p && p.catch) p.catch(fall);
      } catch (e) { fall(); }
    };
    run(steps);
  };
  var sayWord = function (item) {
    stopAudio();
    var steps = [];
    if (item.parts && item.parts.every(function (p) { return SLOG_SET[p]; })) {
      item.parts.forEach(function (p) {
        steps.push({ src: SLOGI_BASE + p + '.mp3', text: p });
      });
    }
    steps.push({ src: item.f ? WORDS_BASE + item.f + '.mp3' : null, text: item.w.toLowerCase() });
    playSteps(steps, null);
  };
  var sayPhrase = function (file, text) {
    stopAudio();
    playSteps([{ src: '/audio/frazy/' + file + '.mp3', text: text }], null);
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

  /* ── Состояние ── */
  var scene = 'room';
  var round = [];        /* 4 слова раунда */
  var placed = 0;        /* оживлено в раунде */
  var total = 0;         /* оживлено всего */
  var freeCells = [];    /* свободные ячейки сетки 3×2 */
  var startSent = false;
  var praiseFlip = false;
  var busy = false;

  var shuffle = function (list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  var announce = function (text) { els.live.textContent = text; };
  var sylHtml = function (syl) {
    return syl.split('-').map(function (p, i) {
      return '<span class="ozhivi__syl' + (i % 2 ? ' ozhivi__syl--alt' : '') + '">' + p + '</span>';
    }).join('');
  };

  /* Точки прогресса раунда */
  var renderDots = function () {
    if (!dots) {
      dots = document.createElement('div');
      dots.className = 'chtenie-dots ozhivi__dots';
      els.stage.parentNode.insertBefore(dots, els.stage);
    }
    dots.innerHTML = '';
    round.forEach(function (_, i) {
      var d = document.createElement('span');
      d.className = 'chtenie-dot' + (i < placed ? ' is-on ' + COLORS[i % COLORS.length] : '');
      dots.appendChild(d);
    });
  };

  /* Декор сцены: по углам, без участия в сетке */
  var renderStage = function () {
    var sc = SCENES[scene];
    els.stage.className = 'ozhivi__stage ozhivi__stage--' + scene;
    els.stage.innerHTML = '';
    var decor = document.createElement('div');
    decor.className = 'ozhivi__decor';
    var spots = [
      'left:5%;top:8%', 'right:6%;top:6%', 'left:10%;bottom:28%', 'right:9%;bottom:30%',
    ];
    sc.decor.forEach(function (emoji, i) {
      var s = document.createElement('span');
      s.textContent = emoji;
      s.setAttribute('style', spots[i % spots.length]);
      decor.appendChild(s);
    });
    els.stage.appendChild(decor);
    for (var i = 0; i < 6; i++) {
      var cell = document.createElement('div');
      cell.className = 'ozhivi__cell';
      cell.setAttribute('data-cell', String(i));
      els.stage.appendChild(cell);
    }
    freeCells = [0, 1, 2, 3, 4, 5];
    els.stageTitle.textContent = 'Сцена: ' + sc.name.toLowerCase() + '. Прочитай слово и нажми на него';
  };

  var renderWords = function () {
    els.words.innerHTML = '';
    round.forEach(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ozhivi__word ' + COLORS[i % COLORS.length];
      b.setAttribute('aria-label', 'Слово ' + item.w.toLowerCase());
      b.innerHTML = sylHtml(item.syl);
      b.addEventListener('click', function () { onWord(b, item); });
      els.words.appendChild(b);
    });
  };

  var sparkBurst = function (cell, color) {
    if (reduceMotion) return;
    var symbols = ['✨', '⭐', '💫', '🌟'];
    for (var i = 0; i < 6; i++) {
      var s = document.createElement('span');
      s.className = 'chtenie-spark';
      s.textContent = symbols[i % symbols.length];
      s.style.left = (30 + Math.random() * 40) + '%';
      s.style.top = (30 + Math.random() * 40) + '%';
      s.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      s.style.setProperty('--dy', (-40 - Math.random() * 60) + 'px');
      s.style.setProperty('--rot', (Math.random() * 200 - 100) + 'deg');
      cell.appendChild(s);
      window.setTimeout(function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; }(s), 1400);
    }
  };

  var placeObject = function (item, color) {
    var idx = freeCells.splice(Math.floor(Math.random() * freeCells.length), 1)[0];
    var cell = els.stage.querySelector('[data-cell="' + idx + '"]');
    var effect = EFFECTS[Math.floor(Math.random() * EFFECTS.length)];
    var obj = document.createElement('div');
    obj.className = 'ozhivi__obj' + (effect === 'pop' ? '' : ' ozhivi__obj--' + effect);
    obj.innerHTML =
      '<span class="ozhivi__emoji ' + color + '" aria-hidden="true">' + item.e + '</span>' +
      '<span class="ozhivi__label">' + item.w.toLowerCase() + '</span>';
    cell.appendChild(obj);
    if (!reduceMotion) {
      var ring = document.createElement('span');
      ring.className = 'ozhivi__ring ' + color;
      cell.appendChild(ring);
      window.setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1100);
    }
    sparkBurst(cell, color);
  };

  var onWord = function (btn, item) {
    if (busy || btn.classList.contains('is-done')) return;
    busy = true;
    btn.classList.add('is-done');
    btn.disabled = true;
    var color = COLORS[round.indexOf(item) % COLORS.length];
    placeObject(item, color);
    sayWord(item);
    placed += 1;
    total += 1;
    renderDots();
    els.stageTitle.textContent = 'Сцена: ' + SCENES[scene].name.toLowerCase() + '. Ожило: ' + placed + ' из ' + ROUND_LEN;
    announce(item.w.toLowerCase() + ' появилось на сцене');
    goal('ozhivi_word');
    if (placed >= ROUND_LEN) {
      praiseFlip = !praiseFlip;
      window.setTimeout(function () {
        sayPhrase(praiseFlip ? 'otlichno' : 'molodec', praiseFlip ? 'Отлично!' : 'Молодец!');
      }, 1100);
      window.setTimeout(finishRound, 2600);
    } else {
      busy = false;
    }
  };

  var finishRound = function () {
    busy = false;
    els.game.hidden = true;
    els.result.hidden = false;
    els.score.textContent = 'Оживлено слов за всё время: ' + total;
    goal('ozhivi_done');
    if (window.BukwoshaTropa) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  };

  var startRound = function () {
    stopAudio();
    round = shuffle(SCENES[scene].words).slice(0, ROUND_LEN);
    placed = 0;
    busy = false;
    renderStage();
    renderWords();
    renderDots();
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    announce('Новый раунд: ' + ROUND_LEN + ' слова, сцена ' + SCENES[scene].name.toLowerCase());
  };

  var setScene = function (name) {
    scene = name;
    els.sceneBtns.forEach(function (x) {
      var on = x.getAttribute('data-ozhivi-scene') === name;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  els.sceneBtns.forEach(function (b) {
    b.addEventListener('click', function () { setScene(b.getAttribute('data-ozhivi-scene') || 'room'); });
  });
  els.start.addEventListener('click', function () {
    if (!startSent) { startSent = true; goal('ozhivi_start'); }
    startRound();
  });
  els.again.addEventListener('click', startRound);
  els.switchScene.addEventListener('click', function () {
    var order = ['room', 'meadow', 'yard'];
    setScene(order[(order.indexOf(scene) + 1) % order.length]);
    startRound();
  });

  setScene('room');
  window.addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAudio();
  });
})();
