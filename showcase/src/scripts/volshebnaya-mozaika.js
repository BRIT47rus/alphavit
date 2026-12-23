/* «Волшебная мозаика» (2026-12-21): интерактив на странице картинки
   /pechat/volshebnaya-mozaika/<slug>/, карточки и отметки на хабе, переключатель
   печатного листа. Клетки с буквами из легенды закрашиваются своим цветом,
   клетки-фон встряхиваются. Есть искорки на клетке, серия «🔥 ×N» при быстрых
   нажатиях, подсказки на 25 / 50 / 75 %, озвучка буквы (можно выключить), волна
   появления картинки и блеск при победе. Открытые картинки запоминаются в
   localStorage и отмечаются на хабе. Без JS остаётся лист для печати. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DONE_KEY = 'bukwosha-mozaika-done';
  var VOICE_KEY = 'bukwosha-mozaika-voice';

  var readStore = function (key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  };
  var writeStore = function (key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ок */ }
  };

  var doneMap = readStore(DONE_KEY, {});

  /* Хаб: отметка «открыта» у картинок, которые уже раскрашены */
  document.querySelectorAll('[data-mz-card]').forEach(function (card) {
    var badge = card.querySelector('[data-mz-done]');
    if (badge && doneMap[card.getAttribute('data-mz-card')]) badge.hidden = false;
  });

  /* ── Переключатель варианта печатного листа ── */
  var sheet = document.querySelector('[data-sheet]');
  var variantBtns = Array.prototype.slice.call(document.querySelectorAll('[data-mz-variant]'));
  if (sheet && variantBtns.length) {
    variantBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-mz-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        variantBtns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  var root = document.querySelector('[data-mz]');
  if (!root) return;

  var slug = root.getAttribute('data-mz-slug') || '';
  var grid = root.querySelector('[data-mz-grid]');
  var cols = parseInt((grid && grid.style.getPropertyValue('--mz-cols')) || '15', 10) || 15;
  var cells = Array.prototype.slice.call(root.querySelectorAll('[data-mz-cell]'));
  var paintCells = cells.filter(function (c) { return c.hasAttribute('data-color'); });
  var total = paintCells.length;
  var fill = root.querySelector('[data-mz-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-mz-count]');
  var fx = root.querySelector('[data-mz-fx]');
  var win = root.querySelector('[data-mz-win]');
  var statusEl = root.querySelector('[data-mz-status]');
  var hintBtn = root.querySelector('[data-mz-hint]');
  var revealBtn = root.querySelector('[data-mz-reveal]');
  var resetBtn = root.querySelector('[data-mz-reset]');
  var sayBtn = root.querySelector('[data-mz-say]');
  var voiceBtn = root.querySelector('[data-mz-voice]');
  var comboEl = root.querySelector('[data-mz-combo]');
  var hintTimer = null;
  var winTimer = null;
  var comboTimer = null;
  var winShown = false;
  var runId = 0;
  var combo = 0;
  var lastPaintAt = 0;
  var milestonesShown = {};
  var voiceOn = !!readStore(VOICE_KEY, true);

  /* Волна появления картинки: клетки открываются по диагонали от левого верха */
  cells.forEach(function (c, i) {
    var row = Math.floor(i / cols);
    var col = i % cols;
    c.style.setProperty('--d', ((row + col) * 26) + 'ms');
  });

  var paintLetters = [];
  paintCells.forEach(function (c) {
    var l = (c.getAttribute('data-letter') || '').toUpperCase();
    if (l && paintLetters.indexOf(l) === -1) paintLetters.push(l);
  });

  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

  var setStatus = function (text, tone) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.setAttribute('data-tone', tone || '');
  };

  var filledCount = function () {
    var n = 0;
    paintCells.forEach(function (c) { if (c.classList.contains('is-filled')) n += 1; });
    return n;
  };

  var updateProgress = function () {
    var n = filledCount();
    var pct = total ? Math.round((n / total) * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(n));
    if (countEl) countEl.textContent = 'Раскрашено ' + n + ' из ' + total + ' клеток';
    return n;
  };

  var burst = function (count) {
    if (!fx || reduceMotion) return;
    fx.innerHTML = '';
    var colors = ['var(--accent-yellow)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-coral)', 'var(--accent-purple)', 'var(--accent-orange)'];
    for (var i = 0; i < count; i += 1) {
      var dot = document.createElement('span');
      dot.className = 'pb-fx__dot';
      dot.style.left = Math.round(Math.random() * 100) + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      dot.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
      fx.appendChild(dot);
    }
    window.setTimeout(function () { if (fx) fx.innerHTML = ''; }, 2600);
  };

  /* Искры из клетки в её цвете: появляются в body, чтобы их не обрезал край поля */
  var sparkAt = function (cell) {
    if (reduceMotion) return;
    var r = cell.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var color = getComputedStyle(cell).getPropertyValue('--mz-c').trim() || 'var(--accent-yellow)';
    for (var i = 0; i < 8; i += 1) {
      var s = document.createElement('span');
      var ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      var dist = 26 + Math.random() * 18;
      s.className = 'mz-spark';
      s.style.left = (cx - 4) + 'px';
      s.style.top = (cy - 4) + 'px';
      s.style.background = color;
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      document.body.appendChild(s);
      window.setTimeout(function (el) {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 760, s);
    }
  };

  /* Серия быстрых закрашиваний: «🔥 ×3», «×4»… */
  var bumpCombo = function () {
    if (!comboEl) return;
    var now = Date.now();
    combo = now - lastPaintAt < 1800 ? combo + 1 : 1;
    lastPaintAt = now;
    if (combo < 3) return;
    comboEl.textContent = '🔥 ×' + (combo > 9 ? '9+' : combo);
    comboEl.hidden = false;
    comboEl.classList.remove('is-show');
    void comboEl.offsetWidth;
    comboEl.classList.add('is-show');
    if (comboTimer) window.clearTimeout(comboTimer);
    comboTimer = window.setTimeout(function () {
      comboEl.hidden = true;
      comboTimer = null;
    }, 1400);
  };

  var milestones = [
    [0.25, 'Четверть картинки уже видна! 🌟'],
    [0.5, 'Половина! Картинка проступает 👀'],
    [0.75, 'Почти готово — осталось чуть-чуть! 🚀'],
  ];
  var checkMilestones = function (n) {
    var pct = total ? n / total : 0;
    milestones.forEach(function (m) {
      if (!milestonesShown[m[0]] && pct >= m[0]) {
        milestonesShown[m[0]] = true;
        setStatus(m[1], 'ok');
      }
    });
  };

  /* ── Озвучка: буква при закрашивании (можно выключить), слово при победе ── */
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
  var speakLetter = function (text, cell) {
    if (!voiceOn) return;
    var src = cell && cell.getAttribute('data-letter-audio') || '';
    if (!src || !window.Audio) {
      if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
      speakText(text, 1);
      return;
    }
    stopSay();
    var seq = saySeq;
    try {
      var a = new window.Audio(src);
      a.preload = 'auto';
      currentAudio = a;
      var fallback = function () {
        if (seq !== saySeq || currentAudio !== a) return;
        currentAudio = null;
        speakText(text, 1);
      };
      a.onerror = fallback;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(fallback);
    } catch (e) { speakText(text, 1); }
  };
  var sayWord = function () {
    if (!sayBtn) return;
    var word = sayBtn.getAttribute('data-word') || '';
    var src = sayBtn.getAttribute('data-audio') || '';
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
          speakText(word, 0.85);
        };
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(fallback);
      } catch (e) { speakText(word, 0.85); }
    } else {
      speakText(word, 0.85);
    }
  };
  if (sayBtn) sayBtn.addEventListener('click', sayWord);

  if (voiceBtn) {
    var paintVoiceBtn = function () {
      voiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
      voiceBtn.textContent = voiceOn ? '🔈 Буквы вслух: вкл' : '🔇 Буквы вслух: выкл';
    };
    paintVoiceBtn();
    voiceBtn.addEventListener('click', function () {
      voiceOn = !voiceOn;
      writeStore(VOICE_KEY, voiceOn);
      paintVoiceBtn();
      if (!voiceOn) stopSay();
    });
  }

  var clearHint = function () {
    paintCells.forEach(function (c) { c.classList.remove('is-hint'); });
  };

  var showHint = function () {
    if (winShown) return;
    var next = null;
    for (var i = 0; i < paintCells.length; i += 1) {
      if (!paintCells[i].classList.contains('is-filled')) { next = paintCells[i]; break; }
    }
    if (!next) return;
    clearHint();
    next.classList.add('is-hint');
    var letter = (next.getAttribute('data-letter') || '').toUpperCase();
    var colorName = next.getAttribute('data-color-name') || '';
    setStatus('Подсказка: найди букву ' + letter + ' и раскрась её' + (colorName ? ' (' + colorName + ')' : '') + ' — клетка уже мигает.', '');
    if (next.scrollIntoView && !reduceMotion) {
      try { next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (e) { /* ок */ }
    }
    if (hintTimer) window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(function () {
      hintTimer = null;
      next.classList.remove('is-hint');
    }, 2800);
  };
  if (hintBtn) hintBtn.addEventListener('click', showHint);

  var fillCell = function (cell, animate) {
    if (cell.classList.contains('is-filled')) return false;
    cell.classList.add('is-filled');
    cell.setAttribute('aria-pressed', 'true');
    if (animate && !reduceMotion) {
      cell.classList.remove('is-pop');
      void cell.offsetWidth;
      cell.classList.add('is-pop');
    }
    return true;
  };

  var winNow = function () {
    if (winShown) return;
    winShown = true;
    if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
    if (comboTimer) { window.clearTimeout(comboTimer); comboTimer = null; }
    if (comboEl) comboEl.hidden = true;
    clearHint();
    root.classList.add('is-done', 'is-won');
    if (grid) grid.classList.add('is-revealing');
    if (win) win.hidden = false;
    if (hintBtn) hintBtn.disabled = true;
    if (revealBtn) revealBtn.disabled = true;
    setStatus('🎉 Картинка открылась! Ты молодец!', 'win');
    goal('mozaika_done');
    doneMap[slug] = 1;
    writeStore(DONE_KEY, doneMap);
    burst(40);
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    /* Слово-картинку произносим, когда волна открытия почти прошла. */
    var atRun = runId;
    if (winTimer) window.clearTimeout(winTimer);
    winTimer = window.setTimeout(function () {
      winTimer = null;
      if (winShown && atRun === runId) sayWord();
    }, reduceMotion ? 300 : 1100);
  };

  cells.forEach(function (cell) {
    cell.addEventListener('click', function () {
      if (winShown) return;
      if (!cell.hasAttribute('data-color')) {
        if (!reduceMotion) {
          cell.classList.remove('is-wrong');
          void cell.offsetWidth;
          cell.classList.add('is-wrong');
          window.setTimeout(function () { cell.classList.remove('is-wrong'); }, 450);
        }
        var bgLetter = (cell.getAttribute('data-letter') || '').toUpperCase();
        setStatus('Это буква ' + bgLetter + ' — её не раскрашиваем. Ищи буквы из легенды: ' + paintLetters.join(', ') + '.', 'try');
        return;
      }
      if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
      clearHint();
      if (!fillCell(cell, true)) return;
      sparkAt(cell);
      bumpCombo();
      var n = updateProgress();
      var letter = (cell.getAttribute('data-letter') || '').toUpperCase();
      var colorName = cell.getAttribute('data-color-name') || '';
      setStatus('Буква ' + letter + ' — ' + colorName + '! Раскрашено ' + n + ' из ' + total + '.', 'ok');
      speakLetter('буква ' + letter.toLowerCase(), cell);
      if (n === total) winNow();
      else checkMilestones(n);
    });
  });

  if (revealBtn) {
    revealBtn.addEventListener('click', function () {
      if (winShown) return;
      if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
      clearHint();
      revealBtn.disabled = true;
      var pending = paintCells.filter(function (c) { return !c.classList.contains('is-filled'); });
      if (!pending.length) { winNow(); return; }
      setStatus('Смотри, как появляется картинка!', '');
      var atRun = runId;
      if (reduceMotion) {
        pending.forEach(function (c) { fillCell(c, false); });
        updateProgress();
        winNow();
        return;
      }
      pending.forEach(function (c, i) {
        window.setTimeout(function () {
          if (winShown || atRun !== runId) return;
          fillCell(c, true);
          var n = updateProgress();
          if (i === pending.length - 1 && n === total) winNow();
        }, Math.min(i * 14, 900));
      });
    });
  }

  var reset = function () {
    runId += 1;
    if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
    if (winTimer) { window.clearTimeout(winTimer); winTimer = null; }
    if (comboTimer) { window.clearTimeout(comboTimer); comboTimer = null; }
    if (comboEl) comboEl.hidden = true;
    combo = 0;
    lastPaintAt = 0;
    milestonesShown = {};
    stopSay();
    cells.forEach(function (c) {
      c.classList.remove('is-filled', 'is-pop', 'is-wrong', 'is-hint');
      if (c.hasAttribute('data-color')) c.setAttribute('aria-pressed', 'false');
    });
    winShown = false;
    root.classList.remove('is-done', 'is-won');
    if (grid) grid.classList.remove('is-revealing');
    if (win) win.hidden = true;
    if (fx) fx.innerHTML = '';
    if (hintBtn) hintBtn.disabled = false;
    if (revealBtn) revealBtn.disabled = false;
    updateProgress();
    setStatus('', '');
  };

  if (resetBtn) resetBtn.addEventListener('click', reset);
  window.addEventListener('pagehide', function () { stopSay(); });
  updateProgress();
})();
