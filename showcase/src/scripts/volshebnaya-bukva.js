/* «Волшебная буква» (2026-12-18): интерактивная проверка на странице
   выпуска /pechat/volshebnaya-bukva/<slug>/. Ребёнок вписывает одну букву
   в окошко перед словом и нажимает «Проверить» (или Enter). Принимается
   не только основной ответ, но и другие настоящие слова из data-ok
   (рот + К = крот, рот + Г = грот). Верный ответ зеленеет, показывает
   получившееся слово с эмодзи, фокус уходит на следующее задание.
   Неверный — строка встряхивается, открывается подсказка. Полоса прогресса
   считает разгаданные превращения; все разгаданы — салют и баннер.
   Озвучка: нажатие на картинку — слово из /audio/words (data-audio, иначе
   синтез речи); победа — frazy/molodec.mp3. Без JS остаётся лист для печати. */
(function () {
  'use strict';
  var root = document.querySelector('[data-vb]');
  if (!root) return;

  /* ── Озвучка: запись из /audio/, иначе синтез речи ── */
  var currentAudio = null;
  var saySeq = 0;
  var stopSay = function () {
    saySeq += 1;
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) { /* ок */ }
      currentAudio = null;
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  };
  var speakText = function (text, rate) {
    if (!text || !window.speechSynthesis) return;
    try {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = rate || 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтез недоступен — ок */ }
  };
  var saySrc = function (src, text, rate) {
    stopSay();
    var seq = saySeq;
    if (src && window.Audio) {
      try {
        var a = new window.Audio(src);
        a.preload = 'auto';
        currentAudio = a;
        var fallback = function () {
          if (seq !== saySeq || currentAudio !== a) return;
          currentAudio = null;
          speakText(text, rate);
        };
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(fallback);
      } catch (e) { speakText(text, rate); }
    } else {
      speakText(text, rate);
    }
  };

  var rows = Array.prototype.slice.call(root.querySelectorAll('[data-vb-row]'));
  var total = rows.length;
  var fill = root.querySelector('[data-vb-fill]');
  var track = root.querySelector('.vb-progress__track');
  var countEl = root.querySelector('[data-vb-count]');
  var fx = root.querySelector('[data-vb-fx]');
  var win = root.querySelector('[data-vb-win]');
  var statusEl = root.querySelector('[data-vb-status]');
  var checkBtn = root.querySelector('[data-vb-check]');
  var hintBtn = root.querySelector('[data-vb-hint-btn]');
  var revealBtn = root.querySelector('[data-vb-reveal]');
  var resetBtn = root.querySelector('[data-vb-reset]');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var YM_ID = 114364041;
  var solved = {};
  var revealed = false;
  var hintsOn = false;
  var winSent = false;
  var activeIdx = -1;

  var norm = function (s) {
    return String(s || '').trim().toUpperCase();
  };

  var parsed = rows.map(function (row) {
    var raw = row.getAttribute('data-ok') || '';
    var ok = raw.split('|').map(function (chunk) {
      var bits = chunk.split(':');
      return {
        add: norm(bits[0]),
        word: String(bits[1] || '').trim(),
        emoji: bits.slice(2).join(':') || ''
      };
    }).filter(function (x) { return x.add; });
    var wordEl = row.querySelector('.vb-word');
    return {
      input: row.querySelector('[data-vb-input]'),
      mark: row.querySelector('[data-vb-mark]'),
      result: row.querySelector('[data-vb-result]'),
      hint: row.querySelector('[data-vb-hint]'),
      base: wordEl ? wordEl.textContent.trim() : '',
      ok: ok,
      primary: ok[0] || { add: '', word: '', emoji: '' }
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

  var setResult = function (p, match) {
    if (!p.result) return;
    p.result.textContent = '';
    var eq = document.createElement('span');
    eq.textContent = match.add + ' + ' + p.base + ' = ';
    var b = document.createElement('b');
    b.textContent = match.word;
    var em = document.createElement('span');
    em.className = 'vb-result__emoji';
    em.setAttribute('aria-hidden', 'true');
    em.textContent = match.emoji || '✨';
    p.result.appendChild(eq);
    p.result.appendChild(b);
    p.result.appendChild(document.createTextNode(' '));
    p.result.appendChild(em);
    p.result.hidden = false;
  };

  var clearRow = function (row, p) {
    row.classList.remove('is-correct', 'is-wrong', 'is-revealed', 'is-pop', 'is-shake');
    if (p.mark) p.mark.textContent = '';
    if (p.result) {
      p.result.hidden = true;
      p.result.textContent = '';
    }
    p.input.removeAttribute('aria-invalid');
  };

  var burst = function (row) {
    for (var s = 0; s < 8; s += 1) {
      var spark = document.createElement('span');
      spark.className = 'vb-spark';
      spark.style.setProperty('--r', (s * 45) + 'deg');
      spark.style.background = s % 2 ? 'var(--accent-yellow)' : 'var(--accent-green)';
      row.appendChild(spark);
      (function (el) {
        window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
      })(spark);
    }
  };

  var showRight = function (row, p, match) {
    row.classList.remove('is-wrong', 'is-revealed', 'is-shake');
    row.classList.add('is-correct');
    restart(row, 'is-pop');
    p.input.value = match.add;
    p.input.readOnly = true;
    p.input.setAttribute('aria-invalid', 'false');
    if (p.mark) p.mark.textContent = '✓';
    if (p.hint) p.hint.hidden = true;
    setResult(p, match);
    if (!reduceMotion) burst(row);
  };

  var markWrong = function (row, p) {
    row.classList.remove('is-correct', 'is-revealed', 'is-pop');
    row.classList.add('is-wrong');
    restart(row, 'is-shake');
    if (p.mark) p.mark.textContent = '✗';
    p.input.setAttribute('aria-invalid', 'true');
    if (p.hint) p.hint.hidden = false;
  };

  var focusNext = function (fromIndex) {
    for (var k = 1; k <= rows.length; k += 1) {
      var idx = (fromIndex + k) % rows.length;
      if (solved[idx] || rows[idx].classList.contains('is-revealed')) continue;
      if (parsed[idx].input) parsed[idx].input.focus();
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
        dot.className = 'vb-fx__dot';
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
      goal('volshebnaya_bukva_solved');
    }
    if (!reduceMotion) saySrc('/audio/frazy/molodec.mp3', 'Молодец!', 0.95);
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  var check = function () {
    var filled = 0;
    var editable = 0;
    var lastRight = -1;

    rows.forEach(function (row, i) {
      if (solved[i] || row.classList.contains('is-revealed')) return;
      editable += 1;
      var p = parsed[i];
      if (!p.input) return;
      var value = norm(p.input.value);
      if (!value) {
        clearRow(row, p);
        if (p.hint) p.hint.hidden = !hintsOn;
        return;
      }
      filled += 1;
      var match = null;
      for (var k = 0; k < p.ok.length; k += 1) {
        if (p.ok[k].add === value) { match = p.ok[k]; break; }
      }
      if (match) {
        solved[i] = true;
        lastRight = i;
        showRight(row, p, match);
      } else {
        markWrong(row, p);
      }
    });
    updateProgress();

    if (solvedCount() === total) {
      if (revealed) {
        revealed = false;
        if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
      }
      setStatus('🎉 Волшебство получилось! Все слова превращены!', 'win');
      celebrate();
      return;
    }
    if (!editable) {
      setStatus('Ответы открыты. Нажми «Заново», чтобы решить самому.', '');
      return;
    }
    if (!filled) {
      setStatus('Впиши одну букву в окошко и нажми «Проверить» или Enter.', '');
      return;
    }
    if (lastRight >= 0) {
      focusNext(lastRight);
      setStatus('Верно! Осталось: ' + (total - solvedCount()) + '. Следующее слово уже ждёт.', 'ok');
    } else {
      setStatus('Пока не подходит. Подсказка уже открыта под заданием — попробуй другую букву.', 'try');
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
      setStatus('Все слова уже разгаданы!', 'win');
      return;
    }
    if (!revealed) {
      rows.forEach(function (row, i) {
        if (solved[i]) return;
        var p = parsed[i];
        if (!p.input) return;
        clearRow(row, p);
        p.input.value = p.primary.add;
        p.input.readOnly = true;
        p.input.setAttribute('aria-invalid', 'false');
        row.classList.add('is-revealed');
        if (p.hint) p.hint.hidden = true;
        setResult(p, p.primary);
      });
      revealed = true;
      root.classList.remove('is-done');
      if (win) win.hidden = true;
      if (revealBtn) revealBtn.textContent = '🙈 Скрыть ответы';
      setStatus('Ответы показаны. Проговорите с ребёнком, какая буква добавилась и что значит новое слово.', '');
      return;
    }
    rows.forEach(function (row, i) {
      if (!row.classList.contains('is-revealed')) return;
      var p = parsed[i];
      clearRow(row, p);
      if (!p.input) return;
      p.input.readOnly = false;
      p.input.value = '';
      if (p.hint) p.hint.hidden = true;
    });
    revealed = false;
    if (revealBtn) revealBtn.textContent = '👀 Показать ответы';
    setStatus('', '');
  };

  var reset = function () {
    stopSay();
    rows.forEach(function (row, i) {
      var p = parsed[i];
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
    if (parsed[0] && parsed[0].input) parsed[0].input.focus();
  };

  if (checkBtn) checkBtn.addEventListener('click', check);
  if (hintBtn) hintBtn.addEventListener('click', function () { setHints(!hintsOn); });
  if (revealBtn) revealBtn.addEventListener('click', reveal);
  if (resetBtn) resetBtn.addEventListener('click', reset);

  rows.forEach(function (row, i) {
    var p = parsed[i];
    var sayPic = row.querySelector('[data-vb-say]');
    if (sayPic) {
      var sayWord = function () {
        saySrc(sayPic.getAttribute('data-audio') || '', sayPic.getAttribute('data-say') || '', 0.85);
      };
      sayPic.addEventListener('click', sayWord);
      sayPic.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          sayWord();
        }
      });
    }
    if (!p.input) return;
    p.input.addEventListener('focus', function () { activeIdx = i; });
    p.input.addEventListener('input', function () {
      var v = p.input.value;
      var cleaned = v.replace(/[^А-Яа-яЁё]/g, '').slice(-1);
      p.input.value = cleaned ? cleaned.toUpperCase() : '';
      if (row.classList.contains('is-revealed')) return;
      if (row.classList.contains('is-wrong')) {
        row.classList.remove('is-wrong');
        if (p.mark) p.mark.textContent = '';
        p.input.removeAttribute('aria-invalid');
      }
    });
    p.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      }
    });
  });

  var pickLetter = function (letter) {
    var open = function (k) { return !solved[k] && !rows[k].classList.contains('is-revealed'); };
    var idx = activeIdx >= 0 && open(activeIdx) ? activeIdx : -1;
    for (var k = 0; idx < 0 && k < rows.length; k += 1) {
      if (open(k)) idx = k;
    }
    if (idx < 0 || !parsed[idx].input) return;
    parsed[idx].input.value = letter;
    parsed[idx].input.dispatchEvent(new Event('input', { bubbles: true }));
    activeIdx = idx;
    check();
  };

  var tray = root.querySelector('[data-vb-tray]');
  if (tray) {
    var pool = {};
    parsed.forEach(function (p) { p.ok.forEach(function (a) { pool[a.add] = true; }); });
    ['А', 'О', 'И', 'Л', 'Р', 'С', 'Т', 'Н', 'М', 'К', 'Б', 'Д'].forEach(function (l) {
      if (Object.keys(pool).length < 12) pool[l] = true;
    });
    Object.keys(pool).sort(function (a, b) { return a.localeCompare(b, 'ru'); }).forEach(function (letter) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vb-tray__btn';
      btn.textContent = letter;
      btn.setAttribute('aria-label', 'Буква ' + letter);
      btn.addEventListener('click', function () { pickLetter(letter); });
      tray.appendChild(btn);
    });
  }

  updateProgress();
})();
