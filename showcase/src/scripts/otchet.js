/* Отчёт для родителей (2026-12-09): сводка только из пользовательских отметок браузера.
   Источники:
   - bukwosha_treker (формат 2026-12-09: { "А": "2026-12-05", ... } - буква = дата отметки;
     старый формат-массив [ "А", ... ] читается без дат: буквы в «всего», но не в неделе);
   - bukwosha_daily ({ days: { "2026-12-09": "letter", ... } } из scripts/daily.js).
   Ссылки на печать: пропись есть у всех 33 букв, раскраска - у 30 (нет у Ъ, Ы, Ь).
   Без JS страница показывает подсказку включить JavaScript. */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}
  var root = document.querySelector('[data-report]');
  if (!root) return;

  var TREKER_KEY = 'bukwosha_treker'+familySuffix;
  var DAILY_KEY = 'bukwosha_daily'+familySuffix;

  var LETTERS = [
    ['А', 'a'], ['Б', 'b'], ['В', 'v'], ['Г', 'g'], ['Д', 'd'], ['Е', 'e'], ['Ё', 'yo'],
    ['Ж', 'zh'], ['З', 'z'], ['И', 'i'], ['Й', 'j'], ['К', 'k'], ['Л', 'l'], ['М', 'm'],
    ['Н', 'n'], ['О', 'o'], ['П', 'p'], ['Р', 'r'], ['С', 's'], ['Т', 't'], ['У', 'u'],
    ['Ф', 'f'], ['Х', 'kh'], ['Ц', 'ts'], ['Ч', 'ch'], ['Ш', 'sh'], ['Щ', 'shch'],
    ['Ъ', 'tvyordyj-znak'], ['Ы', 'y'], ['Ь', 'myagkij-znak'], ['Э', 'eh'], ['Ю', 'yu'], ['Я', 'ya']
  ];
  var RASKRAKI = 'a,b,ch,d,e,eh,f,g,i,j,k,kh,l,m,n,o,p,r,s,sh,shch,t,ts,u,v,ya,yo,yu,z,zh'.split(',');
  var WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  var load = function (key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch (e) { return null; }
  };

  var dateStr = function (d) {
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  };
  var addDays = function (d, n) {
    var copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    copy.setDate(copy.getDate() + n);
    return copy;
  };
  var parseDate = function (str) {
    var p = String(str).split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d.getTime()) ? null : d;
  };
  var humanDate = function (d) {
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  };

  /* Нормализация отметок трекера: { буква: дата | null }. Старый массив - даты нет. */
  var marks = (function () {
    var raw = load(TREKER_KEY);
    var out = {};
    if (Array.isArray(raw)) {
      raw.forEach(function (letter) { out[letter] = null; });
    } else if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach(function (letter) {
        out[letter] = typeof raw[letter] === 'string' ? raw[letter] : null;
      });
    }
    return out;
  })();

  var knownLetters = LETTERS.map(function (pair) { return pair[0]; })
    .filter(function (letter) { return marks[letter] !== undefined; });
  var today = new Date();
  var weekAgo = addDays(today, -6);
  var weekStart = dateStr(weekAgo);

  var weekLetters = knownLetters
    .filter(function (letter) {
      var d = marks[letter] && parseDate(marks[letter]);
      return d && dateStr(d) >= weekStart && d <= today;
    })
    .sort(function (a, b) {
      return String(marks[a]).localeCompare(String(marks[b]));
    });

  var dailyDays = (load(DAILY_KEY) || {}).days || {};
  var weekTasks = 0;
  Object.keys(dailyDays).forEach(function (key) {
    if (key >= weekStart && parseDate(key) <= today) weekTasks += 1;
  });

  /* Серия заданий: подряд от сегодняшнего дня (или вчерашнего, если сегодня ещё не отмечено). */
  var streak = 0;
  var cursor = dailyDays[dateStr(today)] ? today : addDays(today, -1);
  while (dailyDays[dateStr(cursor)]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  var rangeEl = root.querySelector('[data-report-week-range]');
  var listEl = root.querySelector('[data-report-week-list]');
  var emptyEl = root.querySelector('[data-report-week-empty]');
  var totalEl = root.querySelector('[data-report-total]');
  var chipsEl = root.querySelector('[data-report-chips]');
  var dailyEl = root.querySelector('[data-report-daily]');

  if (rangeEl) {
    rangeEl.textContent = humanDate(weekAgo) + ' - ' + humanDate(today);
  }

  if (listEl) {
    listEl.innerHTML = '';
    weekLetters.forEach(function (letter) {
      var slug = '';
      for (var i = 0; i < LETTERS.length; i++) {
        if (LETTERS[i][0] === letter) { slug = LETTERS[i][1]; break; }
      }
      var li = document.createElement('li');
      li.className = 'otchet__letter-row';

      var title = document.createElement('b');
      title.textContent = letter;
      var d = parseDate(marks[letter]);
      var datePart = document.createElement('span');
      datePart.className = 'otchet__letter-date';
      datePart.textContent = d ? WEEKDAYS[d.getDay()] + ', ' + humanDate(d) : '';
      title.appendChild(datePart);
      li.appendChild(title);

      var links = document.createElement('div');
      links.className = 'btn-row';
      var prop = document.createElement('a');
      prop.className = 'btn btn--outline';
      prop.href = '/pechat/propisi/bukva-' + slug + '/';
      prop.textContent = 'Распечатать пропись';
      prop.setAttribute('aria-label', 'Распечатать пропись для буквы «' + letter + '»');
      links.appendChild(prop);
      if (RASKRAKI.indexOf(slug) !== -1) {
        var rask = document.createElement('a');
        rask.className = 'btn btn--outline';
        rask.href = '/raskraski/bukva-' + slug + '/';
        rask.textContent = 'Раскраска';
        rask.setAttribute('aria-label', 'Раскраска для буквы «' + letter + '»');
        links.appendChild(rask);
      }
      var play = document.createElement('a');
      play.className = 'btn btn--outline';
      play.href = '/bukva/' + slug + '/';
      play.textContent = 'Повторить «' + letter + '»';
      links.appendChild(play);

      li.appendChild(links);
      listEl.appendChild(li);
    });
    listEl.hidden = weekLetters.length === 0;
  }

  if (emptyEl) emptyEl.hidden = weekLetters.length > 0;

  if (totalEl) {
    totalEl.textContent = knownLetters.length === 0
      ? 'Пока не отмечено ни одной буквы'
      : 'Отмечено ' + knownLetters.length + ' из 33 букв';
  }

  if (chipsEl) {
    chipsEl.innerHTML = '';
    LETTERS.forEach(function (pair) {
      if (marks[pair[0]] === undefined) return;
      var li = document.createElement('li');
      var practice = document.createElement('a');
      practice.className = 'btn btn--outline';
      practice.href = '/bukva/' + pair[1] + '/';
      practice.textContent = pair[0];
      practice.setAttribute('aria-label','Повторить букву «' + pair[0] + '»');
      li.appendChild(practice);
      chipsEl.appendChild(li);
    });
    chipsEl.hidden = knownLetters.length === 0;
  }

  if (dailyEl) {
    dailyEl.textContent = weekTasks === 0 && streak === 0
      ? 'Ежедневные задания пока не отмечались - начните на странице «Задание на сегодня».'
      : 'Заданий за неделю: ' + weekTasks + '. Текущая серия: ' + streak + '.';
  }

  /* Диплом «Знаю N букв» (2026-12-10): картинка рисуется в canvas, имя и число
     никуда не уходят. Поделиться - Web Share API с файлом (телефон), иначе -
     только скачать PNG. */
  var diploma = document.querySelector('[data-diploma]');
  if (diploma) {
    var count = knownLetters.length;
    var noteEl = diploma.querySelector('[data-diploma-note]');
    var bodyEl = diploma.querySelector('[data-diploma-body]');
    var canvas = diploma.querySelector('[data-diploma-canvas]');
    var nameEl = diploma.querySelector('[data-diploma-name]');
    var downloadBtn = diploma.querySelector('[data-diploma-download]');
    var shareBtn = diploma.querySelector('[data-diploma-share]');

    var bukvWord = function (n) {
      var m10 = n % 10;
      var m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return 'букву';
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'буквы';
      return 'букв';
    };
    var cssVar = function (name) {
      return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    };
    var roundRect = function (ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    var drawDiploma = function () {
      var W = 1200;
      var H = 800;
      var ctx = canvas.getContext('2d');
      canvas.width = W;
      canvas.height = H;
      var paper = cssVar('--bg-card');
      var ink = cssVar('--text-primary');
      var muted = cssVar('--text-secondary');
      var grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, cssVar('--letter-б') || paper);
      grad.addColorStop(0.5, cssVar('--letter-а') || paper);
      grad.addColorStop(1, cssVar('--letter-у') || paper);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = paper;
      roundRect(ctx, 60, 60, W - 120, H - 120, 36);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var name = nameEl && nameEl.value.trim();
       ctx.fillStyle = muted;
       ctx.font = '800 56px Nunito, sans-serif';
       ctx.fillText('ПАМЯТНЫЙ ДИПЛОМ', W / 2, 150);
      ctx.fillStyle = ink;
      ctx.font = '700 44px Nunito, sans-serif';
       ctx.fillText(name || 'Маленький читатель', W / 2, 240);
       ctx.font = '900 84px Nunito, sans-serif';
       ctx.fillText('Отмечено ' + count + ' ' + bukvWord(count), W / 2, 380);
      ctx.fillStyle = muted;
      ctx.font = '700 40px Nunito, sans-serif';
      ctx.fillText(count === 33 ? 'Весь алфавит!' : 'из 33 букв русского алфавита', W / 2, 470);
      ctx.fillStyle = ink;
      ctx.font = '700 36px Nunito, sans-serif';
      ctx.fillText(humanDate(today) + ' ' + today.getFullYear(), W / 2, 600);
      ctx.fillStyle = muted;
      ctx.font = '700 32px Nunito, sans-serif';
      ctx.fillText('Буквоша · bukwosha.ru', W / 2, 670);
    };

    var toBlob = function (cb) {
      canvas.toBlob(cb, 'image/png');
    };

    if (count === 0) {
      if (noteEl) {
        noteEl.textContent = 'Диплом появится, когда отметите первую букву в трекере.';
        noteEl.hidden = false;
      }
    } else {
      if (bodyEl) bodyEl.hidden = false;
      drawDiploma();
      if (nameEl) nameEl.addEventListener('input', drawDiploma);
      if (downloadBtn) {
        downloadBtn.addEventListener('click', function () {
          toBlob(function (blob) {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'bukwosha-diplom.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
          });
        });
      }
      var canShareFiles = false;
      try {
        canShareFiles = Boolean(navigator.canShare && navigator.canShare({ files: [new File([''], 'd.png', { type: 'image/png' })] }));
      } catch (e) { canShareFiles = false; }
      if (shareBtn && canShareFiles) {
        shareBtn.hidden = false;
        shareBtn.addEventListener('click', function () {
          toBlob(function (blob) {
            var file = new File([blob], 'bukwosha-diplom.png', { type: 'image/png' });
            navigator.share({
              files: [file],
              title: 'Диплом «Буквоша»',
               text: 'Отмечено ' + count + ' ' + bukvWord(count) + ' в трекере «Буквоши».'
            }).catch(function () {});
          });
        });
      }
    }
  }
})();
