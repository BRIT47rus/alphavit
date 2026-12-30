/* Тренажёр букв: ребёнок выбирает первую букву слова. 7 слов или 3 для повторения.
   Без letter-pairs.js по-прежнему можно пройти обычный раунд. */
(function () {
  'use strict';
  var root = document.querySelector('[data-trainer-bukvy]');
  if (!root) return;

  var PAIR_KEY = root.getAttribute('data-pair') || '';

  /* ── Данные для каждой пары букв.
     Каждая запись: { letter, word, emoji } — буква, слово, эмодзи-картинка.
     Раунд = 7 слов, поровну из каждой группы (3+4 или 4+3). */
  var PAIRS = {
    'б-д': {
      letters: ['Б', 'Д'],
      words: {
        'Б': [
          { word: 'Бабочка', emoji: '🦋' },
          { word: 'Банан',   emoji: '🍌' },
          { word: 'Барабан', emoji: '🥁' },
          { word: 'Белка',   emoji: '🐿️' }
        ],
        'Д': [
          { word: 'Дом',       emoji: '🏠' },
          { word: 'Дельфин',   emoji: '🐬' },
          { word: 'Девочка',   emoji: '👧' },
          { word: 'Динозавр',  emoji: '🦕' }
        ]
      },
      hint: 'У Б сверху полочка, а у Д внизу две ножки.'
    },
    'п-т': {
      letters: ['П', 'Т'],
      words: {
        'П': [
          { word: 'Пингвин',  emoji: '🐧' },
          { word: 'Петух',    emoji: '🐓' },
          { word: 'Помидор',  emoji: '🍅' },
          { word: 'Паровоз',  emoji: '🚂' }
        ],
        'Т': [
          { word: 'Тигр',      emoji: '🐯' },
          { word: 'Торт',      emoji: '🎂' },
          { word: 'Телефон',   emoji: '📱' },
          { word: 'Туча',      emoji: '☁️' }
        ]
      },
      hint: 'У буквы П две ножки снизу, у буквы Т — одна ножка и перекладина сверху.'
    },
    'ш-щ': {
      letters: ['Ш', 'Щ'],
      words: {
        'Ш': [
          { word: 'Шарики', emoji: '🎈' },
          { word: 'Шапка',  emoji: '🧢' },
          { word: 'Шкаф',   emoji: '🚪' },
          { word: 'Шум',    emoji: '📢' }
        ],
        'Щ': [
          { word: 'Щенок',   emoji: '🐶' },
          { word: 'Щётка',   emoji: '🪥' },
          { word: 'Щипцы',   emoji: '🔧' },
          { word: 'Щука',    emoji: '🐟' }
        ]
      },
      hint: 'У Щ внизу справа есть хвостик. У Ш нижняя линия ровная.'
    },
    'е-ё': {
      letters: ['Е', 'Ё'],
      words: {
        'Е': [
          { word: 'Енот',     emoji: '🦝' },
          { word: 'Ель',      emoji: '🌲' },
          { word: 'Ежевика',  emoji: '🫐' },
          { word: 'Еда',      emoji: '🍽️' }
        ],
        'Ё': [
          { word: 'Ёжик',  emoji: '🦔' },
          { word: 'Ёлка',  emoji: '🎄' },
          { word: 'Ёмкость', emoji: '🫙' },
          { word: 'Ёлочка', emoji: '🎄' }
        ]
      },
      hint: 'У буквы Ё есть две точки сверху, у буквы Е — нет.'
    },
    'и-й': {
      letters: ['И', 'Й'],
      words: {
        'И': [
          { word: 'Индюк',    emoji: '🦃' },
          { word: 'Игла',     emoji: '🪡' },
          { word: 'Ива',      emoji: '🌳' },
          { word: 'Игрушка',  emoji: '🧸' }
        ],
        'Й': [
          { word: 'Йогурт', emoji: '🥛' },
          { word: 'Йод',    emoji: '💊' },
          { word: 'Йо-йо',  emoji: '🪀' }
        ]
      },
      hint: 'У буквы Й есть хвостик-дужка сверху, у буквы И — нет.'
    },
    'з-в': {
      letters: ['З', 'В'],
      words: {
        'З': [
          { word: 'Заяц',    emoji: '🐰' },
          { word: 'Зонт',    emoji: '☂️' },
          { word: 'Звезда',  emoji: '⭐' },
          { word: 'Зебра',   emoji: '🦓' }
        ],
        'В': [
          { word: 'Воробей',   emoji: '🐦' },
          { word: 'Велосипед', emoji: '🚲' },
          { word: 'Вода',      emoji: '💧' },
          { word: 'Ваза',      emoji: '🏺' }
        ]
      },
      hint: 'У В слева есть палочка. У З слева просвет.'
    }
  };

  var data = PAIRS[PAIR_KEY];
  if (!data) return;

  var progress = window.BukwoshaLetterPairs;
  var pairLabel = data.letters.join(' и ');
  var els = {
    intro:   root.querySelector('[data-trainer-intro]'),
    game:    root.querySelector('[data-trainer-game]'),
    result:  root.querySelector('[data-trainer-result]'),
    start:   root.querySelector('[data-trainer-start]'),
    emoji:   root.querySelector('[data-trainer-emoji]'),
    word:    root.querySelector('[data-trainer-word]'),
    listen:  root.querySelector('[data-trainer-listen]'),
    counter: root.querySelector('[data-trainer-counter]'),
    feedback:root.querySelector('[data-trainer-feedback]'),
    score:   root.querySelector('[data-trainer-score]'),
    restart: root.querySelector('[data-trainer-restart]')
  };
  var choices = root.querySelectorAll('[data-trainer-choice]');

  var sequence = [];
  var idx = 0;
  var score = 0;
  var misses = [0, 0];
  var locked = false;

  /* ── Перемешивание (Fisher-Yates). ── */
  var shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  /* В коротком раунде чаще встречается нужная буква, вторая тоже обязательна. */
  var buildRound = function (focus) {
    var letters = data.letters;
    var items = [];
    for (var i = 0; i < letters.length; i++) {
      var pool = shuffle(data.words[letters[i]]);
      var take = focus == null ? (i === 0 ? 4 : 3) : (i === focus ? 2 : 1);
      for (var j = 0; j < take && j < pool.length; j++) {
        items.push({ letter: letters[i], word: pool[j].word, emoji: pool[j].emoji });
      }
    }
    return shuffle(items);
  };

  /* ── Озвучка: записи из игры (/audio/words, /audio/bukvi, /audio/frazy),
     при ошибке загрузки - системный синтез речи (ru-RU). ── */
  var WORD_FILE = {
    'Бабочка': 'babochka', 'Банан': 'banan', 'Барабан': 'baraban', 'Белка': 'belka',
    'Дом': 'dom', 'Дельфин': 'delfin', 'Девочка': 'devochka', 'Динозавр': 'dinozavr',
    'Пингвин': 'pingvin', 'Петух': 'petuh', 'Помидор': 'pomidor', 'Паровоз': 'paravoz',
    'Тигр': 'tigr', 'Торт': 'tort', 'Телефон': 'telefon', 'Туча': 'tucha',
    'Шарики': 'shariki', 'Шапка': 'shapka', 'Шкаф': 'shkaf', 'Шум': 'shum',
    'Щенок': 'shenok', 'Щётка': 'shetka', 'Щипцы': 'shchiptsy', 'Щука': 'shuka',
    'Енот': 'enot', 'Ель': 'el', 'Ежевика': 'ejevika', 'Еда': 'eda',
    'Ёжик': 'ejik', 'Ёлка': 'elka', 'Ёмкость': 'emkost', 'Ёлочка': 'elochka',
    'Индюк': 'induk', 'Игла': 'igla', 'Ива': 'iva', 'Игрушка': 'igrushka',
    'Йогурт': 'yogurt', 'Йод': 'yod', 'Йо-йо': 'yoyo',
    'Заяц': 'zayaz', 'Зонт': 'zont', 'Звезда': 'zvezda', 'Зебра': 'zebra',
    'Воробей': 'vorobey', 'Велосипед': 'velosiped', 'Вода': 'voda', 'Ваза': 'vaza'
  };
  var LETTER_FILE = {
    'Б': 'b', 'Д': 'd', 'П': 'pe', 'Т': 't', 'Ш': 'sha', 'Щ': 'sh',
    'Е': 'e', 'Ё': 'yo', 'И': 'i', 'Й': 'iii', 'З': 'ze', 'В': 'v'
  };
  var wordStep = function (word) { return ['/audio/words/' + WORD_FILE[word] + '.mp3', word.toLowerCase()]; };
  var letterStep = function (letter) { return ['/audio/bukvi/' + LETTER_FILE[letter] + '.mp3', letter]; };
  var phraseStep = function (file, text) { return ['/audio/frazy/' + file + '.mp3', text]; };

  var speak = function (text) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтез недоступен — тренажёр работает без звука */ }
  };

  var clipEl = null;
  var voiceSeq = 0;
  var stopVoice = function () {
    voiceSeq += 1;
    if (clipEl) { clipEl.pause(); clipEl = null; }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* молча */ }
  };
  /* Одна запись; ошибка загрузки - синтез тем же текстом, и цепочка идёт дальше. */
  var clip = function (src, text, onDone) {
    var done = false;
    var fin = function () { if (!done) { done = true; onDone(); } };
    var a;
    try { a = new Audio(src); } catch (e) { speak(text); fin(); return; }
    clipEl = a;
    a.onended = fin;
    a.onerror = function () { speak(text); fin(); };
    var p = a.play();
    if (p && p.catch) p.catch(function () { speak(text); fin(); });
  };
  /* Цепочка записей («Это» → слово → «буква» → название буквы). Новая цепочка гасит старую. */
  var playSeq = function (steps, onDone) {
    stopVoice();
    var my = voiceSeq;
    var i = 0;
    var next = function () {
      if (my !== voiceSeq) return;
      if (i >= steps.length) { if (onDone) onDone(); return; }
      var s = steps[i];
      i += 1;
      clip(s[0], s[1], next);
    };
    next();
  };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopVoice();
  });

  /* ── Показать текущее слово. ── */
  var showCurrent = function () {
    if (idx >= sequence.length) { showResult(); return; }
    var item = sequence[idx];
    els.emoji.textContent = item.emoji;
    els.word.textContent = item.word;
    els.counter.textContent = (idx + 1) + ' из ' + sequence.length;
    els.feedback.textContent = '';
    els.feedback.className = 'trainer-bukvy__feedback';
    locked = false;
    /* Авто-озвучка при показе нового слова (небольшая задержка после смены). */
    setTimeout(function () {
      if (!locked && sequence[idx] === item && !document.hidden) playSeq([wordStep(item.word)]);
    }, 150);
  };

  function quickButton(before) {
    var button = document.createElement('button');
    button.className = 'btn btn-cta';
    button.type = 'button';
    button.textContent = 'Повторить · 3 слова';
    button.setAttribute('data-trainer-repeat', '');
    button.addEventListener('click', function () {
      var last = progress && progress.read(PAIR_KEY);
      startRound(last && last.focus != null ? last.focus : 0);
    });
    before.before(button);
    return button;
  }

  var shortStart = quickButton(els.start);
  var shortRestart = quickButton(els.restart);
  var hint = document.createElement('p');
  hint.className = 'pair-hint';
  els.intro.firstElementChild.after(hint);
  var reportLink = document.createElement('a');
  reportLink.href = '/otchet/#letter-pairs';
  reportLink.className = 'btn btn--outline';
  reportLink.textContent = 'Отчёт для родителей';
  els.restart.after(reportLink);
  els.start.textContent = 'Начать · 7 слов';
  els.restart.textContent = 'Ещё раз · 7 слов';

  function offerRepeat(button, full, last) {
    button.hidden = !last || last.focus == null;
    full.classList.toggle('btn-cta', button.hidden);
    full.classList.toggle('btn--outline', !button.hidden);
  }
  function refreshIntro() {
    var last = progress && progress.read(PAIR_KEY);
    offerRepeat(shortStart, els.start, last);
    hint.hidden = shortStart.hidden;
    hint.textContent = 'Вспомним ' + pairLabel + '? ' + data.hint;
  }
  refreshIntro();
  window.addEventListener('storage', refreshIntro);
  window.addEventListener('pageshow', refreshIntro);

  function centerTrainer() {
    var panel = els.game.hidden ? els.result : els.game;
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
    if (panel.scrollIntoView) panel.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  /* ── Финальный экран. ── */
  var showResult = function () {
    els.game.hidden = true;
    els.result.hidden = false;
    var outcome = progress && progress.finish(PAIR_KEY, sequence.length, misses);
    var last = outcome && outcome.result;
    offerRepeat(shortRestart, els.restart, last);
    var message = pairLabel + '. С первого раза ' + score + ' из ' + sequence.length + '.';
    if (last && last.before) message += ' Уже увереннее!';
    if (!shortRestart.hidden) message += ' ' + data.hint;
    if (outcome && !outcome.saved) message += ' Браузер не смог сохранить итог для отчёта.';
    els.score.textContent = message;
    if (score === sequence.length) {
      els.result.querySelector('h3').textContent = 'Отлично!';
    } else if (score >= Math.ceil(sequence.length * 0.7)) {
      els.result.querySelector('h3').textContent = 'Молодец!';
    } else {
      els.result.querySelector('h3').textContent = 'Хорошая попытка!';
    }
    var praise = score === sequence.length ? ['otlichno', 'Отлично!']
      : (score >= Math.ceil(sequence.length * 0.7) ? ['molodec', 'Молодец!'] : ['horoshaya-popytka', 'Хорошая попытка!']);
    playSeq([phraseStep(praise[0], praise[1])]);
    centerTrainer();
    if (window.BukwoshaTropa && sequence.length === 7) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  };

  /* ── Обработка выбора. ── */
  var handleChoice = function (chosen) {
    if (locked || els.game.hidden) return;
    locked = true;
    var item = sequence[idx];
    var correct = chosen === item.letter;
    if (correct) score++;
    else misses[data.letters.indexOf(item.letter)]++;

    var btn = root.querySelector('[data-trainer-choice="' + chosen + '"]');
    if (btn) btn.classList.add(correct ? 'trainer-bukvy__choice--correct' : 'trainer-bukvy__choice--wrong');

    /* Подсветим правильную кнопку, если ошибся. */
    if (!correct) {
      var rightBtn = root.querySelector('[data-trainer-choice="' + item.letter + '"]');
      if (rightBtn) rightBtn.classList.add('trainer-bukvy__choice--correct');
    }

    els.feedback.textContent = correct
      ? 'Верно! ' + item.word + ' — на букву ' + item.letter
      : 'Это ' + item.word + ' — на букву ' + item.letter + '. ' + (data.hint || '');
    els.feedback.className = 'trainer-bukvy__feedback trainer-bukvy__feedback--' + (correct ? 'ok' : 'miss');

    /* Следующее слово - когда договорила фраза про ответ (запасной таймер на случай тишины). */
    var advanced = false;
    var advance = function () {
      if (advanced) return;
      advanced = true;
      setTimeout(function () {
        choices.forEach(function (b) {
          b.classList.remove('trainer-bukvy__choice--correct', 'trainer-bukvy__choice--wrong');
        });
        idx++;
        showCurrent();
      }, 600);
    };
    if (correct) {
      playSeq([phraseStep('verno', 'Верно!'), wordStep(item.word)], advance);
    } else {
      playSeq([phraseStep('eto', 'Это'), wordStep(item.word), phraseStep('bukva', 'буква'), letterStep(item.letter)], advance);
    }
    setTimeout(advance, 6000);
  };

  /* ── Старт / рестарт. ── */
  var startRound = function (focus) {
    sequence = buildRound(focus);
    idx = 0;
    score = 0;
    misses = [0, 0];
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    showCurrent();
    centerTrainer();
  };

  /* ── События. ── */
  els.start.addEventListener('click', function () { startRound(); });
  els.restart.addEventListener('click', function () { startRound(); });

  choices.forEach(function (btn) {
    btn.addEventListener('click', function () {
      handleChoice(btn.getAttribute('data-trainer-choice'));
    });
  });

  els.listen.addEventListener('click', function () {
    if (!locked && idx < sequence.length) playSeq([wordStep(sequence[idx].word)]);
  });
})();
