/* «Секретный пароль из первых букв» (2026-12-18): интерактивная проверка
   на странице выпуска /pechat/parol-iz-pervyh-bukv/<slug>/. Ребёнок вписывает
   первую букву каждого слова в окошки под картинками; пароль в большом
   окошке собирается сам. «Проверить» (или Enter) сверяет слово: верное
   зеленеет и запускает искры, неверные буквы краснеют и открывается
   подсказка. Кнопка с картинкой озвучивает слово (запись из /audio/words,
   иначе синтез речи). Буквы Ё и Е различаются. Без зависимостей; без JS
   остаётся лист для печати с ответами. */
(function () {
  'use strict';
  var root = document.querySelector('[data-pb]');
  if (!root) return;

  var rows = Array.prototype.slice.call(root.querySelectorAll('[data-pb-row]'));
  var total = rows.length;
  var fill = root.querySelector('[data-pb-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-pb-count]');
  var fx = root.querySelector('[data-pb-fx]');
  var win = root.querySelector('[data-pb-win]');
  var statusEl = root.querySelector('[data-pb-status]');
  var checkBtn = root.querySelector('[data-pb-check]');
  var hintBtn = root.querySelector('[data-pb-hint-btn]');
  var revealBtn = root.querySelector('[data-pb-reveal]');
  var resetBtn = root.querySelector('[data-pb-reset]');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var YM_ID = 114364041;
  var solved = {};
  var revealed = false;
  var hintsOn = false;
  var winSent = false;

  /* Латинские буквы-двойники (если клавиатура в английской раскладке). */
  var LAT = {
    A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', K: 'К', M: 'М',
    O: 'О', P: 'Р', T: 'Т', X: 'Х', Y: 'У'
  };
  var cleanLetters = function (s) {
    return String(s || '').toUpperCase().replace(/[A-Z]/g, function (ch) { return LAT[ch] || ''; }).replace(/[^А-ЯЁ]/g, '');
  };

  var parsed = rows.map(function (row) {
    var letters = Array.prototype.slice.call(row.querySelectorAll('[data-pb-letter]'));
    return {
      input: letters[0] || null,
      letters: letters,
      answer: row.getAttribute('data-answer') || '',
      wordEl: row.querySelector('[data-pb-word]'),
      mark: row.querySelector('[data-pb-mark]'),
      hint: row.querySelector('[data-pb-hint]')
    };
  });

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

  /* Слово в большом окошке собирается по буквам: каждая «впрыгивает» со своей задержкой. */
  var updateWord = function (p) {
    if (!p.wordEl) return;
    p.wordEl.textContent = '';
    var pos = 0;
    p.letters.forEach(function (input) {
      var ch = cleanLetters(input.value).slice(-1);
      if (!ch) return;
      var s = document.createElement('span');
      s.className = 'pb-result__ch';
      s.textContent = ch;
      s.style.animationDelay = (pos * 70) + 'ms';
      pos += 1;
      p.wordEl.appendChild(s);
    });
  };

  var clearRow = function (row, p) {
    row.classList.remove('is-correct', 'is-wrong', 'is-revealed', 'is-pop', 'is-shake');
    if (p.mark) p.mark.textContent = '';
    if (p.hint) p.hint.hidden = true;
    p.letters.forEach(function (input) {
      input.classList.remove('is-bad', 'is-ok');
      input.removeAttribute('aria-invalid');
    });
  };

  var burst = function (row) {
    for (var s = 0; s < 8; s += 1) {
      var spark = document.createElement('span');
      spark.className = 'pb-spark';
      spark.style.setProperty('--r', (s * 45) + 'deg');
      spark.style.background = s % 2 ? 'var(--accent-yellow)' : 'var(--accent-green)';
      row.appendChild(spark);
      (function (el) {
        window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
      })(spark);
    }
  };

  var markRight = function (row, p) {
    row.classList.remove('is-wrong', 'is-revealed', 'is-shake');
    row.classList.add('is-correct');
    restart(row, 'is-pop');
    p.letters.forEach(function (input, idx) {
      input.value = p.answer.charAt(idx);
      input.readOnly = true;
      input.classList.remove('is-bad');
      input.classList.add('is-ok');
      input.setAttribute('aria-invalid', 'false');
    });
    if (p.mark) p.mark.textContent = '✓';
    if (p.hint) p.hint.hidden = true;
    updateWord(p);
    if (!reduceMotion) burst(row);
  };

  var markWrong = function (row, p) {
    row.classList.remove('is-correct', 'is-revealed', 'is-pop');
    row.classList.add('is-wrong');
    restart(row, 'is-shake');
    p.letters.forEach(function (input, idx) {
      var ok = cleanLetters(input.value).slice(-1) === p.answer.charAt(idx);
      input.classList.toggle('is-ok', ok);
      input.classList.toggle('is-bad', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    });
    if (p.mark) p.mark.textContent = '✗';
    if (p.hint) p.hint.hidden = false;
    updateWord(p);
  };

  var focusNext = function (fromIndex) {
    for (var k = 1; k <= rows.length; k += 1) {
      var idx = (fromIndex + k) % rows.length;
      if (solved[idx] || rows[idx].classList.contains('is-revealed')) continue;
      var p = parsed[idx];
      var target = null;
      for (var j = 0; j < p.letters.length; j += 1) {
        if (!p.letters[j].value) { target = p.letters[j]; break; }
      }
      if (!target) target = p.letters[0] || null;
      if (target) target.focus();
      return;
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
        dot.className = 'pb-fx__dot';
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
      goal('pervye_bukvy_solved');
    }
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  var check = function () {
    var anyIncomplete = false;
    var firstEmpty = null;
    var anyRight = false;
    var anyWrong = false;
    var lastRight = -1;
    var filledAny = false;

    rows.forEach(function (row, i) {
      if (solved[i] || row.classList.contains('is-revealed')) return;
      var p = parsed[i];
      var vals = p.letters.map(function (input) { return cleanLetters(input.value).slice(-1); });
      p.letters.forEach(function (input, idx) { input.value = vals[idx]; });
      var filled = vals.filter(Boolean).length;
      if (!filled) {
        clearRow(row, p);
        if (p.hint) p.hint.hidden = !hintsOn;
        updateWord(p);
        return;
      }
      filledAny = true;
      if (filled < vals.length) {
        clearRow(row, p);
        if (p.hint) p.hint.hidden = !hintsOn;
        updateWord(p);
        anyIncomplete = true;
        if (!firstEmpty) {
          var emptyIdx = vals.indexOf('');
          firstEmpty = p.letters[emptyIdx] || p.letters[0];
        }
        return;
      }
      var got = vals.join('');
      if (got === p.answer) {
        solved[i] = true;
        anyRight = true;
        lastRight = i;
        markRight(row, p);
      } else {
        anyWrong = true;
        markWrong(row, p);
      }
    });
    updateProgress();

    if (solvedCount() === total) {
      if (revealed) {
        revealed = false;
        if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
      }
      setStatus('🎉 Все пароли разгаданы! Ты настоящий шифровальщик!', 'win');
      celebrate();
      return;
    }
    if (anyIncomplete) {
      if (firstEmpty) firstEmpty.focus();
      setStatus('Впиши букву в каждое окошко — и пароль в большом окошке появится сам.', '');
      return;
    }
    if (!filledAny) {
      setStatus('Впиши первую букву каждого слова и нажми «Проверить» или Enter.', '');
      return;
    }
    if (lastRight >= 0) {
      focusNext(lastRight);
      if (anyWrong) {
        setStatus('Есть верные пароли! Осталось: ' + (total - solvedCount()) + '. Исправь красные окошки.', 'try');
      } else {
        setStatus('Верно! Осталось: ' + (total - solvedCount()) + '. Следующий пароль уже ждёт.', 'ok');
      }
    } else if (anyWrong) {
      setStatus('Пока не совпало. Посмотри на красные окошки — подсказка уже открыта.', 'try');
    }
  };

  var setHints = function (on) {
    hintsOn = on;
    rows.forEach(function (row, i) {
      if (solved[i] || row.classList.contains('is-revealed')) return;
      var p = parsed[i];
      if (p.hint) p.hint.hidden = !on;
    });
    if (hintBtn) hintBtn.textContent = on ? '🙈 Скрыть подсказку' : '💡 Подсказка';
  };

  var reveal = function () {
    if (solvedCount() === total) {
      setStatus('Все пароли уже собраны!', 'win');
      return;
    }
    if (!revealed) {
      rows.forEach(function (row, i) {
        if (solved[i]) return;
        var p = parsed[i];
        clearRow(row, p);
        p.letters.forEach(function (input, idx) {
          input.value = p.answer.charAt(idx);
          input.readOnly = true;
          input.removeAttribute('aria-invalid');
        });
        row.classList.add('is-revealed');
        updateWord(p);
      });
      revealed = true;
      root.classList.remove('is-done');
      if (win) win.hidden = true;
      if (revealBtn) revealBtn.textContent = '🙈 Скрыть ответы';
      setStatus('Ответы показаны. Проговорите первые буквы и новое слово вместе с ребёнком.', '');
      return;
    }
    rows.forEach(function (row, i) {
      if (solved[i] || !row.classList.contains('is-revealed')) return;
      var p = parsed[i];
      clearRow(row, p);
      p.letters.forEach(function (input) {
        input.readOnly = false;
        input.value = '';
        input.classList.remove('is-bad', 'is-ok');
        input.removeAttribute('aria-invalid');
      });
      updateWord(p);
    });
    revealed = false;
    if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
    setStatus('', '');
  };

  var reset = function () {
    rows.forEach(function (row, i) {
      var p = parsed[i];
      clearRow(row, p);
      p.letters.forEach(function (input) {
        input.readOnly = false;
        input.value = '';
      });
      updateWord(p);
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
    if (parsed[0] && parsed[0].input) parsed[0].input.focus();
  };

  if (checkBtn) checkBtn.addEventListener('click', check);
  if (hintBtn) hintBtn.addEventListener('click', function () { setHints(!hintsOn); });
  if (revealBtn) revealBtn.addEventListener('click', reveal);
  if (resetBtn) resetBtn.addEventListener('click', reset);

  /* Правка окошка: снять красноту/подсказку, обновить пароль. */
  var afterEdit = function (row, p) {
    if (row.classList.contains('is-revealed')) return;
    if (p.mark) p.mark.textContent = '';
    row.classList.remove('is-wrong', 'is-shake');
    p.letters.forEach(function (input) {
      input.classList.remove('is-bad', 'is-ok');
      input.removeAttribute('aria-invalid');
    });
    if (p.hint) p.hint.hidden = !hintsOn;
    updateWord(p);
  };

  var moveFocus = function (p, idx, delta) {
    var next = idx + delta;
    if (next >= 0 && next < p.letters.length) {
      p.letters[next].focus();
      return true;
    }
    return false;
  };

  rows.forEach(function (row, i) {
    var p = parsed[i];
    p.letters.forEach(function (input, idx) {
      input.addEventListener('input', function () {
        if (row.classList.contains('is-revealed')) {
          input.value = p.answer.charAt(idx);
          return;
        }
        var cleaned = cleanLetters(input.value).slice(-1);
        input.value = cleaned;
        afterEdit(row, p);
        if (cleaned && idx < p.letters.length - 1) {
          p.letters[idx + 1].focus();
        }
      });
      input.addEventListener('focus', function () {
        try { input.select(); } catch (e) { /* ок */ }
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          check();
          return;
        }
        if (e.key === 'Backspace' && !input.value) {
          if (idx > 0) {
            e.preventDefault();
            p.letters[idx - 1].focus();
            p.letters[idx - 1].value = '';
            afterEdit(row, p);
          }
          return;
        }
        if (e.key === 'ArrowLeft') {
          if (moveFocus(p, idx, -1)) e.preventDefault();
          return;
        }
        if (e.key === 'ArrowRight') {
          if (moveFocus(p, idx, 1)) e.preventDefault();
        }
      });
      input.addEventListener('paste', function (e) {
        var text = '';
        try { text = (e.clipboardData || window.clipboardData).getData('text') || ''; } catch (err) { text = ''; }
        var chars = cleanLetters(text).split('');
        if (!chars.length) return;
        e.preventDefault();
        for (var k = 0; k < chars.length && idx + k < p.letters.length; k += 1) {
          p.letters[idx + k].value = chars[k];
        }
        afterEdit(row, p);
        var last = Math.min(idx + chars.length, p.letters.length - 1);
        p.letters[last].focus();
      });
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
      window.setTimeout(function () { btn.classList.remove('is-talking'); }, 900);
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
          var pr = a.play();
          if (pr && pr.catch) pr.catch(fallback);
        } catch (e) { speakText(text); }
      } else {
        speakText(text);
      }
    });
  });

  rows.forEach(function (row, i) { updateWord(parsed[i]); });
  updateProgress();
})();
