/* Поиск по сайту (/poisk/, 2026-12-08): статический индекс собирает build.mjs
   в /js/search-index.js (window.BUKWOSHA_SEARCH.pages = [url, title, desc, раздел, картинка]),
   бэкенда нет. Запрос читается из ?q= (форма в шапке ведёт сюда GET-ом),
   дальше - живой поиск по мере ввода. Офлайн работает: страница и индекс
   лежат в PRECACHE service worker.

   Сначала ищем точный раздел и материал для выбранной буквы, затем
   учитываем фразу, целые слова и неполные слова без накрутки повторами. */
(function () {
  'use strict';
  var form = document.querySelector('[data-search-form]');
  var input = document.querySelector('[data-search-input]');
  var out = document.querySelector('[data-search-results]');
  var count = document.querySelector('[data-search-count]');
  var PAGES = (window.BUKWOSHA_SEARCH && window.BUKWOSHA_SEARCH.pages) || [];

  // Отдельные Е и Ё различаем, в словах допускаем написание без точек.
  function norm(s) {
    return (s || '').toLowerCase().replace(/[^а-яёa-z0-9]+/g,' ').trim()
      .replace(/[а-яё]{2,}/g,function (word) {return word.replace(/ё/g,'е');});
  }
  var rows = PAGES.map(function (p) {
    var title = ' ' + norm(p[1]) + ' ';
    return { u: p[0], t: p[1], d: p[2], s: p[3], i: p[4] || '', title: title, hay: title + norm(p[2] + ' ' + p[0]) + ' ' };
  });
  var byPath = new Map(rows.map(function (row) {return [row.u,row];}));
  var letters = new Map();
  rows.forEach(function (row) {
    var match = /^ буква ([а-яё]) /.exec(row.title);
    if (match && /^\/bukva\/[^/]+\/$/.test(row.u)) letters.set(match[1],row);
  });
  // Игровые экраны не имеют отдельной страницы в sitemap.
  var destinations = [
    [/^(?:оживи слово|ожившие слова|живые слова|слова оживают)$/, {u:'/priklyucheniya/#chudo',t:'Оживи слово в саду',d:'Собери слово КОТ, ДОЖДЬ, ЛУНА или БАБОЧКА и посмотри, что случится.',s:'Приключения',i:'/img/adventure/idle00.webp'}],
    [/^(?:сад(?: слов| пуши)?|сад со словами|пуша|слова с пушей)$/, {u:'/priklyucheniya/#sad',t:'Сад слов Пуши',d:'Собирай слова из букв и слогов. Появятся цветы, радуга и сказка.',s:'Приключения',i:'/img/adventure/pusha.webp'}],
    [/^(?:комната(?: кота| котенка| буквоши)?|котенок|к котенку|дом котенка)$/, {u:'/kot/',t:'Комната котёнка',d:'Поиграй с Буквошей, проверь посылки или загляни на книжную полку.',s:'Игры',i:'/img/tropa/tropa-prop-house.webp'}],
    [/^(?:семейный кабинет|профил[ьи]|сменить профиль|кабинет родител(?:я|ей))$/, '/roditelyam/'],
    [/^(?:отчет(?: для родителей| за неделю)?|прогресс(?: ребенка)?|итоги(?: недели| за неделю)?)$/, '/otchet/'],
    [/^(?:подбор(?:ка)? (?:занятий|занятия)|подобрать занятие|с чего начать)$/, '/podbor/'],
    [/^(?:письмо котенка|задание дня|задание на сегодня)$/, '/zadanie-na-segodnya/'],
    [/^(?:(?:игры|занятия) (?:для (?:детей )?)?)?(?:3|3 4|4) (?:года|лет)$/, '/vozrast/3-4-goda/'],
    [/^(?:(?:игры|занятия) (?:для (?:детей )?)?)?5(?: 6)? лет$/, '/vozrast/5-6-let/'],
    [/^(?:(?:игры|занятия) (?:для (?:детей )?)?)?(?:6|6 7|7) лет$/, '/vozrast/6-7-let/'],
    [/^(?:читаем|читать|сказки) по слогам$/, '/skazki/po-slogam/'],
    [/^(?:учить буквы|учим буквы|буквы|алфавит)$/, '/bukva/']
  ];
  function direct(q,words) {
    for (var i=0;i<destinations.length;i++) {
      var pair=destinations[i];
      if (pair[0].test(q)) return typeof pair[1]==='string' ? byPath.get(pair[1]) : pair[1];
    }
    // В «с буквой М» предлог «с» не должен определять букву.
    var match=/(?:^| )букв[ауыеой]+ ([а-яё])(?: |$)/.exec(q);
    var letter=letters.get(match?match[1]:words[words.length-1]);
    if (!letter || (words.length>1&&!/букв|пропис|раскрас|лабиринт|повтор/.test(q))) return null;
    var slug=letter.u.split('/')[2];
    var section=/раскрас/.test(q)?'raskraski':/пропис/.test(q)?'pechat/propisi':/лабиринт/.test(q)?'pechat/labirinty':'';
    if (section) return byPath.get('/'+section+'/bukva-'+slug+'/') || letter;
    return letter;
  }

  /* Без картинки показываем иконку раздела: пустая серая плашка выглядит как баг. */
  var ICONS = {
    'Распечатай и играй': '🖨️',
    'Печать': '🖨️',
    'Раскраски': '🎨',
    'Сказки': '📖',
    'Игры': '🎮',
    'Игра «Буквоша»': '🎮',
    'Полезное': '📄',
    'Буквы': '🔤',
    'Тренажёр чтения': '📚',
    'Тренажёр слияния': '📚',
    'Трекер букв': '✅',
    'Задание на сегодня': '🎯',
    'Цифры': '🔢',
    'Лабиринт': '🧩',
    'Родителям': '👪',
    'English': '🇬🇧'
  };
  var iconFor = function (section) { return ICONS[section] || '📄'; };

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  function render(list, total, q) {
    if (!out) return;
    if(form)form.closest('.hero-panel')?.classList.toggle('has-query',!!q);
    if (!q) {
      out.innerHTML = '';
      if (count) count.hidden = true;
      return;
    }
    var html = list.map(function (r) {
      var thumb = r.i
        ? '<span class="search-results__thumb"><img src="' + esc(r.i) + '" alt="" width="56" height="56" loading="lazy" decoding="async"></span>'
        : '<span class="search-results__thumb search-results__thumb--empty" aria-hidden="true">' + iconFor(r.s) + '</span>';
      return '        <li><a href="' + r.u + '">' + thumb +
        '<span class="search-results__body"><b>' + esc(r.t) + '</b>' +
        '<span class="search-results__desc">' + esc(r.d) + '</span>' +
        '<em class="search-results__sec">' + esc(r.s) + '</em></span></a></li>';
    }).join('\n');
    out.innerHTML = html;
    if (count) {
      count.hidden = false;
      count.textContent = total
        ? 'Результаты · ' + total + (total > list.length ? ' · показаны первые ' + list.length : '')
        : 'Ничего не нашлось. Попробуйте «прописи», «лабиринт» или «Сад слов».';
    }
  }

  function run(q) {
    var phrase = norm(q.slice(0,80));
    if (!phrase) { render([], 0, ''); return; }
    var tokens = phrase.split(' ');
    var top = direct(phrase,tokens);
    // У одиночной буквы «С» и у предлога в «лабиринт с буквой С» разная роль.
    var words = Array.from(new Set(tokens.filter(function (word,i) {
      return i===tokens.length-1 || !/^(?:в|с|на|для|по|из|про|к|за|о)$/.test(word);
    })));
    var letterPage = top && /^\/bukva\/([^/]+)\/$/.exec(top.u);
    var best = top ? words.length : 0;
    var scored = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (top && r.u===top.u) continue;
      if (letterPage) {
        // Учитываем и другие формы («раскраска буквы А»), исключаем союз «а».
        if (r.u.endsWith('/bukva-'+letterPage[1]+'/')) scored.push({r:r,score:1});
        continue;
      }
      var score = 0, matched = 0;
      for (var w = 0; w < words.length; w++) {
        var word = words[w];
        var exact = ' ' + word + ' ';
        if (r.title.includes(exact)) score+=12;
        else if (r.hay.includes(exact)) score+=6;
        else if (word.length>2 && r.title.includes(word)) score+=4;
        else if (word.length>2 && r.hay.includes(word)) score+=2;
        else continue;
        matched++;
      }
      if (!matched || matched<best) continue;
      // Если нашлась вся фраза, совпадения только по «слов» больше не нужны.
      if (matched>best) { best=matched; scored.length=0; }
      if (r.title.includes(' '+phrase+' ')) score+=24;
      if (r.title===' '+phrase+' ') score+=20;
      scored.push({ r: r, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    if (top) scored.unshift({r:top});
    render(scored.slice(0, 30).map(function (x) { return x.r; }), scored.length, q);
  }

  var initial = '';
  try { initial = new URLSearchParams(location.search).get('q') || ''; } catch (e) { /* старые браузеры */ }
  if (input && initial) input.value = initial;
  run(initial);

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(timer);
      var v = input ? input.value.trim() : '';
      try {
        history.replaceState(null, '', v ? '?q=' + encodeURIComponent(v) : location.pathname);
      } catch (e2) { /* приватный режим */ }
      if (typeof window.ym === 'function') window.ym(114364041, 'reachGoal', 'search_submit');
      run(v);
    });
  }
  if (input) {
    var timer = null;
    input.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      var v = input.value.trim();
      timer = setTimeout(function () { run(v); }, 150);
    });
  }
})();
