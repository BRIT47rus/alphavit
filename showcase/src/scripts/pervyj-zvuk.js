/* «Определи первый звук» (2026-12-21): интерактив на странице листа
   /pechat/pervyj-zvuk/<slug>/. У каждой карточки картинка, слово, окошко
   ответа и 4 буквы-варианта. Нажатие на картинку озвучивает слово (запись
   из /audio/words или синтез речи); верная буква встаёт в окошко, карточка
   получает звезду и искры; неверная — качает карточкой. Есть подсказка,
   прогресс, конфетти и сброс. Кнопки «Цветной / Чёрно-белый» переключают
   вариант печатного листа. Без JS остаётся лист для печати. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── Переключатель варианта печатного листа ── */
  var sheet = document.querySelector('[data-sheet]');
  var variantBtns = Array.prototype.slice.call(document.querySelectorAll('[data-pz-variant]'));
  if (sheet && variantBtns.length) {
    variantBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-pz-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        variantBtns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  var root = document.querySelector('[data-pz]');
  if (!root) return;

  var cards = Array.prototype.slice.call(root.querySelectorAll('[data-pz-card]'));
  var starEls = Array.prototype.slice.call(root.querySelectorAll('[data-pz-star]'));
  var starsEl = root.querySelector('[data-pz-stars]');
  var fill = root.querySelector('[data-pz-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-pz-count]');
  var fx = root.querySelector('[data-pz-fx]');
  var win = root.querySelector('[data-pz-win]');
  var statusEl = root.querySelector('[data-pz-status]');
  var resetBtn = root.querySelector('[data-pz-reset]');
  var hintBtn = root.querySelector('[data-pz-hint]');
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
  var sayFrom = function (el, text, rate) {
    stopSay();
    var seq = saySeq;
    var src = el && el.getAttribute('data-audio') || '';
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

  var speakDone = function (text, rate, end) {
    if (!text || !window.speechSynthesis) { end(); return; }
    try {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = rate || 0.8;
      u.onend = end;
      u.onerror = end;
      window.speechSynthesis.speak(u);
    } catch (e) { end(); }
  };
  /* Одна реплика: запись из src, иначе синтез text; done - когда дозвучала. */
  var playOne = function (src, text, rate, done) {
    stopSay();
    var seq = saySeq;
    var finished = false;
    var end = function () {
      if (finished) return;
      finished = true;
      if (seq === saySeq && done) done();
    };
    if (src && window.Audio) {
      try {
        var a = new window.Audio(src);
        a.preload = 'auto';
        currentAudio = a;
        a.onended = end;
        var fallback = function () {
          if (seq !== saySeq || currentAudio !== a) return;
          currentAudio = null;
          speakDone(text, rate, end);
        };
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(fallback);
        return;
      } catch (e) { /* ниже - синтез речи */ }
    }
    speakDone(text, rate, end);
  };
  /* Нажатие на букву: сначала звук буквы, потом слово. */
  var sayLetterThenWord = function (letterBtn, pic, word, letter) {
    var sound = letterBtn.getAttribute('data-sound') || '';
    var wordSrc = pic ? (pic.getAttribute('data-audio') || '') : '';
    playOne(sound, letter.toLowerCase(), 0.9, function () {
      var mine = saySeq;
      window.setTimeout(function () {
        if (mine !== saySeq) return;
        playOne(wordSrc, word.toLowerCase(), 0.8, null);
      }, 200);
    });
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

  var sparkle = function (card) {
    if (!card || reduceMotion) return;
    var colors = ['var(--accent-yellow)', 'var(--accent-orange)', 'var(--accent-green)', 'var(--accent-blue)'];
    for (var i = 0; i < 6; i += 1) {
      var sp = document.createElement('span');
      sp.className = 'pz-spark';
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
    if (starsEl) starsEl.setAttribute('aria-label', 'Решено карточек: ' + solved + ' из ' + total);
  };

  var sayWord = function (card) {
    var pic = card.querySelector('[data-pz-say]');
    var word = card.getAttribute('data-word') || '';
    if (pic) {
      sayFrom(pic, word.toLowerCase(), 0.8);
      if (!reduceMotion) {
        pic.classList.remove('is-talking');
        void pic.offsetWidth;
        pic.classList.add('is-talking');
        window.setTimeout(function () { pic.classList.remove('is-talking'); }, 900);
      }
    }
  };

  var hintCard = function (card) {
    if (!card) return;
    var answer = card.getAttribute('data-answer') || '';
    var target = null;
    Array.prototype.forEach.call(card.querySelectorAll('[data-pz-option]'), function (btn) {
      if (btn.getAttribute('data-letter') === answer) target = btn;
    });
    if (!target) return;
    if (hintTimer) window.clearTimeout(hintTimer);
    Array.prototype.forEach.call(root.querySelectorAll('[data-pz-option].is-hint'), function (b) { b.classList.remove('is-hint'); });
    target.classList.add('is-hint');
    hintTimer = window.setTimeout(function () { target.classList.remove('is-hint'); hintTimer = null; }, 1800);
  };

  var firstUnsolved = function () {
    for (var i = 0; i < cards.length; i += 1) {
      if (!cards[i].classList.contains('is-done')) return cards[i];
    }
    return null;
  };

  var celebrate = function () {
    if (winShown) return;
    winShown = true;
    root.classList.add('is-done');
    if (win) win.hidden = false;
    setStatus('🎉 Все первые звуки найдены! Ты молодец!', 'win');
    goal('pervyj_zvuk_done');
    burst(44);
    if (!reduceMotion) {
      /* Похвала записью (как в игре); синтез — только если файла нет. */
      playOne('/audio/frazy/molodec.mp3', 'Молодец! Все первые звуки найдены!', 0.95, null);
    }
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  cards.forEach(function (card) {
    var answer = card.getAttribute('data-answer') || '';
    var word = card.getAttribute('data-word') || '';
    var answerBox = card.querySelector('[data-pz-answer]');
    var pic = card.querySelector('[data-pz-say]');
    var options = Array.prototype.slice.call(card.querySelectorAll('[data-pz-option]'));

    if (pic) {
      pic.addEventListener('click', function () {
        sayWord(card);
        setStatus('Слово: ' + word.toLowerCase() + '. С какого звука оно начинается?', '');
      });
    }

    options.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (card.classList.contains('is-done')) return;
        var letter = btn.getAttribute('data-letter') || '';
        sayLetterThenWord(btn, pic, word, letter);
        if (letter === answer) {
          card.classList.add('is-done');
          if (answerBox) answerBox.textContent = answer;
          btn.classList.remove('is-wrong', 'is-hint');
          btn.classList.add('is-correct');
          btn.setAttribute('aria-pressed', 'true');
          options.forEach(function (other) {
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
          setStatus('Верно! Слово «' + word.toLowerCase() + '» начинается на ' + answer + '.', 'ok');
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
          setStatus('Подумай ещё: послушай слово «' + word.toLowerCase() + '» и выбери первую букву.', 'try');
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
      var word = card.getAttribute('data-word') || '';
      hintCard(card);
      setStatus('Подсказка: слово «' + word.toLowerCase() + '» начинается на ' + answer + '.', '');
      var picEl = card.querySelector('[data-pz-say]');
      playList([
        picEl ? (picEl.getAttribute('data-audio') || '') : '',
        '/audio/frazy/logopediya-pz-nachinaetsya-na.mp3',
        letterNameUrl(answer),
      ], word.toLowerCase() + ' начинается на ' + answer.toLowerCase() + '.', 0.85);
    });
  }

  var reset = function () {
    if (hintTimer) { window.clearTimeout(hintTimer); hintTimer = null; }
    stopSay();
    cards.forEach(function (card) {
      card.classList.remove('is-done', 'is-pop', 'is-wrong');
      card.removeAttribute('data-wrong');
      var answerBox = card.querySelector('[data-pz-answer]');
      if (answerBox) answerBox.textContent = '';
      Array.prototype.forEach.call(card.querySelectorAll('[data-pz-option]'), function (btn) {
        btn.classList.remove('is-correct', 'is-wrong', 'is-hint');
        btn.removeAttribute('disabled');
        btn.removeAttribute('aria-pressed');
      });
      var pic = card.querySelector('[data-pz-say]');
      if (pic) pic.classList.remove('is-talking');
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
