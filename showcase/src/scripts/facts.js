/* Словарь «Почемучка» на /bukva/ (2026-12-14): озвучка «3 фактов для малыша»
   системным синтезом речи браузера (ru-RU) - записей для 99 авторских фактов
   не существует, поэтому источник один: speechSynthesis (как фолбэк
   тренажёра чтения). Кнопка ▶ у факта читает вопрос и ответ; «Послушать
   все 3 факта» - цепочку с паузами. Повторное нажатие останавливает.
   Без speechSynthesis (или без JS) факты остаются читаемым текстом -
   кнопки скрываются. Без зависимостей, ~1.5 КБ. */
(function () {
  'use strict';
  var list = document.querySelector('[data-facts]');
  if (!list) return;

  var sayBtns = Array.prototype.slice.call(list.querySelectorAll('[data-fact-say]'));
  var allBtn = document.querySelector('[data-facts-all]');
  var items = Array.prototype.slice.call(list.children);
  var synth = window.speechSynthesis;

  /* Нет ни записей, ни синтеза речи - кнопки вводили бы в заблуждение:
     прячем, факты остаются обычным текстом. */
  var hasSynth = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!hasSynth && typeof Audio === 'undefined') {
    sayBtns.forEach(function (b) { b.hidden = true; });
    if (allBtn) allBtn.hidden = true;
    return;
  }

  var voice = null;
  var pickVoice = function () {
    try {
      var vs = synth.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        if (/^ru/i.test(vs[i].lang)) { voice = vs[i]; return; }
      }
    } catch (e) { /* список голосов недоступен - скажем с дефолтным */ }
  };
  if (hasSynth) {
    pickVoice();
    if (typeof synth.onvoiceschanged !== 'undefined') {
      synth.onvoiceschanged = pickVoice; /* Chrome/Safari наполняют список позже */
    }
  }
  /* Текущая запись факта (2026-12-16): у фактов с озвучкой играет mp3 из /audio/fakty/,
     без записи - синтез. */
  var audio = null;

  /* Поколение запуска: новый клик перебивает старую цепочку. */
  var token = 0;
  var beat = null;
  var playing = null; /* текущая кнопка-«стоп» */

  var clearPlaying = function () {
    if (playing) {
      playing.classList.remove('fact__say--playing');
      playing.setAttribute('aria-label', playing.getAttribute('data-aria-play'));
      playing = null;
    }
    items.forEach(function (li) { li.classList.remove('fact--playing'); });
  };

  /* Chrome обрывает длинное высказывание через ~15 с (давний баг движка):
     лёгкий «пульс» resume() во время речи держит очередь живой. */
  var startBeat = function () {
    if (beat) return;
    beat = window.setInterval(function () {
      try { if (synth.speaking) synth.resume(); } catch (e) { /* молча */ }
    }, 5000);
  };
  var stopBeat = function () {
    if (beat) { window.clearInterval(beat); beat = null; }
  };

  var stopAll = function () {
    token += 1;
    stopBeat();
    if (audio) { audio.pause(); audio = null; }
    try { synth.cancel(); } catch (e) { /* молча */ }
    clearPlaying();
  };

  /* Метрика: первое прослушивание на странице (не спамим на каждый тап). */
  var sentGoal = false;
  var goal = function () {
    if (sentGoal) return;
    sentGoal = true;
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', 'bukva_fact_play'); } catch (e) { /* блокировщик - ок */ }
    }
  };

  var say = function (text, my, onend) {
    var u;
    try { u = new SpeechSynthesisUtterance(text); } catch (e) { if (onend) onend(); return; }
    u.lang = 'ru-RU';
    if (voice) u.voice = voice;
    u.onend = function () { if (my === token) { if (onend) onend(); } };
    u.onerror = function () { if (my === token) { if (onend) onend(); } };
    try { synth.speak(u); } catch (e) { if (onend) onend(); }
  };

  var factText = function (li) {
    var q = li.querySelector('.fact__q');
    var a = li.querySelector('.fact__a');
    return (q ? q.textContent.trim() : '') + ' ' + (a ? a.textContent.trim() : '');
  };

  /* Факт: запись из /audio/fakty/<data-audio>.mp3, без записи или при ошибке - синтез. */
  var sayFact = function (li, my, onend) {
    var name = li.getAttribute('data-audio');
    if (!name || typeof Audio === 'undefined') return say(factText(li), my, onend);
    var fallback = function () {
      if (my !== token) return;
      audio = null;
      say(factText(li), my, onend);
    };
    var a = new Audio('/audio/fakty/' + name + '.mp3');
    audio = a;
    a.onended = function () {
      if (my === token) { audio = null; if (onend) onend(); }
    };
    a.onerror = fallback;
    var p = a.play();
    if (p && p.catch) p.catch(fallback);
  };

  /* Нажатие на ▶ у факта: играть или остановить, если это уже играет. */
  sayBtns.forEach(function (btn) {
    var li = btn.closest('.fact');
    btn.setAttribute('data-aria-play', btn.getAttribute('aria-label') || 'Послушать факт');
    btn.addEventListener('click', function () {
      goal();
      if (playing === btn) { stopAll(); return; }
      stopAll();
      var my = token;
      playing = btn;
      btn.classList.add('fact__say--playing');
      btn.setAttribute('aria-label', 'Остановить');
      li.classList.add('fact--playing');
      startBeat();
      sayFact(li, my, function () {
        if (my === token) { stopBeat(); clearPlaying(); }
      });
    });
  });

  /* «Послушать все 3 факта»: цепочка с паузами между фактами. */
  if (allBtn) {
    allBtn.addEventListener('click', function () {
      goal();
      if (playing === allBtn) { stopAll(); return; }
      stopAll();
      var my = token;
      playing = allBtn;
      allBtn.classList.add('fact__say--playing');
      var i = 0;
      var step = function () {
        if (my !== token) return; /* перебито новым кликом */
        if (i >= items.length) { stopBeat(); clearPlaying(); return; }
        var li = items[i];
        i += 1;
        li.classList.add('fact--playing');
        sayFact(li, my, function () {
          li.classList.remove('fact--playing');
          if (my === token) window.setTimeout(step, 350);
        });
      };
      startBeat();
      step();
    });
  }

  /* Ушли со страницы / свернули вкладку - останавливаем речь. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAll();
  });
})();
