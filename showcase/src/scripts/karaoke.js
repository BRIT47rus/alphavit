/* «Читаем вместе» (2026-12-16): озвученная сказка по предложениям.
   Работает только там, где лежат записи: у секции стоит data-karaoke и
   data-karaoke-audio="/audio/skazki/<slug>/", одно предложение = один mp3
   (01.mp3, 02.mp3...).

   Два способа чтения:
   - «▶ Читаем вместе» - пошаговый режим: первое предложение звучит сразу,
     у каждого предложения справа есть кнопка ▶ (сетка «текст + кнопка», не
     поверх текста); следующее предложение играет только по её нажатию.
     Повторное нажатие на кнопку режима выключает его.
   - «▶ Прочесть всё» - сказка читается целиком без остановки, предложение
     за предложением; во время чтения кнопка становится «⏹ Остановить».
   Во время воспроизведения подсвечены предложение (.fsent--cur) и звучащий
   слог (.fsyl--karaoke - доля пути по длительности записи пропорционально
   длине слогов). TTS-фолбэка нет: у сказок без записей кнопки и скрипт не
   выводятся (skazki-pages.mjs). */
(function () {
  'use strict';
  var root = document.querySelector('[data-karaoke]');
  if (!root) return;
  var modeBtn = root.querySelector('[data-karaoke-toggle]');
  var allBtn = root.querySelector('[data-karaoke-all]');
  var box = modeBtn ? modeBtn.closest('.karaoke-toggle') : null;
  if (!modeBtn && allBtn) box = allBtn.closest('.karaoke-toggle');
  var base = root.getAttribute('data-karaoke-audio') || '';
  var sents = Array.prototype.slice.call(root.querySelectorAll('.fsent'));
  if ((!modeBtn && !allBtn) || !sents.length || !base || typeof Audio === 'undefined') {
    if (box) {
      if (modeBtn) modeBtn.hidden = true;
      if (allBtn) allBtn.hidden = true;
    } else if (modeBtn) {
      modeBtn.hidden = true;
    }
    return;
  }

  var STEP_LABEL = '▶ Читаем вместе';
  var EXIT_LABEL = '⏹ Выключить';
  var ALL_LABEL = '▶ Прочесть всё';
  var ALL_STOP_LABEL = '⏹ Остановить';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var audio = new Audio();
  audio.preload = 'auto';
  var modeOn = false;
  var autoAll = false;
  var playing = false;
  var token = 0;
  var currentIdx = -1;
  var current = null;
  var currentSyl = null;
  var syls = [];
  var weights = [];
  var totalWeight = 0;
  var raf = 0;
  var sentGoal = false;
  var playBtns = [];
  var activeBtn = null;
  var activeBtnIdx = -1;

  /* Кнопки ▶ справа от каждого предложения (создаются один раз; видны
     только в режиме .karaoke-on через CSS). */
  sents.forEach(function (el, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fsent__play';
    b.textContent = '▶';
    b.setAttribute('aria-label', 'Прослушать предложение ' + (i + 1));
    b.addEventListener('click', function () {
      if (!modeOn) return;
      if (playing && currentIdx === i) {
        haltAudio();
        if (autoAll) {
          autoAll = false;
          updateButtons();
        }
        return;
      }
      playAt(i);
    });
    el.appendChild(b);
    playBtns.push(b);
  });

  var goal = function () {
    if (sentGoal) return;
    sentGoal = true;
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', 'skazki_karaoke'); } catch (e) { /* блокировщик - ок */ }
    }
  };

  var updateButtons = function () {
    if (modeBtn) {
      modeBtn.textContent = modeOn ? EXIT_LABEL : STEP_LABEL;
      modeBtn.setAttribute('aria-pressed', modeOn ? 'true' : 'false');
    }
    if (allBtn) {
      allBtn.textContent = autoAll ? ALL_STOP_LABEL : ALL_LABEL;
      allBtn.setAttribute('aria-pressed', autoAll ? 'true' : 'false');
    }
  };

  var clearSyl = function () {
    if (currentSyl) {
      currentSyl.classList.remove('fsyl--karaoke');
      currentSyl = null;
    }
  };

  var clearCur = function () {
    clearSyl();
    if (current) {
      current.classList.remove('fsent--cur');
      current = null;
    }
    syls = [];
    weights = [];
    totalWeight = 0;
  };

  /* follow=true - только для непрерывного чтения «Прочесть всё»: когда
     очередное предложение уходит за край экрана, минимально подкручиваем
     страницу. При обычном нажатии кнопок контент остаётся на месте. */
  var setCur = function (el, follow) {
    if (current === el) return;
    clearCur();
    current = el;
    el.classList.add('fsent--cur');
    if (!follow) return;
    var r = el.getBoundingClientRect();
    if (r.top < 16 || r.bottom > window.innerHeight - 16) {
      try {
        window.scrollBy({
          top: r.top < 16 ? r.top - 16 : r.bottom - (window.innerHeight - 16),
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      } catch (e) { /* ок */ }
    }
  };

  var startSyls = function (el) {
    syls = Array.prototype.slice.call(el.querySelectorAll('.fsyl'));
    weights = syls.map(function (s) {
      var t = (s.textContent || '').replace(/[\s\u0301\-]/g, '');
      return Math.max(1, t.length);
    });
    totalWeight = weights.reduce(function (a, b) { return a + b; }, 0);
    currentSyl = null;
  };

  var paintSyllable = function () {
    if (!playing || !syls.length || !totalWeight) return;
    var dur = audio.duration;
    if (!isFinite(dur) || dur <= 0) return;
    var p = Math.min(0.999, Math.max(0, audio.currentTime / dur));
    var target = p * totalWeight;
    var acc = 0;
    var pick = syls.length - 1;
    for (var i = 0; i < weights.length; i += 1) {
      acc += weights[i];
      if (target < acc) { pick = i; break; }
    }
    var el = syls[pick];
    if (el === currentSyl) return;
    clearSyl();
    currentSyl = el;
    if (el) el.classList.add('fsyl--karaoke');
  };

  var tick = function () {
    if (!playing) { raf = 0; return; }
    paintSyllable();
    raf = window.requestAnimationFrame(tick);
  };

  var startTick = function () {
    if (!raf) raf = window.requestAnimationFrame(tick);
  };

  var resetPlayBtn = function () {
    if (!activeBtn) return;
    activeBtn.classList.remove('fsent__play--playing');
    activeBtn.textContent = '▶';
    activeBtn.setAttribute('aria-label', 'Прослушать предложение ' + (activeBtnIdx + 1));
    activeBtn = null;
    activeBtnIdx = -1;
  };

  var setActiveBtn = function (i) {
    resetPlayBtn();
    var b = playBtns[i];
    if (!b) return;
    activeBtn = b;
    activeBtnIdx = i;
    b.classList.add('fsent__play--playing');
    b.textContent = '⏹';
    b.setAttribute('aria-label', 'Остановить чтение предложения ' + (i + 1));
  };

  /* Остановить только звук (режим и подсветка предложения остаются). */
  var haltAudio = function () {
    token += 1;
    playing = false;
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (e) { /* ок */ }
    clearSyl();
    resetPlayBtn();
  };

  var finishAll = function () {
    if (autoAll) {
      autoAll = false;
      updateButtons();
    }
  };

  var playAt = function (i, follow) {
    if (i < 0 || i >= sents.length) return;
    haltAudio();
    var my = token;
    playing = true;
    currentIdx = i;
    setCur(sents[i], !!follow);
    startSyls(sents[i]);
    setActiveBtn(i);
    var num = (i + 1 < 10 ? '0' : '') + (i + 1);
    audio.onended = function () {
      if (my !== token) return;
      playing = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      clearSyl();
      resetPlayBtn();
      /* Предложение дочитано - засчитываем шаг «почитал» на «Тропе Буквоши». */
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.step('read'); } catch (e) { /* ок */ }
      }
      if (autoAll && i + 1 < sents.length) {
        window.setTimeout(function () {
          if (my !== token || !autoAll) return;
          playAt(i + 1, true);
        }, 180);
      } else {
        finishAll();
      }
    };
    audio.onerror = function () {
      if (my !== token) return;
      haltAudio();
      finishAll();
    };
    audio.src = base + num + '.mp3';
    var p;
    try {
      p = audio.play();
    } catch (e) {
      haltAudio();
      finishAll();
      return;
    }
    if (p && p.catch) {
      p.catch(function () {
        if (my === token) {
          haltAudio();
          finishAll();
        }
      });
    }
    startTick();
  };

  var enterMode = function () {
    modeOn = true;
    root.classList.add('karaoke-on');
    updateButtons();
  };

  var exitMode = function () {
    haltAudio();
    modeOn = false;
    autoAll = false;
    root.classList.remove('karaoke-on');
    clearCur();
    updateButtons();
  };

  audio.addEventListener('timeupdate', paintSyllable);

  if (modeBtn) {
    modeBtn.addEventListener('click', function () {
      if (modeOn) { exitMode(); return; }
      goal();
      autoAll = false;
      enterMode();
      playAt(0);
    });
  }

  if (allBtn) {
    allBtn.addEventListener('click', function () {
      if (autoAll) { exitMode(); return; }
      goal();
      autoAll = true;
      if (!modeOn) enterMode();
      else updateButtons();
      playAt(0);
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && playing) {
      haltAudio();
      finishAll();
    }
  });
})();
