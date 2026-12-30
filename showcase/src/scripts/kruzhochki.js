/* «Логопедические кружочки» (2026-12-21): интерактив на странице звука
   /pechat/kruzhochki/<slug>/. Ребёнок нажимает на кружочки — они
   закрашиваются, а сайт произносит слог (запись из /audio/slogi, иначе
   синтез речи). Нажатие на картинку озвучивает слово. Готовая строка
   получает звезду, печать «✓» и кольцо-вспышку, а слово звучит следом.
   «Пройти сам» закрашивает кружочки по порядку и сам читает слоги —
   для родителя, который показывает занятие. Кнопки «Цветной / Чёрно-белый»
   переключают вариант печатного листа. Без JS остаётся лист для печати. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── Переключатель варианта печатного листа ── */
  var sheet = document.querySelector('[data-sheet]');
  var variantBtns = Array.prototype.slice.call(document.querySelectorAll('[data-kz-variant]'));
  if (sheet && variantBtns.length) {
    variantBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variant = btn.getAttribute('data-kz-variant') || 'color';
        sheet.classList.toggle('is-bw', variant === 'bw');
        variantBtns.forEach(function (other) {
          var on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

  var root = document.querySelector('[data-kz]');
  if (!root) return;

  var rows = Array.prototype.slice.call(root.querySelectorAll('[data-kz-row]'));
  var allCircles = Array.prototype.slice.call(root.querySelectorAll('[data-kz-circle]'));
  var stars = Array.prototype.slice.call(root.querySelectorAll('[data-kz-star]'));
  var starsEl = root.querySelector('[data-kz-stars]');
  var total = allCircles.length;
  var fill = root.querySelector('[data-kz-fill]');
  var track = root.querySelector('.pb-progress__track');
  var countEl = root.querySelector('[data-kz-count]');
  var fx = root.querySelector('[data-kz-fx]');
  var win = root.querySelector('[data-kz-win]');
  var statusEl = root.querySelector('[data-kz-status]');
  var resetBtn = root.querySelector('[data-kz-reset]');
  var autoBtn = root.querySelector('[data-kz-auto]');
  var winShown = false;
  var wordTimer = null;
  var autoTimer = null;
  var autoClicking = false;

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
      u.rate = rate || 0.8;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтез недоступен — ок */ }
  };
  var sayFrom = function (el, text, rate) {
    if (wordTimer) { window.clearTimeout(wordTimer); wordTimer = null; }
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

  var filledCount = function () {
    var n = 0;
    allCircles.forEach(function (c) { if (c.classList.contains('is-filled')) n += 1; });
    return n;
  };
  var rowComplete = function (row) {
    var circles = Array.prototype.slice.call(row.querySelectorAll('[data-kz-circle]'));
    return circles.length > 0 && circles.every(function (c) { return c.classList.contains('is-filled'); });
  };
  var doneRows = function () {
    return rows.filter(function (r) { return r.classList.contains('is-done'); }).length;
  };

  var updateProgress = function () {
    var n = filledCount();
    var pct = total ? Math.round((n / total) * 100) : 0;
    var done = doneRows();
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(n));
    if (countEl) countEl.textContent = 'Закрашено ' + n + ' из ' + total;
    stars.forEach(function (s, i) {
      var on = i < done;
      s.classList.toggle('is-on', on);
      s.textContent = on ? '★' : '☆';
    });
    if (starsEl) starsEl.setAttribute('aria-label', 'Готовых строк: ' + done + ' из ' + rows.length);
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

  var ring = function (row) {
    if (reduceMotion) return;
    var el = document.createElement('span');
    el.className = 'kz-ring';
    row.appendChild(el);
    window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
  };

  /* ── Режим «Пройти сам» ── */
  var clearNext = function () {
    allCircles.forEach(function (c) { c.classList.remove('is-next'); });
  };
  var stopAuto = function () {
    if (autoTimer) { window.clearTimeout(autoTimer); autoTimer = null; }
    clearNext();
    root.classList.remove('is-auto');
    if (autoBtn) {
      autoBtn.textContent = '▶ Пройти сам';
      autoBtn.setAttribute('aria-pressed', 'false');
    }
  };
  var autoStep = function () {
    autoTimer = null;
    clearNext();
    var next = null;
    for (var i = 0; i < allCircles.length; i += 1) {
      if (!allCircles[i].classList.contains('is-filled')) { next = allCircles[i]; break; }
    }
    if (!next) { stopAuto(); return; }
    next.classList.add('is-next');
    var row = next.closest('[data-kz-row]');
    autoClicking = true;
    next.click();
    autoClicking = false;
    if (filledCount() >= total || !root.classList.contains('is-auto')) { stopAuto(); return; }
    /* После готовой строки даём время услышать слово. */
    var delay = row && rowComplete(row) ? 2100 : 950;
    autoTimer = window.setTimeout(autoStep, delay);
  };
  var startAuto = function () {
    if (winShown || filledCount() >= total) return;
    root.classList.add('is-auto');
    if (autoBtn) {
      autoBtn.textContent = '⏸ Остановить';
      autoBtn.setAttribute('aria-pressed', 'true');
    }
    setStatus('Слушай и смотри: кружочки закрашиваются сами.', '');
    autoStep();
  };
  if (autoBtn) {
    autoBtn.addEventListener('click', function () {
      if (root.classList.contains('is-auto')) { stopAuto(); setStatus('Остановлено. Продолжай нажатием на кружочки.', ''); }
      else startAuto();
    });
  }

  var celebrate = function () {
    if (winShown) return;
    winShown = true;
    stopAuto();
    root.classList.add('is-done');
    if (win) win.hidden = false;
    setStatus('🎉 Все кружочки закрашены! Ты молодец!', 'win');
    goal('kruzhochki_done');
    burst(40);
    if (win && win.scrollIntoView && !reduceMotion) {
      win.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  rows.forEach(function (row) {
    var syllable = row.getAttribute('data-syllable') || '';
    var word = row.getAttribute('data-word') || '';
    var pic = row.querySelector('[data-kz-pic]');
    var circles = Array.prototype.slice.call(row.querySelectorAll('[data-kz-circle]'));

    circles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!autoClicking && autoTimer) stopAuto();
        if (!btn.classList.contains('is-filled')) {
          btn.classList.add('is-filled');
          btn.setAttribute('aria-pressed', 'true');
          if (!reduceMotion) {
            btn.classList.remove('is-pop');
            void btn.offsetWidth;
            btn.classList.add('is-pop');
          }
        }
        sayFrom(btn, btn.getAttribute('data-say') || syllable, 0.75);
        var n = updateProgress();
        if (rowComplete(row) && !row.classList.contains('is-done')) {
          row.classList.add('is-done');
          if (!reduceMotion) {
            row.classList.remove('is-pop');
            void row.offsetWidth;
            row.classList.add('is-pop');
          }
          ring(row);
          if (n < total) burst(14);
          updateProgress();
          setStatus('Строка готова: ' + syllable + ' — ' + word + '!', 'ok');
          /* После слога даём ребёнку услышать слово строки. */
          var seqAt = saySeq;
          wordTimer = window.setTimeout(function () {
            wordTimer = null;
            if (seqAt === saySeq && rowComplete(row) && pic) sayFrom(pic, word, 0.85);
          }, 700);
          if (n === total) celebrate();
        } else if (n === total) {
          celebrate();
        } else if (!rowComplete(row)) {
          setStatus('', '');
        }
      });
    });

    if (pic) {
      pic.addEventListener('click', function () {
        sayFrom(pic, word, 0.85);
        if (!reduceMotion) {
          pic.classList.remove('is-talking');
          void pic.offsetWidth;
          pic.classList.add('is-talking');
          window.setTimeout(function () { pic.classList.remove('is-talking'); }, 900);
        }
        setStatus('Слово: ' + word + '. Слог: ' + syllable + '.', '');
      });
    }
  });

  document.querySelectorAll('[data-kz-listen]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (autoTimer) stopAuto();
      sayFrom(btn, '', 1);
    });
  });

  var reset = function () {
    stopAuto();
    if (wordTimer) { window.clearTimeout(wordTimer); wordTimer = null; }
    stopSay();
    allCircles.forEach(function (btn) {
      btn.classList.remove('is-filled', 'is-pop');
      btn.setAttribute('aria-pressed', 'false');
    });
    rows.forEach(function (row) { row.classList.remove('is-done', 'is-pop'); });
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
