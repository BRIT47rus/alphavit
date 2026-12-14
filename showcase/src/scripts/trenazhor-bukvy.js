/* Тренажёр букв для путаемых пар (2026-12-14): показываем слово с картинкой,
   ребёнок выбирает правильную букву из двух. Озвучка слова — системный синтез
   речи (SpeechSynthesis, ru-RU). Один раунд — 7 слов (3-4 на каждую букву из пары,
   перемешаны). Без зависимостей; без JS страница остаётся с описанием тренажёра. */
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
      hint: 'У буквы Б палочка слева, у буквы Д — справа.'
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
      hint: 'У буквы Ш три зубчика, у буквы Щ — четыре, с хвостиком справа.'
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
          { word: 'Йорж',   emoji: '🐟' },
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
      hint: 'У буквы З два полукруга справа, у буквы В — тоже два, но буква В уже.'
    }
  };

  var data = PAIRS[PAIR_KEY];
  if (!data) return;

  var ROUND_SIZE = 7;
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

  /* ── Формируем раунд: поровну из каждой буквы, перемешиваем. ── */
  var buildRound = function () {
    var letters = data.letters;
    var perLetter = Math.floor(ROUND_SIZE / letters.length);
    var extra = ROUND_SIZE - perLetter * letters.length;
    var items = [];
    for (var i = 0; i < letters.length; i++) {
      var pool = shuffle(data.words[letters[i]]);
      var take = perLetter + (i < extra ? 1 : 0);
      for (var j = 0; j < take && j < pool.length; j++) {
        items.push({ letter: letters[i], word: pool[j].word, emoji: pool[j].emoji });
      }
    }
    return shuffle(items);
  };

  /* ── Озвучка: системный синтез речи. ── */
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
    setTimeout(function () { speak(item.word); }, 150);
  };

  /* ── Финальный экран. ── */
  var showResult = function () {
    els.game.hidden = true;
    els.result.hidden = false;
    els.score.textContent = 'Вы ответили правильно на ' + score + ' из ' + sequence.length + ' вопросов.';
    if (score === sequence.length) {
      els.result.querySelector('h3').textContent = 'Отлично!';
    } else if (score >= Math.ceil(sequence.length * 0.7)) {
      els.result.querySelector('h3').textContent = 'Молодец!';
    } else {
      els.result.querySelector('h3').textContent = 'Хорошая попытка!';
    }
    speak('Молодец! Ты ответил правильно на ' + score + ' из ' + sequence.length);
  };

  /* ── Обработка выбора. ── */
  var handleChoice = function (chosen) {
    if (locked) return;
    locked = true;
    var item = sequence[idx];
    var correct = chosen === item.letter;
    if (correct) score++;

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

    if (correct) {
      speak('Верно! ' + item.word);
    } else {
      speak('Это ' + item.word + ', буква ' + item.letter);
    }

    /* Переход к следующему слову через паузу. */
    setTimeout(function () {
      choices.forEach(function (b) {
        b.classList.remove('trainer-bukvy__choice--correct', 'trainer-bukvy__choice--wrong');
      });
      idx++;
      showCurrent();
    }, 1600);
  };

  /* ── Старт / рестарт. ── */
  var startRound = function () {
    sequence = buildRound();
    idx = 0;
    score = 0;
    els.intro.hidden = true;
    els.result.hidden = true;
    els.game.hidden = false;
    showCurrent();
  };

  /* ── События. ── */
  els.start.addEventListener('click', startRound);
  els.restart.addEventListener('click', startRound);

  choices.forEach(function (btn) {
    btn.addEventListener('click', function () {
      handleChoice(btn.getAttribute('data-trainer-choice'));
    });
  });

  els.listen.addEventListener('click', function () {
    if (idx < sequence.length) speak(sequence[idx].word);
  });
})();
