/* «Гласный или согласный?» (2026-12-21): интерактив на странице листа
   /pechat/glasnye-i-soglasnye/<slug>/. Ребёнок выбирает букву, затем нажимает
   домик «Гласные» или «Согласные». Верная буква перелетает в домик, звучит
   название буквы и похвала; неверный домик качает головой. Есть подсказка,
   звёзды, конфетти и сброс. Кнопки «Цветной / Чёрно-белый» переключают
   вариант печатного листа. Без JS остаётся лист для печати. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── Переключатель варианта печатного листа ── */
  var sheet = document.querySelector('[data-sheet]');
  var variantBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gl-variant]'));
  if (sheet && variantBtns.length) {
    variantBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-gl-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        variantBtns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  var root = document.querySelector('[data-gl]');
  if (!root) return;

  var letters = Array.prototype.slice.call(root.querySelectorAll('[data-gl-letter]'));
  var houses = Array.prototype.slice.call(root.querySelectorAll('[data-gl-house]'));
  var starEls = Array.prototype.slice.call(root.querySelectorAll('[data-gl-star]'));
  var starsEl = root.querySelector('[data-gl-stars]');
  var fill = root.querySelector('[data-gl-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-gl-count]');
  var fx = root.querySelector('[data-gl-fx]');
  var win = root.querySelector('[data-gl-win]');
  var statusEl = root.querySelector('[data-gl-status]');
  var resetBtn = root.querySelector('[data-gl-reset]');
  var hintBtn = root.querySelector('[data-gl-hint]');
  var currentEl = root.querySelector('[data-gl-current]');
  var slots = {
    vowel: root.querySelector('[data-gl-slots="vowel"]'),
    consonant: root.querySelector('[data-gl-slots="consonant"]'),
  };
  var total = letters.length;
  var selected = null;
  var placed = 0;
  var winShown = false;
  var wrongStreak = 0;
  var nextTimer = null;
  var hintTimer = null;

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
  var sayFrom = function (el, text, rate) {
    saySrc(el && el.getAttribute('data-audio') || '', text, rate);
  };
  /* Имя буквы (не звук) — файлы /audio/bukvi/*.mp3, как в игре. */
  var LETTER_FILE = {
    'А': 'a', 'Б': 'b', 'В': 'v', 'Г': 'g', 'Д': 'd', 'Е': 'e', 'Ё': 'yo', 'Ж': 'je',
    'З': 'ze', 'И': 'i', 'Й': 'iii', 'К': 'ka', 'Л': 'l', 'М': 'm', 'Н': 'n', 'О': 'o',
    'П': 'pe', 'Р': 'r', 'С': 's', 'Т': 't', 'У': 'u', 'Ф': 'f', 'Х': 'kh', 'Ц': 'ts',
    'Ч': 'ch', 'Ш': 'sha', 'Щ': 'sh', 'Ы': 'iu', 'Э': 'eu', 'Ю': 'yu', 'Я': 'ya',
  };
  var letterNameUrl = function (ch) {
    var file = LETTER_FILE[String(ch || '').toUpperCase()];
    return file ? '/audio/bukvi/' + file + '.mp3' : '';
  };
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

  var kindOf = function (btn) { return btn.getAttribute('data-kind') || ''; };
  var letterOf = function (btn) { return btn.getAttribute('data-letter') || ''; };
  var kindWord = function (kind) { return kind === 'vowel' ? 'гласная' : 'согласная'; };
  var houseWord = function (kind) { return kind === 'vowel' ? 'красный домик гласных' : 'синий домик согласных'; };
  var houseByKind = function (kind) {
    for (var i = 0; i < houses.length; i += 1) {
      if (houses[i].getAttribute('data-gl-house') === kind) return houses[i];
    }
    return null;
  };

  var updateProgress = function () {
    var pct = total ? Math.round((placed / total) * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(placed));
    if (countEl) countEl.textContent = 'Разложено ' + placed + ' из ' + total;
    starEls.forEach(function (s, i) {
      var on = i < placed;
      s.classList.toggle('is-on', on);
      s.textContent = on ? '★' : '☆';
    });
    if (starsEl) starsEl.setAttribute('aria-label', 'Разложено букв: ' + placed + ' из ' + total);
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
      fx.appendChild(dot);
    }
    window.setTimeout(function () { if (fx) fx.innerHTML = ''; }, 2600);
  };

  var sparkle = function (house) {
    if (!house || reduceMotion) return;
    var colors = ['var(--accent-yellow)', 'var(--accent-orange)', 'var(--accent-green)', 'var(--accent-blue)'];
    for (var i = 0; i < 7; i += 1) {
      var sp = document.createElement('span');
      sp.className = 'gl-spark';
      sp.style.left = (28 + Math.round(Math.random() * 44)) + '%';
      sp.style.top = (25 + Math.round(Math.random() * 45)) + '%';
      sp.style.background = colors[i % colors.length];
      sp.style.setProperty('--dx', Math.round(Math.random() * 70 - 35) + 'px');
      sp.style.setProperty('--dy', Math.round(-30 - Math.random() * 45) + 'px');
      house.appendChild(sp);
      (function (el) {
        window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 750);
      })(sp);
    }
  };

  var selectLetter = function (btn, speak) {
    if (!btn || btn.classList.contains('is-placed')) return;
    letters.forEach(function (other) {
      var on = other === btn;
      other.classList.toggle('is-active', on);
      other.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    selected = btn;
    if (currentEl) currentEl.textContent = letterOf(btn);
    if (speak) sayFrom(btn, letterOf(btn), 0.8);
  };

  var placeLetter = function (btn, house) {
    var kind = kindOf(btn);
    var letter = letterOf(btn);
    btn.classList.remove('is-active', 'is-wrong');
    btn.classList.add('is-placed');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Буква ' + letter + ': уже в домике');
    var chip = document.createElement('span');
    chip.className = 'gl-house__letter';
    chip.textContent = letter;
    if (slots[kind]) slots[kind].appendChild(chip);
    placed += 1;
    wrongStreak = 0;
    updateProgress();
    if (!reduceMotion) {
      house.classList.remove('is-ok');
      void house.offsetWidth;
      house.classList.add('is-ok');
      window.setTimeout(function () { house.classList.remove('is-ok'); }, 650);
    }
    sparkle(house);
    if (placed < total) burst(10);
    if (kind === 'vowel') saySrc('/audio/frazy/logopediya-gs-glasnyj.mp3', 'Гласный!', 0.95);
    else saySrc('/audio/frazy/logopediya-gs-soglasnyj.mp3', 'Согласный!', 0.95);
    setStatus(letter + ' — ' + kindWord(kind) + '. Верно! Буква поселилась в ' + (kind === 'vowel' ? 'красный' : 'синий') + ' домик.', 'ok');
    selected = null;
    if (placed >= total) {
      celebrate();
    } else {
      var next = null;
      for (var i = 0; i < letters.length; i += 1) {
        if (!letters[i].classList.contains('is-placed')) { next = letters[i]; break; }
      }
      if (next) selectLetter(next, false);
    }
  };

  var showHint = function () {
    var btn = selected;
    if (!btn) {
      for (var i = 0; i < letters.length; i += 1) {
        if (!letters[i].classList.contains('is-placed')) { btn = letters[i]; break; }
      }
    }
    if (!btn) return;
    if (!btn.classList.contains('is-active')) selectLetter(btn, false);
    var kind = kindOf(btn);
    var letter = letterOf(btn);
    var house = houseByKind(kind);
    if (house) {
      if (hintTimer) window.clearTimeout(hintTimer);
      house.classList.add('is-hint');
      hintTimer = window.setTimeout(function () { house.classList.remove('is-hint'); hintTimer = null; }, 1800);
    }
    setStatus('Подсказка: буква ' + letter + ' — ' + kindWord(kind) + '. Посели её в ' + houseWord(kind) + '.', '');
    playList([
      '/audio/frazy/bukva.mp3', letterNameUrl(letter),
      kind === 'vowel' ? '/audio/frazy/logopediya-gs-glasnaya.mp3' : '/audio/frazy/logopediya-gs-soglasnaya.mp3',
    ], 'Буква ' + letter + ' — ' + kindWord(kind) + '.', 0.9);
  };

  var celebrate = function () {
    if (winShown) return;
    winShown = true;
    root.classList.add('is-done');
    if (win) win.hidden = false;
    setStatus('🎉 Все буквы разобраны по домикам! Ты молодец!', 'win');
    goal('glasnye_soglasnye_done');
    burst(44);
    if (!reduceMotion) {
      saySrc('/audio/frazy/logopediya-gs-molodec-vse-bukvy-v-domikah.mp3', 'Молодец! Все буквы в домиках!', 0.95);
    }
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  letters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-placed')) {
        sayFrom(btn, letterOf(btn), 0.8);
        return;
      }
      selectLetter(btn, true);
      setStatus('Буква ' + letterOf(btn) + '. Куда её поселим?', '');
    });
  });

  houses.forEach(function (house) {
    house.addEventListener('click', function () {
      if (winShown) return;
      var btn = selected;
      if (!btn) {
        for (var i = 0; i < letters.length; i += 1) {
          if (!letters[i].classList.contains('is-placed')) { btn = letters[i]; break; }
        }
      }
      if (!btn) return;
      if (!btn.classList.contains('is-active')) selectLetter(btn, false);
      var want = kindOf(btn);
      var got = house.getAttribute('data-gl-house');
      if (want === got) {
        placeLetter(btn, house);
      } else {
        wrongStreak += 1;
        if (!reduceMotion) {
          house.classList.remove('is-wrong');
          btn.classList.remove('is-wrong');
          void house.offsetWidth;
          house.classList.add('is-wrong');
          btn.classList.add('is-wrong');
          window.setTimeout(function () {
            house.classList.remove('is-wrong');
            btn.classList.remove('is-wrong');
          }, 480);
        }
        var letter = letterOf(btn);
        setStatus('Подумай ещё: буква ' + letter + ' — ' + kindWord(want) + '. В какой домик её поселим?', 'try');
        saySrc('/audio/frazy/logopediya-gs-podumaj-ewyo.mp3', 'Подумай ещё!', 0.9);
        if (wrongStreak >= 2) {
          window.setTimeout(function () { if (!winShown && selected === btn) showHint(); }, 260);
        }
      }
    });
  });

  /* Перетаскивание буквы в домик. Отпущенная над домиком буква выбирается
     и получает программный клик по домику - проверка та же, что при нажатии. */
  var DRAG_PX = 6;
  var dragStart = null;
  var dragBtn = null;
  var ghost = null;
  var lastPt = null;
  var edgeTimer = null;
  var houseUnder = function (x, y) {
    var el = document.elementFromPoint(x, y);
    var h = el && el.closest ? el.closest('[data-gl-house]') : null;
    return h && root.contains(h) ? h : null;
  };
  /* У края экрана страница сама едет, чтобы домики можно было достать пальцем. */
  var edgeScroll = function () {
    if (!lastPt || !dragBtn) return;
    var step = 0;
    if (lastPt.y > window.innerHeight - 90) step = 14;
    else if (lastPt.y < 90) step = -14;
    if (step) window.scrollBy(0, step);
    var over = houseUnder(lastPt.x, lastPt.y);
    houses.forEach(function (h) { h.classList.toggle('is-over', h === over); });
  };
  var endDrag = function (x, y) {
    if (!dragBtn) return;
    var btn = dragBtn;
    var target = houseUnder(x, y);
    if (edgeTimer) { window.clearInterval(edgeTimer); edgeTimer = null; }
    lastPt = null;
    dragBtn = null;
    dragStart = null;
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    ghost = null;
    btn.classList.remove('is-dragging');
    houses.forEach(function (h) { h.classList.remove('is-over'); });
    if (target && !btn.classList.contains('is-placed') && !winShown) {
      selectLetter(btn, false);
      target.click();
    }
  };
  letters.forEach(function (btn) {
    btn.addEventListener('pointerdown', function (ev) {
      if (btn.classList.contains('is-placed') || winShown || ev.button > 0) return;
      dragStart = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, btn: btn };
    });
  });
  document.addEventListener('pointermove', function (ev) {
    if (!dragStart || ev.pointerId !== dragStart.id) return;
    if (!dragBtn) {
      if (Math.abs(ev.clientX - dragStart.x) + Math.abs(ev.clientY - dragStart.y) < DRAG_PX) return;
      dragBtn = dragStart.btn;
      stopSay();
      ghost = dragBtn.cloneNode(true);
      ghost.classList.add('gl-ghost');
      ghost.removeAttribute('data-gl-letter');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.tabIndex = -1;
      document.body.appendChild(ghost);
      dragBtn.classList.add('is-dragging');
      selectLetter(dragBtn, false);
      edgeTimer = window.setInterval(edgeScroll, 30);
    }
    ev.preventDefault();
    lastPt = { x: ev.clientX, y: ev.clientY };
    ghost.style.left = ev.clientX + 'px';
    ghost.style.top = ev.clientY + 'px';
    var over = houseUnder(ev.clientX, ev.clientY);
    houses.forEach(function (h) { h.classList.toggle('is-over', h === over); });
  }, { passive: false });
  document.addEventListener('pointerup', function (ev) {
    if (!dragStart || ev.pointerId !== dragStart.id) return;
    dragStart = null;
    endDrag(ev.clientX, ev.clientY);
  });
  document.addEventListener('pointercancel', function () { endDrag(-1, -1); });

  if (hintBtn) hintBtn.addEventListener('click', showHint);

  var reset = function () {
    if (nextTimer) { window.clearTimeout(nextTimer); nextTimer = null; }
    if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
    stopSay();
    if (slots.vowel) slots.vowel.innerHTML = '';
    if (slots.consonant) slots.consonant.innerHTML = '';
    letters.forEach(function (btn) {
      btn.classList.remove('is-placed', 'is-active', 'is-wrong');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Буква ' + letterOf(btn) + '. Выбери домик');
    });
    houses.forEach(function (h) { h.classList.remove('is-ok', 'is-hint', 'is-wrong'); });
    placed = 0;
    wrongStreak = 0;
    winShown = false;
    selected = null;
    root.classList.remove('is-done');
    if (win) win.hidden = true;
    if (fx) fx.innerHTML = '';
    if (letters[0]) {
      selectLetter(letters[0], false);
      letters[0].classList.add('is-active');
      letters[0].setAttribute('aria-pressed', 'true');
      selected = letters[0];
      if (currentEl) currentEl.textContent = letterOf(letters[0]);
    }
    updateProgress();
    setStatus('', '');
  };

  if (resetBtn) resetBtn.addEventListener('click', reset);

  if (letters[0]) {
    selectLetter(letters[0], false);
    letters[0].classList.add('is-active');
    letters[0].setAttribute('aria-pressed', 'true');
    selected = letters[0];
  }
  updateProgress();
})();
