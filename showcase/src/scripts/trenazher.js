/* Тренажёр чтения по слогам (2026-12-08): слова трёх уровней, слоги подсвечены.
   Озвучка (2026-12-08, вечер): записи голосом из игры «Буквоша»
   (/audio/slogi/*.mp3 - копия набора assets/audio/slogi из Expo-игры).
   Склад звучит записью при нажатии, «Послушать слово» играет склады по цепочке
   (как в кубиках Зайцева). Если запись не загрузилась (офлайн, старый кэш) -
   фолбэк на системный синтез речи браузера (ru-RU). Один проход уровня -
   8-10 слов, 3-5 минут. Без зависимостей; без JS страница остаётся со списком слов. */
(function () {
  'use strict';
  var root = document.querySelector('[data-trainer]');
  if (!root) return;

  /* Каждый склад - [как выглядит на экране, файл в /audio/slogi/ без .mp3].
     Целые слова уровня 1 - записи-слова из того же набора (dom, kot...). */
  var WORDS = [
    [
      [['ДОМ', 'dom']],
      [['КОТ', 'kot']],
      [['КИТ', 'kit']],
      [['СЛОН', 'slon']],
      [['ГРИБ', 'grib']],
      [['СТУЛ', 'stul']],
      [['СЫР', 'syr']],
      [['ТИГР', 'tigr']],
    ],
    [
      [['МА', 'ma'], ['МА', 'ma']],
      [['РА', 'ra'], ['МА', 'ma']],
      [['КО', 'ko'], ['ЗА', 'za']],
      [['ЛУ', 'lu'], ['НА', 'na']],
      [['КА', 'ka'], ['ША', 'sha']],
      [['ЛИ', 'li'], ['СА', 'sa']],
      [['ЗИ', 'zi'], ['МА', 'ma']],
      [['ШУ', 'shu'], ['БА', 'ba']],
      [['НО', 'no'], ['ГА', 'ga']],
      [['ГРУ', 'gru'], ['ША', 'sha']],
    ],
    [
      [['КО', 'ko'], ['РО', 'ro'], ['ВА', 'va']],
      [['СО', 'so'], ['БА', 'ba'], ['КА', 'ka']],
      [['МО', 'mo'], ['ЛО', 'lo'], ['КО', 'ko']],
      [['МА', 'ma'], ['ЛИ', 'li'], ['НА', 'na']],
      [['ГО', 'go'], ['ЛО', 'lo'], ['ВА', 'va']],
      [['РА', 'ra'], ['КЕ', 'ke'], ['ТА', 'ta']],
      [['ЛО', 'lo'], ['ПА', 'pa'], ['ТА', 'ta']],
      [['МА', 'ma'], ['ШИ', 'shi'], ['НА', 'na']],
    ],
  ];
  var LEVEL_NAMES = ['3-4 буквы', '2 слога', '3 слога'];
  var AUDIO_BASE = '/audio/slogi/';

  var wordEl = root.querySelector('[data-trainer-word]');
  var sylEl = root.querySelector('[data-trainer-syl]');
  var countEl = root.querySelector('[data-trainer-count]');
  var doneEl = root.querySelector('[data-trainer-done]');
  var restartRow = root.querySelector('[data-trainer-restart]');
  var tabs = root.querySelectorAll('[data-level]');

  var level = 0;
  var idx = 0;
  var saidWords = 0;
  /* Цепочка складов: поколение вызова. Новый запуск перебивает старую цепочку. */
  var playToken = 0;
  var audioCache = {};
  var currentAudio = null;
  /* «Читаем вместе» (2026-12-16): части большого слова и кнопки-склады,
     которые подсвечиваются, пока звучит их запись. */
  var partEls = [];
  var sylBtns = [];

  var getAudio = function (file) {
    if (!audioCache[file]) {
      var a = new Audio(AUDIO_BASE + file + '.mp3');
      a.preload = 'auto';
      audioCache[file] = a;
    }
    return audioCache[file];
  };

  /* Фолбэк: системный синтез речи. Записи играют как есть (rate 1),
     питч и громкость кодом не меняются. onDone - когда речь закончилась
     (подсветка склада живёт, пока звучит голос). */
  var speakFallback = function (text, onDone) {
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      window.speechSynthesis.cancel();
      var done = false;
      var finish = function () { if (done) return; done = true; if (onDone) onDone(); };
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    } catch (e) {
      /* без синтеза и без записей тренажёр остаётся текстовым */
      if (onDone) onDone();
    }
  };

  var clearPlaying = function () {
    partEls.forEach(function (el) { el.classList.remove('trainer__part--playing'); });
    sylBtns.forEach(function (el) {
      el.classList.remove('trainer__syl-btn--playing');
      el.removeAttribute('aria-current');
    });
  };

  var setPlaying = function (i) {
    clearPlaying();
    if (partEls[i]) partEls[i].classList.add('trainer__part--playing');
    if (sylBtns[i]) {
      sylBtns[i].classList.add('trainer__syl-btn--playing');
      sylBtns[i].setAttribute('aria-current', 'true');
    }
  };

  var stopAll = function () {
    playToken += 1;
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ок */ }
    clearPlaying();
  };

  /* Один склад: запись, при ошибке загрузки - синтез. */
  var playFile = function (file, text, onDone) {
    var a;
    try {
      a = getAudio(file);
    } catch (e) {
      speakFallback(text, onDone);
      return;
    }
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      if (onDone) onDone();
    };
    a.onended = finish;
    a.onerror = function () {
      audioCache[file] = null; /* битый кэш: в следующий раз снова new Audio */
      speakFallback(text, finish);
    };
    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          audioCache[file] = null;
          speakFallback(text, finish);
        });
      }
      currentAudio = a;
    } catch (e) {
      speakFallback(text, finish);
    }
  };

  /* Цепочка складов: слово по складам, пауза между складами ~120 мс.
     Пока звучит склад - подсвечивается его часть в слове и кнопка-склад. */
  var playChain = function (parts, token) {
    var i = 0;
    var step = function () {
      if (token !== playToken) return; /* перебито новым нажатием */
      if (i >= parts.length) { clearPlaying(); return; }
      var part = parts[i];
      var partIndex = i;
      i += 1;
      setPlaying(partIndex);
      playFile(part[1], part[0].toLowerCase(), function () {
        setTimeout(function () { step(); }, 120);
      });
    };
    step();
  };

  var preloadLevel = function () {
    WORDS[level].forEach(function (word) {
      word.forEach(function (part) {
        if (!audioCache[part[1]]) {
          try {
            var a = getAudio(part[1]);
            a.load();
          } catch (e) { /* ленивая загрузка при первом тапе */ }
        }
      });
    });
  };

  var sayWord = function () {
    var parts = WORDS[level][idx];
    stopAll();
    var token = playToken;
    playChain(parts, token);
    saidWords += 1;
    if (saidWords === 8) {
      if (typeof window.ym === 'function') {
        window.ym(114364041, 'reachGoal', 'trenazher_round', { level: LEVEL_NAMES[level] });
      }
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.step('read'); } catch (e) { /* ок */ }
      }
    }
  };

  var render = function () {
    var list = WORDS[level];
    var word = list[idx];
    /* Слово разбито на части-склады: при чтении подсвечивается звучащая. */
    wordEl.textContent = '';
    partEls = [];
    word.forEach(function (part) {
      var span = document.createElement('span');
      span.className = 'trainer__part';
      span.textContent = part[0];
      wordEl.appendChild(span);
      partEls.push(span);
    });
    wordEl.setAttribute('aria-label', 'Слово для чтения: ' + word.map(function (p) { return p[0]; }).join(''));
    /* Склады - крупные кнопки-«клавиши»: по нажатию склад звучит записью. */
    sylEl.innerHTML = '';
    sylBtns = [];
    word.forEach(function (part, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'trainer__syl-btn';
      b.textContent = part[0];
      b.setAttribute('aria-label', 'Слог ' + part[0]);
      b.addEventListener('click', function () {
        stopAll();
        var token = playToken;
        setPlaying(i);
        playFile(part[1], part[0].toLowerCase(), function () {
          if (token === playToken) clearPlaying();
        });
      });
      sylEl.appendChild(b);
      sylBtns.push(b);
    });
    countEl.textContent = 'Уровень «' + LEVEL_NAMES[level] + '»: слово ' + (idx + 1) + ' из ' + list.length;
    Array.prototype.forEach.call(tabs, function (t) {
      t.setAttribute('aria-selected', Number(t.getAttribute('data-level')) === level ? 'true' : 'false');
    });
  };

  var next = function () {
    var list = WORDS[level];
    if (idx < list.length - 1) {
      idx += 1;
      render();
    } else {
      doneEl.hidden = false;
      restartRow.hidden = false;
      countEl.textContent = 'Уровень «' + LEVEL_NAMES[level] + '» пройден';
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.step('read'); } catch (e) { /* ок */ }
      }
      var praiseText = 'Молодец! Уровень пройден.';
      var praise = new Audio('/audio/frazy/molodets-uroven-proyden.mp3');
      praise.onerror = function () { speakFallback(praiseText); };
      var praiseP = praise.play();
      if (praiseP && praiseP.catch) praiseP.catch(function () { speakFallback(praiseText); });
      currentAudio = praise;
    }
  };

  /* Полноэкранная видеореклама РСЯ при первом взаимодействии (2026-12-11):
     один раз за сессию — при первом переключении уровня или первом нажатии
     «Послушать слово». Используется window.showFullscreenAd из ad-fullscreen.js. */
  var adShown = false;
  var showAdOnce = function () {
    if (adShown || !window.showFullscreenAd) return;
    adShown = true;
    window.showFullscreenAd(function () { /* реклама закрыта, можно продолжать */ });
  };

  root.querySelector('[data-trainer-say]').addEventListener('click', function () {
    showAdOnce();
    sayWord();
  });
  root.querySelector('[data-trainer-next]').addEventListener('click', function () {
    stopAll();
    next();
  });
  root.querySelector('[data-trainer-restart-btn]').addEventListener('click', function () {
    stopAll();
    idx = 0;
    saidWords = 0;
    render();
  });

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function () {
      showAdOnce();
      level = Number(t.getAttribute('data-level'));
      idx = 0;
      saidWords = 0;
      stopAll();
      render();
      preloadLevel();
    });
  });

  render();
  preloadLevel();
})();
