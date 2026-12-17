/* Онлайн-тренажёр счёта: короткие раунды, большие кнопки и пропуск в любом
   месте примера. Работает локально в браузере, без аккаунта и отправки ответов. */
(function () {
  'use strict';

  var root = document.querySelector('[data-count-trainer]');
  if (!root) return;

  var setup = root.querySelector('[data-trainer-setup]');
  var levelChoices = root.querySelector('[data-level-choices]');
  var tableChoices = root.querySelector('[data-table-choices]');
  var play = root.querySelector('[data-trainer-play]');
  var result = root.querySelector('[data-trainer-result]');
  var equation = root.querySelector('[data-equation]');
  var form = root.querySelector('[data-answer-form]');
  var feedback = root.querySelector('[data-trainer-feedback]');
  var progress = root.querySelector('[data-progress]');
  var progressLabel = root.querySelector('[data-progress-label]');
  var scoreLabel = root.querySelector('[data-score-label]');
  var streakLabel = root.querySelector('[data-streak-label]');
  var modeLabel = root.querySelector('[data-mode-label]');
  var checkButton = root.querySelector('[data-check]');
  var nextButton = root.querySelector('[data-next]');
  var recommendationButton = root.querySelector('[data-recommendation-toggle]');
  var recommendationPanel = root.querySelector('[data-recommendation-panel]');
  var recommendationText = root.querySelector('[data-recommendation-text]');
  var recommendationExamples = root.querySelector('[data-recommendation-examples]');
  var input = null;
  var level = 10;
  var operation = 'mix';
  var tableDigit = null;
  var tasks = [];
  var multiplicationFacts = [];
  var current = 0;
  var correct = 0;
  var mistakes = [];
  var streak = 0;
  var bestStreak = 0;
  var answered = false;
  var ROUND_LENGTH = 10;

  function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function shuffle(items) {
    for (var i = items.length - 1; i > 0; i--) {
      var swapIndex = randomInt(0, i);
      var item = items[i];
      items[i] = items[swapIndex];
      items[swapIndex] = item;
    }
    return items;
  }

  function makeTask(index) {
    var op = operation === 'mix'
      ? (Math.random() < 0.5 ? 'add' : 'sub')
      : operation;
    var a;
    var b;
    var c;

    if (op === 'mul') {
      a = multiplicationFacts[index][0];
      b = multiplicationFacts[index][1];
      c = a * b;
    } else if (op === 'add') {
      a = randomInt(1, level - 1);
      b = randomInt(1, level - a);
      c = a + b;
    } else {
      a = randomInt(1, level);
      b = randomInt(1, a);
      c = a - b;
    }

    return { a: a, b: b, c: c, op: op, missing: randomInt(0, 2), index: index };
  }

  function addEquationPart(text, className) {
    var part = document.createElement('span');
    part.className = className;
    part.textContent = text;
    equation.appendChild(part);
  }

  function renderTask() {
    var task = tasks[current];
    var values = [task.a, task.b, task.c];
    var symbols = ['+', '='];
    var numberIndex = 0;
    equation.replaceChildren();
    input = null;

    for (var i = 0; i < 5; i++) {
      if (i % 2 === 0) {
        if (numberIndex === task.missing) {
          input = document.createElement('input');
          input.className = 'count-trainer__answer';
          input.type = 'text';
          input.inputMode = 'numeric';
          input.pattern = '[0-9]*';
          input.maxLength = 3;
          input.autocomplete = 'off';
          input.setAttribute('aria-label', 'Введите пропущенное число');
          input.setAttribute('data-answer-input', '');
          input.placeholder = '?';
          equation.appendChild(input);
        } else {
          addEquationPart(String(values[numberIndex]), 'count-trainer__number');
        }
        numberIndex++;
      } else if (i === 1) {
        addEquationPart(task.op === 'add' ? '+' : task.op === 'mul' ? '×' : '−', 'count-trainer__operator');
      } else {
        addEquationPart(symbols[1], 'count-trainer__operator');
      }
    }

    equation.setAttribute('aria-label', 'Пример ' + (current + 1) + ' из ' + ROUND_LENGTH + '. Введите пропущенное число.');
    equation.classList.remove('is-correct', 'is-incorrect');
    progress.value = current;
    progressLabel.textContent = 'Пример ' + (current + 1) + ' из ' + ROUND_LENGTH;
    scoreLabel.textContent = 'Верно: ' + correct;
    streakLabel.textContent = 'Серия: ' + streak;
    modeLabel.hidden = operation !== 'mul';
    modeLabel.textContent = tableDigit === null ? 'Все таблицы' : 'Таблица на ' + tableDigit;
    feedback.textContent = '';
    feedback.classList.remove('is-correct', 'is-incorrect', 'is-empty');
    checkButton.hidden = false;
    checkButton.disabled = true;
    nextButton.hidden = true;
    answered = false;
    root.querySelector('[data-digit="1"]').focus({ preventScroll: true });
  }

  function formatTask(task) {
    var values = [task.a, task.b, task.c];
    values[task.missing] = '□';
    var operator = task.op === 'add' ? '+' : task.op === 'mul' ? '×' : '−';
    return values[0] + ' ' + operator + ' ' + values[1] + ' = ' + values[2];
  }

  function getRecommendation() {
    var message;

    if (operation === 'mul') {
      var focusDigit = tableDigit;
      if (focusDigit === null) {
        var factorCounts = {};
        mistakes.forEach(function (task) {
          factorCounts[task.a] = (factorCounts[task.a] || 0) + 1;
          factorCounts[task.b] = (factorCounts[task.b] || 0) + 1;
        });
        focusDigit = Number(Object.keys(factorCounts).sort(function (a, b) {
          return factorCounts[b] - factorCounts[a] || Number(a) - Number(b);
        })[0]);
      }
      message = 'Потренируй таблицу на ' + focusDigit + '. Попробуй вспомнить её по порядку.';
    } else {
      var additionMistakes = mistakes.filter(function (task) { return task.op === 'add'; }).length;
      var subtractionMistakes = mistakes.length - additionMistakes;
      var focusOperation = operation;
      if (operation === 'mix') {
        focusOperation = additionMistakes === subtractionMistakes
          ? 'mix'
          : additionMistakes > subtractionMistakes ? 'add' : 'sub';
      }
      if (focusOperation === 'mix') {
        message = 'Повтори сложение и вычитание до ' + level + '. Решай не спеша.';
      } else {
        var operationName = focusOperation === 'add' ? 'сложение' : 'вычитание';
        message = 'Потренируй ' + operationName + ' до ' + level + '. Решай не спеша.';
      }
    }

    return {
      message: message,
      examples: mistakes.slice(0, 3).map(formatTask).join(' · '),
    };
  }

  function beginRound() {
    current = 0;
    correct = 0;
    mistakes = [];
    streak = 0;
    bestStreak = 0;
    multiplicationFacts = [];
    if (operation === 'mul') {
      if (tableDigit === null) {
        for (var a = 1; a <= 10; a++) {
          for (var b = 1; b <= 10; b++) multiplicationFacts.push([a, b]);
        }
        multiplicationFacts = shuffle(multiplicationFacts).slice(0, ROUND_LENGTH);
      } else {
        multiplicationFacts = shuffle(Array.from({ length: 10 }, function (_, i) {
          return [tableDigit, i + 1];
        }));
      }
    }
    tasks = Array.from({ length: ROUND_LENGTH }, function (_, i) { return makeTask(i); });
    setup.hidden = true;
    result.hidden = true;
    play.hidden = false;
    renderTask();
  }

  function showSetup() {
    play.hidden = true;
    result.hidden = true;
    setup.hidden = false;
    root.querySelector('[data-start]').focus({ preventScroll: true });
  }

  function finishRound() {
    play.hidden = true;
    result.hidden = false;
    root.querySelector('[data-result-title]').textContent = correct === ROUND_LENGTH
      ? 'Все ответы верные!'
      : 'Раунд завершён!';
    root.querySelector('[data-result-copy]').textContent = 'Правильных ответов: ' + correct + ' из ' + ROUND_LENGTH + '. Лучшая серия: ' + bestStreak + '. ' +
      (correct >= 8 ? 'Отличная работа! 🌟' : 'Здорово потренировались — можно сыграть ещё раз.');
    recommendationButton.hidden = mistakes.length === 0;
    recommendationButton.textContent = 'Что повторить?';
    recommendationButton.setAttribute('aria-expanded', 'false');
    recommendationPanel.hidden = true;
    recommendationText.textContent = '';
    recommendationExamples.textContent = '';
    result.querySelector('[data-result-title]').focus({ preventScroll: true });
    if (window.BukwoshaTropa) {
      try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
    }
  }

  function nextTask() {
    current++;
    if (current >= ROUND_LENGTH) {
      progress.value = ROUND_LENGTH;
      finishRound();
      return;
    }
    renderTask();
  }

  root.querySelectorAll('[data-level]').forEach(function (button) {
    button.addEventListener('click', function () {
      level = Number(button.getAttribute('data-level'));
      root.querySelectorAll('[data-level]').forEach(function (item) {
        var selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  root.querySelectorAll('[data-operation]').forEach(function (button) {
    button.addEventListener('click', function () {
      operation = button.getAttribute('data-operation');
      var isMultiplication = operation === 'mul';
      levelChoices.hidden = isMultiplication;
      tableChoices.hidden = !isMultiplication;
      root.querySelectorAll('[data-operation]').forEach(function (item) {
        var selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  root.querySelectorAll('[data-table-digit]').forEach(function (button) {
    button.addEventListener('click', function () {
      var value = button.getAttribute('data-table-digit');
      tableDigit = value === 'all' ? null : Number(value);
      root.querySelectorAll('[data-table-digit]').forEach(function (item) {
        var selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  /* Полноэкранная видеореклама РСЯ при старте раунда (2026-12-11):
     один раз при первом запуске и при смене режима. «Ещё раз» (тот же режим)
     и «Настройки» без рекламы - она показывается при следующем [data-start]. */
  var adPending = true; /* первый [data-start] покажет рекламу */
  var startWithAd = function () {
    if (adPending && window.showFullscreenAd) {
      adPending = false;
      window.showFullscreenAd(beginRound);
    } else {
      beginRound();
    }
  };

  root.querySelector('[data-start]').addEventListener('click', startWithAd);
  root.querySelector('[data-again]').addEventListener('click', beginRound);
  root.querySelector('[data-settings]').addEventListener('click', function () {
    adPending = true; /* смена настроек → следующий старт с рекламой */
    showSetup();
  });
  root.querySelector('[data-result-settings]').addEventListener('click', function () {
    adPending = true;
    showSetup();
  });
  recommendationButton.addEventListener('click', function () {
    if (recommendationPanel.hidden) {
      var recommendation = getRecommendation();
      recommendationText.textContent = recommendation.message;
      recommendationExamples.textContent = recommendation.examples;
      recommendationPanel.hidden = false;
      recommendationButton.textContent = 'Скрыть совет';
      recommendationButton.setAttribute('aria-expanded', 'true');
    } else {
      recommendationPanel.hidden = true;
      recommendationButton.textContent = 'Что повторить?';
      recommendationButton.setAttribute('aria-expanded', 'false');
    }
  });

  root.querySelectorAll('[data-digit]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!input || answered || input.value.length >= 3) return;
      input.value += button.getAttribute('data-digit');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  root.querySelector('[data-clear]').addEventListener('click', function () {
    if (!input || answered) return;
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  root.querySelector('[data-backspace]').addEventListener('click', function () {
    if (!input || answered) return;
    input.value = input.value.slice(0, -1);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  form.addEventListener('input', function (event) {
    if (event.target !== input) return;
    var digits = input.value.replace(/\D/g, '').slice(0, 3);
    if (digits !== input.value) input.value = digits;
    checkButton.disabled = input.value.trim() === '';
    if (feedback.classList.contains('is-empty')) {
      feedback.textContent = '';
      feedback.classList.remove('is-empty');
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!input || answered) return;
    if (input.value.trim() === '') {
      feedback.textContent = 'Введи число и нажми «Проверить».';
      feedback.classList.add('is-empty');
      return;
    }

    var task = tasks[current];
    var expected = [task.a, task.b, task.c][task.missing];
    var isCorrect = Number(input.value) === expected;
    answered = true;
    input.disabled = true;
    equation.classList.toggle('is-correct', isCorrect);
    equation.classList.toggle('is-incorrect', !isCorrect);
    feedback.classList.toggle('is-correct', isCorrect);
    feedback.classList.toggle('is-incorrect', !isCorrect);
    checkButton.hidden = true;
    nextButton.hidden = false;
    progress.value = current + 1;

    if (isCorrect) {
      correct++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      streakLabel.textContent = 'Серия: ' + streak;
      feedback.textContent = streak === 3
        ? 'Три подряд! Отличная серия! 🌟'
        : streak > 0 && streak % 5 === 0
          ? 'Ух ты, ' + streak + ' подряд! 🔥'
          : 'Правильно! Молодец! 🎉';
    } else {
      mistakes.push({
        a: task.a,
        b: task.b,
        c: task.c,
        missing: task.missing,
        op: task.op,
      });
      streak = 0;
      streakLabel.textContent = 'Серия: 0';
      feedback.textContent = 'Почти! Здесь подходит число ' + expected + '. Попробуй следующий пример.';
    }
    scoreLabel.textContent = 'Верно: ' + correct;
    nextButton.focus();
  });

  nextButton.addEventListener('click', nextTask);
})();
