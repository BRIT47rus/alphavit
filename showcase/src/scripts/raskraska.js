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
    c.font = 'bold 110px Arial, sans-serif';
    c.fillText('Буква ' + letter + ' — ' + word, W / 2, 190);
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

  downloadBtn.addEventListener('click', function () {
    loadImage(logoSrc).catch(function () { return null; }).then(function (logo) {
      sheetCanvas(logo).toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'raskraska-bukva-' + slug + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      }, 'image/png');
    });
  });

  printBtn.addEventListener('click', function () {
    printImg.src = painted(SIZE).toDataURL('image/png');
    var go = function () { window.print(); };
    if (printImg.decode) {
      printImg.decode().then(go, go);
    } else {
      go();
    }
  });

  /* Переход к следующей букве - после показа оверлея РСЯ (блок R-A-20510314-4) и его закрытия.
     Если рекламы нет или она не загрузилась - переходим по таймауту, ребёнок не застревает. */
  var nextLink = document.querySelector('[data-next]');
  if (nextLink) {
    var NO_AD_MS = 6000;
    var MAX_AD_MS = 45000;
    nextLink.addEventListener('click', function (e) {
      var href = nextLink.getAttribute('href');
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      var done = false;
      var timers = [];
      var go = function () {
        if (done) return;
        done = true;
        timers.forEach(clearTimeout);
        window.location.href = href;
      };
      if (!window.Ya || !window.Ya.Context || !window.Ya.Context.AdvManager) {
        go();
        return;
      }
      timers.push(setTimeout(go, NO_AD_MS));
      window.Ya.Context.AdvManager.render({
        blockId: 'R-A-20510314-4',
        type: 'overlay',
        platform: 'touch',
        onRender: function () {
          timers.forEach(clearTimeout);
          timers.push(setTimeout(go, MAX_AD_MS));
        },
        onClose: go,
        onError: go,
      });
    });
  }
})();
