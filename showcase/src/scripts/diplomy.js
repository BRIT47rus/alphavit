/* «Именные дипломы» (/pechat/diplomy/, 2026-12-10).
   Диплом рисуется в canvas (A4, 150 dpi) цветами темы сайта. Имя и дата не уходят с
   устройства: картинка появляется на этой же странице и скачивается или печатается. */
(function () {
  var A = window.BUKVOSHA_AZBUKA;
  var form = document.querySelector('[data-diploma-form]');
  var out = document.querySelector('[data-dip-out]');
  if (!form || !out) return;

  var nameEl = form.querySelector('[data-dip-name]');
  var errorEl = form.querySelector('[data-dip-error]');
  var kindEl = form.querySelector('[data-dip-kind]');
  var countWrap = form.querySelector('[data-dip-count]');
  var countEl = form.querySelector('[data-dip-count-input]');
  var dateEl = form.querySelector('[data-dip-date]');
  var img = out.querySelector('[data-dip-img]');
  var downloadLink = out.querySelector('[data-dip-download]');

  var W = 1240;
  var H = 1754;

  var KINDS = {
    slovo: { title: 'Первое слово', text: 'Первое слово прочитано самостоятельно' },
    slog: { title: 'Первый слог', text: 'Первый слог прочитан самостоятельно' },
    skazka: { title: 'Первая сказка', text: 'Первая сказка прочитана самостоятельно' },
    week: { title: 'Неделя занятий', text: '7 дней занятий подряд без пропусков' },
    letters: { title: 'Знаю буквы', text: '' }
  };

  var bukvWord = function (n) {
    var m10 = n % 10;
    var m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'букву';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'буквы';
    return 'букв';
  };

  var cssVar = function (name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  };

  var wrap = function (ctx, text, maxWidth) {
    var words = String(text).split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  };

  var fitFont = function (ctx, text, maxWidth, startPx, weight) {
    var px = startPx;
    while (px > 60) {
      ctx.font = weight + ' ' + px + 'px Nunito, sans-serif';
      if (ctx.measureText(text).width <= maxWidth) break;
      px -= 6;
    }
    return px;
  };

  var drawDiploma = function (data) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var paper = cssVar('--bg-card', '#ffffff');
    var blue = cssVar('--accent-blue', '#3b82c4');
    var purple = cssVar('--accent-purple', '#8b5cb8');
    var ink = cssVar('--text-primary', '#3d2b1f');
    var soft = cssVar('--bg-section-alt', '#fff1e0');

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = soft;
    ctx.fillRect(40, 40, W - 80, H - 80);

    ctx.lineWidth = 26;
    ctx.strokeStyle = blue;
    ctx.strokeRect(90, 90, W - 180, H - 180);
    ctx.lineWidth = 6;
    ctx.strokeStyle = purple;
    ctx.strokeRect(128, 128, W - 256, H - 256);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = blue;
    ctx.font = '700 60px Nunito, sans-serif';
    ctx.fillText('Буквоша', W / 2, 260);

    ctx.fillStyle = purple;
    ctx.font = '900 150px Nunito, sans-serif';
    ctx.fillText('ДИПЛОМ', W / 2, 460);

    ctx.fillStyle = ink;
    ctx.font = '600 56px Nunito, sans-serif';
    ctx.fillText('Награждается', W / 2, 590);

    var nameFont = fitFont(ctx, data.name, W - 300, 170, '900');
    ctx.fillStyle = ink;
    ctx.font = '900 ' + nameFont + 'px Nunito, sans-serif';
    ctx.fillText(data.name, W / 2, 780);

    ctx.fillStyle = blue;
    ctx.font = '800 76px Nunito, sans-serif';
    ctx.fillText(data.title, W / 2, 960);

    ctx.fillStyle = ink;
    ctx.font = '600 50px Nunito, sans-serif';
    wrap(ctx, data.text, W - 340).forEach(function (line, i) {
      ctx.fillText(line, W / 2, 1060 + i * 70);
    });

    ctx.font = '120px sans-serif';
    ctx.fillText(data.emoji, W / 2, 1340);

    ctx.fillStyle = ink;
    ctx.font = '600 46px Nunito, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Дата: ' + data.dateText, 200, 1560);
    ctx.textAlign = 'right';
    ctx.fillText('bukwosha.ru', W - 200, 1560);

    return canvas;
  };

  var formatDate = function (value) {
    if (!value) return '';
    var parts = value.split('-');
    return parts.length === 3 ? parts[2] + '.' + parts[1] + '.' + parts[0] : value;
  };

  kindEl.addEventListener('change', function () {
    countWrap.hidden = kindEl.value !== 'letters';
  });

  if (!dateEl.value) {
    var now = new Date();
    dateEl.value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = String(nameEl.value || '').trim().slice(0, 20);
    if (!name) {
      errorEl.textContent = 'Напишите имя ребёнка - оно будет на дипломе.';
      nameEl.focus();
      return;
    }
    errorEl.textContent = '';

    var kind = kindEl.value;
    var item = KINDS[kind] || KINDS.slovo;
    var text = item.text;
    if (kind === 'letters') {
      var n = Math.max(1, Math.min(33, parseInt(countEl.value, 10) || 1));
      text = 'Знает ' + n + ' ' + bukvWord(n) + ' русского алфавита';
    }
    var emoji = kind === 'letters' ? '🔤' : kind === 'week' ? '📅' : kind === 'skazka' ? '📖' : '⭐';

    var dateText = formatDate(dateEl.value);
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () {
      var canvas = drawDiploma({ name: name, title: item.title, text: text, emoji: emoji, dateText: dateText });
      var url = canvas.toDataURL('image/png');
      img.src = url;
      downloadLink.href = url;
      downloadLink.setAttribute('download', 'diplom-' + name.toLowerCase().replace(/\s+/g, '-') + '.png');
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  A.printOut(out);
})();
