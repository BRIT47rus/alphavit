/* Сказки-дороги (/skazki/s-dorogami/, 2026-12-15). Граф эпизодов с развилками:
   после абзаца ребёнок выбирает большую кнопку-дорогу, эпизоды идут дальше, а
   в мини-вопросы подставляются слова изучаемой буквы (копилка - LETTER_NOTES,
   вшита в страницу inline JSON генератором dorogi-pages.mjs).
   Подстановка текста - тот же язык шаблонов, что у skazka-s-imenem.js:
   {мужской/женский}, {имя}, {Слово}/{слово}, {Б}/{б}. Без JS страница показывает
   статический путь по умолчанию (в разметке, строит генератор) - скрипт прячет
   его, когда сказка собрана. Озвучка - speechSynthesis ru-RU (механика facts.js).
   Метрика: skazka_dorogi_start / _choice / _done / _speak / _print. */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}

  var YM_ID = 114364041;
  var goal = function (name) {
    try { if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* блокировщик - ок */ }
  };

  var dataEl = document.querySelector('[data-dorogi-data]');
  var form = document.querySelector('[data-dorogi-form]');
  var nameEl = document.querySelector('[data-dorogi-name]');
  var errorEl = document.querySelector('[data-dorogi-error]');
  var genderWrap = document.querySelector('[data-dorogi-gender]');
  var chipsEl = document.querySelector('[data-dorogi-chips]');
  var previewEl = document.querySelector('[data-dorogi-preview]');
  var staticSection = document.querySelector('[data-dorogi-static]');
  var flowEl = document.querySelector('[data-dorogi-flow]');
  var outEl = document.querySelector('[data-dorogi-out]');
  var againBtn = document.querySelector('[data-dorogi-again]');
  var printBtn = document.querySelector('[data-dorogi-print]');
  if (!dataEl || !form || !flowEl) return;

  var TALE;
  var BANK;
  try {
    var parsed = JSON.parse(dataEl.textContent);
    TALE = parsed.tale;
    BANK = parsed.bank;
  } catch (e) { return; }

  var AZ = window.BUKVOSHA_AZBUKA;
  var LETTERS = (AZ && AZ.LETTERS) || [];
  if (!LETTERS.length) return;

  /* ── Контекст сказки: имя, пол, буква. Буква по умолчанию - последняя
     отметка трекера (bukwosha_treker = { "А": "2026-12-05", ... }). ── */
  var ctx = { name: '', gender: 'm', letter: 'Б' };

  var LS_KEY = 'bukwosha_dorogi';
  var remember = function () {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ name: ctx.name, gender: ctx.gender, letter: ctx.letter }));
    } catch (e) { /* приватный режим - ок */ }
  };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved) {
      if (saved.name) ctx.name = String(saved.name).slice(0, 20);
      if (saved.gender === 'f' || saved.gender === 'm') ctx.gender = saved.gender;
      if (saved.letter) ctx.letter = saved.letter;
    }
  } catch (e) { /* пусто - ок */ }
  if (!savedLetterOk()) {
    try {
      var treker = JSON.parse(localStorage.getItem('bukwosha_treker'+familySuffix) || '{}');
      var best = null;
      for (var ch in treker) {
        if (!Object.prototype.hasOwnProperty.call(treker, ch)) continue;
        if (letterIndex(ch) === -1) continue;
        if (!best || treker[ch] > treker[best]) best = ch;
      }
      if (best) ctx.letter = best;
    } catch (e) { /* пусто - ок */ }
  }

  function savedLetterOk() { return letterIndex(ctx.letter) !== -1; }
  function letterIndex(ch) {
    for (var i = 0; i < LETTERS.length; i++) if (LETTERS[i].letter === ch) return i;
    return -1;
  }

  /* ── Шаблоны и подсветка (копия skazka-s-imenem.js, + слово узла). ── */
  var fill = function (template, word) {
    var text = template.replace(/\{([^{}\/]+)\/([^{}\/]+)\}/g, function (_, male, female) {
      return ctx.gender === 'f' ? female : male;
    });
    return text
      .split('{имя}').join(ctx.name)
      .split('{Слово}').join(word ? word.charAt(0).toUpperCase() + word.slice(1) : '')
      .split('{слово}').join(word || '')
      .split('{Б}').join(ctx.letter)
      .split('{б}').join(ctx.letterLow());
  };
  ctx.letterLow = function () { return ctx.letter.toLocaleLowerCase('ru-RU'); };

  var escapeRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var paint = function (el, text, word) {
    var parts = [ctx.letter, ctx.letterLow()];
    if (word) parts.push(word, word.charAt(0).toUpperCase() + word.slice(1));
    parts = parts.sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(?<!\\p{L})(' + parts.map(escapeRe).join('|') + ')(?!\\p{L})', 'gu');
    var color = 'var(--letter-' + ctx.letterLow() + ', var(--accent-purple))';
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var span = document.createElement('span');
      span.className = 'tale-hl';
      span.style.setProperty('--hl', color);
      span.textContent = m[0];
      el.appendChild(span);
      last = re.lastIndex;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  };

  /* ── Озвучка: ru-RU системным синтезом (механика facts.js: пульс resume
     против 15-секундного обрыва Chrome, повторный тап - стоп). ── */
  var synth = window.speechSynthesis;
  var voice = null;
  var pickVoice = function () {
    try {
      var vs = synth.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (/^ru/i.test(vs[i].lang)) { voice = vs[i]; return; }
    } catch (e) { /* дефолтный голос - ок */ }
  };
  var speechReady = synth && typeof SpeechSynthesisUtterance !== 'undefined';
  if (speechReady) {
    pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') synth.onvoiceschanged = pickVoice;
  }
  var token = 0;
  var beat = null;
  var stopBeat = function () { if (beat) { window.clearInterval(beat); beat = null; } };
  var say = function (text, btn) {
    if (!speechReady) return;
    var my = ++token;
    try { synth.cancel(); } catch (e) { /* молча */ }
    var u;
    try { u = new SpeechSynthesisUtterance(text); } catch (e) { return; }
    u.lang = 'ru-RU';
    if (voice) u.voice = voice;
    var cleanup = function () {
      if (my !== token) return;
      stopBeat();
      if (btn) {
        btn.classList.remove('fact__say--playing');
        btn.setAttribute('aria-label', btn.getAttribute('data-aria-play') || 'Прочитать этот кусочек вслух');
      }
    };
    u.onend = cleanup;
    u.onerror = cleanup;
    try {
      synth.speak(u);
      if (!beat) beat = window.setInterval(function () { try { if (synth.speaking) synth.resume(); } catch (e) { /* молча */ } }, 5000);
      if (btn) {
        btn.setAttribute('data-aria-play', btn.getAttribute('aria-label'));
        btn.classList.add('fact__say--playing');
        btn.setAttribute('aria-label', 'Остановить озвучку');
      }
    } catch (e) { cleanup(); }
  };

  var sayGoalSent = false;
  var sayGoal = function () { if (!sayGoalSent) { sayGoalSent = true; goal('skazka_dorogi_speak'); } };

  var motionless = false;
  try { motionless = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ок */ }
  var reveal = function (el) {
    el.scrollIntoView({ behavior: motionless ? 'auto' : 'smooth', block: 'start' });
  };

  /* ── Чипы букв: крупные плитки в цвете буквы (токен --letter-х), выбор
     запоминается. ── */
  var letterBtns = [];
  var wordPreview = function () {
    var words = BANK[ctx.letter] || [];
    if (!words.length) { previewEl.hidden = true; return; }
    previewEl.textContent = 'Слова этой сказки: ' + words.join(', ');
    previewEl.hidden = false;
  };
  var selectLetter = function (ch) {
    ctx.letter = ch;
    letterBtns.forEach(function (b) {
      var on = b.getAttribute('data-letter') === ch;
      b.classList.toggle('dorogi-chip--on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    wordPreview();
    remember();
  };
  LETTERS.forEach(function (entry) {
    var low = entry.letter.toLocaleLowerCase('ru-RU');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dorogi-chip';
    b.setAttribute('data-letter', entry.letter);
    b.style.setProperty('--chip-color', 'var(--letter-' + low + ')');
    b.setAttribute('aria-label', 'Буква ' + entry.letter + ' - ' + entry.word);
    var s = document.createElement('span');
    s.className = 'dorogi-chip__letter';
    s.style.color = 'var(--letter-' + low + ')';
    s.textContent = entry.letter;
    b.appendChild(s);
    b.addEventListener('click', function () { selectLetter(entry.letter); });
    chipsEl.appendChild(b);
    letterBtns.push(b);
  });
  selectLetter(savedLetterOk() ? ctx.letter : 'Б');

  /* Пол: две крупные кнопки вместо select. */
  var genderBtns = [];
  if (genderWrap) {
    genderBtns = Array.prototype.slice.call(genderWrap.querySelectorAll('[data-gender]'));
    genderBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        ctx.gender = b.getAttribute('data-gender') === 'f' ? 'f' : 'm';
        genderBtns.forEach(function (x) {
          var on = x === b;
          x.classList.toggle('dorogi-gender__btn--on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        remember();
      });
    });
  }
  var reflectGender = function () {
    genderBtns.forEach(function (x) {
      var on = (x.getAttribute('data-gender') === 'f') === (ctx.gender === 'f');
      x.classList.toggle('dorogi-gender__btn--on', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  reflectGender();
  if (ctx.name) nameEl.value = ctx.name;

  /* ── Построение сказки: поток блоков. Развилка остаётся в потоке - можно
     тапнуть другую кнопку и перестроить путь после неё. ── */
  var flow = [];      /* [{nodeId, el}] - пройденные узлы по порядку */
  var built = false;
  var choiceGoalSent = false;
  var doneGoalSent = false;

  var blockText = function (nodeId) {
    var node = TALE.nodes[nodeId];
    var word = typeof node.ask === 'number' ? (BANK[ctx.letter] || [])[node.ask] : null;
    var parts = (node.t || []).map(function (t) { return fill(t, word); });
    if (word && node.askT) parts.push(fill(node.askT, word));
    return parts.join(' ');
  };

  var renderBlock = function (nodeId) {
    var node = TALE.nodes[nodeId];
    var word = typeof node.ask === 'number' ? (BANK[ctx.letter] || [])[node.ask] : null;
    var block = document.createElement('section');
    block.className = 'dorogi__block';

    var head = document.createElement('div');
    head.className = 'dorogi__block-head';
    if (speechReady) {
      var sayBtn = document.createElement('button');
      sayBtn.type = 'button';
      sayBtn.className = 'fact__say dorogi__say';
      sayBtn.textContent = '🔊';
      sayBtn.setAttribute('aria-label', 'Прочитать этот кусочек вслух');
      sayBtn.addEventListener('click', function () {
        if (sayBtn.classList.contains('fact__say--playing')) {
          token += 1;
          try { synth.cancel(); } catch (e) { /* молча */ }
          stopBeat();
          sayBtn.classList.remove('fact__say--playing');
          sayBtn.setAttribute('aria-label', sayBtn.getAttribute('data-aria-play') || 'Прочитать этот кусочек вслух');
          return;
        }
        sayGoal();
        say(blockText(nodeId), sayBtn);
      });
      head.appendChild(sayBtn);
    }
    block.appendChild(head);

    (node.t || []).forEach(function (t) {
      var p = document.createElement('p');
      paint(p, fill(t, word), word);
      block.appendChild(p);
    });

    if (word && node.askT) {
      var ask = document.createElement('div');
      ask.className = 'dorogi__ask';
      var q = document.createElement('p');
      q.className = 'dorogi__ask-q';
      paint(q, fill(node.askT, word), word);
      ask.appendChild(q);
      var row = document.createElement('div');
      row.className = 'dorogi__ask-row';
      var revealBtn = document.createElement('button');
      revealBtn.type = 'button';
      revealBtn.className = 'btn btn--outline dorogi__reveal';
      revealBtn.textContent = 'Показать ответ';
      var answer = document.createElement('div');
      answer.className = 'dorogi__answer';
      answer.hidden = true;
      var letterBadge = document.createElement('span');
      letterBadge.className = 'dorogi__answer-letter';
      letterBadge.style.background = 'var(--letter-' + ctx.letterLow() + ')';
      letterBadge.textContent = ctx.letter;
      var answerText = document.createElement('p');
      paint(answerText, 'Правильно, с буквы ' + ctx.letter + '! ' + word.charAt(0).toUpperCase() + word.slice(1) + ' начинается с неё.', word);
      answer.appendChild(letterBadge);
      answer.appendChild(answerText);
      revealBtn.addEventListener('click', function () {
        answer.hidden = !answer.hidden;
        revealBtn.textContent = answer.hidden ? 'Показать ответ' : 'Скрыть ответ';
        revealBtn.setAttribute('aria-expanded', answer.hidden ? 'false' : 'true');
      });
      revealBtn.setAttribute('aria-expanded', 'false');
      row.appendChild(revealBtn);
      ask.appendChild(row);
      ask.appendChild(answer);
      block.appendChild(ask);
    }

    if (node.c) {
      var choices = document.createElement('div');
      choices.className = 'dorogi__choices';
      choices.setAttribute('role', 'group');
      choices.setAttribute('aria-label', 'Выберите дорогу');
      node.c.forEach(function (choice, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dorogi__choice';
        b.setAttribute('aria-pressed', 'false');
        var em = document.createElement('span');
        em.className = 'dorogi__choice-emoji';
        em.setAttribute('aria-hidden', 'true');
        em.textContent = choice.e;
        var label = document.createElement('span');
        label.className = 'dorogi__choice-label';
        label.textContent = choice.t;
        b.appendChild(em);
        b.appendChild(label);
        b.addEventListener('click', function () {
          if (!choiceGoalSent) { choiceGoalSent = true; goal('skazka_dorogi_choice'); }
          Array.prototype.forEach.call(choices.children, function (x) {
            var on = x === b;
            x.classList.toggle('dorogi__choice--picked', on);
            x.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          /* Перестройка: всё после этой развилки уходим, следующий узел рисуем заново. */
          while (flow.length && flow[flow.length - 1].el !== block) {
            var gone = flow.pop();
            gone.el.remove();
          }
          go(choice.n);
        });
        choices.appendChild(b);
      });
      block.appendChild(choices);
    }

    if (!node.c && !node.next) {
      var banner = document.createElement('p');
      banner.className = 'dorogi__finale';
      banner.textContent = '🎉 Вот и сказка! Пройдите по другой дороге - будет новая.';
      block.appendChild(banner);
      if (!doneGoalSent) { doneGoalSent = true; goal('skazka_dorogi_done'); }
      if (againBtn) againBtn.hidden = false;
    }

    flow.push({ nodeId: nodeId, el: block });
    flowEl.appendChild(block);
    return block;
  };

  var go = function (nodeId) {
    built = true;
    var guard = 0;
    var id = nodeId;
    while (id && guard < 64) {
      guard += 1;
      var node = TALE.nodes[id];
      var block = renderBlock(id);
      if (node.c) { reveal(block); return; }
      id = node.next;
      if (id) continue;
      reveal(block);
      return;
    }
  };

  var resetFlow = function () {
    flowEl.textContent = '';
    flow = [];
    if (againBtn) againBtn.hidden = true;
  };

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = String(nameEl.value || '').trim().slice(0, 20);
    if (!name) {
      errorEl.textContent = 'Напишите имя - им и зовут героя сказки.';
      nameEl.focus();
      return;
    }
    errorEl.textContent = '';
    ctx.name = name;
    remember();
    goal('skazka_dorogi_start');
    if (staticSection) staticSection.hidden = true;
    resetFlow();
    outEl.hidden = false;
    go(TALE.start);
  });

  if (againBtn) {
    againBtn.addEventListener('click', function () {
      resetFlow();
      go(TALE.start);
      reveal(flowEl.firstElementChild);
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', function () {
      if (!built) return;
      goal('skazka_dorogi_print');
      var afterAd = function () { window.print(); };
      if (typeof window.showFullscreenAd === 'function') window.showFullscreenAd(afterAd);
      else afterAd();
    });
  }

})();
