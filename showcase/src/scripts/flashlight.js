/* «Волшебный фонарик» (2026-12-16) - режим сказок «по слогам»
   (/skazki/po-slogam/): экран слегка затемнён, палец или курсор работает
   как луч света - светится только слог под ним, а долгое нажатие озвучивает
   слог системным синтезом речи. Детям тяжело удерживать строчку глазами и
   страшно от сплошного текста: луч «вырезает» из страницы один слог.
   Включение режима поднимает ночную тему сайта (класс .theme-flash на
   <html> - те же токены, что у .theme-night, см. theme.css); в темноте
   читать по фонарику естественно. Выбор в localStorage НЕ пишем: фонарик -
   игровой режим и всегда стартует выключенным (duet.js - единственный
   «запоминающий» режим раздела). Затемнение - слой .flash-dim с лучом из
   radial-gradient на CSS-переменных --flash-x/--flash-y; слоги в спанах
   .fsyl - см. scripts/syllables.mjs (syllableSpansHtml; короткое имя .syl
   занято клетками печатных листов в pechat.css). На тач-экране
   вертикальный скролл остаётся браузеру (touch-action: pan-y в main.css),
   луч следует за движением пальца. На тач-экране луч и подсветка подняты
   на строчку выше пальца (touchMode/lineLift), чтобы палец не закрывал
   читаемый слог. Без зависимостей. */
