/* Кнопка «Озвучить задание» (2026-12-21): проигрывает запись задания из
   /audio/zadaniya/, а если её нет - читает текст из data-say синтезом речи.
   Повторное нажатие останавливает озвучку. Общая для всех игровых листов. */
(function () {
  'use strict';
  var current = null;
  var seq = 0;
  var stop = function () {
    seq += 1;
    if (current) {
      try { current.pause(); } catch (e) { /* ок */ }
      current = null;
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ок */ } }
  };
  var speak = function (text, onEnd) {
    if (!text || !window.speechSynthesis) { onEnd(); return; }
    try {
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.rate = 0.85;
      u.onend = onEnd;
      u.onerror = onEnd;
      window.speechSynthesis.speak(u);
    } catch (e) { onEnd(); }
  };
  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-task-voice]') : null;
    if (!btn) return;
    var wasPlaying = btn.classList.contains('is-talking');
    stop();
    document.querySelectorAll('[data-task-voice].is-talking').forEach(function (b) { b.classList.remove('is-talking'); });
    if (wasPlaying) return;
    var mine = seq;
    var done = function () {
      if (mine === seq) btn.classList.remove('is-talking');
    };
    btn.classList.add('is-talking');
    var src = btn.getAttribute('data-audio') || '';
    var text = btn.getAttribute('data-say') || '';
    if (src && window.Audio) {
      try {
        var a = new window.Audio(src);
        current = a;
        a.onended = done;
        var fallback = function () {
          if (mine !== seq) return;
          current = null;
          speak(text, done);
        };
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(fallback);
      } catch (e) { speak(text, done); }
    } else {
      speak(text, done);
    }
  });
})();
