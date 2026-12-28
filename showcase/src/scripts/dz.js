/* Домашнее задание от логопеда (/dz/). Одна страница на две роли:
   без параметров - конструктор для специалиста, с параметрами (?v=1&b=…&s=…&g=…)
   - готовое задание для родителя. Всё состояние живёт в самой ссылке:
   имя ребёнка и подпись тоже кодируются в ней, сервер ничего не получает.
   Отметки «выполнено» - только в localStorage браузера родителя.
   Данные букв и ссылок повторяют сборку: слаги /bukva/ и прописей - из
   src/data/raskraski.mjs + pechat.mjs, слоги - из slogiWords.mjs,
   листы звуков - из logopediya-pages.mjs. При изменении там - обновить здесь. */
(function () {
  'use strict';

  var YM_ID = 114364041;
  var goal = function (name) {
    try { if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name); } catch (e) { /* блокировщик - ок */ }
  };

  /* ── Буквы: code - латиница для ссылки, slug - часть URL /bukva/<slug>/.
     kind: c - согласная (есть страница слогов), v - гласная, sign - знак. ── */
  var LETTERS = [
    { ch: 'А', code: 'a', slug: 'a', kind: 'v' },
    { ch: 'Б', code: 'b', slug: 'b', kind: 'c' },
    { ch: 'В', code: 'v', slug: 'v', kind: 'c' },
    { ch: 'Г', code: 'g', slug: 'g', kind: 'c' },
    { ch: 'Д', code: 'd', slug: 'd', kind: 'c' },
    { ch: 'Е', code: 'e', slug: 'e', kind: 'v' },
    { ch: 'Ё', code: 'yo', slug: 'yo', kind: 'v' },
    { ch: 'Ж', code: 'zh', slug: 'zh', kind: 'c', sound: 'zh' },
    { ch: 'З', code: 'z', slug: 'z', kind: 'c' },
    { ch: 'И', code: 'i', slug: 'i', kind: 'v' },
    { ch: 'Й', code: 'j', slug: 'j', kind: 'c', slogi: false },
    { ch: 'К', code: 'k', slug: 'k', kind: 'c' },
    { ch: 'Л', code: 'l', slug: 'l', kind: 'c', sound: 'l' },
    { ch: 'М', code: 'm', slug: 'm', kind: 'c' },
    { ch: 'Н', code: 'n', slug: 'n', kind: 'c' },
    { ch: 'О', code: 'o', slug: 'o', kind: 'v' },
    { ch: 'П', code: 'p', slug: 'p', kind: 'c' },
    { ch: 'Р', code: 'r', slug: 'r', kind: 'c', sound: 'r' },
    { ch: 'С', code: 's', slug: 's', kind: 'c', sound: 's' },
    { ch: 'Т', code: 't', slug: 't', kind: 'c' },
    { ch: 'У', code: 'u', slug: 'u', kind: 'v' },
    { ch: 'Ф', code: 'f', slug: 'f', kind: 'c' },
    { ch: 'Х', code: 'kh', slug: 'kh', kind: 'c' },
    { ch: 'Ц', code: 'ts', slug: 'ts', kind: 'c' },
    { ch: 'Ч', code: 'ch', slug: 'ch', kind: 'c', sound: 'ch' },
    { ch: 'Ш', code: 'sh', slug: 'sh', kind: 'c', sound: 'sh' },
    { ch: 'Щ', code: 'shch', slug: 'shch', kind: 'c', sound: 'shch' },
    { ch: 'Ъ', code: 'tvyord', slug: 'tvyordyj-znak', kind: 'sign' },
    { ch: 'Ы', code: 'y', slug: 'y', kind: 'v' },
    { ch: 'Ь', code: 'myagk', slug: 'myagkij-znak', kind: 'sign' },
    { ch: 'Э', code: 'eh', slug: 'eh', kind: 'v' },
    { ch: 'Ю', code: 'yu', slug: 'yu', kind: 'v' },
    { ch: 'Я', code: 'ya', slug: 'ya', kind: 'v' },
  ];

  var byCode = {};
  LETTERS.forEach(function (l) { byCode[l.code] = l; });

  /* ── Листы «Логопедии» под конкретный звук (есть у Р, Л, Ш, Ж, С, Щ, Ч). ── */
  var SOUND_SHEETS = {
    r: [['/pechat/kruzhochki/zvuk-r/', 'Кружочки: звук Р', 'ра, ро, ру, ры — закрашивай и называй'],
        ['/pechat/logopediya/chistogovorki-r/', 'Чистоговорки на звук Р', 'лист А4: РА-РА-РА, ТРА-ТРА-ТРА'],
        ['/pechat/logopediya/slova-zvuk-r/', 'Слова со звуком Р', 'звук в начале, середине и конце слова']],
    l: [['/pechat/kruzhochki/zvuk-l/', 'Кружочки: звук Л', 'ла, ло, лы, лу — закрашивай и называй'],
        ['/pechat/logopediya/chistogovorki-l/', 'Чистоговорки на звук Л', 'лист А4: ЛА-ЛА-ЛА, ОЛ-ОЛ-ОЛ'],
        ['/pechat/logopediya/slova-zvuk-l/', 'Слова со звуком Л', 'звук в начале, середине и конце слова']],
    sh: [['/pechat/kruzhochki/zvuk-sh/', 'Кружочки: звук Ш', 'ша, шу, ши — закрашивай и называй'],
         ['/pechat/logopediya/chistogovorki-sh/', 'Чистоговорки на звук Ш', 'лист А4: ША-ША-ША, ШАР-ШАР-ШАР'],
         ['/pechat/logopediya/slova-zvuk-sh/', 'Слова со звуком Ш', 'звук в начале, середине и конце слова']],
    zh: [['/pechat/logopediya/chistogovorki-zh/', 'Чистоговорки на звук Ж', 'лист А4: ЖА-ЖА-ЖА, ЖУ-ЖУ-ЖУ'],
         ['/pechat/logopediya/slova-zvuk-zh/', 'Слова со звуком Ж', 'звук в начале, середине и конце слова']],
    s: [['/pechat/kruzhochki/zvuk-s/', 'Кружочки: звук С', 'са, су, со — закрашивай и называй'],
        ['/pechat/logopediya/chistogovorki-s/', 'Чистоговорки на звук С', 'лист А4: СА-СА-СА, ОС-ОС-ОС'],
        ['/pechat/logopediya/slova-zvuk-s/', 'Слова со звуком С', 'звук в начале, середине и конце слова']],
    shch: [['/pechat/logopediya/slova-zvuk-shch/', 'Слова со звуком Щ', 'звук в начале, середине и конце слова']],
    ch: [['/pechat/logopediya/slova-zvuk-ch/', 'Слова со звуком Ч', 'звук в начале, середине и конце слова']],
  };

  /* Пары дифференциации: добавляются, когда выбраны оба звука пары. */
  var DIFF_PAIRS = {
    'l|r': ['/pechat/logopediya/diff-r-l/', 'Пары слов Р и Л', 'рак - лак, игра - игла: когда оба звука уже есть'],
    'sh|s': ['/pechat/logopediya/diff-s-sh/', 'Пары слов С и Ш', 'касса - каша, сутки - шутки'],
  };

  var GAMES = {
    'najdi-bukvu': { name: 'Найди букву', desc: 'услышь звук и найди его среди других букв', url: '/igry/najdi-bukvu/' },
    'najdi-i-pokazhi': { name: 'Найди и покажи', desc: 'найди предмет по названию на большой картинке', url: '/igry/najdi-i-pokazhi/' },
    'sobiraem-slova': { name: 'Собираем слова', desc: 'собери слово из слогов', url: '/igry/sobiraem-slova/' },
    'bukva-poteryalas': { name: 'Буква потерялась', desc: 'вставь пропавшую букву в слово', url: '/igry/bukva-poteryalas/' },
    'memory': { name: 'Пары: буквы', desc: 'найди одинаковые буквы среди карточек', url: '/igry/memory/' },
    'narisuy-bukvu': { name: 'Нарисуй букву', desc: 'обведи букву пальцем по экрану', url: '/igry/narisuy-bukvu/' },
  };

  var EXTRAS = {
    gimn: {
      title: 'Разминка: артикуляционная гимнастика',
      text: '5-6 упражнений перед зеркалом, 5 минут. Взрослый делает вместе с ребёнком: «покажи, как кот улыбается».',
      links: [
        ['/pechat/logopediya/kartochni-1/', 'Карточки гимнастики, часть 1', 'губы и язык'],
        ['/pechat/logopediya/kartochni-2/', 'Карточки гимнастики, часть 2', 'язык, щёки и дыхание'],
        ['/poleznoe/artikulyacionnaya-gimnastika/', 'Правила занятий', 'какие упражнения для какого звука'],
      ],
    },
    slogi: {
      title: 'Чтение по слогам',
      text: 'Сначала слоги сливаются в тренажёре «Тянем дорожку», потом - раунд из 10 слов трёх уровней, каждый склад озвучен. 3-5 минут.',
      links: [
        ['/trenazher-sliyaniya/', 'Тянем дорожку', 'слияние: от согласной к гласной'],
        ['/trenazher-chteniya/', 'Тренажёр чтения по слогам', 'онлайн, без установки'],
      ],
    },
    slova: {
      title: 'Слова из 3-4 букв',
      text: 'Прочитайте вслух 5-6 слов, потом найдите эти слова на картинках.',
      links: [['/slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam/', 'Слова из 3-4 букв', 'по слогам, с картинками']],
    },
    fonetika: {
      title: 'Фонетическая разминка: три игры',
      text: 'Гласные и согласные по домикам, первый звук по картинке, твёрдые и мягкие согласные: выберите один лист А4 или поиграйте онлайн с проверкой.',
      links: [
        ['/pechat/glasnye-i-soglasnye/', 'Гласные и согласные', 'распредели буквы по домикам — 5 листов'],
        ['/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву — 6 листов'],
        ['/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные в словах и слогах — 6 листов'],
      ],
    },
    parol: {
      title: 'Секретный пароль из слогов',
      text: 'Возьмите последний слог каждого слова и соберите пароль: Лиса (ли-СА) + Халат (ха-ЛАТ) = САЛАТ. Четыре задания на листе: решайте на экране с проверкой или распечатайте А4.',
      links: [
        ['/pechat/parol-iz-slogov/vypusk-1/', 'Выпуск 1', 'разминка: 4 задания с картинками'],
        ['/pechat/parol-iz-slogov/', 'Все выпуски', '9 листов, 36 паролей'],
      ],
    },
    bukva: {
      title: 'Волшебная буква',
      text: 'Добавьте одну букву в начале слова, чтобы получилось новое: рот + К = крот, ель + М = мель. Четыре задания на листе: решайте на экране с проверкой или распечатайте А4.',
      links: [
        ['/pechat/volshebnaya-bukva/vypusk-1/', 'Выпуск 1', 'рот, ель, усы, роза'],
        ['/pechat/volshebnaya-bukva/vypusk-2/', 'Выпуск 2', 'рачок, оса, еда, луг'],
        ['/pechat/volshebnaya-bukva/vypusk-3/', 'Выпуск 3', 'лещ, лён, ива, лев'],
        ['/pechat/volshebnaya-bukva/vypusk-4/', 'Выпуск 4', 'уж, ось, том, рак'],
        ['/pechat/volshebnaya-bukva/vypusk-5/', 'Выпуск 5', 'город, кран, порт, цена'],
        ['/pechat/volshebnaya-bukva/vypusk-6/', 'Выпуск 6', 'путник, арка, ара, пион'],
        ['/pechat/volshebnaya-bukva/vypusk-7/', 'Выпуск 7', 'уха, утка, очки, ролик'],
        ['/pechat/volshebnaya-bukva/vypusk-8/', 'Выпуск 8', 'клад, омар, гол, мех'],
        ['/pechat/volshebnaya-bukva/vypusk-9/', 'Выпуск 9', 'кот, урок, ямка, рис'],
        ['/pechat/volshebnaya-bukva/', 'Все выпуски', '9 листов, 36 превращений'],
      ],
    },
    pervye: {
      title: 'Секретный пароль из первых букв',
      text: 'Назовите предметы на картинках и возьмите первую букву каждого слова: Санки, Нос, Ель, Гриб → СНЕГ. Шесть заданий на листе: решайте на экране с проверкой или распечатайте А4.',
      links: [
        ['/pechat/parol-iz-pervyh-bukv/vypusk-1/', 'Выпуск 1', 'зима: СНЕГ, ЛЁД, ШАПКА, ЗИМА, ВЕТЕР, ГОРКА'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-2/', 'Выпуск 2', 'звери: КОТ, ЛЕВ, СЛОН, КРОТ, ЛИСА, ТИГР'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-3/', 'Выпуск 3', 'природа: ЛЕС, ГОРА, РЕКА, ПОЛЕ, МОРЕ, ЛУГ'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-4/', 'Выпуск 4', 'дом и вещи: ДОМ, ОКНО, СТОЛ, ЛАМПА, ШАР, ДИВАН'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-5/', 'Выпуск 5', 'еда: СУП, КАША, ПИРОГ, САЛАТ, ПЛОВ, УХА'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-6/', 'Выпуск 6', 'лесные жители: ВОЛК, БОБР, БАРС, КОЗА, ЗАЯЦ, КИТ'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-7/', 'Выпуск 7', 'птицы и насекомые: ОСА, УТКА, СОВА, АИСТ, ПТИЦА, ОРЁЛ'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-8/', 'Выпуск 8', 'транспорт: ПОЕЗД, МЕТРО, ТАКСИ, КРАН, ЛОДКА, САНКИ'],
        ['/pechat/parol-iz-pervyh-bukv/vypusk-9/', 'Выпуск 9', 'школа и буквы: КНИГА, УРОК, ПЕРО, БУКВА, ПАРТА, МЕЛ'],
        ['/pechat/parol-iz-pervyh-bukv/', 'Все выпуски', '9 листов, 54 пароля'],
      ],
    },
  };

  /* ── Сборка списка занятий. Возвращает [{id, title, text, links:[[url,label,desc]]}]. ── */
  function buildTasks(p) {
    var tasks = [];

    p.extras.forEach(function (code) {
      var e = EXTRAS[code];
      if (e && code === 'gimn') tasks.push({ id: 'x-' + code, title: e.title, text: e.text, links: e.links });
    });

    p.letters.forEach(function (letter) {
      var links = [['/bukva/' + letter.slug + '/', 'Страница буквы ' + letter.ch,
        letter.sound ? 'стих, слова и игры на эту букву' : 'стих и слова на эту букву']];
      if (letter.sound) {
        (SOUND_SHEETS[letter.sound] || []).forEach(function (l) { links.push(l); });
      }
      if (letter.slogi !== false && (letter.kind === 'c' || letter.kind === 'sign')) {
        links.push(['/pechat/slogi/slogi-' + letter.slug + '/', 'Слоги с буквой ' + letter.ch, 'лист А4: МА-МО-МУ']);
      }
      links.push(['/pechat/propisi/bukva-' + letter.slug + '/', 'Пропись «' + letter.ch + '»', 'обвести по контуру и раскрасить']);
      tasks.push({
        id: 'b-' + letter.code,
        title: letter.sound ? 'Звук и буква ' + letter.ch : 'Буква ' + letter.ch,
        text: letter.sound
          ? 'Страница буквы, чистоговорки и слова: по 2-3 минуты на шаг. Проговаривайте вместе, медленно.'
          : 'Страница буквы и слоги: коротко, в игре. Пропись - по настроению.',
        links: links,
      });
    });

    /* Дифференциация - после обеих букв пары. */
    p.letters.forEach(function (letter) {
      if (!letter.sound) return;
      p.letters.forEach(function (other) {
        if (other === letter || !other.sound) return;
        var pair = DIFF_PAIRS[letter.sound + '|' + other.sound];
        if (pair) {
          tasks.push({ id: 'd-' + letter.sound + '-' + other.sound, title: pair[1], text: 'Читайте парами: ребёнок показывает, где какой звук.', links: [[pair[0], pair[1], pair[2]]] });
        }
      });
    });

    /* Чтение - после звуковой работы, игры - в конце как награда. */
    p.extras.forEach(function (code) {
      var e = EXTRAS[code];
      if (e && code !== 'gimn') tasks.push({ id: 'x-' + code, title: e.title, text: e.text, links: e.links });
    });

    p.games.forEach(function (code) {
      var g = GAMES[code];
      if (g) tasks.push({ id: 'g-' + code, title: 'Игра: ' + g.name, text: g.desc + '. Награда за работу - и обязательная остановка до следующего раза.', links: [[g.url, g.name, 'онлайн, бесплатно']] });
    });

    return tasks;
  }

  /* ── Разбор ссылки (режим родителя). null - нет читаемого задания. ── */
  function parseAssignment() {
    if (!location.search) return null;
    var sp = new URLSearchParams(location.search);
    var v = sp.get('v');
    if (v && v !== '1') return null; /* неизвестная версия - не рискуем */

    var letters = [];
    var uniq = {};
    (sp.get('b') || '').split(',').forEach(function (code) {
      var letter = byCode[code];
      if (letter && !uniq[code]) { uniq[code] = true; letters.push(letter); }
    });
    letters = letters.slice(0, 4);

    var extras = [];
    (sp.get('s') || '').split(',').forEach(function (code) {
      if (EXTRAS[code] && extras.indexOf(code) === -1) extras.push(code);
    });

    var games = [];
    var uniqG = {};
    (sp.get('g') || '').split(',').forEach(function (code) {
      if (GAMES[code] && !uniqG[code]) { uniqG[code] = true; games.push(code); }
    });
    games = games.slice(0, 3);

    var name = String(sp.get('n') || '').trim().slice(0, 24);
    var from = String(sp.get('f') || '').trim().slice(0, 48);

    if (!letters.length && !extras.length && !games.length) return null;
    return { letters: letters, extras: extras, games: games, name: name, from: from };
  }

  /* ── Сборка ссылки из конструктора. ── */
  function buildLink(p) {
    var qs = [];
    qs.push('v=1');
    if (p.letters.length) qs.push('b=' + p.letters.map(function (l) { return l.code; }).join(','));
    if (p.extras.length) qs.push('s=' + p.extras.join(','));
    if (p.games.length) qs.push('g=' + p.games.join(','));
    if (p.name) qs.push('n=' + encodeURIComponent(p.name));
    if (p.from) qs.push('f=' + encodeURIComponent(p.from));
    return location.origin + '/dz/?' + qs.join('&');
  }

  /* ── Хранилище отметок: { done: { '<location.search>': [id,…] } } ── */
  var LS_KEY = 'bukwosha_dz_done';
  try {
    var family = localStorage.getItem('bukwosha_family');
    if (/^[123]$/.test(family)) LS_KEY += '_' + family;
  } catch (e) { /* приватный режим */ }
  function loadDone() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      var list = raw.done && raw.done[location.search];
      return list && list.length ? list : [];
    } catch (e) { return []; }
  }
  function saveDone(list) {
    try {
      var raw = {};
      try { raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e2) { /* начнём заново */ }
      raw.done = raw.done || {};
      raw.done[location.search] = list;
      localStorage.setItem(LS_KEY, JSON.stringify(raw));
    } catch (e3) { /* приватный режим - ок */ }
  }

  /* ── DOM-хелперы (textContent - имя и подпись в разметку не вставляются). ── */
  function el(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  /* Тип задания - цвет карточки: буква, звук, чтение, разминка, игра. */
  function kindOf(id) {
    if (id.indexOf('b-') === 0) return 'letter';
    if (id.indexOf('d-') === 0) return 'sound';
    if (id.indexOf('g-') === 0) return 'game';
    if (id === 'x-gimn') return 'warm';
    return 'read';
  }

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Конфетти: точки падают из хоста и исчезают. Без движения - ничего. */
  function burst(host, count) {
    if (!host || reduceMotion) return;
    host.textContent = '';
    var colors = ['var(--accent-yellow)', 'var(--accent-blue)', 'var(--accent-green)', 'var(--accent-coral)', 'var(--accent-purple)', 'var(--accent-orange)'];
    for (var i = 0; i < count; i += 1) {
      var dot = el(host, 'span', 'dz-confetti__dot');
      dot.style.left = Math.round(Math.random() * 100) + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      dot.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
    }
    setTimeout(function () { host.textContent = ''; }, 2600);
  }

  function renderTasks(tasks, checkable, doneList) {
    var list = document.querySelector('[data-dz-sheet-list]');
    var checkboxes = [];
    list.textContent = '';

    tasks.forEach(function (task, index) {
      var li = el(list, 'li', 'dz-task');
      li.setAttribute('data-kind', kindOf(task.id));

      var top = el(li, 'div', 'dz-task__top');
      el(top, 'span', 'dz-task__num', String(index + 1));
      if (checkable) {
        var label = el(top, 'label', 'dz-task__check');
        var box = document.createElement('input');
        box.type = 'checkbox';
        box.value = task.id;
        box.checked = doneList.indexOf(task.id) !== -1;
        box.setAttribute('aria-label', 'Выполнено: ' + task.title);
        label.appendChild(box);
        el(label, 'span', 'dz-task__check-word', 'выполнено');
        checkboxes.push(box);
      }

      var body = el(li, 'div', 'dz-task__body');
      el(body, 'p', 'dz-task__title', task.title);
      el(body, 'p', 'dz-task__text', task.text);
      var links = el(body, 'ul', 'dz-task__links');
      task.links.forEach(function (l) {
        var item = el(links, 'li', 'dz-task__link-item');
        var a = document.createElement('a');
        a.className = 'dz-task__link';
        a.href = l[0];
        if (location.origin) a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = l[1];
        item.appendChild(a);
        el(item, 'span', 'dz-task__link-desc', ' - ' + l[2]);
        el(item, 'span', 'dz-task__url', 'bukwosha.ru' + l[0]);
      });
    });
    return checkboxes;
  }

  function doneCount(checkboxes) {
    var n = 0;
    checkboxes.forEach(function (box) { if (box.checked) n++; });
    return n;
  }

  /* ── Точка входа ── */
  var form = document.querySelector('[data-dz-form]');
  var formSection = document.querySelector('[data-dz-form-section]');
  var linkSection = document.querySelector('[data-dz-link-section]');
  var output = document.querySelector('[data-dz-output]');
  var status = form.querySelector('[data-dz-status]');
  var linkInput = linkSection.querySelector('[data-dz-link]');
  var copyBtn = linkSection.querySelector('[data-dz-copy]');
  var shareBtn = linkSection.querySelector('[data-dz-share]');
  var previewA = linkSection.querySelector('[data-dz-preview]');
  var progressEl = linkSection.querySelector('[data-dz-progress]');
  var h1 = document.querySelector('[data-dz-h1]');
  var lead = document.querySelector('[data-dz-lead]');
  var sheetTitle = document.querySelector('[data-dz-sheet-title]');
  var sheetMeta = document.querySelector('[data-dz-sheet-meta]');
  var barEl = linkSection.querySelector('[data-dz-bar]');
  var barFill = linkSection.querySelector('[data-dz-bar-fill]');
  var cheerEl = linkSection.querySelector('[data-dz-cheer]');
  var confettiEl = linkSection.querySelector('[data-dz-confetti]');
  var summaryEl = form ? form.querySelector('[data-dz-summary]') : null;
  if (!form || !linkSection || !output) return;

  var LETTERS_GRID = form.querySelector('[data-dz-letters]');
  LETTERS.forEach(function (letter) {
    var label = el(LETTERS_GRID, 'label', 'dz-chip');
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.name = 'letter';
    box.value = letter.code;
    label.appendChild(box);
    el(label, 'span', 'dz-chip__letter', letter.ch);
  });

  var GAMES_GRID = form.querySelector('[data-dz-games]');
  Object.keys(GAMES).forEach(function (code) {
    var g = GAMES[code];
    var label = el(GAMES_GRID, 'label', 'quiz__opt dz-game');
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.name = 'game';
    box.value = code;
    label.appendChild(box);
    var span = el(label, 'span');
    el(span, 'b', '', g.name);
    el(span, 'small', '', g.desc);
  });

  /* Выбранная буква подсвечивается классом (фолбэк без :has, как в трекере). */
  LETTERS_GRID.addEventListener('change', function (event) {
    var chip = event.target.closest && event.target.closest('.dz-chip');
    if (chip) chip.classList.toggle('dz-chip--on', event.target.checked);
  });

  /* Строка «Выбрано: …» - видно, что уже собрано, и где превышен лимит. */
  function updateSummary() {
    if (!summaryEl) return;
    var l = selectedLetters().length;
    var e = selectedExtras().length;
    var g = selectedGames().length;
    var tooMany = l > 4 || g > 3;
    summaryEl.textContent = 'Выбрано: букв - ' + l + ' (до 4), разминки и чтения - ' + e + ', игр - ' + g + ' (до 3).';
    summaryEl.classList.toggle('dz-summary--warn', tooMany);
  }
  form.addEventListener('change', updateSummary);
  updateSummary();

  function selectedExtras() {
    var out = [];
    form.querySelectorAll('input[name="extra"]:checked').forEach(function (box) {
      if (EXTRAS[box.value] && out.indexOf(box.value) === -1) out.push(box.value);
    });
    return out;
  }
  function selectedLetters() {
    var out = [];
    var uniq = {};
    form.querySelectorAll('input[name="letter"]:checked').forEach(function (box) {
      var letter = byCode[box.value];
      if (letter && !uniq[box.value]) { uniq[box.value] = true; out.push(letter); }
    });
    return out;
  }
  function selectedGames() {
    var out = [];
    var uniq = {};
    form.querySelectorAll('input[name="game"]:checked').forEach(function (box) {
      if (GAMES[box.value] && !uniq[box.value]) { uniq[box.value] = true; out.push(box.value); }
    });
    return out;
  }

  function showAssignment(p, checkable) {
    var doneList = checkable ? loadDone() : [];
    var checkboxes = renderTasks(buildTasks(p), checkable, doneList);

    var nameText = p.name ? p.name : '';
    sheetTitle.textContent = 'Домашнее задание';
    var metaBits = [];
    if (p.name) metaBits.push('для: ' + p.name);
    metaBits.push(new Date().toLocaleDateString('ru-RU'));
    if (p.from) metaBits.push('подготовил(а): ' + p.from);
    sheetMeta.textContent = metaBits.join(' · ');

    output.hidden = false;
    var sheet = output.querySelector('.dz-sheet');
    sheet.classList.toggle('dz-sheet--checkable', checkable);

    if (checkable) {
      progressEl.hidden = false;
      if (barEl) barEl.hidden = false;
      var allDone = false;
      // В итог попадают только заголовки задач. Имена из URL не копируем.
      var feedback = el(linkSection, 'details', 'mw mw-panel');
      el(feedback, 'summary', 'mw-btn', 'Итог для логопеда');
      el(feedback, 'p', 'mw-note', 'Проверьте текст и передайте его специалисту сами. Сайт ничего не отправляет.');
      var comment = el(feedback, 'textarea', 'form-input');
      comment.placeholder = 'Что было трудно? Необязательно';
      comment.maxLength = 300;
      comment.setAttribute('aria-label', 'Наблюдения взрослого');
      var summary = el(feedback, 'textarea', 'form-input');
      summary.readOnly = true;
      summary.rows = 6;
      summary.setAttribute('aria-label', 'Текст для логопеда');
      var copy = el(feedback, 'button', 'mw-btn', 'Скопировать итог');
      copy.type = 'button';
      var message = el(feedback, 'p', 'mw-note');
      message.setAttribute('role', 'status');
      function preview() {
        var lines = ['Домашнее задание · ' + new Date().toLocaleDateString('ru-RU'),
          'Выполнено по отметкам семьи: ' + doneCount(checkboxes) + ' из ' + checkboxes.length];
        checkboxes.forEach(function (box) {
          lines.push((box.checked ? '✓ ' : '○ ') + box.closest('.dz-task').querySelector('.dz-task__title').textContent);
        });
        if (comment.value.trim()) lines.push('Наблюдения: ' + comment.value.trim());
        summary.value = lines.join('\n');
        message.textContent = '';
      }
      comment.addEventListener('input', preview);
      copy.addEventListener('click', async function () {
        try {
          await navigator.clipboard.writeText(summary.value);
          message.textContent = 'Итог скопирован';
        } catch (e) {
          summary.focus();
          summary.select();
          message.textContent = 'Текст выделен. Скопируйте его вручную.';
        }
      });
      var update = function () {
        preview();
        var total = checkboxes.length;
        var n = doneCount(checkboxes);
        var pct = total ? Math.round((n / total) * 100) : 0;
        progressEl.textContent = n < total
          ? 'Выполнено ' + n + ' из ' + total
          : 'Всё выполнено! Похвалите ребёнка - и возвращайтесь через день.';
        if (barFill) barFill.style.width = pct + '%';
        if (barEl) barEl.setAttribute('aria-valuenow', String(pct));
        saveDone(checkboxes.filter(function (box) { return box.checked; }).map(function (box) { return box.value; }));
        var nowDone = total > 0 && n === total;
        if (cheerEl) cheerEl.hidden = !nowDone;
        if (nowDone && !allDone) {
          goal('dz_done');
          burst(confettiEl, 40);
        }
        allDone = nowDone;
      };
      checkboxes.forEach(function (box) {
        box.addEventListener('change', function () {
          var li = box.closest && box.closest('.dz-task');
          if (li) li.classList.toggle('dz-task--done', box.checked);
          update();
        });
        var li = box.closest && box.closest('.dz-task');
        if (li && box.checked) li.classList.add('dz-task--done');
      });
      update();
    } else {
      progressEl.hidden = true;
      if (barEl) barEl.hidden = true;
      if (cheerEl) cheerEl.hidden = true;
    }
  }

  /* ── Режим родителя: ссылка с заданием ── */
  var parsed = parseAssignment();
  if (parsed) {
    formSection.hidden = true;
    linkSection.hidden = false;
    if (h1) h1.textContent = 'Задание от логопеда';
    if (lead) lead.textContent = 'Ваш специалист собрал список занятий: открывайте по порядку, отмечайте выполненное и занимайтесь коротко.';
    var previewRow = linkSection.querySelector('.dz-link-row');
    if (previewRow) previewRow.hidden = true;
    var linkNote = linkSection.querySelector('[data-dz-link-note]');
    if (linkNote) linkNote.hidden = true;
    var linkTitle = linkSection.querySelector('#dz-link-title');
    if (linkTitle) linkTitle.textContent = 'Как заниматься';
    showAssignment(parsed, true);
    goal('dz_opened');
    return;
  }

  /* ── Режим специалиста: конструктор ── */
  form.addEventListener('change', function () {
    output.hidden = true;
    linkSection.hidden = true;
    status.textContent = '';
    status.classList.remove('form-status--error');
  });
  form.addEventListener('input', function (event) {
    if (event.target.matches('[data-dz-name], [data-dz-from]')) {
      output.hidden = true;
      linkSection.hidden = true;
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var letters = selectedLetters();
    var extras = selectedExtras();
    var games = selectedGames();

    var fail = function (message, focusEl) {
      status.textContent = message;
      status.classList.add('form-status--error');
      if (focusEl) focusEl.focus();
      output.hidden = true;
      linkSection.hidden = true;
      return true;
    };

    if (!letters.length && !games.length && !extras.length) {
      fail('Отметьте хотя бы одну букву, звук или игру - иначе задание получится пустым.', form.querySelector('input[name="letter"]'));
      return;
    }
    if (letters.length > 4) {
      fail('Выберите не больше 4 букв: снимите лишние, чтобы задание не получилось слишком длинным.', form.querySelector('input[name="letter"]'));
      return;
    }
    if (games.length > 3) {
      fail('Выберите не больше 3 игр: игры - награда, одной-двух обычно достаточно.', form.querySelector('input[name="game"]'));
      return;
    }

    var p = {
      letters: letters,
      extras: extras,
      games: games,
      name: String(form.querySelector('[data-dz-name]').value || '').trim().slice(0, 24),
      from: String(form.querySelector('[data-dz-from]').value || '').trim().slice(0, 48),
    };
    var url = buildLink(p);

    linkInput.value = url;
    previewA.href = url;
    linkSection.hidden = false;
    showAssignment(p, false);
    goal('dz_created');
    burst(confettiEl, 14);
  });

  copyBtn.addEventListener('click', function () {
    var done = function () {
      copyBtn.textContent = 'Скопировано ✓';
      setTimeout(function () { copyBtn.textContent = 'Копировать'; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(linkInput.value).then(done, done);
    } else {
      linkInput.select();
      try { document.execCommand('copy'); } catch (e) { /* фолбэк - ок */ }
      done();
    }
    goal('dz_copy');
  });

  shareBtn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: 'Домашнее задание', url: linkInput.value }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(linkInput.value).then(function () {
        shareBtn.textContent = 'Ссылка скопирована ✓';
        setTimeout(function () { shareBtn.textContent = 'Отправить…'; }, 2000);
      }, function () {});
    } else {
      linkInput.select();
    }
    goal('dz_share');
  });
})();