(function () {
  'use strict';
  var section = document.querySelector('[data-flash]');
  if (!section) return;
  var btn = section.querySelector('[data-flash-toggle]');
  if (!btn) return;
  var html = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  var DARK_META = '#1b1a33';
  var LIGHT_META = '#a8d8ff';

  var HOLD_MS = 500; /* долгое нажатие - как в игре (Cube.tsx delayLongPress) */
  var SLOP = 12;     /* сдвиг пальца, отменяющий долгое нажатие, px */
  var NEAR = 40;     /* «хват» слога лучом: до границ спана, px */

  var on = false;
  var dim = null;   /* слой затемнения, создаётся при первом включении */
  var exit = null;  /* плавающая кнопка «выключить», видна только в режиме */
  var lit = null;   /* светящийся сейчас слог */
  var rects = [];   /* кэш координат спанов (page-координаты) */
  var raf = 0;
  var lastX = 0, lastY = 0, lastRaw = false;
  var holdTimer = 0, holdPt = null;
  var sentGoal = false;
  var cacheTimer = 0;

  /* На телефоне и планшете палец закрывает строку под собой: луч и
     подсветка целятся на строчку выше пальца (1,2 межстрочного интервала),
     чтобы светился слог, который палец не перекрывает. Мышью и с клавиатуры
     смещение не нужно. */
  var touchMode = false;
  var lineLift = 0;
  try {
    touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  } catch (e) { /* ок */ }
  var measureLift = function () {
    var lh = parseFloat(window.getComputedStyle(section).lineHeight);
    if (!lh || isNaN(lh)) lh = 43;
    lineLift = Math.max(46, Math.min(96, lh * 1.2));
  };
  var targetY = function (y, raw) {
    if (raw || !touchMode) return y;
    if (!lineLift) measureLift();
    return y - lineLift;
  };

  var goal = function () {
    if (sentGoal) return;
    sentGoal = true;
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', 'skazki_flash'); } catch (e) { /* блокировщик - ок */ }
    }
  };

  /* ── Слоги: кэш координат (page-координаты не плавают при скролле) ── */
  var cache = function () {
    rects.length = 0;
    var sx = window.pageXOffset || 0;
    var sy = window.pageYOffset || 0;
    var syls = section.querySelectorAll('.fsyl');
    for (var i = 0; i < syls.length; i += 1) {
      var r = syls[i].getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      rects.push({ el: syls[i], x1: r.left + sx, y1: r.top + sy, x2: r.right + sx, y2: r.bottom + sy });
    }
  };
  var cacheSoon = function () { /* реклама посреди текста догружается и сдвигает абзацы */
    clearTimeout(cacheTimer);
    cacheTimer = setTimeout(cache, 180);
  };

  var litAt = function (cx, cy) {
    var px = cx + (window.pageXOffset || 0);
    var py = cy + (window.pageYOffset || 0);
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < rects.length; i += 1) {
      var r = rects[i];
      var dx = px < r.x1 ? r.x1 - px : (px > r.x2 ? px - r.x2 : 0);
      var dy = py < r.y1 ? r.y1 - py : (py > r.y2 ? py - r.y2 : 0);
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = r.el; }
    }
    return bestD <= NEAR * NEAR ? best : null;
  };

  /* слог - ярко, всё слово под ним - мягкой полосой (ТЗ: «слово или слог») */
  var litWord = null;
  var setLit = function (el) {
    if (lit === el) return;
    if (lit) lit.classList.remove('fsyl--lit');
    lit = el;
    if (lit) lit.classList.add('fsyl--lit');
    var w = lit ? lit.closest('.fword') : null;
    if (w === litWord) return;
    if (litWord) litWord.classList.remove('fword--cur');
    litWord = w;
    if (litWord) litWord.classList.add('fword--cur');
  };

  /* клавиатура: ← → идут по слогам, Enter/пробел озвучивают текущий.
     Вертикальный скролл (↑ ↓, PageUp/Down) не трогаем. */
  var moveLit = function (dir) {
    if (!rects.length) return;
    var i = -1;
    for (var k = 0; k < rects.length; k += 1) {
      if (rects[k].el === lit) { i = k; break; }
    }
    var n;
    if (i === -1) {
      n = 0;
      for (var j = 0; j < rects.length; j += 1) {
        if (rects[j].y1 >= window.pageYOffset) { n = j; break; }
      }
      if (dir < 0) n = Math.max(0, n - 1);
    } else {
      n = Math.min(rects.length - 1, Math.max(0, i + dir));
    }
    var r = rects[n];
    var cy = (r.y1 + r.y2) / 2;
    if (cy - window.pageYOffset < 120 || cy - window.pageYOffset > window.innerHeight - 120) {
      window.scrollTo(0, cy - window.innerHeight / 2);
    }
    beam((r.x1 + r.x2) / 2 - (window.pageXOffset || 0), cy - (window.pageYOffset || 0), true);
  };

  /* ── Луч: координаты читает .flash-dim (radial-gradient) ──
     raw=true - координаты уже готовы (клавиатура, центр при включении). */
  var beam = function (x, y, raw) {
    lastX = x;
    lastY = y;
    lastRaw = !!raw;
    var ty = targetY(y, lastRaw);
    html.style.setProperty('--flash-x', x + 'px');
    html.style.setProperty('--flash-y', ty + 'px');
    setLit(litAt(x, ty));
  };
  var beamSoon = function (x, y, raw) {
    lastX = x;
    lastY = y;
    lastRaw = !!raw;
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      beam(lastX, lastY, lastRaw);
    });
  };

  /* ── Озвучка слога: системный синтез; знак ударения (U+0301) голоса не читают ── */
  var speakStop = function () {
    try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ }
  };
  var speak = function (el) {
    if (!el || !('speechSynthesis' in window)) return;
    var text = (el.textContent || '').replace(/\u0301/g, '');
    if (!text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85; /* медленнее - малыш успевает повторить */
      u.pitch = 1.05;
      window.speechSynthesis.speak(u);
    } catch (e) { /* синтеза нет - фонарик всё ещё светит */ }
  };
  var pulse = function (el) {
    el.classList.add('fsyl--speak');
    setTimeout(function () { el.classList.remove('fsyl--speak'); }, 900);
  };
  var vibrate = function () {
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* ок */ }
  };

  /* ── Долгое нажатие: удержание без движения озвучивает слог ── */
  var holdCancel = function () {
    clearTimeout(holdTimer);
    holdTimer = 0;
    holdPt = null;
  };
  var holdStart = function (x, y) {
    holdCancel();
    holdPt = { x: x, y: y };
    holdTimer = setTimeout(function () {
      holdTimer = 0;
      if (!on) return;
      var el = lit || litAt(x, targetY(y));
      if (el) {
        pulse(el);
        vibrate();
        speak(el);
      }
    }, HOLD_MS);
  };

  var apply = function (next) {
    on = next;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) {
      if (!dim) {
        dim = document.createElement('div');
        dim.className = 'flash-dim';
        dim.setAttribute('aria-hidden', 'true');
        document.body.appendChild(dim);
        exit = document.createElement('button');
        exit.type = 'button';
        exit.className = 'btn btn--outline flash-exit';
        exit.setAttribute('aria-label', 'Выключить волшебный фонарик');
        exit.textContent = '🌙 Выключить фонарик';
        exit.addEventListener('click', function () { apply(false); });
        document.body.appendChild(exit);
      }
      html.classList.add('theme-flash', 'flash-on');
      if (meta) meta.setAttribute('content', DARK_META);
      cache();
      beam(Math.round(window.innerWidth / 2), Math.round(window.innerHeight / 2), true);
      goal();
    } else {
      speakStop();
      holdCancel();
      setLit(null);
      html.classList.remove('theme-flash', 'flash-on');
      if (meta) meta.setAttribute('content', html.classList.contains('theme-night') ? DARK_META : LIGHT_META);
    }
  };

  btn.addEventListener('click', function () { apply(!on); });

  window.addEventListener('pointerdown', function (e) {
    if (!on || btn.contains(e.target) || (exit && exit.contains(e.target))) return;
    touchMode = e.pointerType === 'touch';
    beamSoon(e.clientX, e.clientY);
    if (section.contains(e.target)) holdStart(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', function (e) {
    if (!on) return;
    if (e.pointerType) touchMode = e.pointerType === 'touch';
    beamSoon(e.clientX, e.clientY);
    if (holdPt) {
      var dx = e.clientX - holdPt.x;
      var dy = e.clientY - holdPt.y;
      if (dx * dx + dy * dy > SLOP * SLOP) holdCancel();
    }
  }, { passive: true });
  window.addEventListener('pointerup', holdCancel);
  window.addEventListener('pointercancel', holdCancel);

  /* долгий тап по тексту не должен звать системное меню и выделение */
  window.addEventListener('contextmenu', function (e) {
    if (on && section.contains(e.target)) e.preventDefault();
  });

  /* при скролле луч остаётся под пальцем, а абзацы сдвигаются */
  window.addEventListener('scroll', function () {
    if (!on) return;
    beamSoon(lastX, lastY, lastRaw);
    cacheSoon();
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (!on) return;
    lineLift = 0;
    cache();
    beam(lastX, lastY, lastRaw);
  });
  window.addEventListener('keydown', function (e) {
    if (!on) return;
    if (e.key === 'Escape' || e.key === 'Esc') { apply(false); return; }
    if (e.target && e.target.closest && e.target.closest('button, a, input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      moveLit(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && lit) {
      e.preventDefault();
      pulse(lit);
      speak(lit);
    }
  });

  /* ушёл на другую вкладку - голос не должен читать в фоне */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && on) speakStop();
  });
})();
