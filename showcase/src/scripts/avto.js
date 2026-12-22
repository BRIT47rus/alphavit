/* «Автоматизация звуков» (2026-12-22): интерактив на страницах звуков
   /pechat/avtomatizatsiya-zvukov/<slug>/. Режимы: cards (слова/слоги/
   предложения), choice (выбор ответа), position (место звука в слове),
   match (соедини пары), find (найди предметы с нужным звуком).
   Озвучка — запись из /audio/, если есть, иначе синтез речи ru-RU.
   Печать: кнопка «Распечатать этот лист» выводит только лист своего блока. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function goal(name) {
    if (typeof window.ym === 'function') {
      try { window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* ок */ }
    }
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── Озвучка ── */
  var currentAudio = null;
  var saySeq = 0;
  function stopSay() {
    saySeq += 1;
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) { /* ок */ }
      currentAudio = null;
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  }
  function speakTTS(text, rate) {
    if (!text || !window.speechSynthesis) return;
    try {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = rate || 0.82;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтез недоступен — ок */ }
  }
  function speak(text, audio, rate) {
    stopSay();
    var seq = saySeq;
    if (audio && window.Audio) {
      try {
        var a = new window.Audio(audio);
        a.preload = 'auto';
        currentAudio = a;
        var fallback = function () {
          if (seq !== saySeq || currentAudio !== a) return;
          currentAudio = null;
          speakTTS(text, rate);
        };
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(fallback);
        return;
      } catch (e) { /* fallback */ }
    }
    speakTTS(text, rate);
  }

  /* ── Конфетти ── */
  function burst(el, count) {
    if (!el || reduceMotion) return;
    el.innerHTML = '';
    var colors = ['var(--accent-yellow)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-coral)', 'var(--accent-purple)', 'var(--accent-orange)'];
    for (var i = 0; i < count; i += 1) {
      var dot = document.createElement('span');
      dot.className = 'pb-fx__dot';
      dot.style.left = Math.round(Math.random() * 100) + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      dot.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
      el.appendChild(dot);
    }
    window.setTimeout(function () { if (el) el.innerHTML = ''; }, 2600);
  }

  function initGame(root) {
    var dataEl = root.querySelector('[data-az-config]');
    if (!dataEl) return;
    var cfg;
    try { cfg = JSON.parse(dataEl.textContent); } catch (e) { return; }
    if (!cfg || !cfg.mode) return;

    var timer = null;
    function clearTimer() { if (timer) { window.clearTimeout(timer); timer = null; } }

    /* Каркас игры */
    root.innerHTML =
      '<div class="pb-progress az-progress">' +
        '<div class="pb-progress__track" role="progressbar" aria-label="Прогресс" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="pb-progress__fill" data-az-fill></span></div>' +
        '<p class="pb-progress__text" data-az-count></p>' +
      '</div>' +
      '<div class="pb-fx" data-az-fx aria-hidden="true"></div>' +
      '<div class="az-stage" data-az-stage></div>' +
      '<div class="az-controls">' +
        '<button class="btn btn--outline" type="button" data-az-reset>↺ Заново</button>' +
        '<button class="btn btn--outline" type="button" data-az-replay>🔊 Повторить</button>' +
      '</div>' +
      '<p class="pb-status" data-az-status role="status" aria-live="polite"></p>' +
      '<div class="pb-win" data-az-win hidden>' +
        '<img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
        '<p><b>Молодец!</b> Задание выполнено. Можно печатать лист и повторить всё на бумаге.</p>' +
      '</div>';

    var stage = root.querySelector('[data-az-stage]');
    var fill = root.querySelector('[data-az-fill]');
    var track = root.querySelector('.pb-progress__track');
    var countEl = root.querySelector('[data-az-count]');
    var fx = root.querySelector('[data-az-fx]');
    var statusEl = root.querySelector('[data-az-status]');
    var win = root.querySelector('[data-az-win]');
    var resetBtn = root.querySelector('[data-az-reset]');
    var replayBtn = root.querySelector('[data-az-replay]');

    function setStatus(text, tone) {
      if (!statusEl) return;
      statusEl.textContent = text || '';
      statusEl.setAttribute('data-tone', tone || '');
    }
    function setProgress(done, total, label) {
      var pct = total ? Math.round((done / total) * 100) : 0;
      if (fill) fill.style.width = pct + '%';
      if (track) track.setAttribute('aria-valuenow', String(pct));
      if (countEl) countEl.textContent = label || '';
    }
    function celebrate(text) {
      clearTimer();
      root.classList.add('is-done');
      if (win) {
        win.hidden = false;
        var p = win.querySelector('p');
        if (p && text) p.innerHTML = '<b>Молодец!</b> ' + esc(text);
      }
      setStatus('🎉 Задание выполнено! Ты молодец!', 'win');
      goal('avto_done');
      burst(fx, 42);
      winGame(root);
    }
    function resetBase() {
      clearTimer();
      stopSay();
      root.classList.remove('is-done');
      if (win) win.hidden = true;
      if (fx) fx.innerHTML = '';
      setStatus('', '');
    }
    function lastSpoken() { return root.getAttribute('data-az-last') || ''; }
    function remember(text) { root.setAttribute('data-az-last', text || ''); }

    /* ── cards ── */
    function initCards() {
      var done = {};
      var gestureIdx = 0;
      var items = cfg.items || [];
      var total = items.length;
      var gestureHtml = '';
      if (cfg.gesture && cfg.hands && cfg.hands.length) {
        gestureHtml = '<div class="az-gesture" data-az-gesture>' +
          '<span class="az-gesture__label">Положение руки:</span>' +
          '<div class="az-gesture__hands">' +
          cfg.hands.map(function (h, i) {
            return '<span class="az-hand' + (i === 0 ? ' is-active' : '') + '" data-az-hand="' + i + '">' +
              '<img src="' + esc(h.img) + '" width="64" height="64" loading="lazy" decoding="async" alt="">' +
              '<span>' + esc(h.label) + '</span></span>';
          }).join('') +
          '</div></div>';
      }
      var artHtml = cfg.image ? '<div class="az-art"><img src="' + esc(cfg.image) + '" width="150" height="150" loading="lazy" decoding="async" alt=""></div>' : '';
      var cardsHtml = items.map(function (it, i) {
        var visual;
        if (it.img) visual = '<img class="az-card__img" src="' + esc(it.img) + '" width="150" height="150" loading="lazy" decoding="async" alt="">';
        else if (it.emoji) visual = '<span class="az-card__emoji" aria-hidden="true">' + esc(it.emoji) + '</span>';
        else visual = '<span class="az-card__glyph">' + esc(it.text || it.word) + '</span>';
        return '<button class="az-card' + (it.text && !it.img && !it.emoji ? ' az-card--text' : '') + '" type="button" data-i="' + i + '" aria-pressed="false" aria-label="' + esc(it.label || it.word) + '">' +
          visual +
          '<span class="az-card__word">' + esc(it.label || it.word) + '</span>' +
          '<span class="az-card__check" aria-hidden="true">✓</span></button>';
      }).join('');

      function render() {
        stage.innerHTML = artHtml + gestureHtml + '<div class="az-cards' + (items.length <= 4 ? ' az-cards--few' : '') + '">' + cardsHtml + '</div>';
        setProgress(Object.keys(done).length, total, 'Названо ' + Object.keys(done).length + ' из ' + total);
      }
      function updateGesture() {
        var hands = stage.querySelectorAll('[data-az-hand]');
        hands.forEach(function (el, i) { el.classList.toggle('is-active', i === gestureIdx); });
      }
      render();
      stage.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('.az-card') : null;
        if (!btn) return;
        var i = +btn.getAttribute('data-i');
        var it = items[i];
        if (!it) return;
        var text = it.say || it.text || it.word;
        speak(text, it.audio);
        remember(text);
        if (!done[i]) {
          done[i] = true;
          btn.classList.add('is-done');
          btn.setAttribute('aria-pressed', 'true');
          setProgress(Object.keys(done).length, total, 'Названо ' + Object.keys(done).length + ' из ' + total);
          if (cfg.gesture) {
            gestureIdx = (gestureIdx + 1) % cfg.hands.length;
            updateGesture();
          }
          if (Object.keys(done).length >= total) celebrate();
          else setStatus('Слово «' + (it.label || it.word) + '» — повтори его ещё раз.', 'ok');
        }
      });
      replayBtn.addEventListener('click', function () {
        var text = lastSpoken();
        if (text) speak(text, null);
      });
      root._azReset = function () {
        resetBase();
        done = {};
        gestureIdx = 0;
        remember('');
        render();
      };
    }

    /* ── choice ── */
    function initChoice() {
      var qs = cfg.questions || [];
      var idx = 0;
      var answered = 0;
      var locked = false;
      var currentQ = null;

      function render() {
        if (idx >= qs.length) return;
        var q = qs[idx];
        currentQ = q;
        locked = false;
        var prompt = '<p class="az-choice__prompt">' + esc(q.prompt) + '</p>';
        var img = '';
        if (q.img) {
          img = '<button class="az-qimg" type="button" data-az-qimg aria-label="Послушать задание">' +
            '<img src="' + esc(q.img) + '" width="180" height="180" loading="lazy" decoding="async" alt="">' +
            '<span class="az-qimg__icon" aria-hidden="true">🔊</span></button>';
        }
        var options = (q.options || []).map(function (o, i) {
          var visual = o.img
            ? '<img class="az-option__img" src="' + esc(o.img) + '" width="120" height="120" loading="lazy" decoding="async" alt="">'
            : '';
          return '<button class="az-option' + (o.img ? ' az-option--pic' : '') + '" type="button" data-az-option="' + i + '">' +
            visual + '<span class="az-option__text">' + esc(o.text) + '</span></button>';
        }).join('');
        stage.innerHTML = '<div class="az-choice">' + prompt + img + '<div class="az-options">' + options + '</div></div>';
        setProgress(answered, qs.length, 'Задание ' + (idx + 1) + ' из ' + qs.length);
        setStatus('Выбери правильный ответ.', '');
      }
      stage.addEventListener('click', function (ev) {
        if (ev.target.closest && ev.target.closest('[data-az-qimg]')) {
          if (currentQ) speak(currentQ.imgSay || currentQ.prompt, currentQ.imgAudio);
          return;
        }
        var btn = ev.target.closest ? ev.target.closest('[data-az-option]') : null;
        if (!btn || locked) return;
        var i = +btn.getAttribute('data-az-option');
        var q = currentQ;
        if (!q) return;
        if (i === q.correct) {
          locked = true;
          btn.classList.add('is-right');
          var opt = q.options[i];
          var sayText = q.say || opt.text;
          speak(sayText, q.audio || opt.audio || '');
          remember(sayText);
          setStatus('Верно! ' + sayText, 'ok');
          answered += 1;
          setProgress(answered, qs.length, 'Задание ' + (idx + 1) + ' из ' + qs.length);
          clearTimer();
          timer = window.setTimeout(function () {
            idx += 1;
            if (idx >= qs.length) {
              celebrate();
            } else {
              render();
            }
          }, 1300);
        } else {
          btn.classList.add('is-wrong');
          speakTTS('Попробуй ещё', 0.95);
          setStatus('Пока не то. Попробуй ещё раз.', 'try');
          window.setTimeout(function () { btn.classList.remove('is-wrong'); }, 600);
        }
      });
      replayBtn.addEventListener('click', function () {
        if (!currentQ) return;
        if (cfg.mode === 'choice' && currentQ.say) speak(currentQ.say, currentQ.audio || '');
        else speak(currentQ.prompt, '', 0.85);
      });
      root._azReset = function () {
        resetBase();
        idx = 0; answered = 0; locked = false; currentQ = null;
        render();
      };
      render();
    }

    /* ── position ── */
    function initPosition() {
      var items = cfg.items || [];
      var idx = 0;
      var done = 0;
      var locked = false;
      var current = null;
      var sound = cfg.sound || '';
      var posLabels = { start: 'Начало', mid: 'Середина', end: 'Конец' };
      function render() {
        if (idx >= items.length) return;
        current = items[idx];
        locked = false;
        var it = current;
        var schema = function (on) {
          return '<span class="az-pos-schema" aria-hidden="true"><i' + (on === 'start' ? ' class="is-on"' : '') + '></i><i' + (on === 'mid' ? ' class="is-on"' : '') + '></i><i' + (on === 'end' ? ' class="is-on"' : '') + '></i></span>';
        };
        stage.innerHTML = '<div class="az-choice az-position">' +
          '<p class="az-choice__prompt">Где слышится звук ' + esc(sound) + ' в слове «' + esc(it.word) + '»?</p>' +
          '<button class="az-qimg" type="button" data-az-pos-img aria-label="Послушать слово">' +
            '<img src="' + esc(it.img) + '" width="180" height="180" loading="lazy" decoding="async" alt="">' +
            '<span class="az-qimg__icon" aria-hidden="true">🔊</span></button>' +
          '<div class="az-pos-buttons">' +
            '<button class="az-posbtn" type="button" data-az-pos="start">' + schema('start') + '<span>Начало</span></button>' +
            '<button class="az-posbtn" type="button" data-az-pos="mid">' + schema('mid') + '<span>Середина</span></button>' +
            '<button class="az-posbtn" type="button" data-az-pos="end">' + schema('end') + '<span>Конец</span></button>' +
          '</div></div>';
        setProgress(done, items.length, 'Слово ' + (idx + 1) + ' из ' + items.length);
        setStatus('Назови слово и определи место звука.', '');
      }
      stage.addEventListener('click', function (ev) {
        if (ev.target.closest && ev.target.closest('[data-az-pos-img]')) {
          if (current) speak(current.word, current.audio);
          return;
        }
        var btn = ev.target.closest ? ev.target.closest('[data-az-pos]') : null;
        if (!btn || locked || !current) return;
        var pos = btn.getAttribute('data-az-pos');
        if (pos === current.pos) {
          locked = true;
          btn.classList.add('is-right');
          speak(current.word, current.audio);
          remember(current.word);
          setStatus('Верно: ' + posLabels[pos].toLowerCase() + ' — ' + current.word + '.', 'ok');
          done += 1;
          setProgress(done, items.length, 'Слово ' + (idx + 1) + ' из ' + items.length);
          clearTimer();
          timer = window.setTimeout(function () {
            idx += 1;
            if (idx >= items.length) celebrate();
            else render();
          }, 1200);
        } else {
          btn.classList.add('is-wrong');
          speakTTS('Попробуй ещё', 0.95);
          setStatus('Пока не то. Послушай слово ещё раз и подумай.', 'try');
          window.setTimeout(function () { btn.classList.remove('is-wrong'); }, 600);
        }
      });
      replayBtn.addEventListener('click', function () {
        if (current) speak(current.word, current.audio);
      });
      root._azReset = function () { resetBase(); idx = 0; done = 0; locked = false; current = null; render(); };
      render();
    }

    /* ── match ── */
    function initMatch() {
      var pairs = cfg.pairs || [];
      var rightOrder = cfg.rightOrder && cfg.rightOrder.length === pairs.length
        ? cfg.rightOrder
        : pairs.map(function (_, i) { return i; });
      var matched = {};
      var selected = null;
      var locked = false;
      var leftHtml = pairs.map(function (p, i) {
        return '<button class="az-match-item az-match-left" type="button" data-az-left="' + i + '" aria-pressed="false">' +
          (p.left.img ? '<img src="' + esc(p.left.img) + '" width="110" height="110" loading="lazy" decoding="async" alt="">' : '') +
          '<span>' + esc(p.left.word) + '</span></button>';
      }).join('');
      var rightHtml = rightOrder.map(function (pairIdx) {
        var p = pairs[pairIdx];
        var visual = p.right.img
          ? '<img class="' + (p.right.shadow ? 'az-shadow-img' : '') + '" src="' + esc(p.right.img) + '" width="110" height="110" loading="lazy" decoding="async" alt="">'
          : '';
        var text = p.right.img ? '' : '<span>' + esc(p.right.text || p.right.word) + '</span>';
        return '<button class="az-match-item az-match-right' + (p.right.img ? ' az-match-right--pic' : '') + '" type="button" data-az-right="' + pairIdx + '" aria-label="' + esc(p.right.word) + '">' + visual + text + '</button>';
      }).join('');
      stage.innerHTML = '<div class="az-match"><div class="az-match__col">' + leftHtml + '</div><div class="az-match__col az-match__col--right">' + rightHtml + '</div></div>';
      var total = pairs.length;
      setProgress(0, total, 'Соединено 0 из ' + total);
      setStatus('Нажми на картинку слева или зажми её и перетащи на подходящую пару справа.', '');
      var hold = null;
      var suppressUntil = 0;
      var HOLD_MS = 320;
      stage.addEventListener('click', function (ev) {
        if (Date.now() < suppressUntil) return;
        var left = ev.target.closest ? ev.target.closest('[data-az-left]') : null;
        if (left) {
          var li = +left.getAttribute('data-az-left');
          if (matched[li] || locked) return;
          selected = li;
          stage.querySelectorAll('[data-az-left]').forEach(function (b) {
            var on = b === left;
            b.classList.toggle('is-picked', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          var lp = pairs[li];
          speak(lp.left.word, lp.left.audio);
          setStatus('Выбрано: ' + lp.left.word + '. Теперь найди пару справа.', '');
          return;
        }
        var right = ev.target.closest ? ev.target.closest('[data-az-right]') : null;
        if (right) pickRight(right);
      });
      function pickRight(right) {
        var ri = +right.getAttribute('data-az-right');
        if (matched[ri] || locked) return;
        if (selected === null) {
          setStatus('Сначала выбери картинку слева.', 'try');
          return;
        }
        var pair = pairs[ri];
        if (ri === selected) {
          matched[ri] = true;
          right.classList.add('is-matched', 'is-pop');
          if (navigator.vibrate) navigator.vibrate(18);
          var lb = stage.querySelector('[data-az-left="' + ri + '"]');
          if (lb) { lb.classList.add('is-matched'); lb.classList.remove('is-picked'); }
          selected = null;
          right.classList.remove('is-wrong');
          var done = Object.keys(matched).length;
          setProgress(done, total, 'Соединено ' + done + ' из ' + total);
          var sayText = pair.say || pair.right.word;
          speak(sayText, pair.audio || pair.left.audio || pair.right.audio || '');
          remember(sayText);
          setStatus('Верно: ' + sayText, 'ok');
          if (done >= total) celebrate();
        } else {
          right.classList.add('is-wrong');
          speakTTS('Попробуй ещё', 0.95);
          setStatus('Не подходит. Попробуй другую пару справа.', 'try');
          window.setTimeout(function () { right.classList.remove('is-wrong'); }, 600);
        }
      }

      function holdStop() {
        if (!hold) return;
        window.clearTimeout(hold.timer);
        if (hold.ghost) hold.ghost.remove();
        if (hold.el) hold.el.classList.remove('is-holding', 'is-dragging');
        stage.querySelectorAll('.is-drop-over').forEach(function (b) { b.classList.remove('is-drop-over'); });
        document.body.classList.remove('az-dragging');
        hold = null;
      }
      function startDrag() {
        if (!hold) return;
        hold.active = true;
        hold.el.classList.remove('is-holding');
        hold.el.classList.add('is-dragging');
        var ghost = hold.el.cloneNode(true);
        ghost.classList.remove('is-holding', 'is-dragging', 'is-picked');
        ghost.classList.add('az-drag-ghost');
        ghost.removeAttribute('data-az-left');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.width = hold.el.offsetWidth + 'px';
        document.body.appendChild(ghost);
        hold.ghost = ghost;
        document.body.classList.add('az-dragging');
        if (navigator.vibrate) navigator.vibrate(12);
        moveGhost(hold.x, hold.y);
        setStatus('Тащи картинку на её тень и отпусти.', '');
      }
      function moveGhost(x, y) {
        if (!hold || !hold.ghost) return;
        hold.ghost.style.left = x + 'px';
        hold.ghost.style.top = y + 'px';
      }
      function targetAt(x, y) {
        var el = document.elementFromPoint(x, y);
        return el && el.closest ? el.closest('[data-az-right]') : null;
      }
      stage.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0 || locked) return;
        var left = ev.target.closest ? ev.target.closest('[data-az-left]') : null;
        if (!left) return;
        var li = +left.getAttribute('data-az-left');
        if (matched[li]) return;
        holdStop();
        hold = { el: left, idx: li, x: ev.clientX, y: ev.clientY, active: false, ghost: null, timer: null };
        left.classList.add('is-holding');
        hold.timer = window.setTimeout(startDrag, HOLD_MS);
      });
      document.addEventListener('pointermove', function (ev) {
        if (!hold) return;
        if (!hold.active) {
          if (Math.abs(ev.clientX - hold.x) > 10 || Math.abs(ev.clientY - hold.y) > 10) holdStop();
          return;
        }
        moveGhost(ev.clientX, ev.clientY);
        stage.querySelectorAll('.is-drop-over').forEach(function (b) { b.classList.remove('is-drop-over'); });
        var t = targetAt(ev.clientX, ev.clientY);
        if (t && !matched[+t.getAttribute('data-az-right')]) t.classList.add('is-drop-over');
      });
      function endDrag(ev) {
        if (!hold) return;
        if (!hold.active || ev.type === 'pointercancel') { holdStop(); return; }
        var t = targetAt(ev.clientX, ev.clientY);
        var idx = hold.idx;
        holdStop();
        suppressUntil = Date.now() + 400;
        if (!t) {
          setStatus('Не туда. Перетащи картинку на тень, которая ей подходит.', 'try');
          return;
        }
        if (matched[+t.getAttribute('data-az-right')]) return;
        selected = idx;
        pickRight(t);
      }
      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);

      replayBtn.addEventListener('click', function () {
        var text = lastSpoken();
        if (text) speak(text, null);
      });
      root._azReset = function () {
        resetBase();
        holdStop();
        matched = {}; selected = null; locked = false;
        stage.querySelectorAll('.az-match-item').forEach(function (b) {
          b.classList.remove('is-matched', 'is-picked', 'is-wrong');
          b.setAttribute('aria-pressed', 'false');
        });
        setProgress(0, total, 'Соединено 0 из ' + total);
        setStatus('Нажми на картинку слева или зажми её и перетащи на подходящую пару справа.', '');
      };
    }

    /* ── find ── */
    function initFind() {
      var items = cfg.items || [];
      var found = {};
      var targets = items.filter(function (x) { return x.target; }).length;
      var gridHtml = items.map(function (it, i) {
        return '<button class="az-find-item" type="button" data-az-find="' + i + '" aria-pressed="false" aria-label="' + esc(it.word) + '">' +
          '<img src="' + esc(it.img) + '" width="140" height="140" loading="lazy" decoding="async" alt="">' +
          '<span class="az-find-mark" aria-hidden="true">✓</span></button>';
      }).join('');
      stage.innerHTML = '<div class="az-find">' + gridHtml + '</div>';
      function update() {
        var n = Object.keys(found).length;
        setProgress(n, targets, 'Найдено ' + n + ' из ' + targets);
      }
      update();
      setStatus('Нажимай на картинки, в которых есть нужный звук.', '');
      stage.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-az-find]') : null;
        if (!btn) return;
        var i = +btn.getAttribute('data-az-find');
        var it = items[i];
        if (!it) return;
        speak(it.word, it.audio);
        remember(it.word);
        if (it.target) {
          if (!found[i]) {
            found[i] = true;
            btn.classList.add('is-found');
            btn.setAttribute('aria-pressed', 'true');
            update();
            if (Object.keys(found).length >= targets) celebrate();
            else setStatus('Есть звук! ' + it.word, 'ok');
          } else {
            setStatus('Уже найдено: ' + it.word, '');
          }
        } else {
          btn.classList.add('is-wrong');
          speakTTS('Здесь нет нужного звука. Попробуй ещё', 0.95);
          setStatus('В слове «' + it.word + '» нет нужного звука. Попробуй другую картинку.', 'try');
          window.setTimeout(function () { btn.classList.remove('is-wrong'); }, 650);
        }
      });
      replayBtn.addEventListener('click', function () {
        var text = lastSpoken();
        if (text) speak(text, null);
      });
      root._azReset = function () {
        resetBase();
        found = {};
        stage.querySelectorAll('.az-find-item').forEach(function (b) {
          b.classList.remove('is-found', 'is-wrong');
          b.setAttribute('aria-pressed', 'false');
        });
        update();
        setStatus('Нажимай на картинки, в которых есть нужный звук.', '');
      };
    }

    root._azReset = function () { resetBase(); };

    if (cfg.mode === 'cards') initCards();
    else if (cfg.mode === 'choice') initChoice();
    else if (cfg.mode === 'position') initPosition();
    else if (cfg.mode === 'match') initMatch();
    else if (cfg.mode === 'find') initFind();

    if (resetBtn) resetBtn.addEventListener('click', function () {
      var fn = root._azReset || function () {};
      fn();
    });
  }

  /* ── Вариант листа: цветной / чёрно-белый ── */
  document.querySelectorAll('.az-sheet-holder').forEach(function (holder) {
    var sheet = holder.querySelector('.sheet');
    var btns = Array.prototype.slice.call(holder.querySelectorAll('[data-az-variant]'));
    if (!sheet || !btns.length) return;
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-az-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        btns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  });

  /* ── Печать только выбранного блока ── */
  function clearPrintTarget() {
    document.body.classList.remove('az-printing');
    document.querySelectorAll('.az-block.is-print-target').forEach(function (b) { b.classList.remove('is-print-target'); });
  }
  document.querySelectorAll('[data-az-print]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var block = btn.closest('.az-block');
      if (!block) return;
      document.querySelectorAll('.az-block.is-print-target').forEach(function (b) { b.classList.remove('is-print-target'); });
      block.classList.add('is-print-target');
      document.body.classList.add('az-printing');
      goal('avto_print');
      var doPrint = function () {
        window.print();
        window.setTimeout(clearPrintTarget, 400);
      };
      if (typeof window.showFullscreenAd === 'function') window.showFullscreenAd(doPrint);
      else doPrint();
    });
  });
  window.addEventListener('afterprint', clearPrintTarget);

  /* ── Прогресс выпусков: игра → блок → выпуск (localStorage, без облака) ── */
  var STORE_KEY = 'az-progress-v1';
  function readStore() {
    try { return JSON.parse(window.localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function starBurst(el, count) {
    if (!el || reduceMotion) return;
    var glyphs = ['★', '✦', '☆'];
    for (var i = 0; i < count; i += 1) {
      var s = document.createElement('span');
      s.className = 'pb-fx__dot az-star-fx';
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = Math.round(Math.random() * 100) + '%';
      s.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
      s.style.setProperty('--dx', Math.round(Math.random() * 160 - 80) + 'px');
      el.appendChild(s);
    }
    window.setTimeout(function () { el.innerHTML = ''; }, 2800);
  }
  function winGame(root) {
    var block = root.closest ? root.closest('[data-az-block-key]') : null;
    var gi = root.getAttribute('data-az-gi');
    if (!block || gi === null) return;
    var key = block.getAttribute('data-az-block-key');
    var store = readStore();
    store[key] = store[key] || {};
    if (store[key][gi]) return;
    store[key][gi] = 1;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* приватный режим — ок */ }
    var games = +block.getAttribute('data-az-games') || 1;
    if (Object.keys(store[key]).length >= games) {
      starBurst(root.querySelector('[data-az-fx]'), 36);
      setStatusIn(root, 'Блок пройден! ★ Звёзды твои.');
    }
    refreshProgress();
    var sticker = document.querySelector('[data-az-issue-blocks] [data-az-sticker]');
    if (sticker && !sticker.hidden) issueWon();
  }
  function setStatusIn(root, text) {
    var s = root.querySelector('[data-az-status]');
    if (s) { s.textContent = text; s.setAttribute('data-tone', 'win'); }
  }
  function refreshProgress() {
    var store = readStore();
    function done(key, games) { return Object.keys(store[key] || {}).length >= games; }
    document.querySelectorAll('[data-az-light]').forEach(function (el) {
      el.classList.toggle('is-on', done(el.getAttribute('data-az-light'), +el.getAttribute('data-az-games') || 1));
    });
    document.querySelectorAll('[data-az-blockdone]').forEach(function (el) {
      el.hidden = !done(el.getAttribute('data-az-blockdone'), +el.getAttribute('data-az-games') || 1);
    });
    document.querySelectorAll('[data-az-issue-blocks]').forEach(function (card) {
      var list = [];
      try { list = JSON.parse(card.getAttribute('data-az-issue-blocks')) || []; } catch (e) { list = []; }
      var n = list.filter(function (p) { return done(p[0], p[1]); }).length;
      var complete = list.length > 0 && n >= list.length;
      var fill = card.querySelector('[data-az-issue-fill]');
      if (fill) fill.style.width = Math.round((n / (list.length || 1)) * 100) + '%';
      var stamp = card.querySelector('[data-az-issue-stamp]');
      if (stamp) stamp.hidden = !complete;
      var sticker = card.querySelector('[data-az-sticker]');
      if (sticker) sticker.hidden = !complete;
      var count = card.querySelector('[data-az-count-text]');
      if (count) count.textContent = 'Пройдено блоков: ' + n + ' из ' + list.length;
      card.classList.toggle('is-complete', complete);
    });
    document.querySelectorAll('[data-az-total]').forEach(function (chip) {
      var list = [];
      try { list = JSON.parse(chip.getAttribute('data-az-total')) || []; } catch (e) { list = []; }
      var n = list.filter(function (p) { return done(p[0], p[1]); }).length;
      chip.textContent = '★ Пройдено блоков: ' + n + ' из ' + list.length;
    });
  }
  function issueWon() {
    var hero = document.querySelector('[data-az-issue-blocks]');
    if (!hero || reduceMotion) return;
    var layer = document.createElement('div');
    layer.className = 'az-fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    starBurst(layer, 70);
    window.setTimeout(function () { layer.remove(); }, 3200);
  }

  /* ── Запуск всех игр на странице ── */
  document.querySelectorAll('[data-az-game]').forEach(initGame);
  refreshProgress();
})();
