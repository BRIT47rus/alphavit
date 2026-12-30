/* «Тянем дорожку» (2026-12-14): тренажёр слияния слогов.
   Ребёнок тянет котёнка по дорожке от согласной к гласной: пока едет -
   слышит протяжный согласный (петля из начала записи слога), у гласной -
   целый слог записью из игры «Буквоша» (/audio/slogi/*.mp3).

   Записи - только те слоги, что уже есть в наборе: МА, МО, МИ; НА, НО, НУ,
   НИ; ЛА, ЛО, ЛУ, ЛИ; СА, СО, СЫ, СИ. Ничего не синтезируем поверх записи:
   протяжный звук собирается из атаки того же mp3 (Web Audio), поэтому голос
   один и тот же. Если Web Audio/запись недоступны - слог читает системный
   синтез речи браузера (ru-RU), как в остальных тренажёрах сайта.

   Без JS страница остаётся текстовой: тренировка описана словами, а слоги
   перечислены в разделе «Какие слоги». Экран запускается молча: ни звука до
   первого касания. */
(function () {
  'use strict';

  var root = document.querySelector('[data-sliyanie]');
  if (!root) return;

  var AUDIO_BASE = '/audio/slogi/';

  /* Согласные, которые можно «тянуть»: сонорные М/Н/Л и щелевой С.
     Взрывные К/Т не тянются - для этого упражнения они не подходят.
     Третий элемент - сколько миллисекунд от начала записи брать для
     протяжного звука (замерено по огибающей: дальше уже начинается гласная,
     и петля зазвучала бы как «ма-ма-ма»). */
  var CONSONANTS = [
    { letter: 'М', slug: 'm', vowels: [['А', 'ma', 140], ['О', 'mo', 140], ['И', 'mii', 220]] },
    { letter: 'Н', slug: 'n', vowels: [['А', 'na', 120], ['О', 'no', 130], ['У', 'nu', 200], ['И', 'ni', 200]] },
    { letter: 'Л', slug: 'l', vowels: [['А', 'la', 100], ['О', 'lo', 120], ['У', 'lu', 150], ['И', 'li', 110]] },
    { letter: 'С', slug: 's', vowels: [['А', 'sa', 120], ['О', 'so', 140], ['Ы', 'syi', 140], ['И', 'si', 190]] }
  ];

  var consEl = root.querySelector('[data-sliyanie-consonants]');
  var lanesEl = root.querySelector('[data-sliyanie-lanes]');
  var scoreEl = root.querySelector('[data-sliyanie-score]');
  var liveEl = root.querySelector('[data-sliyanie-live]');
  if (!consEl || !lanesEl) return;

  var finishEl = document.createElement('div');
  finishEl.className = 'sliyanie__finish mw';
  finishEl.hidden = true;
  var finishText = document.createElement('p');
  finishText.className = 'sliyanie__finish-text';
  var nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-cta sliyanie__next';
  finishEl.appendChild(finishText);
  var actions = el('div', 'btn-row--spaced');
  var sheet = el('a', 'mw-btn');
  actions.appendChild(nextBtn);
  finishEl.appendChild(actions);
  lanesEl.parentNode.insertBefore(finishEl, lanesEl.nextSibling);
  nextBtn.addEventListener('click', function () {
    current = CONSONANTS[(CONSONANTS.indexOf(current) + 1) % CONSONANTS.length];
    render(true);
    if (root.scrollIntoView && !reduceMotion) root.scrollIntoView({ block: 'nearest' });
  });

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var current = CONSONANTS[0];
  var lanes = [];
  var doneVowels = {};
  var drag = null;
  var goalSent = false;
  /* После перетаскивания котёнок оказывается под пальцем, и браузер шлёт
     click по нему - без гейта это запускало бы второй, «сам»-прогон. */
  var ignoreRunnerClickUntil = 0;

  /* ── Аудио: один контекст на страницу, записи слогов кэшируются ── */
  var ctx = null;
  var rawCache = {};
  var bufCache = {};
  var pending = {};
  var humToken = 0;
  var soundToken = 0;
  var hum = null;
  var humKey = null;
  var humIdleTimer = 0;
  var humLaneRef = null;
  var currentSource = null;

  function noop() {}

  function ensureCtx() {
    if (ctx) return ctx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      ctx = new C();
    } catch (e) {
      return null;
    }
    return ctx;
  }

  function unlockAudio() {
    var c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended' && c.resume) {
      c.resume().catch(noop);
    }
  }

  function loadRaw(file) {
    if (Object.prototype.hasOwnProperty.call(rawCache, file)) {
      return rawCache[file]
        ? Promise.resolve(rawCache[file])
        : Promise.reject(new Error('audio недоступен'));
    }
    if (pending['raw:' + file]) return pending['raw:' + file];
    var p = fetch(AUDIO_BASE + file + '.mp3')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .then(function (ab) {
        rawCache[file] = ab;
        delete pending['raw:' + file];
        return ab;
      })
      .catch(function (err) {
        rawCache[file] = null;
        delete pending['raw:' + file];
        throw err;
      });
    pending['raw:' + file] = p;
    return p;
  }

  function decode(c, ab) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var ok = function (buf) {
        if (settled) return;
        settled = true;
        resolve(buf);
      };
      var fail = function (err) {
        if (settled) return;
        settled = true;
        reject(err || new Error('decode'));
      };
      var maybe;
      try {
        maybe = c.decodeAudioData(ab, ok, fail);
      } catch (e) {
        fail(e);
        return;
      }
      if (maybe && typeof maybe.then === 'function') maybe.then(ok, fail);
    });
  }

  function getBuffer(file) {
    if (bufCache[file]) return Promise.resolve(bufCache[file]);
    if (pending['buf:' + file]) return pending['buf:' + file];
    var c = ensureCtx();
    if (!c) return Promise.reject(new Error('Web Audio недоступен'));
    var p = loadRaw(file)
      .then(function (ab) {
        /* decodeAudioData забирает буфер: отдаём копию, чтобы кэш остался цел. */
        return decode(c, ab.slice(0));
      })
      .then(function (buf) {
        bufCache[file] = buf;
        delete pending['buf:' + file];
        return buf;
      })
      .catch(function (err) {
        delete pending['buf:' + file];
        throw err;
      });
    pending['buf:' + file] = p;
    return p;
  }

  function preload() {
    current.vowels.forEach(function (v) {
      loadRaw(v[1]).catch(noop);
    });
  }

  /* Протяжный согласный: берём начало записи слога до гласной
     (humMs - замеренная граница) и склеиваем его в петлю с перекрёстным
     затуханием. Так звучит тот же голос, что и в слоге, без синтеза. */
  function makeHum(c, buffer, humMs) {
    var sr = buffer.sampleRate;
    var data = buffer.getChannelData(0);
    var win = Math.max(1, Math.round(sr * 0.01));
    var frames = Math.floor(data.length / win);
    if (!frames) return buffer;

    var level = new Float32Array(frames);
    var peak = 0;
    var f;
    var i;
    for (f = 0; f < frames; f++) {
      var sum = 0;
      var base = f * win;
      for (i = 0; i < win; i++) {
        var s = data[base + i];
        sum += s * s;
      }
      var r = Math.sqrt(sum / win);
      level[f] = r;
      if (r > peak) peak = r;
    }
    if (peak < 0.004) return buffer;

    var onset = 0;
    for (f = 0; f < frames; f++) {
      if (level[f] > peak * 0.08) {
        onset = f;
        break;
      }
    }

    var start = Math.max(0, Math.round(onset * win - sr * 0.004));
    var want = Math.round(sr * ((humMs || 150) / 1000));
    var end = Math.min(data.length, start + want);
    var segLen = end - start;
    if (segLen < Math.round(sr * 0.05)) {
      segLen = Math.min(data.length - start, Math.round(sr * 0.12));
      end = start + segLen;
    }
    if (segLen < 100) return buffer;

    var segPeak = 0;
    for (i = start; i < end; i++) {
      var a = Math.abs(data[i]);
      if (a > segPeak) segPeak = a;
    }
    var scale = segPeak > 0 ? 0.55 / segPeak : 1;

    var fade = Math.min(Math.round(sr * 0.018), Math.floor(segLen / 4));
    var step = Math.max(1, segLen - fade);
    var outLen = Math.round(sr * 4.5);
    var out = c.createBuffer(1, outLen, sr);
    var dst = out.getChannelData(0);

    for (var pos = 0; pos < outLen; pos += step) {
      for (i = 0; i < segLen; i++) {
        var idx = pos + i;
        if (idx >= outLen) break;
        var w = 1;
        if (i < fade) w = i / fade;
        else if (i >= segLen - fade) w = (segLen - i) / fade;
        dst[idx] += data[start + i] * scale * w;
      }
    }

    var outPeak = 0;
    for (i = 0; i < outLen; i++) {
      var av = Math.abs(dst[i]);
      if (av > outPeak) outPeak = av;
    }
    if (outPeak > 0.7) {
      var k = 0.7 / outPeak;
      for (i = 0; i < outLen; i++) dst[i] *= k;
    }

    var gf = Math.min(Math.round(sr * 0.012), Math.floor(outLen / 8));
    for (i = 0; i < gf; i++) {
      dst[i] *= i / gf;
      dst[outLen - 1 - i] *= i / gf;
    }
    return out;
  }

  function stopHum() {
    humToken += 1;
    humKey = null;
    clearTimeout(humIdleTimer);
    if (humLaneRef) {
      humLaneRef.el.classList.remove('is-moving');
      humLaneRef = null;
    }
    if (!hum) return;
    var h = hum;
    hum = null;
    if (!ctx) return;
    var now = ctx.currentTime;
    try {
      h.gain.gain.cancelScheduledValues(now);
      h.gain.gain.setValueAtTime(h.gain.gain.value, now);
      h.gain.gain.linearRampToValueAtTime(0, now + 0.05);
      h.src.stop(now + 0.08);
    } catch (e) {
      /* источник уже остановлен - это нормально */
    }
  }

  function stopSource() {
    if (!currentSource) return;
    try {
      currentSource.stop();
    } catch (e) {
      /* уже остановлен */
    }
    currentSource = null;
  }

  /* Звук тянется только пока котёнок едет: каждое движение продлевает
     короткий таймер, остановился - звук замолкает за ~180 мс. */
  function humFollow(lane) {
    startHum(lane.file, lane.humMs);
    clearTimeout(humIdleTimer);
    humLaneRef = lane;
    lane.el.classList.add('is-moving');
    humIdleTimer = setTimeout(stopHum, 180);
  }

  function startHum(file, humMs) {
    if (humKey === file) return;
    stopHum();
    humKey = file;
    var c = ensureCtx();
    if (!c) {
      humKey = null;
      return;
    }
    unlockAudio();
    var token = humToken;
    getBuffer(file)
      .then(function (buf) {
        if (token !== humToken) return;
        var humBuf;
        try {
          humBuf = makeHum(c, buf, humMs);
        } catch (e) {
          return;
        }
        var src = c.createBufferSource();
        src.buffer = humBuf;
        src.loop = true;
        var gain = c.createGain();
        var now = c.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.5, now + 0.07);
        src.connect(gain);
        gain.connect(c.destination);
        src.start(now);
        hum = { src: src, gain: gain };
      })
      .catch(function () {
        if (token === humToken) humKey = null;
      });
  }

  function speak(text) {
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {
      /* без синтеза слог просто не прозвучит - текст остаётся на экране */
    }
  }

  function playSyllable(file, consonant, vowel) {
    stopHum();
    stopSource();
    var token = ++soundToken;
    var c = ensureCtx();
    if (!c) {
      speak((consonant + vowel).toLowerCase());
      return;
    }
    unlockAudio();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    getBuffer(file)
      .then(function (buf) {
        if (token !== soundToken) return;
        var src = c.createBufferSource();
        src.buffer = buf;
        var gain = c.createGain();
        gain.gain.value = 0.95;
        src.connect(gain);
        gain.connect(c.destination);
        src.onended = function () {
          if (currentSource === src) currentSource = null;
        };
        currentSource = src;
        src.start();
      })
      .catch(function () {
        if (token === soundToken) speak((consonant + vowel).toLowerCase());
      });
  }

  function stopAllAudio() {
    stopHum();
    stopSource();
    soundToken += 1;
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        /* нет синтеза */
      }
    }
  }

  /* ── Интерфейс ── */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    setTimeout(function () {
      liveEl.textContent = text;
    }, 40);
  }

  function updateScore() {
    if (!scoreEl) return;
    var n = Object.keys(doneVowels).length;
    scoreEl.textContent = 'Слоги с ' + current.letter + ': ' + n + ' из ' + current.vowels.length;
  }

  function setProgress(lane, p) {
    p = Math.max(0, Math.min(1, p));
    lane.progress = p;
    var maxX = lane.maxX || 1;
    lane.runner.style.left = Math.round(4 + p * maxX) + 'px';
    lane.fill.style.width = (p * 100).toFixed(1) + '%';
  }

  function measure(lane) {
    lane.maxX = Math.max(1, lane.road.clientWidth - lane.runner.offsetWidth - 8);
    return lane.maxX;
  }

  function snapBack(lane) {
    lane.runner.style.transition = '';
    setProgress(lane, 0);
  }

  function spawnStars(lane) {
    if (reduceMotion) return;
    var emojis = ['⭐', '✨', '💫'];
    for (var i = 0; i < 5; i++) {
      (function (n) {
        var star = el('span', 'sliyanie__star', emojis[n % emojis.length]);
        star.setAttribute('aria-hidden', 'true');
        star.style.left = 28 + Math.random() * 44 + '%';
        star.style.setProperty('--dx', Math.round(Math.random() * 90 - 45) + 'px');
        star.style.animationDelay = n * 40 + 'ms';
        lane.el.appendChild(star);
        setTimeout(function () {
          if (star.parentNode) star.parentNode.removeChild(star);
        }, 1100);
      })(i);
    }
  }

  function resetLane(lane) {
    if (lane.resetTimer) {
      clearTimeout(lane.resetTimer);
      lane.resetTimer = 0;
    }
    lane.done = false;
    lane.auto = false;
    lane.el.classList.remove('is-done');
    lane.runner.style.transition = '';
    setProgress(lane, 0);
  }

  function finishLane(lane) {
    if (lane.done) return;
    lane.done = true;
    lane.auto = false;
    measure(lane);
    setProgress(lane, 1);
    stopHum();
    playSyllable(lane.file, lane.consonant, lane.vowel);
    lane.el.classList.add('is-done');
    spawnStars(lane);
    announce(lane.consonant + lane.vowel);
    if (lane.consonant === 'М' && lane.vowel === 'А') {
      document.dispatchEvent(new window.CustomEvent('lesson:solved', {detail:'ma'}));
    }
    if (!doneVowels[lane.vowel]) {
      doneVowels[lane.vowel] = true;
      updateScore();
    }
    if (!goalSent && typeof window.ym === 'function') {
      goalSent = true;
      window.ym(114364041, 'reachGoal', 'sliyanie_done');
    }
    if (finishEl.hidden && Object.keys(doneVowels).length === current.vowels.length) {
      var nextC = CONSONANTS[(CONSONANTS.indexOf(current) + 1) % CONSONANTS.length];
      finishText.textContent = 'Молодец! Все слоги с ' + current.letter + ' 🎉';
      nextBtn.textContent = 'Дальше: ' + nextC.letter + ' →';
      finishEl.hidden = false;
      document.dispatchEvent(new CustomEvent('reading:heard', {
        detail: current.vowels.map(function (v) { return current.letter + v[0]; })
      }));
      // The reading diary adds an optional listening exercise during dispatch.
      var practice = finishEl.querySelector('a');
      if (practice) actions.appendChild(practice);
      sheet.href = '/pechat/slogi/slogi-' + current.slug + '/';
      sheet.textContent = 'Слоги с ' + current.letter + ' · А4';
      sheet.setAttribute('aria-label', 'Распечатать слоги с буквой ' + current.letter + ' на А4');
      actions.appendChild(sheet);
      if (typeof window.ym === 'function') window.ym(114364041, 'reachGoal', 'sliyanie_set_done');
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.step('play'); } catch (e) { /* ок */ }
      }
      setTimeout(function () {
        announce('Молодец! Все слоги с ' + current.letter + ' собраны. Дальше буква ' + nextC.letter + '.');
      }, 500);
    }
    lane.resetTimer = setTimeout(function () {
      resetLane(lane);
    }, 2800);
  }

  function autoRun(lane) {
    if (lane.auto) return;
    if (lane.done) resetLane(lane);
    measure(lane);
    unlockAudio();
    humFollow(lane);
    lane.auto = true;
    lane.runner.style.transition = 'none';
    var from = lane.progress || 0;
    var t0 = 0;
    var dur = reduceMotion ? 450 : 1100;
    function step(ts) {
      if (!lane.auto) return;
      if (!t0) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      setProgress(lane, from + (1 - from) * eased);
      humFollow(lane);
      if (t < 1) requestAnimationFrame(step);
      else {
        lane.auto = false;
        finishLane(lane);
      }
    }
    requestAnimationFrame(step);
  }

  function beginDrag(lane, e) {
    if (e.button != null && e.button !== 0) return;
    if (drag) return;
    if (lane.done) resetLane(lane);
    lane.auto = false;
    if (lane.resetTimer) {
      clearTimeout(lane.resetTimer);
      lane.resetTimer = 0;
    }
    var rect = lane.road.getBoundingClientRect();
    measure(lane);
    drag = {
      lane: lane,
      rect: rect,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      moved: false
    };
    lane.runner.style.transition = 'none';
    unlockAudio();
    drag.lastP = lane.progress;
    if (e.cancelable) e.preventDefault();
  }

  function moveDrag(e) {
    if (!drag || (drag.pointerId != null && e.pointerId != null && drag.pointerId !== e.pointerId)) return;
    var lane = drag.lane;
    var dx = Math.abs(e.clientX - drag.startX);
    var dy = Math.abs(e.clientY - drag.startY);
    if (dx + dy > 6) drag.moved = true;
    if (!drag.moved) return;
    var rect = drag.rect;
    var raw = (e.clientX - rect.left - 4 - lane.runner.offsetWidth / 2) / (lane.maxX || 1);
    var prev = lane.progress;
    setProgress(lane, raw);
    if (lane.progress > prev + 0.002) humFollow(lane);
    if (lane.progress >= 0.86) {
      drag = null;
      ignoreRunnerClickUntil = Date.now() + 700;
      lane.runner.style.transition = '';
      finishLane(lane);
    }
    if (e.cancelable) e.preventDefault();
  }

  function endDrag(e) {
    if (!drag) return;
    var lane = drag.lane;
    var moved = drag.moved;
    drag = null;
    if (!moved) {
      autoRun(lane);
      return;
    }
    ignoreRunnerClickUntil = Date.now() + 700;
    if (lane.progress >= 0.86) {
      finishLane(lane);
    } else {
      stopHum();
      snapBack(lane);
    }
    if (e && e.cancelable) e.preventDefault();
  }

  function cancelDrag() {
    if (!drag) return;
    var lane = drag.lane;
    drag = null;
    stopHum();
    snapBack(lane);
  }

  function buildLane(vowel) {
    var lane = {
      consonant: current.letter,
      vowel: vowel[0],
      file: vowel[1],
      humMs: vowel[2],
      progress: 0,
      maxX: 1,
      done: false,
      auto: false,
      resetTimer: 0
    };

    var laneEl = el('div', 'sliyanie__lane');
    laneEl.setAttribute('data-vowel', vowel[0]);

    var start = el('span', 'sliyanie__letter sliyanie__letter--start', current.letter);
    start.setAttribute('aria-hidden', 'true');

    var road = el('div', 'sliyanie__road');
    var fill = el('span', 'sliyanie__road-fill');
    fill.setAttribute('aria-hidden', 'true');
    var result = el('span', 'sliyanie__result', current.letter + vowel[0]);
    result.setAttribute('aria-hidden', 'true');

    var runner = el('button', 'sliyanie__runner', '🐱');
    runner.type = 'button';
    runner.setAttribute('aria-label', 'Провести ' + current.letter + ' к ' + vowel[0]);

    var end = el('button', 'sliyanie__letter sliyanie__letter--end', vowel[0]);
    end.type = 'button';
    end.setAttribute('aria-label', 'Послушать слог ' + current.letter + vowel[0]);

    road.appendChild(fill);
    road.appendChild(result);
    road.appendChild(runner);
    laneEl.appendChild(start);
    laneEl.appendChild(road);
    laneEl.appendChild(end);

    lane.el = laneEl;
    lane.road = road;
    lane.runner = runner;
    lane.fill = fill;

    runner.addEventListener('click', function (e) {
      e.preventDefault();
      if (Date.now() < ignoreRunnerClickUntil) return;
      autoRun(lane);
    });
    end.addEventListener('click', function () {
      unlockAudio();
      playSyllable(lane.file, lane.consonant, lane.vowel);
      announce(lane.consonant + lane.vowel);
    });
    road.addEventListener('pointerdown', function (e) {
      beginDrag(lane, e);
    });
    runner.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      if (drag) return;
      if (lane.done) resetLane(lane);
      lane.auto = false;
      measure(lane);
      unlockAudio();
      var prev = lane.progress;
      setProgress(lane, lane.progress + (e.key === 'ArrowRight' ? 0.1 : -0.1));
      if (lane.progress > prev) humFollow(lane);
      if (lane.progress >= 0.86) finishLane(lane);
    });

    return lane;
  }

  function buildConsonants() {
    CONSONANTS.forEach(function (c) {
      var b = el('button', 'sliyanie__consonant', c.letter);
      b.type = 'button';
      b.setAttribute('aria-label', 'Слоги с буквой ' + c.letter);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (c === current) return;
        current = c;
        render(true);
      });
      c.el = b;
      consEl.appendChild(b);
    });
  }

  function render(announceNew) {
    stopAllAudio();
    drag = null;
    lanes.forEach(function (l) {
      l.auto = false;
      if (l.resetTimer) clearTimeout(l.resetTimer);
    });
    lanes = [];
    doneVowels = {};
    lanesEl.textContent = '';
    finishEl.hidden = true;
    actions.replaceChildren(nextBtn);

    CONSONANTS.forEach(function (c) {
      if (!c.el) return;
      var on = c === current;
      c.el.classList.toggle('is-active', on);
      c.el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    current.vowels.forEach(function (v) {
      var lane = buildLane(v);
      lanes.push(lane);
      lanesEl.appendChild(lane.el);
    });

    updateScore();
    preload();
    if (announceNew) {
      announce('Буква ' + current.letter + '. Ведите котёнка к гласной.');
    }
  }

  /* Глобальные слушатели: палец может уйти за пределы дорожки. */
  window.addEventListener('pointermove', moveDrag, { passive: false });
  window.addEventListener('pointerup', endDrag, { passive: false });
  window.addEventListener('pointercancel', cancelDrag);
  window.addEventListener('resize', function () {
    lanes.forEach(function (lane) {
      if (drag && drag.lane === lane) return;
      measure(lane);
      setProgress(lane, lane.progress);
    });
  });
  window.addEventListener('pagehide', stopAllAudio);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudio();
  });

  buildConsonants();
  render(false);

  /* В фоне грузим только записи текущей согласной (3-4 коротких mp3):
     к первому касанию слог уже готов, остальные наборы - по выбору буквы. */
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(preload);
  }
})();
