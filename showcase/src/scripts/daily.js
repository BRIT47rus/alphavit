/* «Задание на сегодня» (2026-12-09): одно задание дня + серия дней (стрик).
   Задание детерминированное: считается из даты, у всех посетителей в этот день
   одно и то же (буква дня / игра дня / сказка по слогам / тренажёр чтения).
   Прогресс - в localStorage браузера (bukwosha_daily): без регистрации.
   Без JS остаётся текст-заглушка и список типов заданий. */
(function () {
  'use strict';
  var familySuffix = '';
  try {
    var familyId = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(familyId)) familySuffix = '_' + familyId;
  } catch (e) {}
  var root = document.querySelector('[data-daily]');
  if (!root) return;

  var KEY = 'bukwosha_daily'+familySuffix;
  var YM = 114364041;
  /* Домен игры - синхронно с src/config.mjs (GAME_URL). Ссылки вида
     /game?daily=1&letter=М открывают В ИГРЕ «задание дня» с той же буквой
     дня: формула буквы совпадает (буква = алфавит[dayIndex % 33], тот же
     порядок), выполнение в игре даёт +2 звёзды. */
  var GAME = 'https://game.bukwosha.ru/';

  /* Буква → slug из /treker-bukv/ (тот же порядок алфавита). */
  var LETTERS = [
    ['А', 'a'], ['Б', 'b'], ['В', 'v'], ['Г', 'g'], ['Д', 'd'], ['Е', 'e'], ['Ё', 'yo'],
    ['Ж', 'zh'], ['З', 'z'], ['И', 'i'], ['Й', 'j'], ['К', 'k'], ['Л', 'l'], ['М', 'm'],
    ['Н', 'n'], ['О', 'o'], ['П', 'p'], ['Р', 'r'], ['С', 's'], ['Т', 't'], ['У', 'u'],
    ['Ф', 'f'], ['Х', 'kh'], ['Ц', 'ts'], ['Ч', 'ch'], ['Ш', 'sh'], ['Щ', 'shch'],
    ['Ъ', 'tvyordyj-znak'], ['Ы', 'y'], ['Ь', 'myagkij-znak'], ['Э', 'eh'], ['Ю', 'yu'], ['Я', 'ya']
  ];
  /* У 30 букв есть раскраска /raskraski/bukva-<slug>/ (нет у Ъ, Ы, Ь). */
  var RASKRAKI = 'a,b,ch,d,e,eh,f,g,i,j,k,kh,l,m,n,o,p,r,s,sh,shch,t,ts,u,v,ya,yo,yu,z,zh'.split(',');

  var GAMES = [
    ['/igry/najdi-bukvu/', 'Найди букву'],
    ['/igry/sobiraem-slova/', 'Собери слово'],
    ['/igry/sobiraem-predlozheniya/', 'Собери предложение'],
    ['/igry/bukva-poteryalas/', 'Буква потерялась'],
    ['/igry/tri-v-ryad/', '3 в ряд'],
    ['/igry/shariki/', 'Шарики'],
    ['/igry/memory/', 'Мемори'],
    ['/igry/zmeyka/', 'Змейка'],
    ['/igry/mozaika/', 'Мозаика'],
    ['/igry/najdi-i-pokazhi/', 'Найди и покажи'],
    ['/igry/narisuy-bukvu/', 'Нарисуй букву'],
    ['/igry/risovalka/', 'Рисовалка']
  ];

  var SKAZKI = [
    ['kurochka-ryaba', 'Курочка Ряба'],
    ['repka', 'Репка'],
    ['teremok', 'Теремок'],
    ['kolobok', 'Колобок'],
    ['masha-i-medved', 'Маша и медведь'],
    ['tri-porosenka', 'Три поросёнка']
  ];

  /* Порядок типов: не два одинаковых подряд, буква дня чаще остальных.
     dayIndex % 7 выбирает тип, остаток внутри типа выбирает конкретный. */
  var ROTATION = ['letter', 'game', 'letter', 'skazka', 'letter', 'trener', 'game'];
  var WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

  var load = function () {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
    catch (e) { return {}; }
  };
  var save = function (data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* приватный режим */ }
    document.dispatchEvent(new window.Event('family:progress'));
  };

  /* Локальная дата 'YYYY-MM-DD' (не UTC: отметка должна совпадать с календарём ребёнка). */
  var dateStr = function (d) {
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  };
  /* Стабильный индекс дня из даты (UTC-полночь, независимо от часов и пояса). */
  var dayIndex = function (d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  };
  var addDays = function (d, n) {
    var copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    copy.setDate(copy.getDate() + n);
    return copy;
  };

  var taskFor = function (d) {
    var idx = dayIndex(d);
    var kind = ROTATION[idx % ROTATION.length];
    if (kind === 'letter') {
      var letter = LETTERS[idx % LETTERS.length];
      var slug = letter[1];
      var links = [
        /* Задание дня В ИГРЕ: та же буква дня, выполнение закрывает задание
           и даёт +2 звёзды (см. utils/dailyTask.ts в игре). */
        { href: GAME + 'game?daily=1&letter=' + letter[0], text: 'Играть в игру: буква ' + letter[0], primary: true },
        { href: '/bukvosha/', text: 'Об игре' }
      ];
      if (RASKRAKI.indexOf(slug) !== -1) links.push({ href: '/raskraski/bukva-' + slug + '/', text: 'Раскраска' });
      links.push({ href: '/pechat/propisi/bukva-' + slug + '/', text: 'Пропись' });
      return {
        kind: 'letter',
        emoji: '🔤',
        title: 'Буква дня: ' + letter[0],
        text: 'Назовите букву ' + letter[0] + ', раскрасьте картинку с ней и найдите её в игре. Одна буква - 5 минут в день.',
        links: links
      };
    }
    if (kind === 'game') {
      var game = GAMES[idx % GAMES.length];
      return {
        kind: 'game',
        emoji: '🎲',
        title: 'Игра дня: ' + game[1],
        text: 'Сегодня включаем «' + game[1] + '». Достаточно одного-двух раундов - и отметка получена.',
        links: [{ href: game[0], text: 'Играть в «' + game[1] + '»', primary: true }, { href: '/igry/', text: 'Все игры' }]
      };
    }
    if (kind === 'skazka') {
      var tale = SKAZKI[idx % SKAZKI.length];
      return {
        kind: 'skazka',
        emoji: '📖',
        title: 'Сказка дня: ' + tale[1],
        text: 'Прочитайте по слогам «' + tale[1] + '»: ребёнок читает сам, гласные выделены цветом.',
        links: [{ href: '/skazki/po-slogam/' + tale[0] + '/', text: 'Читать «' + tale[1] + '» по слогам', primary: true }, { href: '/skazki/', text: 'Все сказки' }]
      };
    }
    return {
      kind: 'trener',
      emoji: '🚂',
      title: 'День чтения по слогам',
      text: 'Тренажёр чтения: слова трёх уровней с озвучкой. 3-5 минут - и сегодня всё.',
      links: [{ href: '/trenazher-chteniya/', text: 'Открыть тренажёр', primary: true }, { href: '/pechat/teksty/', text: 'Тексты для печати' }]
    };
  };

  var goal = function (name) {
    if (typeof window.ym === 'function') window.ym(YM, 'reachGoal', name);
  };

  var streakFor = function (days, today) {
    var n = 0;
    var cursor = days[dateStr(today)] ? today : addDays(today, -1);
    while (days[dateStr(cursor)]) {
      n += 1;
      cursor = addDays(cursor, -1);
    }
    return n;
  };

  var els = {
    streak: root.querySelector('[data-daily-streak]'),
    week: root.querySelector('[data-daily-week]'),
    taskTitle: root.querySelector('[data-daily-task-title]'),
    taskEmoji: root.querySelector('[data-daily-task-emoji]'),
    taskText: root.querySelector('[data-daily-task-text]'),
    taskLinks: root.querySelector('[data-daily-task-links]'),
    mark: root.querySelector('[data-daily-mark]'),
    doneBlock: root.querySelector('[data-daily-done]'),
    nextLine: root.querySelector('[data-daily-next]'),
    reset: root.querySelector('[data-daily-reset]'),
    daySection: root.querySelector('[data-daily-today]')
  };

  var renderWeek = function (days, today) {
    if (!els.week) return;
    els.week.innerHTML = '';
    var dow = (today.getDay() + 6) % 7; /* 0 = понедельник */
    var monday = addDays(today, -dow);
    for (var i = 0; i < 7; i++) {
      var day = addDays(monday, i);
      var li = document.createElement('li');
      li.className = 'daily__day';
      var label = document.createElement('span');
      label.textContent = WEEKDAYS[i];
      var dot = document.createElement('span');
      dot.className = 'daily__dot';
      if (days[dateStr(day)]) dot.classList.add('daily__dot--done');
      if (i === dow) dot.classList.add('daily__dot--today');
      dot.setAttribute('aria-hidden', 'true');
      li.appendChild(label);
      li.appendChild(dot);
      li.setAttribute('aria-label', dateStr(day) + (days[dateStr(day)] ? ' - выполнено' : ''));
      els.week.appendChild(li);
    }
  };

  var render = function () {
    var data = load();
    var days = data.days || {};
    var today = new Date();
    var todayKey = dateStr(today);
    var task = taskFor(today);
    var streak = streakFor(days, today);
    var doneToday = Boolean(days[todayKey]);

    if (els.streak) {
      var last = streak % 10;
      var last2 = streak % 100;
      var word = (last === 1 && last2 !== 11) ? 'день' : (last >= 2 && last <= 4 && (last2 < 12 || last2 > 14)) ? 'дня' : 'дней';
      els.streak.textContent = doneToday
        ? 'Серия: ' + streak + ' ' + word + ' подряд 🔥'
        : streak > 0
          ? 'Серия: ' + streak + ' - сегодня можно продолжить!'
          : 'Серия начинается сегодня';
    }
    renderWeek(days, today);

    if (els.taskEmoji) els.taskEmoji.textContent = task.emoji;
    if (els.taskTitle) els.taskTitle.textContent = task.title;
    if (els.taskText) els.taskText.textContent = task.text;
    if (els.taskLinks) {
      els.taskLinks.innerHTML = '';
      task.links.forEach(function (link) {
        var a = document.createElement('a');
        a.className = 'btn ' + (link.primary ? 'btn-cta' : 'btn--outline');
        a.href = link.href;
        a.textContent = link.text;
        els.taskLinks.appendChild(a);
      });
    }

    if (els.daySection) els.daySection.classList.toggle('daily__today--done', doneToday);
    if (els.mark) {
      els.mark.hidden = doneToday;
      els.mark.disabled = false;
    }
    if (els.doneBlock) els.doneBlock.hidden = !doneToday;
    if (els.nextLine && !doneToday) els.nextLine.hidden = true;
    if (els.nextLine && doneToday) {
      var tomorrow = taskFor(addDays(today, 1));
      els.nextLine.textContent = 'Завтра: ' + tomorrow.emoji + ' ' + tomorrow.title;
      els.nextLine.hidden = false;
    }
    if (els.reset) els.reset.hidden = streak === 0 && !doneToday;
    return streak;
  };

  if (els.mark) {
    els.mark.addEventListener('click', function () {
      var data = load();
      if (!data.days) data.days = {};
      var today = new Date();
      var doneTask = taskFor(today);
      if(!data.days[dateStr(today)])document.dispatchEvent(new CustomEvent('pet:earn',{detail:{kind:'daily'}}));
      data.days[dateStr(today)] = doneTask.kind;
      save(data);
      document.dispatchEvent(new Event("daily:saved"));
      /* Отметка задания дня - шаг на «Тропе Буквоши»: сказка/чтение идут
         в «почитал», буква/игра - в «поиграл». */
      if (window.BukwoshaTropa) {
        try { window.BukwoshaTropa.stepDaily(doneTask.kind === 'skazka' || doneTask.kind === 'trener' ? 'read' : 'play'); } catch (e) { /* ок */ }
      }
      var streak = render();
      goal('daily_done');
      if (streak >= 3 && !data.streak3) {
        data.streak3 = true;
        goal('daily_streak_3');
      }
      if (streak >= 7 && !data.streak7) {
        data.streak7 = true;
        goal('daily_streak_7');
      }
      save(data);
    });
  }

  if (els.reset) {
    els.reset.addEventListener('click', function () {
      if (window.confirm('Сбросить серию заданий?')) {
        save({});
        render();
      }
    });
  }

  render();
})();
