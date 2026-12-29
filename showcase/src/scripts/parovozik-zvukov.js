/* «Паровозик звуков» (2026-12-15): мини-игра на фонематический слух -
   где звук спрятался в слове: в начале, в середине или в конце.
   Паровоз с тремя вагонами; ребёнок тащит (или тапает) картинку-груз
   и отпускает её в вагон. Задание озвучено записями из игры «Буквоша»:
   звук буквы - /audio/zvuki/*.mp3, слово - /audio/words/*.mp3 (те же
   наборы, что в «Собери слово»). Фраза-вопрос — запись рассказчицы,
   при ошибке загрузки — синтез браузера (ru-RU). Сама буква в фразе НЕ
   произносится (синтез прочитал бы «Р» как «эр») - сначала звучит
   запись звука, потом слово, потом вопрос про «этот звук».
   Ошибки мягкие: 2 промаха подряд - вагон-подсказка пульсирует, с
   4-го груз кладём сами (как в игре). Один проход - 8 слов, 3-5 минут.
   Без зависимостей; без JS остаётся описание игры. */
(function () {
  'use strict';
  var root = document.querySelector('[data-parovozik]');
  if (!root) return;

  /* Грузы: слово, файл в /audio/words/, эмодзи, звук (файл в /audio/zvuki/),
     вагон: 1 - начало, 2 - середина (не первый и не последний), 3 - конец.
     Слова и места звуков сверены: у каждого целевого звука ровно одно
     «крайнее» положение - середина = любой внутренний слот. */
  var ROUNDS = [
    { w: 'РАКЕТА', f: 'raketa', e: '🚀', s: 'Р', sf: 'r', pos: 1 },
    { w: 'РЫБА', f: 'ryba', e: '🐟', s: 'Р', sf: 'r', pos: 1 },
    { w: 'МЯЧ', f: 'myach', e: '⚽', s: 'М', sf: 'm', pos: 1 },
    { w: 'СЛОН', f: 'slon', e: '🐘', s: 'С', sf: 's', pos: 1 },
    { w: 'ГРИБ', f: 'grib', e: '🍄', s: 'Р', sf: 'r', pos: 2 },
    { w: 'АРБУЗ', f: 'arbuz', e: '🍉', s: 'Р', sf: 'r', pos: 2 },
    { w: 'УТКА', f: 'utka', e: '🦆', s: 'Т', sf: 't', pos: 2 },
    { w: 'МАШИНА', f: 'mashina', e: '🚗', s: 'Ш', sf: 'sh', pos: 2 },
    { w: 'КОРОВА', f: 'korova', e: '🐄', s: 'Р', sf: 'r', pos: 2 },
    { w: 'УХО', f: 'uho', e: '👂', s: 'Х', sf: 'kh', pos: 2 },
    { w: 'ЛИМОН', f: 'limon', e: '🍋', s: 'М', sf: 'm', pos: 2 },
    { w: 'КОТ', f: 'kot', e: '🐱', s: 'Т', sf: 't', pos: 3 },
    { w: 'ДОМ', f: 'dom', e: '🏠', s: 'М', sf: 'm', pos: 3 },
    { w: 'СЫР', f: 'syr', e: '🧀', s: 'Р', sf: 'r', pos: 3 },
    { w: 'ШАР', f: 'shar', e: '🎈', s: 'Р', sf: 'r', pos: 3 },
    { w: 'СТУЛ', f: 'stul', e: '🪑', s: 'Л', sf: 'l', pos: 3 },
    { w: 'СУП', f: 'sup', e: '🍲', s: 'П', sf: 'pe', pos: 3 },
    { w: 'ТИГР', f: 'tigr', e: '🐯', s: 'Р', sf: 'r', pos: 3 },
    { w: 'ПАРОВОЗ', f: 'paravoz', e: '🚂', s: 'З', sf: 'ze', pos: 3 },
  ];
  var WORDS_BASE = '/audio/words/';
  var SOUNDS_BASE = '/audio/zvuki/';
  var PHRASES_BASE = '/audio/frazy/';
  var POS_FILE = { 1: 'nachale', 2: 'seredine', 3: 'konce' };
  var RUN_LEN = 8;
  var POS_NAMES = { 1: 'в начале слова', 2: 'в середине слова', 3: 'в конце слова' };
  var POS_SHORT = { 1: 'начало', 2: 'середина', 3: 'конец' };
  var HINT_AFTER = 2; /* промахов подряд → пульс верного вагона */
  var AUTO_AFTER = 4; /* промахов подряд → груз кладём сами */

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    intro: q('[data-pz-intro]'),
    introVoice: q('[data-pz-intro-voice]'),
    start: q('[data-pz-start]'),
    game: q('[data-pz-game]'),
    count: q('[data-pz-count]'),
    task: q('[data-pz-task]'),
    sound: q('[data-pz-sound]'),
    soundLetter: q('[data-pz-sound-letter]'),
    word: q('[data-pz-word]'),
    emoji: q('[data-pz-emoji]'),
    wordText: q('[data-pz-word-text]'),
    repeat: q('[data-pz-repeat]'),
    next: q('[data-pz-next]'),
    cargo: q('[data-pz-cargo]'),
    feedback: q('[data-pz-feedback]'),
    result: q('[data-pz-result]'),
    score: q('[data-pz-score]'),
    restart: q('[data-pz-restart]'),
  };
  var wagons = Array.prototype.slice.call(root.querySelectorAll('[data-pz-wagon]'));
  var train = q('[data-pz-train]');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Удачная сцепка: состав подпрыгивает, искры от паровоза (без анимации - без искр) */
  var celebrate = function () {
    if (reduceMotion || !train) return;
    train.classList.remove('is-chug');
    void train.offsetWidth;
    train.classList.add('is-chug');
    window.setTimeout(function () { train.classList.remove('is-chug'); }, 700);
    for (var i = 0; i < 9; i++) {
      var s = document.createElement('span');
      s.className = 'parovozik__spark';
      s.textContent = ['⭐', '✨', '💫'][i % 3];
      s.style.setProperty('--dx', (20 + Math.random() * 130) + 'px');
      s.style.setProperty('--dy', (-40 - Math.random() * 90) + 'px');
      s.style.setProperty('--rot', (Math.random() * 120 - 60) + 'deg');
      s.style.animationDelay = (i * 35) + 'ms';
      train.appendChild(s);
      window.setTimeout(function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; }(s), 1400);
    }
  };

  /* ── Состояние раунда ── */
  var run = [];       /* слова этого прохода */
  var idx = 0;        /* текущее слово */
  var done = 0;       /* верно разложено */
  var misses = 0;     /* промахов подряд */
  var busy = false;   /* идёт похвала/перекладка - приём груза закрыт */
  var finished = false;
  var selected = false; /* груз «взят» тапом (режим без перетаскивания) */
  var taskToken = 0;  /* поколение озвучки задания: новый запуск перебивает старый */

  /* ── Озвучка: записи из игры, фолбэк - синтез речи ── */
  var audioCache = {};
  var currentAudio = null;
  var getAudio = function (base, file) {
    var key = base + file;
    if (!audioCache[key]) {
      var a = new Audio(base + file + '.mp3');
      a.preload = 'auto';
      audioCache[key] = a;
    }
    return audioCache[key];
  };
  var speak = function (text) {
    if (!window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      window.speechSynthesis.speak(u);
    } catch (e) { /* без синтеза остаются записи и текст */ }
  };
  var stopAudio = function () {
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  };
  /* Погасить всю озвучку: цепочку задания (токен), запись и синтез */
  var stopAllVoice = function () {
    taskToken += 1;
    stopAudio();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };
  /* Одна запись; ошибка загрузки - синтез тем же текстом. */
  var playFile = function (base, file, text, onDone) {
    var doneFlag = false;
    var token = taskToken;
    var finish = function (played) {
      if (doneFlag || token !== taskToken) return;
      doneFlag = true;
      if (onDone) onDone(played === true);
    };
    var a;
    try {
      a = getAudio(base, file);
    } catch (e) {
      if (text) speak(text);
      finish();
      return;
    }
    a.onended = function () { finish(true); };
    a.onerror = function () {
      if (doneFlag || token !== taskToken) return;
      audioCache[base + file] = null;
      if (text) speak(text);
      finish();
    };
    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          if (doneFlag || token !== taskToken) return;
          audioCache[base + file] = null;
          if (text) speak(text);
          finish();
        });
      }
      currentAudio = a;
    } catch (e) {
      if (text) speak(text);
      finish();
    }
  };
  /* Задание раунда: запись звука → слово → вопрос. Токен гасит старую цепочку. */
  var sayTask = function (round) {
    taskToken += 1;
    var token = taskToken;
    stopAudio();
    playFile(SOUNDS_BASE, round.sf, 'Звук ' + round.s, function () {
      if (token !== taskToken) return;
      window.setTimeout(function () {
        if (token !== taskToken) return;
        playFile(WORDS_BASE, round.f, round.w.toLowerCase(), function () {
          if (token !== taskToken) return;
          window.setTimeout(function () {
            if (token !== taskToken) return;
            playFile(PHRASES_BASE, 'gde-spryatalsya-zvuk', 'Где спрятался этот звук: в начале, в середине или в конце?', null);
          }, 160);
        });
      }, 160);
    });
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* блокировщик - ок */ }
    }
  };

  /* Полноэкранная видеореклама РСЯ - один раз за сессию, при повторной игре */
  var adShown = false;
  var showAdOnce = function () {
    if (adShown || !window.showFullscreenAd) return;
    adShown = true;
    window.showFullscreenAd(function () { /* реклама закрыта */ });
  };

  /* ── Рендер раунда ── */
  var clearWagons = function () {
    wagons.forEach(function (w) {
      var slot = w.querySelector('[data-pz-slot]');
      slot.textContent = '';
      slot.hidden = true;
      w.classList.remove('is-filled', 'is-hint', 'is-over', 'is-shake');
    });
  };
  var showRound = function () {
    var round = run[idx];
    misses = 0;
    busy = false;
    selected = false;
    els.cargo.classList.remove('is-selected', 'is-dragging');
    els.cargo.textContent = round.e;
    els.cargo.hidden = false;
    els.emoji.textContent = round.e;
    els.wordText.textContent = round.w;
    els.soundLetter.textContent = round.s;
    els.count.textContent = 'Слово ' + (idx + 1) + ' из ' + run.length;
    els.task.textContent = 'Куда положить груз: в какой вагон?';
    els.feedback.textContent = '';
    els.feedback.className = 'parovozik__feedback';
    els.next.hidden = true;
    els.cargo.setAttribute('aria-label', 'Груз: ' + round.w.toLowerCase() + '. Тапни и выбери вагон или перетащи');
    clearWagons();
    sayTask(round);
  };

  var startRun = function () {
    /* 2 слова «начало» + 3 «середина» + 3 «конец», порядок случайный */
    var by = { 1: [], 2: [], 3: [] };
    ROUNDS.forEach(function (r) { by[r.pos].push(r); });
    var pick = function (arr, n) {
      var copy = arr.slice();
      for (var i = copy.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = copy[i]; copy[i] = copy[j]; copy[j] = t;
      }
      return copy.slice(0, n);
    };
    run = pick(by[1], 2).concat(pick(by[2], 3), pick(by[3], 3));
    for (var i = run.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = run[i]; run[i] = run[j]; run[j] = t;
    }
    idx = 0;
    done = 0;
    finished = false;
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    showRound();
  };

  var finishRun = function () {
    finished = true;
    els.game.hidden = true;
    els.result.hidden = false;
    els.score.textContent = 'Разложено грузов: ' + done + ' из ' + run.length + '.';
    stopAudio();
    playFile(PHRASES_BASE, 'molodets-vse-gruzy-v-vagonah', 'Молодец! Все грузы в вагонах!', null);
    goal('parovozik_run');
    if (window.BukwoshaTropa) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  };

  var nextRound = function () {
    if (idx < run.length - 1) {
      idx += 1;
      showRound();
    } else {
      finishRun();
    }
  };

  /* ── Приём груза ── */
  var deliver = function (wagon, auto) {
    var round = run[idx];
    var pos = Number(wagon.getAttribute('data-pos'));
    busy = true;
    selected = false;
    stopAllVoice();
    els.cargo.classList.remove('is-selected');
    wagons.forEach(function (w) { w.classList.remove('is-hint', 'is-over'); });

    if (pos === round.pos) {
      done += 1;
      var slot = wagon.querySelector('[data-pz-slot]');
      slot.textContent = round.e;
      slot.hidden = false;
      wagon.classList.add('is-filled');
      celebrate();
      els.cargo.hidden = true;
      els.task.textContent = 'Груз в вагоне: ' + POS_NAMES[pos] + '!';
      els.feedback.textContent = '✅ Верно! Звук ' + round.s + ' — ' + POS_NAMES[pos] + '.';
      els.feedback.className = 'parovozik__feedback parovozik__feedback--ok';
      els.next.hidden = false;
      stopAudio();
      var myTask = taskToken;
      var praiseFile = auto ? 'kladem-gruz-v-vagon-verno' : 'verno-gruz-v-' + POS_FILE[pos];
      var praiseText = auto ? 'Кладём груз в этот вагон. Верно!' : 'Верно! Груз ' + POS_NAMES[pos] + '.';
      playFile(PHRASES_BASE, praiseFile, praiseText, function () {
        window.setTimeout(function () {
          if (myTask !== taskToken) return;
          playFile(WORDS_BASE, round.f, round.w.toLowerCase(), null);
        }, 300);
      });
    } else {
      misses += 1;
      wagon.classList.add('is-shake');
      window.setTimeout(function () { wagon.classList.remove('is-shake'); }, 500);
      if (misses >= AUTO_AFTER) {
        /* Не наказываем: правильный вагон находим сами */
        var right = wagons.filter(function (w) {
          return Number(w.getAttribute('data-pos')) === round.pos;
        })[0];
        deliver(right, true);
        return;
      }
      els.task.textContent = 'Это вагон «' + POS_SHORT[pos] + '». Слушай задание ещё раз!';
      els.feedback.textContent = '❌ Не тот вагон. Попробуй ещё!';
      els.feedback.className = 'parovozik__feedback parovozik__feedback--miss';
      var repeatSound = misses >= HINT_AFTER;
      playFile(PHRASES_BASE, 'ne-tot-vagon-popytay-eshchyo', 'Не тот вагон! Попробуй ещё.', function (played) {
        // Только после конца записи. При ошибке вслух ещё читается резервная фраза.
        if (played && repeatSound) playFile(SOUNDS_BASE, round.sf, 'Звук ' + round.s, null);
      });
      if (repeatSound) {
        var rightWagon = wagons.filter(function (w) {
          return Number(w.getAttribute('data-pos')) === round.pos;
        })[0];
        rightWagon.classList.add('is-hint');
        els.feedback.textContent = '💡 Слушай звук ещё раз и найди его вагон.';
      }
      busy = false;
    }
  };

  /* ── Перетаскивание груза (Pointer Events) + тап-режим ── */
  var dragGhost = null;
  var dragMoved = false;
  var dragStart = null;

  var pointOverWagon = function (x, y) {
    var under = document.elementFromPoint(x, y);
    return under ? under.closest('[data-pz-wagon]') : null;
  };
  var endDragVisual = function () {
    if (dragGhost && dragGhost.parentNode) dragGhost.parentNode.removeChild(dragGhost);
    dragGhost = null;
    els.cargo.classList.remove('is-dragging');
    wagons.forEach(function (w) { w.classList.remove('is-over'); });
  };
  els.cargo.addEventListener('pointerdown', function (e) {
    if (busy || finished || els.cargo.hidden) return;
    dragMoved = false;
    dragStart = { x: e.clientX, y: e.clientY };
    try { els.cargo.setPointerCapture(e.pointerId); } catch (err) { /* ок */ }
  });
  els.cargo.addEventListener('pointermove', function (e) {
    if (!dragStart || busy || finished) return;
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    if (!dragMoved && Math.abs(dx) + Math.abs(dy) < 8) return;
    dragMoved = true;
    selected = false;
    els.cargo.classList.remove('is-selected');
    if (!dragGhost) {
      dragGhost = els.cargo.cloneNode(true);
      dragGhost.className = 'parovozik__cargo parovozik__cargo--ghost';
      dragGhost.setAttribute('aria-hidden', 'true');
      document.body.appendChild(dragGhost);
      els.cargo.classList.add('is-dragging');
    }
    dragGhost.style.left = e.clientX + 'px';
    dragGhost.style.top = e.clientY + 'px';
    var over = pointOverWagon(e.clientX, e.clientY);
    wagons.forEach(function (w) {
      w.classList.toggle('is-over', w === over);
    });
  });
  els.cargo.addEventListener('pointerup', function (e) {
    if (!dragStart || busy || finished) { dragStart = null; return; }
    var wasDrag = dragMoved;
    dragStart = null;
    if (wasDrag) {
      endDragVisual();
      var over = pointOverWagon(e.clientX, e.clientY);
      if (over && !busy) deliver(over, false);
      return;
    }
    /* Малый сдвиг = тап: груз «взяли», теперь тапают вагон */
    selected = !selected;
    els.cargo.classList.toggle('is-selected', selected);
    els.task.textContent = selected
      ? 'Груз взят! Теперь тапни по вагону: начало, середина или конец.'
      : 'Куда положить груз: в какой вагон?';
    if (selected) {
      stopAllVoice();
      playFile(SOUNDS_BASE, run[idx].sf, 'Звук ' + run[idx].s, null);
    }
  });
  els.cargo.addEventListener('pointercancel', function () {
    dragStart = null;
    endDragVisual();
  });
  /* Клавиатура: Enter/пробел «берут» груз (click с мышью не сюда -
     тап обрабатывают pointer-события, иначе получится двойной выбор) */
  els.cargo.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (busy || finished || els.cargo.hidden) return;
    e.preventDefault();
    selected = !selected;
    els.cargo.classList.toggle('is-selected', selected);
    els.task.textContent = selected
      ? 'Груз взят! Теперь выбери вагон клавишей Enter: начало, середина или конец.'
      : 'Куда положить груз: в какой вагон?';
    if (selected) {
      stopAllVoice();
      playFile(SOUNDS_BASE, run[idx].sf, 'Звук ' + run[idx].s, null);
    }
  });
  /* Вагон: принимает выбранный тапом груз; сам по себе - подсказка-название */
  wagons.forEach(function (w) {
    w.addEventListener('click', function () {
      if (busy || finished) return;
      if (selected) { deliver(w, false); return; }
      var pos = Number(w.getAttribute('data-pos'));
      els.task.textContent = 'Вагон «' + POS_SHORT[pos] + '»: звук ' + POS_NAMES[pos] + '.';
      stopAllVoice();
      playFile(PHRASES_BASE, 'zvuk', 'Звук', function () {
        playFile(PHRASES_BASE, 'v-' + POS_FILE[pos] + '-slova', POS_NAMES[pos], null);
      });
    });
  });

  /* ── Кнопки ── */
  if (els.introVoice) {
    els.introVoice.addEventListener('click', function () {
      stopAllVoice();
      playFile(PHRASES_BASE, 'logopediya-parovozik-title', 'Паровоз привёз грузы', function () {
        playFile(
          PHRASES_BASE,
          'logopediya-parovozik-intro',
          'В каждом грузе спрятался звук. Слушай задание и положи груз в нужный вагон: начало, середина или конец.',
          null,
        );
      });
    });
  }
  els.start.addEventListener('click', function () {
    goal('parovozik_start');
    startRun();
  });
  els.restart.addEventListener('click', function () {
    showAdOnce();
    startRun();
  });
  els.next.addEventListener('click', function () {
    stopAllVoice();
    nextRound();
  });
  els.repeat.addEventListener('click', function () {
    sayTask(run[idx]);
  });
  els.sound.addEventListener('click', function () {
    if (finished) return;
    stopAllVoice();
    playFile(SOUNDS_BASE, run[idx].sf, 'Звук ' + run[idx].s, null);
  });
  els.word.addEventListener('click', function () {
    if (finished) return;
    stopAllVoice();
    playFile(WORDS_BASE, run[idx].f, run[idx].w.toLowerCase(), null);
  });

  /* Страница скрыта - гасим звук (как на всём сайте: AppState-аналог) */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllVoice();
  });
})();
