/* «Рабочие листы по буквам» (2026-12-22): интерактив на странице буквы
   /pechat/logopediya/bukvy/<slug>/ и отметки на хабе.
   Мини-игры: «есть ли звук в слове», «найди букву», «место звука»,
   «твёрдый или мягкий» (для парных согласных), «обведи букву»,
   «прочитай слоги», «прочитай слова», «составь слово», «звукобуквенный
   анализ». Верные ответы подсвечиваются, ошибки мягкие (тряска + подсказка).
   Озвучка: запись из /audio/, иначе синтез речи ru-RU. Кнопки «Лист 1 / Лист 2»
   переключают печатный лист; активный лист печатается. Пройденные буквы
   запоминаются в localStorage (`bukwosha_bukvy_done`) и отмечаются на хабе.
   Без JS остаются листы для печати и статичный текст заданий. */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}

  var YM_ID = 114364041;
  var DONE_KEY = 'bukwosha_bukvy_done';
  var MOOD_KEY = 'bukwosha_bukvy_mood';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var readStore = function (key, fallback) {
    try {
      var v = window.localStorage.getItem(key+familySuffix);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  };
  var writeStore = function (key, value) {
    try { window.localStorage.setItem(key+familySuffix, JSON.stringify(value)); } catch (e) { /* ок */ }
  };
  var goal = function (name) {
    if (typeof window.ym === 'function') {
      try { window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  };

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
  var sayFrom = function (el, overrideRate) {
    if (!el) return;
    saySrc(
      el.getAttribute('data-audio') || '',
      el.getAttribute('data-say') || el.textContent || '',
      overrideRate || (el.hasAttribute('data-bz-syl') ? 0.72 : 0.85),
    );
  };
  /* Склейка нескольких записей подряд (задание: фрагменты + буква/слово). */
  var playList = function (urls, text, rate) {
    stopSay();
    var seq = saySeq;
    var list = (urls || []).filter(function (u) { return !!u; });
    if (!list.length) { speakText(text, rate); return; }
    var i = 0;
    var played = 0;
    var next = function () {
      if (seq !== saySeq) return;
      if (i >= list.length) {
        if (!played) speakText(text, rate);
        return;
      }
      var src = list[i];
      i += 1;
      try {
        var a = new window.Audio(src);
        a.preload = 'auto';
        currentAudio = a;
        var done = false;
        var after = function (ok) {
          if (done) return;
          done = true;
          if (seq !== saySeq) return;
          currentAudio = null;
          if (ok) played += 1;
          next();
        };
        a.onended = function () { after(true); };
        a.onerror = function () { after(false); };
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function () { after(false); });
      } catch (e) { next(); }
    };
    next();
  };

  /* ── Переключатель печатных листов ── */
  var sheetTabs = Array.prototype.slice.call(document.querySelectorAll('[data-bz-sheet-tab]'));
  var sheetPanes = Array.prototype.slice.call(document.querySelectorAll('[data-bz-sheet-pane]'));
  if (sheetTabs.length && sheetPanes.length) {
    sheetTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-bz-sheet-tab');
        sheetTabs.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        sheetPanes.forEach(function (pane) {
          pane.hidden = pane.getAttribute('data-bz-sheet-pane') !== id;
        });
      });
    });
  }

  /* ── Хаб: отметки пройденных букв ── */
  var doneMap = readStore(DONE_KEY, {});
  if (!doneMap || typeof doneMap !== 'object') doneMap = {};
  var SEEN_KEY = 'bukwosha_bukvy_seen';
  var NAME_KEY = 'bukwosha_child_name';
  var seenMap = readStore(SEEN_KEY, {});
  if (!seenMap || typeof seenMap !== 'object') seenMap = {};
  var hubCards = Array.prototype.slice.call(document.querySelectorAll('[data-bz-card]'));
  if (hubCards.length) {
    var doneLetters = 0;
    var seenChanged = false;
    hubCards.forEach(function (card) {
      var slug = card.getAttribute('data-bz-card');
      if (doneMap[slug]) {
        card.classList.add('is-done');
        doneLetters += 1;
        var badge = card.querySelector('[data-bz-done]');
        if (badge) {
          badge.hidden = false;
          /* Новая наклейка приклеивается с хлопком один раз, потом — спокойно. */
          if (!seenMap[slug] && !reduceMotion) badge.classList.add('is-new');
        }
        if (!seenMap[slug]) { seenMap[slug] = 1; seenChanged = true; }
      }
    });
    if (seenChanged) writeStore(SEEN_KEY, seenMap);
    var hubProgress = document.querySelector('[data-bz-hub-progress]');
    if (hubProgress) {
      hubProgress.hidden = false;
      hubProgress.textContent = doneLetters
        ? 'Наклеек в альбоме: ' + doneLetters + ' из ' + hubCards.length + '. Так держать!'
        : 'Наклеек в альбоме пока нет: 0 из ' + hubCards.length + '. Выберите любую букву — начнём!';
    }
  }

  /* Диплом: имя ребёнка запоминаем между буквами, дата — сегодняшняя. */
  var nameInputs = Array.prototype.slice.call(document.querySelectorAll('[data-bz-name]'));
  var savedName = readStore(NAME_KEY, '');
  nameInputs.forEach(function (inp) {
    if (typeof savedName === 'string') inp.value = savedName;
    inp.addEventListener('input', function () {
      var v = inp.value.slice(0, 30);
      writeStore(NAME_KEY, v);
      nameInputs.forEach(function (other) { if (other !== inp) other.value = v; });
    });
  });
  var today = new Date();
  var pad2 = function (x) { return (x < 10 ? '0' : '') + x; };
  var dateText = pad2(today.getDate()) + '.' + pad2(today.getMonth() + 1) + '.' + today.getFullYear();
  Array.prototype.forEach.call(document.querySelectorAll('[data-bz-date]'), function (el) { el.textContent = dateText; });
  var showDiplomaTab = function () {
    var tab = document.querySelector('[data-bz-diploma-tab]');
    if (tab) tab.hidden = false;
  };

  var root = document.querySelector('[data-bz]');
  if (!root) return;

  var initialHTML = root.innerHTML;
  var slug = root.getAttribute('data-bz-slug') || '';
  var letter = root.getAttribute('data-bz-letter') || '';
  var letterAudio = root.getAttribute('data-bz-letter-audio') || '';
  var moodAudio = {
    sad: '/audio/frazy/logopediya-bukvy-self-sad.mp3',
    neutral: '/audio/frazy/logopediya-bukvy-self-neutral.mp3',
    happy: '/audio/frazy/logopediya-bukvy-self-happy.mp3',
  };
  var doneTasks = {};
  var selectedColor = '';
  var winShown = false;

  var setStatus = function (scope, text, tone) {
    if (!scope) return;
    var el = scope.querySelector('[data-bz-status]');
    if (!el) return;
    el.textContent = text || '';
    if(tone==='win' && !scope.dataset.prizeGiven){
      scope.dataset.prizeGiven='1';
      document.dispatchEvent(new CustomEvent('pet:earn',{detail:{kind:'letter',letter:letter}}));
    }
    el.setAttribute('data-tone', tone || '');
  };
  var shake = function (el) {
    if (!el || reduceMotion) return;
    el.classList.remove('is-shake');
    void el.offsetWidth;
    el.classList.add('is-shake');
    window.setTimeout(function () { el.classList.remove('is-shake'); }, 480);
  };
  var burst = function (count) {
    var fx = root.querySelector('[data-bz-fx]');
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

  var addTrainCar = function (task, syllables) {
    var track = task && task.querySelector('[data-bz-track]');
    if (!track) return;
    var car = document.createElement('span');
    car.className = 'bz-track__car' + (reduceMotion ? '' : ' is-new');
    car.innerHTML = '🚃<b>' + syllables + '</b>';
    car.setAttribute('aria-label', 'Вагончик: ' + syllables + (syllables === 1 ? ' слог' : ' слога'));
    track.appendChild(car);
  };

  var updateBar = function () {
    var tasks = root.querySelectorAll('[data-bz-task][data-bz-game]');
    var total = tasks.length;
    var n = 0;
    Array.prototype.forEach.call(tasks, function (t) { if (t.classList.contains('is-done')) n += 1; });
    var fill = root.querySelector('[data-bz-fill]');
    var track = root.querySelector('.pb-progress__track');
    var countEl = root.querySelector('[data-bz-count]');
    var pct = total ? Math.round((n / total) * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(n));
    if (countEl) countEl.textContent = 'Пройдено заданий: ' + n + ' из ' + total;
    if (total && n === total) celebrateAll();
  };

  var celebrateAll = function () {
    if (winShown) return;
    winShown = true;
    root.classList.add('is-won');
    var win = root.querySelector('[data-bz-win]');
    if (win) win.hidden = false;
    burst(40);
    doneMap[slug] = 1;
    writeStore(DONE_KEY, doneMap);
    showDiplomaTab();
    goal('bukvy_zadaniya_done');
    playList([
      '/audio/frazy/molodec.mp3', '/audio/frazy/bukva.mp3', letterAudio,
      '/audio/frazy/logopediya-bukvy-proydena.mp3',
    ], 'Молодец! Буква ' + letter + ' пройдена!', 0.95);
    if (win && win.scrollIntoView && !reduceMotion) {
      try { win.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { /* ок */ }
    }
  };

  var completeTask = function (name) {
    if (doneTasks[name]) return;
    doneTasks[name] = true;
    var task = root.querySelector('[data-bz-task="' + name + '"]');
    if (task) {
      task.classList.add('is-done');
      var star = task.querySelector('[data-bz-star]');
      if (star) {
        star.textContent = '★';
        star.classList.add('is-on');
      }
    }
    burst(16);
    updateBar();
  };

  var resetGame = function () {
    stopSay();
    if (traceModal && traceModal.parentNode === document.body) traceModal.remove();
    traceModal = null;
    traceCard = null;
    traceCanvas = null;
    traceCtx = null;
    traceDrawing = false;
    root.innerHTML = initialHTML;
    mazeRun = null;
    doneTasks = {};
    selectedColor = '';
    winShown = false;
    root.classList.remove('is-won');
    updateBar();
  };

  /* ── 7. Обведи букву: поле обводки в модалке ──
     Маска буквы строится по шрифту на offscreen-канвасе (сетка 6 px).
     Засчитываем клетки внутри буквы, которые ребёнок закрасил кистью. */
  var TR_SIZE = 360;
  var TR_CELL = 6;
  var TR_GRID = TR_SIZE / TR_CELL;
  var TR_DONE_AT = 0.8;
  var traceModal = null;
  var traceCard = null;
  var traceCanvas = null;
  var traceCtx = null;
  var traceLetter = '';
  var traceFamily = 'sans-serif';
  var traceMask = null;
  var traceTouched = null;
  var traceLetterCells = 0;
  var traceHit = 0;
  var traceLast = null;
  var traceDrawing = false;
  var traceDone = false;
  var traceBrush = '#000';
  var traceWarm = false;

  /* Канвас не понимает var(): берём итоговый цвет через временный элемент. */
  var cssVar = function (el, name) {
    if (!el) return '#000';
    var probe = document.createElement('span');
    probe.style.color = 'var(' + name + ')';
    el.appendChild(probe);
    var c = window.getComputedStyle(probe).color;
    probe.remove();
    return c || '#000';
  };
  var traceSetFont = function (ctx) {
    ctx.font = '900 ' + Math.round(TR_SIZE * 0.72) + 'px ' + traceFamily;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  };
  var traceLayout = function (ctx) {
    traceSetFont(ctx);
    var m = ctx.measureText(traceLetter);
    var asc = m.actualBoundingBoxAscent || 0;
    var desc = m.actualBoundingBoxDescent || 0;
    return { x: TR_SIZE / 2, y: (TR_SIZE + asc - desc) / 2 };
  };
  var traceBuildMask = function () {
    var c = document.createElement('canvas');
    c.width = TR_SIZE;
    c.height = TR_SIZE;
    var mctx = c.getContext('2d');
    var pos = traceLayout(mctx);
    mctx.fillStyle = '#000';
    mctx.fillText(traceLetter, pos.x, pos.y);
    var px = mctx.getImageData(0, 0, TR_SIZE, TR_SIZE).data;
    traceMask = new Uint8Array(TR_GRID * TR_GRID);
    traceLetterCells = 0;
    for (var gy = 0; gy < TR_GRID; gy += 1) {
      for (var gx = 0; gx < TR_GRID; gx += 1) {
        var x = gx * TR_CELL + TR_CELL / 2;
        var y = gy * TR_CELL + TR_CELL / 2;
        if (px[(y * TR_SIZE + x) * 4 + 3] > 127) {
          traceMask[gy * TR_GRID + gx] = 1;
          traceLetterCells += 1;
        }
      }
    }
  };
  var traceDrawGuide = function () {
    var ctx = traceCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, TR_SIZE, TR_SIZE);
    var pos = traceLayout(ctx);
    ctx.fillStyle = cssVar(traceModal, '--bg-section-alt');
    ctx.fillText(traceLetter, pos.x, pos.y);
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = cssVar(traceModal, '--text-muted');
    ctx.strokeText(traceLetter, pos.x, pos.y);
    ctx.setLineDash([]);
  };
  var traceSetStatus = function (text, tone) {
    var el = traceModal && traceModal.querySelector('[data-bz-modal-status]');
    if (!el) return;
    el.textContent = text || '';
    el.setAttribute('data-tone', tone || '');
  };
  var traceMeter = function () {
    var fill = traceModal && traceModal.querySelector('[data-bz-modal-fill]');
    var ratio = traceLetterCells ? traceHit / traceLetterCells : 0;
    if (fill) fill.style.width = Math.min(100, Math.round((ratio / TR_DONE_AT) * 100)) + '%';
    if (!traceWarm && ratio >= TR_DONE_AT * 0.5) {
      traceWarm = true;
      traceSetStatus('Здорово! Так держать, продолжай.', 'ok');
    }
    return ratio;
  };
  var traceMark = function (x, y) {
    var gx = Math.floor(x / TR_CELL);
    var gy = Math.floor(y / TR_CELL);
    for (var dy = -3; dy <= 3; dy += 1) {
      for (var dx = -3; dx <= 3; dx += 1) {
        var cx = gx + dx;
        var cy = gy + dy;
        if (cx < 0 || cy < 0 || cx >= TR_GRID || cy >= TR_GRID) continue;
        var idx = cy * TR_GRID + cx;
        if (traceTouched[idx]) continue;
        traceTouched[idx] = 1;
        if (traceMask[idx]) traceHit += 1;
      }
    }
  };
  var tracePaint = function (p) {
    if (!traceCtx || traceDone) return;
    var from = traceLast || p;
    traceCtx.strokeStyle = traceBrush;
    traceCtx.lineWidth = 34;
    traceCtx.lineCap = 'round';
    traceCtx.lineJoin = 'round';
    traceCtx.beginPath();
    traceCtx.moveTo(from.x, from.y);
    traceCtx.lineTo(p.x, p.y);
    traceCtx.stroke();
    var steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 3));
    for (var i = 1; i <= steps; i += 1) {
      var t = i / steps;
      traceMark(from.x + (p.x - from.x) * t, from.y + (p.y - from.y) * t);
    }
    traceLast = p;
    if (traceMeter() >= TR_DONE_AT) traceFinish();
  };
  var tracePos = function (ev) {
    var r = traceCanvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (TR_SIZE / r.width),
      y: (ev.clientY - r.top) * (TR_SIZE / r.height)
    };
  };
  var traceReset = function () {
    traceTouched = new Uint8Array(TR_GRID * TR_GRID);
    traceHit = 0;
    traceLast = null;
    traceDone = false;
    traceWarm = false;
    traceDrawGuide();
    traceMeter();
  };
  var traceFinish = function () {
    if (traceDone) return;
    traceDone = true;
    traceDrawing = false;
    var card = traceCard;
    var ttask = card.closest('[data-bz-task]');
    card.classList.add('is-on');
    card.setAttribute('aria-pressed', 'true');
    traceSetStatus('Ура! Буква ' + traceLetter + ' обведена!', 'win');
    playList([
      '/audio/frazy/ura.mp3', '/audio/frazy/bukva.mp3', letterAudio,
      '/audio/frazy/logopediya-bukvy-obvedena.mp3',
    ], 'Ура! Буква ' + traceLetter + ' обведена!', 0.95);
    burst(18);
    var allTr = ttask.querySelectorAll('[data-bz-trace-letter]').length;
    var doneTr = ttask.querySelectorAll('[data-bz-trace-letter].is-on').length;
    if (doneTr === allTr) {
      setStatus(ttask, 'Молодец! Обе буквы обведены.', 'win');
      completeTask('trace');
    } else {
      setStatus(ttask, 'Обведено ' + doneTr + ' из ' + allTr + '. Теперь вторая буква.', 'ok');
    }
    window.setTimeout(function () {
      if (traceCard === card) closeTrace();
    }, 1100);
  };
  var bindTrace = function (modal) {
    if (modal.getAttribute('data-bz-bound')) return;
    modal.setAttribute('data-bz-bound', '1');
    var canvas = modal.querySelector('[data-bz-canvas]');
    modal.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t === modal || (t.closest && t.closest('[data-bz-modal-close]'))) { closeTrace(); return; }
      if (t.closest && t.closest('[data-bz-modal-clear]')) { clearTrace(); return; }
    });
    canvas.addEventListener('pointerdown', function (ev) {
      if (!traceCanvas || traceDone) return;
      ev.preventDefault();
      traceDrawing = true;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ок */ }
      tracePaint(tracePos(ev));
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!traceDrawing || !traceCanvas) return;
      tracePaint(tracePos(ev));
    });
  };
  var openTrace = function (card) {
    var modal = root.querySelector('[data-bz-modal]');
    if (!modal) return;
    /* Переносим в body: у предка-секции есть transform, из-за которого
       position: fixed уехал бы вниз страницы. */
    if (modal.parentNode !== document.body) document.body.appendChild(modal);
    bindTrace(modal);
    traceModal = modal;
    traceCard = card;
    traceCanvas = modal.querySelector('[data-bz-canvas]');
    traceCtx = traceCanvas.getContext('2d');
    traceLetter = card.getAttribute('data-bz-trace-open') || '';
    traceFamily = window.getComputedStyle(root).fontFamily || 'sans-serif';
    traceBrush = cssVar(card.closest('[data-bz-trace]') || card, '--bz-letter-color');
    var title = modal.querySelector('[data-bz-modal-title]');
    if (title) title.textContent = 'Обведи букву ' + traceLetter;
    traceBuildMask();
    traceReset();
    traceSetStatus('Начни водить по пунктирной букве.', '');
    modal.hidden = false;
    saySrc(
      '/audio/frazy/logopediya-bukvy-tracepad-hint.mp3',
      'Води пальцем или мышкой по пунктирному контуру. Заполни букву целиком!',
      0.85,
    );
    var close = modal.querySelector('[data-bz-modal-close]');
    if (close && close.focus) { try { close.focus({ preventScroll: true }); } catch (e) { /* ок */ } }
  };
  var closeTrace = function () {
    if (!traceModal) return;
    var card = traceCard;
    var modal = traceModal;
    modal.hidden = true;
    var task = card && card.closest('[data-bz-task]');
    if (task && modal.parentNode !== task) task.appendChild(modal);
    traceModal = null;
    traceCard = null;
    traceCanvas = null;
    traceCtx = null;
    traceDrawing = false;
    if (!traceDone) stopSay();
    if (card && card.focus && !card.classList.contains('is-on')) { try { card.focus({ preventScroll: true }); } catch (e) { /* ок */ } }
  };
  var clearTrace = function () {
    if (!traceModal) return;
    traceReset();
    traceSetStatus('Чисто! Начни снова.', '');
  };

  var traceEnd = function () { traceDrawing = false; traceLast = null; };
  window.addEventListener('pointerup', traceEnd);
  window.addEventListener('pointercancel', traceEnd);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && traceModal) closeTrace();
  });

  root.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest) return;
    var el;

    /* Кнопка «Пройти заново» */
    el = target.closest('[data-bz-reset]');
    if (el) { resetGame(); return; }

    /* Озвучка задания: склейка записей из data-bz-voice (через «|») */
    el = target.closest('[data-bz-voice]');
    if (el) {
      playList((el.getAttribute('data-bz-voice') || '').split('|'), '', 0.85);
      return;
    }

    /* Озвучка: любая кнопка с data-bz-say */
    var sayEl = target.closest('[data-bz-say]');
    if (sayEl) sayFrom(sayEl);

    /* Самооценка */
    el = target.closest('[data-bz-face]');
    if (el) {
      var self = el.closest('[data-bz-self]');
      Array.prototype.forEach.call(self.querySelectorAll('[data-bz-face]'), function (b) {
        var on = b === el;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var mood = el.getAttribute('data-bz-face');
      var moodText = mood === 'happy'
        ? 'Здорово! Ты молодец!'
        : mood === 'neutral'
          ? 'Хорошая работа! Попробуй ещё раз — и получится всё.'
          : 'Ничего страшного! Повтори задания, и обязательно получится.';
      var selfStatus = self.querySelector('[data-bz-self-status]');
      if (selfStatus) selfStatus.textContent = moodText;
      saySrc(moodAudio[mood] || '', moodText, 0.95);
      var moods = readStore(MOOD_KEY, {});
      if (!moods || typeof moods !== 'object') moods = {};
      moods[slug] = mood;
      writeStore(MOOD_KEY, moods);
      return;
    }

    /* 2. Есть ли звук в слове */
    el = target.closest('[data-bz-mark]');
    if (el) {
      var card = el.closest('[data-bz-word]');
      var task = el.closest('[data-bz-task]');
      if (!card || !task || el.classList.contains('is-on')) return;
      if (card.getAttribute('data-bz-has') === '1') {
        var color = card.getAttribute('data-bz-color') || 'blue';
        el.classList.add('is-on', 'bz-fill--' + color);
        el.setAttribute('aria-pressed', 'true');
        var totalHas = task.querySelectorAll('[data-bz-word][data-bz-has="1"]').length;
        var doneHas = task.querySelectorAll('[data-bz-word][data-bz-has="1"] [data-bz-mark].is-on').length;
        if (doneHas === totalHas) {
          setStatus(task, 'Молодец! Все слова с нужным звуком найдены.', 'win');
          completeTask('presence');
        } else {
          setStatus(task, 'Верно! В слове «' + card.getAttribute('data-word') + '» есть нужный звук.', 'ok');
        }
      } else {
        shake(el);
        setStatus(task, 'В слове «' + card.getAttribute('data-word') + '» нет этого звука. Попробуй другое слово.', 'try');
      }
      return;
    }

    /* 4. Найди и обведи буквы */
    el = target.closest('[data-bz-find]');
    if (el) {
      var findTask = el.closest('[data-bz-task]');
      if (el.getAttribute('data-bz-find') === '1') {
        if (el.classList.contains('is-found')) return;
        el.classList.add('is-found');
        el.setAttribute('aria-pressed', 'true');
        var totalFind = findTask.querySelectorAll('[data-bz-find="1"]').length;
        var doneFind = findTask.querySelectorAll('[data-bz-find="1"].is-found').length;
        if (doneFind === totalFind) {
          setStatus(findTask, 'Молодец! Все буквы ' + letter + ' найдены.', 'win');
          completeTask('find');
        } else {
          setStatus(findTask, 'Найдено ' + doneFind + ' из ' + totalFind + '.', 'ok');
        }
      } else {
        shake(el);
        setStatus(findTask, 'Это буква ' + el.getAttribute('data-letter') + '. Ищем только букву ' + letter + '.', 'try');
      }
      return;
    }

    /* 5. Где слышится звук */
    el = target.closest('[data-bz-pos]');
    if (el) {
      var pcard = el.closest('[data-bz-pos-word]');
      var ptask = el.closest('[data-bz-task]');
      if (!pcard || !ptask || pcard.classList.contains('is-done')) return;
      var labels = ['begin', 'mid', 'end'];
      var picked = labels[+el.getAttribute('data-bz-pos')];
      if (picked === pcard.getAttribute('data-pos')) {
        el.classList.add('is-on', 'bz-fill--' + (pcard.getAttribute('data-bz-color') || 'blue'));
        pcard.classList.add('is-done');
        Array.prototype.forEach.call(pcard.querySelectorAll('[data-bz-pos]'), function (b) { b.disabled = true; });
        var placeName = { begin: 'в начале', mid: 'в середине', end: 'в конце' }[picked];
        setStatus(ptask, 'Верно! В слове «' + pcard.getAttribute('data-word') + '» звук ' + placeName + ' слова.', 'ok');
        var allPos = ptask.querySelectorAll('[data-bz-pos-word]').length;
        var donePos = ptask.querySelectorAll('[data-bz-pos-word].is-done').length;
        if (donePos === allPos) {
          setStatus(ptask, 'Молодец! Место звука определено во всех словах.', 'win');
          completeTask('position');
        }
      } else {
        var tries = +(pcard.getAttribute('data-bz-tries') || '0') + 1;
        pcard.setAttribute('data-bz-tries', String(tries));
        shake(el);
        setStatus(ptask, 'Пока не то место. Послушай слово ещё раз и выбери квадратик.', 'try');
        if (tries >= 2) {
          var right = pcard.querySelector('[data-bz-pos="' + labels.indexOf(pcard.getAttribute('data-pos')) + '"]');
          if (right) {
            right.classList.add('is-hint');
            window.setTimeout(function () { right.classList.remove('is-hint'); }, 1600);
          }
        }
      }
      return;
    }

    /* 6. Твёрдый или мягкий */
    el = target.closest('[data-bz-hs-choice]');
    if (el) {
      var hcard = el.closest('[data-bz-hs]');
      var htask = el.closest('[data-bz-task]');
      if (!hcard || !htask || hcard.classList.contains('is-done')) return;
      var want = hcard.getAttribute('data-h');
      if (el.getAttribute('data-bz-hs-choice') === want) {
        hcard.classList.add('is-done');
        el.classList.add('is-on');
        el.setAttribute('aria-pressed', 'true');
        Array.prototype.forEach.call(hcard.querySelectorAll('[data-bz-hs-choice]'), function (b) { b.disabled = true; });
        setStatus(htask, 'Верно: в слове «' + hcard.getAttribute('data-word') + '» звук ' + (want === 'hard' ? 'твёрдый' : 'мягкий') + '.', 'ok');
        var allHs = htask.querySelectorAll('[data-bz-hs]').length;
        var doneHs = htask.querySelectorAll('[data-bz-hs].is-done').length;
        if (doneHs === allHs) {
          setStatus(htask, 'Молодец! Твёрдые и мягкие звуки различены.', 'win');
          completeTask('hardsoft');
        }
      } else {
        shake(el);
        setStatus(htask, 'Послушай слово ещё раз: звук твёрдый или мягкий?', 'try');
      }
      return;
    }

    /* 7. Обведи букву: открыть поле для обводки */
    el = target.closest('[data-bz-trace-open]');
    if (el) {
      if (!el.classList.contains('is-on')) openTrace(el);
      return;
    }


    /* 8. Прочитай слоги */
    el = target.closest('[data-bz-syl]');
    if (el) {
      var stask = el.closest('[data-bz-task]');
      if (!el.classList.contains('is-read')) {
        el.classList.add('is-read');
        el.setAttribute('aria-pressed', 'true');
        var allSyl = stask.querySelectorAll('[data-bz-syl]').length;
        var doneSyl = stask.querySelectorAll('[data-bz-syl].is-read').length;
        if (doneSyl === allSyl) {
          setStatus(stask, 'Молодец! Все слоги прочитаны.', 'win');
          completeTask('syllables');
        } else {
          setStatus(stask, 'Прочитано ' + doneSyl + ' из ' + allSyl + '.', 'ok');
        }
      }
      return;
    }

    /* 8b. Сосчитай слоги: поезд */
    el = target.closest('[data-bz-count-btn]');
    if (el) {
      var tcard = el.closest('[data-bz-tcard]');
      var ttrain = el.closest('[data-bz-task]');
      if (!tcard || !ttrain || tcard.classList.contains('is-done')) return;
      var tword = tcard.querySelector('[data-say]');
      var tsaid = +el.getAttribute('data-bz-count-btn');
      if (tsaid === +tcard.getAttribute('data-count')) {
        tcard.classList.add('is-done');
        el.classList.add('is-on');
        el.setAttribute('aria-pressed', 'true');
        Array.prototype.forEach.call(tcard.querySelectorAll('[data-bz-count-btn]'), function (b) { b.disabled = true; });
        addTrainCar(ttrain, tsaid);
        var allTc = ttrain.querySelectorAll('[data-bz-tcard]').length;
        var doneTc = ttrain.querySelectorAll('[data-bz-tcard].is-done').length;
        if (doneTc === allTc) {
          setStatus(ttrain, 'Молодец! Поезд готов, все вагончики на месте.', 'win');
          completeTask('train');
        } else {
          setStatus(ttrain, 'Верно! Вагончик с ' + tsaid + (tsaid === 1 ? ' слогом' : ' слогами') + ' прицеплен.', 'ok');
        }
      } else {
        shake(el);
        setStatus(ttrain, 'Хлопни ещё раз на каждый слог: «' + (tword ? tword.getAttribute('data-say') : '') + '» — сколько хлопков?', 'try');
      }
      return;
    }

    /* 9. Прочитай слова */
    el = target.closest('[data-bz-read]');
    if (el) {
      var rtask = el.closest('[data-bz-task]');
      if (!el.classList.contains('is-read')) {
        el.classList.add('is-read');
        el.setAttribute('aria-pressed', 'true');
        var allRd = rtask.querySelectorAll('[data-bz-read]').length;
        var doneRd = rtask.querySelectorAll('[data-bz-read].is-read').length;
        if (doneRd === allRd) {
          setStatus(rtask, 'Молодец! Все слова прочитаны.', 'win');
          completeTask('readwords');
        } else {
          setStatus(rtask, 'Прочитано слов: ' + doneRd + ' из ' + allRd + '.', 'ok');
        }
      }
      return;
    }

    /* 10. Составь слово */
    el = target.closest('[data-bz-tile]');
    if (el) {
      var comp = el.closest('[data-bz-compose]');
      var ctask = el.closest('[data-bz-task]');
      if (!comp || !ctask || comp.classList.contains('is-done') || el.classList.contains('is-used')) return;
      var word = (comp.getAttribute('data-word') || '').toUpperCase();
      var slots = comp.querySelectorAll('[data-bz-slot]');
      var next = -1;
      for (var si = 0; si < slots.length; si += 1) {
        if (!slots[si].classList.contains('is-filled')) { next = si; break; }
      }
      if (next === -1) return;
      var ch = el.getAttribute('data-bz-tile');
      var cStatus = comp.querySelector('[data-bz-compose-status]');
      if (ch === word[next]) {
        slots[next].textContent = ch;
        slots[next].classList.add('is-filled');
        el.classList.add('is-used');
        el.disabled = true;
        if (next === slots.length - 1) {
          comp.classList.add('is-done');
          if (cStatus) cStatus.textContent = 'Слово собрано: ' + word + '!';
          var pic = comp.querySelector('[data-bz-say]');
          if (pic) sayFrom(pic);
          var allComp = ctask.querySelectorAll('[data-bz-compose]').length;
          var doneComp = ctask.querySelectorAll('[data-bz-compose].is-done').length;
          if (doneComp === allComp) {
            setStatus(ctask, 'Молодец! Оба слова собраны и записаны.', 'win');
            completeTask('compose');
          } else {
            setStatus(ctask, 'Слово «' + word + '» собрано! Теперь второе.', 'ok');
          }
        } else {
          if (cStatus) cStatus.textContent = 'Верно! Продолжай.';
          setStatus(ctask, 'Буква ' + ch + ' на месте.', 'ok');
        }
      } else {
        shake(el);
        setStatus(ctask, 'Не эта буква. Послушай слово на картинке и попробуй снова.', 'try');
      }
      return;
    }

    /* 11. Звукобуквенный анализ: выбор цвета */
    el = target.closest('[data-bz-color-btn]');
    if (el) {
      selectedColor = el.getAttribute('data-bz-color-btn');
      Array.prototype.forEach.call(root.querySelectorAll('[data-bz-color-btn]'), function (b) {
        var on = b === el;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var atask = el.closest('[data-bz-task]');
      setStatus(atask, 'Цвет выбран. Теперь нажимай на клетки со звуками этого вида.', '');
      return;
    }

    /* 11. Звукобуквенный анализ: клетка */
    el = target.closest('[data-bz-an-cell]');
    if (el) {
      var antask = el.closest('[data-bz-task]');
      if (el.classList.contains('is-filled')) return;
      if (!selectedColor) {
        shake(el);
        setStatus(antask, 'Сначала выбери цвет: гласный, твёрдый согласный или мягкий согласный.', 'try');
        return;
      }
      var wantColor = el.getAttribute('data-color');
      if (selectedColor === wantColor) {
        var fillCls = wantColor === 'vowel' ? 'red' : wantColor === 'hard' ? 'blue' : 'green';
        el.classList.add('is-filled', 'bz-fill--' + fillCls);
        el.setAttribute('aria-pressed', 'true');
        el.disabled = true;
        var allCells = antask.querySelectorAll('[data-bz-an-cell]').length;
        var doneCells = antask.querySelectorAll('[data-bz-an-cell].is-filled').length;
        if (doneCells === allCells) {
          setStatus(antask, 'Молодец! Звукобуквенный анализ выполнен.', 'win');
          completeTask('analysis');
        } else {
          setStatus(antask, 'Верно! Раскрашено звуков: ' + doneCells + ' из ' + allCells + '.', 'ok');
        }
      } else {
        shake(el);
        setStatus(antask, 'Не подходит. Подсказка: гласные — красным, твёрдые согласные — синим, мягкие — зелёным.', 'try');
      }
      return;
    }
  });

  /* ── Онлайн-лабиринт: ход пальцем по клеткам ──
     Старт — клетка data-start. Соседнюю клетку без стенки и с путём
     (data-path=1) добавляем в ход; шаг назад стирает клетку; чужая буква
     сбрасывает путь к старту. Палец ведём по клеткам (elementFromPoint —
     работает и на тач-экранах, где pointermove идёт к исходной клетке). */
  var mazeRun = null;
  var mazeGridOf = function (cell) { return cell ? cell.closest('[data-bz-mz-grid]') : null; };
  var mazeCellAt = function (ev) {
    var el = document.elementFromPoint(ev.clientX, ev.clientY);
    return el && el.closest ? el.closest('[data-bz-mz]') : null;
  };
  var mazeMoveToken = function (run, cell) {
    var token = run.grid.querySelector('.bz-mz__token');
    if (token) cell.appendChild(token);
  };
  var mazeReset = function (run) {
    Array.prototype.forEach.call(run.grid.querySelectorAll('.is-trail'), function (c) {
      if (c !== run.start) c.classList.remove('is-trail');
    });
    run.trail = [run.start];
    mazeMoveToken(run, run.start);
  };
  var mazeOpen = function (from, to) {
    var dx = +to.getAttribute('data-x') - +from.getAttribute('data-x');
    var dy = +to.getAttribute('data-y') - +from.getAttribute('data-y');
    if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
    if (dx === 1) return !from.classList.contains('is-e');
    if (dx === -1) return !from.classList.contains('is-w');
    if (dy === 1) return !from.classList.contains('is-s');
    return !from.classList.contains('is-n');
  };
  var mazeWin = function (run) {
    mazeRun = null;
    run.grid.classList.add('is-won');
    setStatus(run.task, 'Ура! Ты прошёл лабиринт по буквам ' + letter + '!', 'win');
    burst(24);
    saySrc('/audio/frazy/molodec.mp3', 'Молодец!', 0.95);
    completeTask('maze');
  };
  var mazeStep = function (run, cell) {
    var trail = run.trail;
    var last = trail[trail.length - 1];
    if (cell === last) return;
    if (trail.length > 1 && cell === trail[trail.length - 2]) {
      last.classList.remove('is-trail');
      trail.pop();
      mazeMoveToken(run, cell);
      return;
    }
    if (!mazeOpen(last, cell)) return;
    if (cell.getAttribute('data-path') !== '1') {
      shake(run.grid);
      setStatus(run.task, 'Ой, это другая буква! Путь начинается сначала — от старта.', 'try');
      mazeReset(run);
      return;
    }
    trail.push(cell);
    cell.classList.add('is-trail');
    mazeMoveToken(run, cell);
    if (cell.hasAttribute('data-finish')) mazeWin(run);
  };
  root.addEventListener('pointerdown', function (ev) {
    var cell = ev.target && ev.target.closest ? ev.target.closest('[data-bz-mz]') : null;
    if (!cell || cell.getAttribute('data-start') !== '1') return;
    var grid = mazeGridOf(cell);
    var task = grid && grid.closest('[data-bz-task]');
    if (!task || task.classList.contains('is-done')) return;
    ev.preventDefault();
    mazeRun = { grid: grid, task: task, start: cell, trail: [cell] };
    cell.classList.add('is-trail');
    mazeMoveToken(mazeRun, cell);
  });
  root.addEventListener('pointermove', function (ev) {
    if (!mazeRun) return;
    var cell = mazeCellAt(ev);
    if (!cell || mazeGridOf(cell) !== mazeRun.grid) return;
    mazeStep(mazeRun, cell);
  });
  var mazeEnd = function () {
    if (!mazeRun) return;
    var run = mazeRun;
    mazeRun = null;
    mazeReset(run);
  };
  window.addEventListener('pointerup', mazeEnd);
  window.addEventListener('pointercancel', mazeEnd);

  root.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest) return;
    var open = target.closest('[data-bz-open-diploma]');
    if (!open) return;
    var tab = document.querySelector('[data-bz-diploma-tab]');
    if (!tab) return;
    showDiplomaTab();
    tab.click();
    goal('bukvy_diploma_open');
    var sheet = document.getElementById('sheet');
    if (sheet && sheet.scrollIntoView) {
      try { sheet.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (e) { /* ок */ }
    }
  });

  window.addEventListener('pagehide', stopSay);
  updateBar();
  if (doneMap[slug]) showDiplomaTab();
})();
