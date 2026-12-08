/* Тренажёр чтения по слогам (2026-12-08): слова трёх уровней, слоги подсвечены,
   озвучка - системный синтез речи браузера (ru-RU). Один проход уровня - 8 слов,
   3-5 минут. Без зависимостей; без JS страница остаётся со списком слов. */
(function () {
  'use strict';
  var root = document.querySelector('[data-trainer]');
  if (!root) return;

  var WORDS = [
    [['ДОМ'], ['КОТ'], ['КИТ'], ['СУП'], ['РАК'], ['СОК'], ['ЛЕС'], ['ЛУК']],
    [['МА', 'МА'], ['КО', 'ЗА'], ['РЫ', 'БА'], ['ЛУ', 'НА'], ['КА', 'ША'], ['ЛИ', 'СА'], ['ШУ', 'БА'], ['ЗИ', 'МА']],
    [['КО', 'РО', 'ВА'], ['СО', 'БА', 'КА'], ['МО', 'ЛО', 'КО'], ['МА', 'ЛИ', 'НА'], ['КА', 'РА', 'ПУЗ'], ['РА', 'КЕ', 'ТА'], ['ЛО', 'ПА', 'ТА'], ['ГО', 'ЛО', 'ВА']]
  ];
  var LEVEL_NAMES = ['3-4 буквы', '2 слога', '3 слога'];

  var wordEl = root.querySelector('[data-trainer-word]');
  var sylEl = root.querySelector('[data-trainer-syl]');
  var countEl = root.querySelector('[data-trainer-count]');
  var doneEl = root.querySelector('[data-trainer-done]');
  var restartRow = root.querySelector('[data-trainer-restart]');
  var tabs = root.querySelectorAll('[data-level]');

  var level = 0;
  var idx = 0;
  var done = false;
  var saidWords = 0;

  var speak = function (text) {
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* без синтеза речи тренажёр остаётся текстовым */ }
  };

  var sayWord = function () {
    var word = WORDS[level][idx].join('');
    speak(word);
    saidWords += 1;
    if (saidWords === 8 && typeof window.ym === 'function') {
      window.ym(114364041, 'reachGoal', 'trenazher_round', { level: LEVEL_NAMES[level] });
    }
  };

  var render = function () {
    var list = WORDS[level];
    var word = list[idx];
    done = false;
    doneEl.hidden = true;
    restartRow.hidden = true;
    wordEl.textContent = word.join('');
    /* Слоги - крупные кнопки-«клавиши»: по нажатию слог звучит отдельно. */
    sylEl.innerHTML = '';
    word.forEach(function (syl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'trainer__syl-btn';
      b.textContent = syl;
      b.addEventListener('click', function () { speak(syl); });
      sylEl.appendChild(b);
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
      done = true;
      doneEl.hidden = false;
      restartRow.hidden = false;
      countEl.textContent = 'Уровень «' + LEVEL_NAMES[level] + '» пройден';
      speak('Молодец! Уровень пройден.');
    }
  };

  root.querySelector('[data-trainer-say]').addEventListener('click', sayWord);
  root.querySelector('[data-trainer-next]').addEventListener('click', next);
  root.querySelector('[data-trainer-restart-btn]').addEventListener('click', function () {
    idx = 0;
    saidWords = 0;
    render();
  });

  Array.prototype.forEach.call(tabs, function (t) {
    t.addEventListener('click', function () {
      level = Number(t.getAttribute('data-level'));
      idx = 0;
      saidWords = 0;
      render();
    });
  });

  render();
})();
