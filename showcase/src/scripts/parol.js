/* «Секретный пароль из слогов» (2026-12-18): интерактивная проверка на странице
   выпуска /pechat/parol-iz-slogov/<slug>/. Ребёнок вписывает пароль в окошко и
   нажимает «Проверить» (или Enter). Верный пароль - строка «зеленеет», окошко
   блокируется, фокус уходит на следующее задание. Неверный - строка
   встряхивается, сама появляется подсказка со слогами. Полоса прогресса
   считает разгаданные пароли; все разгаданы - салют и баннер «Шифр взломан!».
   Кнопка 🔊 озвучивает слово: запись из /audio/words, иначе синтез речи.
   Без зависимостей; без JS остаётся лист для печати с ответами. */
(function () {
  'use strict';
  var root = document.querySelector('[data-parol]');
  if (!root) return;

  var rows = Array.prototype.slice.call(root.querySelectorAll('[data-parol-row]'));
  var total = rows.length;
  var fill = root.querySelector('[data-parol-fill]');
  var track = root.querySelector('.parol-progress__track');
  var countEl = root.querySelector('[data-parol-count]');
  var fx = root.querySelector('[data-parol-fx]');
  var win = root.querySelector('[data-parol-win]');
  var statusEl = root.querySelector('[data-parol-status]');
  var checkBtn = root.querySelector('[data-parol-check]');
  var hintBtn = root.querySelector('[data-parol-hint-btn]');
  var revealBtn = root.querySelector('[data-parol-reveal]');
  var resetBtn = root.querySelector('[data-parol-reset]');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var YM_ID = 114364041;
  var solved = {};
  var revealed = false;
  var hintsOn = false;
  var winSent = false;

  var norm = function (s) {
    return String(s || '').toUpperCase().replace(/Ё/g, 'Е').replace(/[^А-Я]/g, '');
  };
  var parts = function (row) {
    return {
      input: row.querySelector('[data-parol-input]'),
      mark: row.querySelector('[data-parol-mark]'),
      hint: row.querySelector('[data-parol-hint]'),
      answer: row.getAttribute('data-answer') || ''
    };
  };
  var setStatus = function (text, tone) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.setAttribute('data-tone', tone || '');
  };
  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };
  var restart = function (el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  var solvedCount = function () {
    return Object.keys(solved).length;
  };

  var updateProgress = function () {
    var n = solvedCount();
    var pct = total ? Math.round((n / total) * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(n));
    if (countEl) countEl.textContent = 'Разгадано ' + n + ' из ' + total;
  };

  var markRight = function (row, p) {
    row.classList.remove('is-wrong', 'is-revealed');
    row.classList.add('is-correct');
    restart(row, 'is-pop');
    p.input.value = p.answer;
    p.input.readOnly = true;
    p.input.setAttribute('aria-invalid', 'false');
    if (p.mark) p.mark.textContent = '✓';
    if (p.hint) p.hint.hidden = true;
  };
  var markWrong = function (row, p) {
    row.classList.remove('is-correct');
    row.classList.add('is-wrong');
    restart(row, 'is-shake');
    if (p.mark) p.mark.textContent = '✗';
    p.input.setAttribute('aria-invalid', 'true');
    if (p.hint) p.hint.hidden = false;
  };
  var clearRow = function (row, p) {
    row.classList.remove('is-correct', 'is-wrong', 'is-revealed', 'is-pop', 'is-shake');
    if (p.mark) p.mark.textContent = '';
    p.input.removeAttribute('aria-invalid');
  };

  var focusNext = function (fromIndex) {
    for (var k = 1; k <= rows.length; k += 1) {
      var idx = (fromIndex + k) % rows.length;
      if (!solved[idx]) {
        var input = parts(rows[idx]).input;
        if (input) input.focus();
        return;
      }
    }
  };

  var celebrate = function () {
    root.classList.add('is-done');
    if (win) win.hidden = false;
    if (!reduceMotion && fx) {
      fx.innerHTML = '';
      var colors = ['var(--accent-yellow)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-coral)', 'var(--accent-purple)', 'var(--accent-orange)'];
      for (var i = 0; i < 40; i += 1) {
        var dot = document.createElement('span');
        dot.className = 'parol-fx__dot';
        dot.style.left = Math.round(Math.random() * 100) + '%';
        dot.style.background = colors[i % colors.length];
        dot.style.animationDelay = (Math.random() * 0.4).toFixed(2) + 's';
        dot.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
        fx.appendChild(dot);
      }
      window.setTimeout(function () { if (fx) fx.innerHTML = ''; }, 2600);
    }
    if (!winSent) {
      winSent = true;
      goal('parol_solved');
    }
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  var check = function () {
    var filled = 0;
    var lastRight = -1;
    rows.forEach(function (row, i) {
      if (solved[i]) return;
      var p = parts(row);
      if (!p.input) return;
      var value = norm(p.input.value);
      if (!value) { clearRow(row, p); return; }
      filled += 1;
      if (value === norm(p.answer)) {
        solved[i] = true;
        lastRight = i;
        markRight(row, p);
      } else {
        markWrong(row, p);
      }
    });
    updateProgress();

    if (solvedCount() === total) {
      setStatus('🎉 Все пароли разгаданы! Ты настоящий шифровальщик!', 'win');
      celebrate();
      return;
    }
    if (!filled) {
      setStatus('Впиши пароль в окошко и нажми «Проверить» или Enter.', '');
      return;
    }
    if (lastRight >= 0) {
      focusNext(lastRight);
      setStatus('Верно! Осталось: ' + (total - solvedCount()) + '. Следующий пароль уже ждёт.', 'ok');
    } else {
      setStatus('Пока не совпало. Подсказка со слогами уже открыта под заданием — попробуй ещё раз.', 'try');
    }
  };

  var setHints = function (on) {
    hintsOn = on;
    rows.forEach(function (row, i) {
      if (solved[i]) return;
      var p = parts(row);
      if (p.hint) p.hint.hidden = !on;
    });
    if (hintBtn) hintBtn.textContent = on ? '🙈 Скрыть подсказку' : '💡 Подсказка';
  };

  var reveal = function () {
    if (!revealed) {
      rows.forEach(function (row) {
        var p = parts(row);
        if (!p.input) return;
        clearRow(row, p);
        p.input.value = p.answer;
        p.input.readOnly = true;
        row.classList.add('is-revealed');
      });
      revealed = true;
      root.classList.remove('is-done');
      if (win) win.hidden = true;
      if (revealBtn) revealBtn.textContent = '🙈 Скрыть ответы';
      setStatus('Ответы показаны. Проговори слоги вслух и объясни, почему получилось такое слово.', '');
      return;
    }
    rows.forEach(function (row, i) {
      if (!row.classList.contains('is-revealed')) return;
      var p = parts(row);
      clearRow(row, p);
      p.input.readOnly = !!solved[i];
      p.input.value = solved[i] ? p.answer : '';
    });
    revealed = false;
    if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
    setStatus('', '');
  };

  var reset = function () {
    rows.forEach(function (row) {
      var p = parts(row);
      if (!p.input) return;
      clearRow(row, p);
      p.input.readOnly = false;
      p.input.value = '';
      if (p.hint) p.hint.hidden = true;
    });
    solved = {};
    revealed = false;
    hintsOn = false;
    winSent = false;
    root.classList.remove('is-done');
    if (win) win.hidden = true;
    if (hintBtn) hintBtn.textContent = '💡 Подсказка';
    if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
    updateProgress();
    setStatus('', '');
    if (rows[0]) { var first = parts(rows[0]).input; if (first) first.focus(); }
  };

  if (checkBtn) checkBtn.addEventListener('click', check);
  if (hintBtn) hintBtn.addEventListener('click', function () { setHints(!hintsOn); });
  if (revealBtn) revealBtn.addEventListener('click', reveal);
  if (resetBtn) resetBtn.addEventListener('click', reset);

  rows.forEach(function (row) {
    var p = parts(row);
    if (!p.input) return;
    p.input.addEventListener('input', function () {
      if (row.classList.contains('is-revealed')) return;
      if (row.classList.contains('is-wrong')) {
        if (p.mark) p.mark.textContent = '';
        row.classList.remove('is-wrong');
      }
    });
    p.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      }
    });
  });

  /* Озвучка слов: запись из /audio/words (data-audio), иначе синтез речи. */
  var currentAudio = null;
  var stopSay = function () {
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) { /* ок */ }
      currentAudio = null;
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  };
  var speakText = function (text) {
    if (!text || !window.speechSynthesis) return;
    try {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтез недоступен — ок */ }
  };
  root.querySelectorAll('[data-say]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-say') || '';
      var src = btn.getAttribute('data-audio') || '';
      stopSay();
      btn.classList.remove('is-talking');
      void btn.offsetWidth;
      btn.classList.add('is-talking');
      if (src && window.Audio) {
        try {
          var a = new window.Audio(src);
          a.preload = 'auto';
          currentAudio = a;
          var fallback = function () {
            if (currentAudio !== a) return;
            currentAudio = null;
            speakText(text);
          };
          a.onerror = fallback;
          var p = a.play();
          if (p && p.catch) p.catch(fallback);
        } catch (e) { speakText(text); }
      } else {
        speakText(text);
      }
    });
  });

  updateProgress();
})();
