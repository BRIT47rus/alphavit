/* «Четвёртый лишний» (2026-12-16): тренажёр смыслового чтения.
   Четыре слова по слогам: три про одно, одно лишнее. Ребёнок читает сам и
   выбирает лишнее. Звук: слоги записями (/audio/slogi/), затем слово
   (/audio/words/); нет записи - синтез. Верный ответ открывает
   объяснение категории. Ошибка мягкая: можно выбрать снова. Группа
   подсвечивается точками прогресса, в конце - звёзды по итогам.
   Без зависимостей; без JS остаётся описание игры. */
(function () {
  'use strict';
  var root = document.querySelector('[data-lishnii]');
  if (!root) return;

  var WORDS_BASE = '/audio/words/';
  var SLOGI_BASE = '/audio/slogi/';
  var COLORS = ['ch-1', 'ch-2', 'ch-3', 'ch-4', 'ch-5', 'ch-6', 'ch-7'];
  var SLOG_SET = {};
  'ba dom ga go grib gru ka ke kit ko kot la li lo lu ma mii mo na ni no nu pa ra ro sa sha shi shu si slon so stul syi syr ta tigr va za zi'
    .split(' ').forEach(function (s) { SLOG_SET[s] = true; });

  /* items: w - как написано, syl - по слогам, f - слово-запись, parts - слоги.
     odd - индекс лишнего, why - объяснение после верного ответа. */
  var GROUPS = [
    {
      items: [
        { w: 'КОТ', syl: 'КОТ', f: 'kot' },
        { w: 'ЕНОТ', syl: 'Е-НОТ', f: 'enot' },
        { w: 'ЛИСА', syl: 'ЛИ-СА', f: 'lisa', parts: ['li', 'sa'] },
        { w: 'МЯЧ', syl: 'МЯЧ', f: 'myach' },
      ],
      odd: 3,
      why: 'Кот, енот и лиса - животные. Мяч - игрушка.',
    },
    {
      items: [
        { w: 'МАШИНА', syl: 'МА-ШИ-НА', f: 'mashina', parts: ['ma', 'shi', 'na'] },
        { w: 'РАКЕТА', syl: 'РА-КЕ-ТА', f: 'raketa', parts: ['ra', 'ke', 'ta'] },
        { w: 'ПАРОВОЗ', syl: 'ПА-РО-ВОЗ', f: 'paravoz' },
        { w: 'КОТ', syl: 'КОТ', f: 'kot' },
      ],
      odd: 3,
      why: 'Машина, ракета и паровоз - транспорт. Кот - животное.',
    },
    {
      items: [
        { w: 'СЫР', syl: 'СЫР', f: 'syr' },
        { w: 'БАНАН', syl: 'БА-НАН', f: 'banan' },
        { w: 'АРБУЗ', syl: 'АР-БУЗ', f: 'arbuz' },
        { w: 'ДОМ', syl: 'ДОМ', f: 'dom' },
      ],
      odd: 3,
      why: 'Сыр, банан и арбуз едят. В доме живут.',
    },
    {
      items: [
        { w: 'ШАР', syl: 'ШАР', f: 'shar' },
        { w: 'ШАПКА', syl: 'ША-ПКА', f: 'shapka' },
        { w: 'ЗОНТ', syl: 'ЗОНТ', f: 'zont' },
        { w: 'РЫБА', syl: 'РЫ-БА', f: 'ryba' },
      ],
      odd: 3,
      why: 'Шар, шапка и зонт - вещи. Рыба живёт в воде.',
    },
    {
      items: [
        { w: 'ЕЛЬ', syl: 'ЕЛЬ', f: 'el' },
        { w: 'ТУЧА', syl: 'ТУ-ЧА', f: 'tucha' },
        { w: 'ГРИБ', syl: 'ГРИБ', f: 'grib' },
        { w: 'СЫР', syl: 'СЫР', f: 'syr' },
      ],
      odd: 3,
      why: 'Ель, туча и гриб - природа. Сыр делают из молока.',
    },
    {
      items: [
        { w: 'ПЕТУХ', syl: 'ПЕ-ТУХ', f: 'petuh' },
        { w: 'УТКА', syl: 'УТ-КА', f: 'utka' },
        { w: 'ВОРОБЕЙ', syl: 'ВО-РО-БЕЙ', f: 'vorobey' },
        { w: 'ЛИМОН', syl: 'ЛИ-МОН', f: 'limon' },
      ],
      odd: 3,
      why: 'Петух, утка и воробей - птицы. Лимон - фрукт.',
    },
    {
      items: [
        { w: 'КОРОВА', syl: 'КО-РО-ВА', f: 'korova', parts: ['ko', 'ro', 'va'] },
        { w: 'ЛИСА', syl: 'ЛИ-СА', f: 'lisa', parts: ['li', 'sa'] },
        { w: 'ТИГР', syl: 'ТИГР', f: 'tigr' },
        { w: 'СТУЛ', syl: 'СТУЛ', f: 'stul' },
      ],
      odd: 3,
      why: 'Корова, лиса и тигр - животные. Стул - мебель.',
    },
  ];
  var RUN_LEN = GROUPS.length;

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    intro: q('[data-lishnii-intro]'),
    start: q('[data-lishnii-start]'),
    game: q('[data-lishnii-game]'),
    count: q('[data-lishnii-count]'),
    listen: q('[data-lishnii-listen]'),
    cards: q('[data-lishnii-cards]'),
    feedback: q('[data-lishnii-feedback]'),
    live: q('[data-lishnii-live]'),
    result: q('[data-lishnii-result]'),
    score: q('[data-lishnii-score]'),
    restart: q('[data-lishnii-restart]'),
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
  /* Слово: слоги (если все записаны), затем целое слово */
  var wordSteps = function (item) {
    var steps = [];
    if (item.parts && item.parts.every(function (p) { return SLOG_SET[p]; })) {
      item.parts.forEach(function (p) { steps.push({ src: SLOGI_BASE + p + '.mp3', text: p }); });
    }
    steps.push({ src: item.f ? WORDS_BASE + item.f + '.mp3' : null, text: item.w.toLowerCase() });
    return steps;
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

  /* ── Состояние ── */
  var run = [];
  var idx = 0;
  var solved = 0;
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
      return '<span class="lishnii__syl' + (i % 2 ? ' lishnii__syl--alt' : '') + '">' + p + '</span>';
    }).join('');
  };

  var renderDots = function () {
    if (!dots) {
      dots = document.createElement('div');
      dots.className = 'chtenie-dots';
      els.count.parentNode.insertBefore(dots, els.count);
    }
    dots.innerHTML = '';
    run.forEach(function (g, i) {
      var d = document.createElement('span');
      var cls = 'chtenie-dot';
      if (i < idx) cls += g.missed ? ' is-miss' : ' is-on ' + COLORS[i % COLORS.length];
      if (i === idx) cls += ' is-on';
      d.className = cls;
      dots.appendChild(d);
    });
  };

  var renderTask = function () {
    var group = run[idx];
    var positions = shuffle([0, 1, 2, 3]);
    els.cards.innerHTML = '';
    group.view = [];
    for (var i = 0; i < 4; i++) group.view[positions[i]] = group.items[i];
    group.oddPos = positions[group.odd];
    group.view.forEach(function (item, pos) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lishnii__word ' + COLORS[pos % COLORS.length];
      b.setAttribute('aria-label', 'Слово ' + item.w.toLowerCase());
      b.innerHTML = sylHtml(item.syl);
      b.addEventListener('click', function () { onAnswer(b, pos); });
      els.cards.appendChild(b);
    });
    els.count.textContent = 'Группа ' + (idx + 1) + ' из ' + RUN_LEN;
    els.feedback.textContent = '';
    els.feedback.className = 'lishnii__feedback';
    renderDots();
    busy = false;
  };

  var onAnswer = function (btn, pos) {
    if (busy || btn.classList.contains('is-ok')) return;
    var group = run[idx];
    if (pos === group.oddPos) {
      busy = true;
      btn.classList.add('is-ok');
      Array.prototype.forEach.call(els.cards.children, function (c) { c.disabled = true; });
      if (!group.missed) solved += 1;
      var odd = group.view[group.oddPos];
      els.feedback.innerHTML = '';
      var note = document.createElement('p');
      note.className = 'chtenie-note';
      note.textContent = '✅ ' + group.why;
      els.feedback.appendChild(note);
      els.feedback.className = 'lishnii__feedback lishnii__feedback--ok';
      announce('Верно. ' + group.why);
      var praise = Math.random() < 0.5
        ? { src: '/audio/frazy/verno.mp3', text: 'Верно!' }
        : { src: '/audio/frazy/otlichno.mp3', text: 'Отлично!' };
      playSteps([praise].concat(wordSteps(odd)), function () {
        window.setTimeout(function () {
          idx += 1;
          if (idx >= RUN_LEN) finish(); else renderTask();
        }, 700);
      });
    } else {
      btn.classList.add('is-err');
      group.missed = true;
      window.setTimeout(function () { btn.classList.remove('is-err'); }, reduceMotion ? 200 : 450);
      els.feedback.textContent = 'Прочитай ещё раз: три слова про одно, одно про другое.';
      els.feedback.className = 'lishnii__feedback lishnii__feedback--err';
      stopAudio();
      playSteps([{ src: '/audio/frazy/horoshaya-popytka.mp3', text: 'Хорошая попытка!' }], null);
    }
  };

  var listenAll = function () {
    var group = run[idx];
    stopAudio();
    var steps = [];
    group.view.forEach(function (item) { steps = steps.concat(wordSteps(item)); });
    announce('Слушаю: ' + group.view.map(function (i) { return i.w.toLowerCase(); }).join(', '));
    playSteps(steps, null);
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
    els.score.textContent = 'Лишнее найдено с первого раза: ' + solved + ' из ' + RUN_LEN;
    renderStars(solved);
    var praise = solved >= RUN_LEN - 1
      ? { file: 'otlichno', text: 'Отлично!' }
      : solved >= Math.ceil(RUN_LEN * 0.6)
        ? { file: 'molodec', text: 'Молодец!' }
        : { file: 'horoshaya-popytka', text: 'Хорошая попытка!' };
    playSteps([{ src: '/audio/frazy/' + praise.file + '.mp3', text: praise.text }], null);
    if (window.BukwoshaTropa) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  };

  var startRun = function () {
    run = shuffle(GROUPS).map(function (g) {
      return { items: g.items, odd: g.odd, why: g.why, missed: false };
    });
    idx = 0;
    solved = 0;
    stopAudio();
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    goal('lishnii_start');
    renderTask();
  };

  els.start.addEventListener('click', startRun);
  els.restart.addEventListener('click', startRun);
  els.listen.addEventListener('click', listenAll);

  window.addEventListener('pagehide', stopAudio);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAudio();
  });
})();
