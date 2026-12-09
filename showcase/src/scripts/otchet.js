/* Отчёт для родителей (2026-12-09): сводка из данных браузера.
   Источники:
   - bukwosha_treker (формат 2026-12-09: { "А": "2026-12-05", ... } - буква = дата отметки;
     старый формат-массив [ "А", ... ] читается без дат: буквы в «всего», но не в неделе);
   - bukwosha_daily ({ days: { "2026-12-09": "letter", ... } } из scripts/daily.js).
   Ссылки на печать: пропись есть у всех 33 букв, раскраска - у 30 (нет у Ъ, Ы, Ь).
   Без JS страница показывает подсказку включить JavaScript. */
(function () {
  'use strict';
  var root = document.querySelector('[data-report]');
  if (!root) return;

  var TREKER_KEY = 'bukwosha_treker';
  var DAILY_KEY = 'bukwosha_daily';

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

  var knownLetters = Object.keys(marks);
  var today = new Date();
  var weekAgo = addDays(today, -7);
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
      prop.textContent = 'Пропись - распечатать';
      links.appendChild(prop);
      if (RASKRAKI.indexOf(slug) !== -1) {
        var rask = document.createElement('a');
        rask.className = 'btn btn--outline';
        rask.href = '/raskraski/bukva-' + slug + '/';
        rask.textContent = 'Раскраска';
        links.appendChild(rask);
      }
      var play = document.createElement('a');
      play.className = 'btn btn--outline';
      play.href = '/bukvosha/';
      play.textContent = 'Поиграть с буквой';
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
      : 'Всего выучено ' + knownLetters.length + ' из 33 букв';
  }

  if (chipsEl) {
    chipsEl.innerHTML = '';
    LETTERS.forEach(function (pair) {
      if (marks[pair[0]] === undefined) return;
      var li = document.createElement('li');
      li.className = 'otchet__chip';
      li.textContent = pair[0];
      chipsEl.appendChild(li);
    });
    chipsEl.hidden = knownLetters.length === 0;
  }

  if (dailyEl) {
    dailyEl.textContent = weekTasks === 0 && streak === 0
      ? 'Ежедневные задания пока не отмечались - начните на странице «Задание на сегодня».'
      : 'Заданий за неделю: ' + weekTasks + '. Текущая серия: ' + streak + '.';
  }
})();
