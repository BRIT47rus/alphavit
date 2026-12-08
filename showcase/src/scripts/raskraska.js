/* Онлайн-раскраска на страницах раздела «Раскраски»: холст с цветными штрихами и контуром поверх
   (mix-blend-mode: multiply - чёрные линии всегда сверху). Палитра, ластик, очистка, скачивание
   PNG-листа А4 и печать (через @media print). Без зависимостей; без JS страница остаётся с контуром. */
(function () {
  'use strict';
  var root = document.querySelector('[data-raskraska]');
  if (!root) return;

  var SIZE = 1024;
  var WIDTH = 26;
  var canvas = root.querySelector('[data-ink]');
  var lines = root.querySelector('[data-lines]');
  var printImg = document.querySelector('[data-print-img]');
  var ctx = canvas.getContext('2d');
  var swatches = root.querySelectorAll('[data-color]');
  var eraserBtn = root.querySelector('[data-eraser]');
  var clearBtn = root.querySelector('[data-clear]');
  var downloadBtn = root.querySelector('[data-download]');
  var printBtn = root.querySelector('[data-print]');
  var letter = root.getAttribute('data-letter');
  var word = root.getAttribute('data-word');
  var slug = root.getAttribute('data-slug');
  /* Новогодние раскраски (2026-12-08): свой заголовок листа и имя файла.
     Буквенные страницы атрибуты не передают - работают по буквам, как раньше. */
  var titleAttr = root.getAttribute('data-title');
  var fileAttr = root.getAttribute('data-file');

  /* Полноэкранный ролик РСЯ перед печатью и скачиванием (2026-12-09): тот же
     механизм, что у листов /pechat/ (pechat.js). Действие выполняется после
     закрытия ролика (onClose) или сразу, если ролик не показался (onError,
     нет показа за 4 с, нет загрузчика РСЯ). Ставится ТОЛЬКО на кнопки
     «Распечатать А4» и «Скачать картинку» - остальные кнопки работают как были. */
  var YM_ID = 114364041;
  var AD_TOUCH = 'R-A-20510314-9';
  var AD_DESKTOP = 'R-A-20510314-10';
  var AD_WAIT_MS = 4000;
  var withAd = function (action) {
    var done = false;
    var rendered = false;
    var timer = null;
    var touch = window.matchMedia('(pointer: coarse)').matches;
    function go() {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      action();
    }
    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(function () {
      Ya.Context.AdvManager.render({
        blockId: touch ? AD_TOUCH : AD_DESKTOP,
        type: 'fullscreen',
        platform: touch ? 'touch' : 'desktop',
        onRender: function () { rendered = true; if (timer) clearTimeout(timer); },
        onClose: go,
        onError: go
      });
    });
    timer = setTimeout(function () { if (!rendered) go(); }, AD_WAIT_MS);
  };
  var logoSrc = '/img/logo-360.webp';

  var color = swatches[0].getAttribute('data-color');
  var eraser = false;
  var drawing = false;
  var last = null;

  var setColor = function (btn) {
    color = btn.getAttribute('data-color');
    eraser = false;
    Array.prototype.forEach.call(swatches, function (s) {
      s.setAttribute('aria-pressed', s === btn ? 'true' : 'false');
    });
    eraserBtn.setAttribute('aria-pressed', 'false');
  };

  Array.prototype.forEach.call(swatches, function (btn) {
    btn.addEventListener('click', function () { setColor(btn); });
  });

  eraserBtn.addEventListener('click', function () {
    eraser = !eraser;
    eraserBtn.setAttribute('aria-pressed', eraser ? 'true' : 'false');
  });

  clearBtn.addEventListener('click', function () {
    if (window.confirm('Очистить раскраску? Все цвета пропадут.')) {
      ctx.clearRect(0, 0, SIZE, SIZE);
    }
  });

  var pos = function (e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (SIZE / r.width), y: (e.clientY - r.top) * (SIZE / r.height) };
  };

  var stroke = function (from, to) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = WIDTH;
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    drawing = true;
    last = pos(e);
    canvas.setPointerCapture(e.pointerId);
    stroke(last, { x: last.x + 0.01, y: last.y + 0.01 });
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = pos(e);
    stroke(last, p);
    last = p;
  });

  var endStroke = function () {
    drawing = false;
    last = null;
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  var loadImage = function (src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  };

  /* Закрашенная картинка квадратом size: белая бумага, цвет, поверх - контур (multiply). */
  var painted = function (size) {
    var out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    var c = out.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, size, size);
    c.drawImage(canvas, 0, 0, size, size);
    c.globalCompositeOperation = 'multiply';
    c.drawImage(lines, 0, 0, size, size);
    return out;
  };

  var sheetCanvas = function (logo) {
    var W = 1240;
    var H = 1754;
    var sheet = document.createElement('canvas');
    sheet.width = W;
    sheet.height = H;
    var c = sheet.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#1C1C1E';
    c.textAlign = 'center';
    /* Заголовок листа: длинные названия («Варежка — новогодняя раскраска»)
       не влезали в ширину 1240 px кеглем 110 - обрезались по краям (глюк
       сохранённой картинки, 2026-12-09). Кегль подбирается под ширину,
       но не мельче 64 px. */
    var title = titleAttr || ('Буква ' + letter + ' — ' + word);
    c.font = 'bold 110px Arial, sans-serif';
    var maxW = W - 80;
    var tw = c.measureText(title).width;
    if (tw > maxW) {
      var size = Math.max(64, Math.floor(110 * maxW / tw));
      c.font = 'bold ' + size + 'px Arial, sans-serif';
    }
    c.fillText(title, W / 2, 190);
    var side = 1000;
    c.drawImage(painted(SIZE), (W - side) / 2, 270, side, side);
    c.fillStyle = '#555555';
    c.font = '44px Arial, sans-serif';
    c.fillText('Раскраска для детей 2–7 лет', W / 2, 1380);
    if (logo) c.drawImage(logo, W / 2 - 50, 1460, 100, 100);
    c.font = '40px Arial, sans-serif';
    c.fillText('Буквоша - bukwosha.ru', W / 2, 1640);
    return sheet;
  };

  /* Кнопки «Скачать» и «Распечатать» идут через полноэкранный ролик РСЯ:
     действие выполняется после закрытия ролика (см. withAd). Остальные
     кнопки (палитра, ластик, «Открыть в приложении») работают как были. */
  downloadBtn.addEventListener('click', function () {
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'raskraski_download');
    withAd(function () {
      loadImage(logoSrc).catch(function () { return null; }).then(function (logo) {
        sheetCanvas(logo).toBlob(function (blob) {
          if (!blob) return;
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = (fileAttr || 'raskraska-bukva-' + slug) + '.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        }, 'image/png');
      });
    });
  });

  printBtn.addEventListener('click', function () {
    if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'raskraski_print');
    withAd(function () {
      printImg.src = painted(SIZE).toDataURL('image/png');
      var go = function () { window.print(); };
      if (printImg.decode) {
        printImg.decode().then(go, go);
      } else {
        go();
      }
    });
  });

})();
