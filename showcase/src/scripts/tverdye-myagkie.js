/* «Твёрдый или мягкий?» (2026-12-21): интерактив на странице листа
   /pechat/tverdye-i-myagkie/<slug>/. У каждой карточки картинка со словом
   (или слог) и две кнопки: «Т — твёрдый» и «М — мягкий». Нажатие на
   картинку/слог озвучивает слово; верный ответ отмечает карточку, даёт
   звезду и искры; неверный — качает карточку. Есть подсказка, прогресс,
   конфетти и сброс. Кнопки «Цветной / Чёрно-белый» переключают вариант
   печатного листа. Без JS остаётся лист для печати. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── Переключатель варианта печатного листа ── */
  var sheet = document.querySelector('[data-sheet]');
  var variantBtns = Array.prototype.slice.call(document.querySelectorAll('[data-tm-variant]'));
  if (sheet && variantBtns.length) {
    variantBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-tm-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        variantBtns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  var root = document.querySelector('[data-tm]');
  if (!root) return;

  var cards = Array.prototype.slice.call(root.querySelectorAll('[data-tm-card]'));
  var starEls = Array.prototype.slice.call(root.querySelectorAll('[data-tm-star]'));
  var starsEl = root.querySelector('[data-tm-stars]');
  var fill = root.querySelector('[data-tm-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-tm-count]');
  var fx = root.querySelector('[data-tm-fx]');
  var win = root.querySelector('[data-tm-win]');
  var statusEl = root.querySelector('[data-tm-status]');
  var resetBtn = root.querySelector('[data-tm-reset]');
  var hintBtn = root.querySelector('[data-tm-hint]');
  var total = cards.length;
  var solved = 0;
  var winShown = false;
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

  var answerName = function (v) { return v === 'T' ? 'твёрдый' : 'мягкий'; };
  var answerLetter = function (v) { return v === 'T' ? 'Т' : 'М'; };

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

  var sparkle = function (card) {
    if (!card || reduceMotion) return;
    var colors = ['var(--accent-yellow)', 'var(--accent-orange)', 'var(--accent-green)', 'var(--accent-purple)'];
    for (var i = 0; i < 6; i += 1) {
      var sp = document.createElement('span');
      sp.className = 'tm-spark';
      sp.style.left = (30 + Math.round(Math.random() * 40)) + '%';
      sp.style.top = (28 + Math.round(Math.random() * 40)) + '%';
      sp.style.background = colors[i % colors.length];
      sp.style.setProperty('--dx', Math.round(Math.random() * 60 - 30) + 'px');
      sp.style.setProperty('--dy', Math.round(-24 - Math.random() * 40) + 'px');
      card.appendChild(sp);
      (function (el) {
        window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 750);
      })(sp);
    }
  };

  var updateProgress = function () {
    var pct = total ? Math.round((solved / total) * 100) : 0;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(solved));
    if (countEl) countEl.textContent = 'Решено ' + solved + ' из ' + total;
    starEls.forEach(function (s, i) {
      var on = i < solved;
      s.classList.toggle('is-on', on);
      s.textContent = on ? '★' : '☆';
    });
    if (starsEl) starsEl.setAttribute('aria-label', 'Решено заданий: ' + solved + ' из ' + total);
  };

  var sayPrompt = function (card) {
    var btn = card.querySelector('[data-tm-say]');
    var prompt = card.getAttribute('data-prompt') || '';
    if (btn) {
      sayFrom(btn, prompt.toLowerCase(), 0.8);
      if (!reduceMotion) {
        btn.classList.remove('is-talking');
        void btn.offsetWidth;
        btn.classList.add('is-talking');
        window.setTimeout(function () { btn.classList.remove('is-talking'); }, 900);
      }
    }
  };

  var hintCard = function (card) {
    if (!card) return;
    var answer = card.getAttribute('data-answer') || '';
    var target = null;
    Array.prototype.forEach.call(card.querySelectorAll('[data-tm-choice]'), function (btn) {
      if (btn.getAttribute('data-v') === answer) target = btn;
    });
    if (!target) return;
    if (hintTimer) window.clearTimeout(hintTimer);
    Array.prototype.forEach.call(root.querySelectorAll('[data-tm-choice].is-hint'), function (b) { b.classList.remove('is-hint'); });
    target.classList.add('is-hint');
    hintTimer = window.setTimeout(function () { target.classList.remove('is-hint'); hintTimer = null; }, 1800);
  };

  var firstUnsolved = function () {
    for (var i = 0; i < cards.length; i += 1) {
      if (!cards[i].classList.contains('is-done')) return cards[i];
    }
    return null;
  };

  var promptText = function (card) {
    var prompt = (card.getAttribute('data-prompt') || '').toLowerCase();
    return card.getAttribute('data-kind') === 'syllable'
      ? 'в слоге «' + prompt + '»'
      : 'в слове «' + prompt + '»';
  };

  var celebrate = function () {
    if (winShown) return;
    winShown = true;
    root.classList.add('is-done');
    if (win) win.hidden = false;
    setStatus('🎉 Все звуки определены! Ты молодец!', 'win');
    goal('tverdye_myagkie_done');
    burst(44);
    if (!reduceMotion) {
      saySrc('/audio/frazy/molodec.mp3', 'Молодец! Все звуки определены!', 0.95);
    }
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  cards.forEach(function (card) {
    var answer = card.getAttribute('data-answer') || '';
    var prompt = card.getAttribute('data-prompt') || '';
    var mark = card.querySelector('[data-tm-mark]');
    var sayBtn = card.querySelector('[data-tm-say]');
    var choices = Array.prototype.slice.call(card.querySelectorAll('[data-tm-choice]'));

    if (sayBtn) {
      sayBtn.addEventListener('click', function () {
        sayPrompt(card);
        setStatus((card.getAttribute('data-kind') === 'syllable' ? 'Слог: ' : 'Слово: ') + prompt.toLowerCase() + '. Согласный звук твёрдый или мягкий?', '');
      });
    }

    choices.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (card.classList.contains('is-done')) return;
        var v = btn.getAttribute('data-v') || '';
        if (v === answer) {
          card.classList.add('is-done');
          card.setAttribute('data-result', answer);
          if (mark) mark.textContent = '✓ ' + answerLetter(answer);
          btn.classList.remove('is-wrong', 'is-hint');
          btn.classList.add('is-correct');
          btn.setAttribute('aria-pressed', 'true');
          choices.forEach(function (other) {
            if (other !== btn) other.setAttribute('disabled', 'disabled');
          });
          solved += 1;
          updateProgress();
          if (!reduceMotion) {
            card.classList.remove('is-pop');
            void card.offsetWidth;
            card.classList.add('is-pop');
          }
          sparkle(card);
          if (solved < total) burst(12);
          setStatus('Верно! ' + promptText(card) + ' первый согласный ' + answerName(answer) + '.', 'ok');
          sayPrompt(card);
          if (solved >= total) celebrate();
        } else {
          if (!reduceMotion) {
            card.classList.remove('is-wrong');
            btn.classList.remove('is-wrong');
            void card.offsetWidth;
            card.classList.add('is-wrong');
            btn.classList.add('is-wrong');
            window.setTimeout(function () {
              card.classList.remove('is-wrong');
              btn.classList.remove('is-wrong');
            }, 480);
          }
          var wrong = (parseInt(card.getAttribute('data-wrong') || '0', 10) || 0) + 1;
          card.setAttribute('data-wrong', String(wrong));
          setStatus('Подумай ещё: послушай ' + (card.getAttribute('data-kind') === 'syllable' ? 'слог' : 'слово') + ' «' + prompt.toLowerCase() + '» и попробуй снова.', 'try');
          sayPrompt(card);
          if (wrong >= 2) hintCard(card);
        }
      });
    });
  });

  if (hintBtn) {
    hintBtn.addEventListener('click', function () {
      var card = firstUnsolved();
      if (!card) return;
      var answer = card.getAttribute('data-answer') || '';
      var prompt = card.getAttribute('data-prompt') || '';
      hintCard(card);
      setStatus('Подсказка: ' + promptText(card) + ' первый согласный ' + answerName(answer) + '. Выбери ' + answerLetter(answer) + '.', '');
      /* Запись-подсказка «твёрдый» / «мягкий» (та же, что в игре), синтез — только фолбэк. */
      saySrc('/audio/frazy/' + (answer === 'T' ? 'logopediya-tm-tverdyj' : 'logopediya-tm-myagkij') + '.mp3', answerName(answer), 0.85);
    });
  }

  var reset = function () {
    if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
    stopSay();
    cards.forEach(function (card) {
      card.classList.remove('is-done', 'is-pop', 'is-wrong');
      card.removeAttribute('data-wrong');
      card.removeAttribute('data-result');
      var mark = card.querySelector('[data-tm-mark]');
      if (mark) mark.textContent = '';
      Array.prototype.forEach.call(card.querySelectorAll('[data-tm-choice]'), function (btn) {
        btn.classList.remove('is-correct', 'is-wrong', 'is-hint');
        btn.removeAttribute('disabled');
        btn.removeAttribute('aria-pressed');
      });
      var sayBtn = card.querySelector('[data-tm-say]');
      if (sayBtn) sayBtn.classList.remove('is-talking');
    });
    solved = 0;
    winShown = false;
    root.classList.remove('is-done');
    if (win) win.hidden = true;
    if (fx) fx.innerHTML = '';
    updateProgress();
    setStatus('', '');
  };

  if (resetBtn) resetBtn.addEventListener('click', reset);
  updateProgress();
})();
