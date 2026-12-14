/* «Сказка вашим голосом» (2026-12-14): запись сказки родительским голосом.
   Родитель начитывает сказку (MediaRecorder API - доступ к микрофону
   запрашивается только по тапу), запись хранится ЛОКАЛЬНО в IndexedDB
   (bukwosha_voice, store recordings, ключ = slug сказки) и никуда не
   отправляется. Ребёнок открывает страницу сказки и слушает родной голос
   с иллюстрацией сайта.

   IndexedDB приватна и «ссылки» на запись не существует - передача на другое
   устройство двумя способами: скачать файлом / Web Share API (мессенджер,
   почта), получатель открывает эту же сказку и «Загружает файл»; либо
   проиграть по прямой ссылке на файл в облаке (ссылка запоминается в
   localStorage). Скрипт стоит на всех RU-сказках /skazki/<section>/<slug>/.
   Без зависимостей; варианты кнопок и состояния - voice-box в skazki-pages.mjs,
   стили - .voice-* в main.css. Для проверки в headless-браузере window.VoiceTale
   позволяет пере-инициализировать блок после подмены MediaRecorder. */
(function () {
  'use strict';
  var root = document.querySelector('[data-voice]');
  if (!root) return;

  var SLUG = root.getAttribute('data-slug') || '';
  var TITLE = root.getAttribute('data-title') || 'Сказка';
  var DB_NAME = 'bukwosha_voice';
  var STORE = 'recordings';
  var LINK_KEY = 'bukwosha_voice_link:' + SLUG;
  /* Safari пишет mp4/aac, Firefox - ogg/opus, Chrome/Edge - webm/opus */
  var MIMES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];

  var q = function (sel) { return root.querySelector(sel); };
  var els = {
    rec: q('[data-voice-record]'),
    pause: q('[data-voice-pause]'),
    stop: q('[data-voice-stop]'),
    status: q('[data-voice-status]'),
    nsupport: q('[data-voice-nsupport]'),
    review: q('[data-voice-review]'),
    preview: q('[data-voice-preview]'),
    save: q('[data-voice-save]'),
    discard: q('[data-voice-discard]'),
    saved: q('[data-voice-saved]'),
    play: q('[data-voice-play]'),
    stopPlay: q('[data-voice-stop-play]'),
    progress: q('[data-voice-progress]'),
    meta: q('[data-voice-meta]'),
    export: q('[data-voice-export]'),
    share: q('[data-voice-share]'),
    rerecord: q('[data-voice-rerecord]'),
    del: q('[data-voice-delete]'),
    import: q('[data-voice-import]'),
    linkInput: q('[data-voice-link-input]'),
    linkBtn: q('[data-voice-link-btn]'),
  };
  /* Скрытый проигрыватель: играет и запись из IndexedDB, и файл по ссылке */
  var audio = document.createElement('audio');
  audio.preload = 'metadata';
  root.appendChild(audio);

  var goalsSent = {};
  var goal = function (name) {
    if (goalsSent[name]) return;
    goalsSent[name] = true;
    if (typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', name); } catch (e) { /* блокировщик - ок */ }
    }
  };

  /* ── IndexedDB (промисы без async/await - стиль сайта) ── */
  var openDb = function () {
    return new Promise(function (resolve, reject) {
      var rq = window.indexedDB.open(DB_NAME, 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore(STORE, { keyPath: 'slug' }); };
      rq.onsuccess = function () { resolve(rq.result); };
      rq.onerror = function () { reject(rq.error); };
    });
  };
  var idbPut = function (recd) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(recd);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  };
  var idbGet = function () {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var rq = db.transaction(STORE).objectStore(STORE).get(SLUG);
        rq.onsuccess = function () { resolve(rq.result); };
        rq.onerror = function () { reject(rq.error); };
      });
    });
  };
  var idbDel = function () {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(SLUG);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  };

  /* ── Состояние ──
     phase: idle | recording | review | ready
     source (в ready): 'record' (запись из IndexedDB) | 'link' (файл по ссылке) */
  var phase = 'idle';
  var source = 'record';
  var saved = null;      // {mime, blob, duration, createdAt, imported?} - из IndexedDB
  var draft = null;      // только что записанное, до «Сохранить»
  var link = null;       // прямая ссылка на файл в облаке
  var previewUrl = null, savedUrl = null, audioKey = null;
  var recorder = null, chunks = [], recStart = 0, recElapsed = 0, timer = null;
  var recSupported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  var idbSupported = !!window.indexedDB;
  var shareOk = false;
  var confirmDel = false, confirmTimer = null;

  /* ── Форматирование ── */
  var fmt = function (sec) {
    var s = Math.max(0, Math.round(sec || 0));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  };
  var fmtSize = function (n) {
    if (!n) return '';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' КБ';
    return (n / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
  };
  var fmtDate = function (ts) {
    var d = new Date(ts || Date.now());
    return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
  };
  var extOf = function (mime) {
    var m = (mime || '').split(';')[0];
    if (m === 'audio/mp4' || m === 'video/mp4') return 'm4a';
    if (m === 'audio/ogg') return 'ogg';
    if (m === 'audio/mpeg') return 'mp3';
    if (m === 'audio/wav' || m === 'audio/x-wav') return 'wav';
    return 'webm';
  };
  var fileName = function (recd) {
    var d = new Date(recd.createdAt || Date.now());
    return 'bukvosha-' + SLUG + '-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.' + extOf(recd.mime);
  };

  var setStatus = function (text) { els.status.textContent = text || ''; };

  /* ── Рендер видимости по состоянию ── */
  var updateProgressUI = function () {
    var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration
      : source === 'record' && saved && saved.duration ? saved.duration : 0;
    els.progress.hidden = phase !== 'ready' || !dur;
    if (dur) {
      els.progress.max = dur;
      els.progress.value = audio.currentTime || 0;
    }
  };
  var updateMeta = function () {
    if (phase !== 'ready') { els.meta.textContent = ''; return; }
    if (source === 'record' && saved) {
      els.meta.textContent = (saved.imported ? 'Загруженный файл' : 'Запись') + ' от ' + fmtDate(saved.createdAt) +
        (saved.duration ? ', ' + fmt(saved.duration) : '') +
        (saved.blob && saved.blob.size ? ', ' + fmtSize(saved.blob.size) : '') +
        ' - хранится только в этом браузере';
    } else {
      els.meta.textContent = 'Играет файл по ссылке из облака.';
    }
  };
  var render = function () {
    els.rec.hidden = !(phase === 'idle' && recSupported && idbSupported);
    els.pause.hidden = phase !== 'recording';
    els.stop.hidden = phase !== 'recording';
    els.review.hidden = phase !== 'review';
    els.saved.hidden = phase !== 'ready';
    if (recorder && recorder.state === 'paused') {
      els.pause.textContent = '▶ Продолжить';
      els.status.textContent = '⏸ Пауза, записано ' + fmt(recElapsed / 1000);
    } else {
      els.pause.textContent = '⏸ Пауза';
    }
    var isRec = source === 'record';
    els.export.hidden = !isRec;
    els.share.hidden = !isRec || !shareOk;
    els.rerecord.hidden = !isRec;
    els.del.textContent = confirmDel ? (isRec ? '🗑 Точно удалить?' : '✖ Точно забыть?')
      : (isRec ? '🗑 Удалить' : '✖ Забыть ссылку');
    if (phase !== 'ready') { els.play.textContent = '▶ Слушать'; els.stopPlay.hidden = true; }
    updateProgressUI();
    updateMeta();
  };

  /* ── Готовое состояние: запись или ссылка ── */
  var readySource = function (src) {
    source = src;
    phase = 'ready';
    confirmDel = false;
    var key = src === 'record' ? 'record' : link;
    if (audioKey !== key) {
      audioKey = key;
      audio.pause();
      if (src === 'record') {
        if (savedUrl) { URL.revokeObjectURL(savedUrl); savedUrl = null; }
        savedUrl = URL.createObjectURL(saved.blob);
        audio.src = savedUrl;
      } else {
        if (savedUrl) { URL.revokeObjectURL(savedUrl); savedUrl = null; }
        audio.src = link;
      }
      audio.load();
    }
    detectShare();
    render();
  };

  /* ── Запись ── */
  var tick = function () {
    if (recorder && recorder.state === 'paused') {
      els.status.textContent = '⏸ Пауза, записано ' + fmt(recElapsed / 1000);
    } else {
      els.status.textContent = '⏺ Идёт запись: ' + fmt((recElapsed + (Date.now() - recStart)) / 1000) + ' - читайте вслух, не торопитесь';
    }
  };
  var startRec = function () {
    if (!recSupported || !idbSupported) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mime = null;
      if (window.MediaRecorder.isTypeSupported) {
        for (var i = 0; i < MIMES.length; i++) {
          if (window.MediaRecorder.isTypeSupported(MIMES[i])) { mime = MIMES[i]; break; }
        }
      }
      try {
        recorder = mime ? new window.MediaRecorder(stream, { mimeType: mime }) : new window.MediaRecorder(stream);
      } catch (e) {
        recorder = new window.MediaRecorder(stream);
      }
      chunks = [];
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstop = function () { onRecStop(stream); };
      recElapsed = 0;
      recStart = Date.now();
      try { recorder.start(1000); } catch (e) { recorder.start(); }
      phase = 'recording';
      timer = window.setInterval(tick, 250);
      render();
      goal('skazki_voice_rec');
    }).catch(function (err) {
      var denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError' || err.name === 'PermissionDeniedError');
      setStatus(denied
        ? 'Микрофон не разрешён. Разрешите доступ к микрофону (замочек в адресной строке) и попробуйте снова.'
        : 'Не удалось начать запись: ' + ((err && err.name) || 'ошибка браузера'));
    });
  };
  var onRecStop = function (stream) {
    window.clearInterval(timer);
    timer = null;
    stream.getTracks().forEach(function (t) { t.stop(); });
    var type = (recorder && recorder.mimeType) || 'audio/webm';
    var blob = new Blob(chunks, { type: type });
    chunks = [];
    if (!blob.size) {
      recorder = null;
      phase = 'idle';
      setStatus('Запись пустая - попробуйте ещё раз');
      render();
      return;
    }
    draft = { blob: blob, mime: type, duration: recElapsed / 1000, createdAt: Date.now() };
    recorder = null;
    if (previewUrl) { URL.revokeObjectURL(previewUrl); }
    previewUrl = URL.createObjectURL(blob);
    els.preview.src = previewUrl;
    phase = 'review';
    setStatus('');
    render();
  };
  var togglePause = function () {
    if (!recorder) return;
    if (recorder.state === 'recording') {
      recElapsed += Date.now() - recStart;
      try { recorder.pause(); } catch (e) { /* не поддерживается - ок */ }
    } else if (recorder.state === 'paused') {
      recStart = Date.now();
      try { recorder.resume(); } catch (e) { /* ок */ }
    }
    render();
  };
  var stopRec = function () {
    if (!recorder) return;
    if (recorder.state === 'recording') recElapsed += Date.now() - recStart;
    try { recorder.stop(); } catch (e) { /* уже остановлен */ }
  };
  var discardDraft = function () {
    draft = null;
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
    els.preview.removeAttribute('src');
    els.preview.load();
    /* старая запись осталась в IndexedDB - возвращаемся к ней */
    if (saved) readySource('record'); else { phase = 'idle'; render(); }
  };
  var saveDraft = function () {
    if (!draft) return;
    var recd = { slug: SLUG, mime: draft.mime, blob: draft.blob, duration: draft.duration, createdAt: draft.createdAt };
    idbPut(recd).then(function () {
      saved = recd;
      draft = null;
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
      els.preview.removeAttribute('src');
      els.preview.load();
      if (navigator.storage && navigator.storage.persist) {
        try { navigator.storage.persist(); } catch (e) { /* ок */ }
      }
      readySource('record');
      setStatus('');
    }).catch(function () {
      setStatus('Не удалось сохранить. В приватном окне браузера записи не сохраняются - откройте сайт в обычном окне.');
    });
  };

  /* ── Проигрывание (родной голос или ссылка) ── */
  var playNow = function () {
    goal('skazki_voice_play');
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      setStatus('Браузер не дал включить звук - нажмите кнопку ещё раз');
    });
  };
  var togglePlay = function () {
    if (phase !== 'ready') return;
    if (audio.paused) playNow(); else audio.pause();
  };
  audio.addEventListener('play', function () { els.play.textContent = '⏸ Пауза'; els.stopPlay.hidden = false; });
  audio.addEventListener('pause', function () { els.play.textContent = '▶ Слушать'; els.stopPlay.hidden = true; });
  audio.addEventListener('ended', function () { els.play.textContent = '▶ Слушать'; els.stopPlay.hidden = true; try { audio.currentTime = 0; } catch (e) { /* ок */ } });
  audio.addEventListener('timeupdate', updateProgressUI);
  audio.addEventListener('durationchange', updateProgressUI);
  /* Chrome-баг: у записанных MediaRecorder webm длительность = Infinity.
     Подмена currentTime заставляет браузер досчитать реальную длительность. */
  audio.addEventListener('loadedmetadata', function () {
    if (audio.duration === Infinity) {
      try { audio.currentTime = 1e7; } catch (e) { /* ок */ }
      window.setTimeout(function () {
        try { audio.currentTime = 0; } catch (e) { /* ок */ }
        updateProgressUI();
      }, 80);
    }
  });
  els.play.addEventListener('click', togglePlay);
  els.stopPlay.addEventListener('click', function () {
    audio.pause();
    try { audio.currentTime = 0; } catch (e) { /* ок */ }
  });
  els.progress.addEventListener('input', function () {
    var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (source === 'record' && saved ? saved.duration : 0);
    if (dur) audio.currentTime = Math.min(Number(els.progress.value), dur);
  });

  /* ── Экспорт / отправка файлом ── */
  var exportRec = function () {
    if (!saved) return;
    var a = document.createElement('a');
    a.download = fileName(saved);
    a.href = URL.createObjectURL(saved.blob);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  };
  var detectShare = function () {
    shareOk = false;
    if (!saved || !navigator.canShare || !navigator.share || typeof File !== 'function') return;
    try {
      var f = new File([saved.blob], fileName(saved), { type: (saved.mime || 'audio/webm').split(';')[0] });
      shareOk = !!navigator.canShare({ files: [f] });
    } catch (e) { shareOk = false; }
  };
  var shareRec = function () {
    if (!saved) return;
    try {
      var f = new File([saved.blob], fileName(saved), { type: (saved.mime || 'audio/webm').split(';')[0] });
      navigator.share({ files: [f], title: '«' + TITLE + '» - сказка в моём голосе' }).catch(function () { /* отмена - ок */ });
    } catch (e) { /* ок */ }
  };
  els.export.addEventListener('click', exportRec);
  els.share.addEventListener('click', shareRec);

  /* ── Удаление (двухтапное подтверждение, без confirm()) ── */
  els.del.addEventListener('click', function () {
    if (!confirmDel) {
      confirmDel = true;
      render();
      confirmTimer = window.setTimeout(function () { confirmDel = false; render(); }, 3000);
      return;
    }
    confirmDel = false;
    window.clearTimeout(confirmTimer);
    if (source === 'record') idbDel().catch(function () { /* ок */ });
    else { try { window.localStorage.removeItem(LINK_KEY); } catch (e) { /* ок */ } }
    var wasRecord = source === 'record';
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audioKey = null;
    if (wasRecord) {
      saved = null;
      phase = 'idle';
      setStatus('Запись удалена');
      render();
    } else if (saved) {
      /* забыли ссылку, но локальная запись осталась - возвращаемся к ней */
      readySource('record');
      setStatus('Ссылка забыта');
    } else {
      link = null;
      phase = 'idle';
      setStatus('Ссылка забыта');
      render();
    }
  });

  /* ── Загрузка файла записи с другого устройства ── */
  els.import.addEventListener('change', function () {
    var f = els.import.files && els.import.files[0];
    els.import.value = '';
    if (!f) return;
    var okAudio = (f.type && f.type.indexOf('audio/') === 0) || /\.(webm|m4a|mp4|ogg|oga|mp3|aac|wav|opus)$/i.test(f.name || '');
    if (!okAudio) { setStatus('Файл не похож на аудиозапись'); return; }
    var recd = { slug: SLUG, mime: f.type || 'audio/webm', blob: f, duration: null, createdAt: Date.now(), imported: true };
    idbPut(recd).then(function () {
      saved = recd;
      readySource('record');
      setStatus('Файл загружен и сохранён');
    }).catch(function () {
      setStatus('Не удалось сохранить файл. В приватном окне браузера записи не сохраняются.');
    });
  });

  /* ── Проигрывание по прямой ссылке ── */
  try { link = window.localStorage.getItem(LINK_KEY); } catch (e) { /* ок */ }
  els.linkBtn.addEventListener('click', function () {
    var v = (els.linkInput.value || '').trim();
    if (!/^https?:\/\//i.test(v)) { setStatus('Ссылка должна начинаться с https://'); return; }
    link = v;
    try { window.localStorage.setItem(LINK_KEY, v); } catch (e) { /* ок */ }
    readySource('link');
    playNow();
  });

  /* ── Init: восстановить сохранённое и показать подсказки о поддержке ── */
  var init = function () {
    if (!recSupported || !idbSupported) {
      els.nsupport.hidden = false;
      els.nsupport.textContent = !idbSupported
        ? 'Этот браузер не умеет хранить записи локально (приватный режим?). Откройте сайт в обычном окне.'
        : 'Запись голоса недоступна в этом браузере - попробуйте Chrome, Edge или Safari. Готовую запись можно загрузить файлом или открыть по ссылке ниже.';
    }
    if (saved) { readySource(source); return; }
    render();
    if (!idbSupported) return;
    idbGet().then(function (recd) {
      if (recd && recd.blob) { saved = recd; readySource('record'); }
      else if (link) readySource('link');
      else render();
    }).catch(function () {
      if (link) readySource('link'); else render();
    });
  };

  /* Кнопки вешаются через on() и снимаются при повторном init - позволяет
     пере-инициализировать блок в headless-проверках после подмены API. */
  var bound = [];
  var on = function (el, ev, fn) { el.addEventListener(ev, fn); bound.push([el, ev, fn]); };
  var wire = function () {
    bound.forEach(function (b) { b[0].removeEventListener(b[1], b[2]); });
    bound = [];
    on(els.rec, 'click', startRec);
    on(els.pause, 'click', togglePause);
    on(els.stop, 'click', stopRec);
    on(els.save, 'click', saveDraft);
    on(els.discard, 'click', discardDraft);
    on(els.rerecord, 'click', function () { phase = 'idle'; render(); });
    on(els.play, 'click', togglePlay);
  };
  wire();
  init();

  /* Минимальный наружный API: пере-инициализация для проверок и отладки. */
  window.VoiceTale = {
    init: function () { wire(); init(); },
    state: function () { return { phase: phase, source: source, hasSaved: !!saved, link: link }; },
  };
})();
