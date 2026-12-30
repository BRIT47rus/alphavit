/* Один локальный поиск для /poisk/ и подсказок в меню. Остальные страницы
   загружают этот файл и индекс только при первом непустом запросе.
   Если индекс недоступен, обычная GET-форма в меню продолжает работать. */
(function init() {
  'use strict';
  if (!window.BUKWOSHA_SEARCH) {
    var script = document.createElement('script');
    script.src = '/js/search-index.js';
    script.onload = function () { if (window.BUKWOSHA_SEARCH) init(); };
    script.onerror = function () {
      var status = document.querySelector('[data-search-count]');
      if (status) {
        status.textContent = 'Поиск временно недоступен. Выберите раздел ниже.';
        status.hidden = false;
      }
    };
    document.head.appendChild(script);
    return;
  }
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
    [/^(?:игры|игра|игр|мини игры)$/, '/igry/'],
    [/^сказк[аи]?$/, '/skazki/'],
    [/^(?:печать|распечатать|распечатки)$/, '/pechat/'],
    [/^пропис[ьи]$/, '/pechat/propisi/'],
    [/^лабиринт[ы]?$/, '/pechat/labirinty/'],
    [/^слоги$/, '/pechat/slogi/'],
    [/^раскраск[аи]$/, '/raskraski/'],
    [/^трафареты?$/, '/pechat/trafarety/'],
    [/^(?:достижения|награды|мои успехи)$/, {u:'/tropa/#achievements',t:'Достижения на тропе',d:'Посмотри, какие награды уже есть у котёнка.',s:'Игры',i:'/img/tropa/tropa-prop-house.webp'}],
    [/^(?:оживи слово|ожившие слова|живые слова|слова оживают)$/, {u:'/priklyucheniya/#chudo',t:'Оживи слово в саду',d:'Собери слово КОТ, ДОЖДЬ, ЛУНА или БАБОЧКА и посмотри, что случится.',s:'Приключения',i:'/img/adventure/idle00.webp'}],
    [/^(?:буквоша и друзья|играть с друзьями|герои мультфильма|рыжуля|лёдик|ледик|умка|бублик)$/, '/multfilmy/'],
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
    if (!letter || (words.length>1&&!/букв|пропис|раскрас|лабиринт|повтор|слог/.test(q))) return null;
    var slug=letter.u.split('/')[2];
    if (/слог/.test(q)) return byPath.get('/pechat/slogi/slogi-'+slug+'/') ||
      byPath.get('/pechat/slogi/tablitsa-'+slug+'/') || null;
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


  // Словарь из заголовков. Незаконченное слово и верное слово из описания
  // не исправляем. При нескольких вариантах сохраняем исходный запрос.
  var shortcuts = 'буква буквы комната котенка котенок прописи слоги игры сказки раскраска лабиринт трафарет'.split(' ');
  var vocabulary = new Set(shortcuts);
  var descriptions = new Set();
  rows.forEach(function (r) {
    r.title.split(' ').forEach(function (w) { if (w.length >= 4) vocabulary.add(w); });
    norm(r.d).split(' ').forEach(function (w) { if (w.length >= 4) descriptions.add(w); });
  });
  var dictionary = Array.from(vocabulary);
  function near(a,b) {
    // Одна вставка, пропуск, замена или перестановка соседних букв.
    if (Math.abs(a.length-b.length)>1) return false;
    if (a.length>b.length) return near(b,a);
    var i=0;
    while (i<a.length && a[i]===b[i]) i++;
    if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }
  function correct(word) {
    if (!/^[а-яё]{4,}$/.test(word) || vocabulary.has(word) || descriptions.has(word)) return word;
    var candidate='';
    for (var entry of dictionary) {
      if (entry.startsWith(word)) return word;
      if (!near(word,entry)) continue;
      // Короткое начало слова вроде «кото» не превращаем в «фото».
      if (word.length===4 && word[0]!==entry[0]) continue;
      if (candidate) {
        if (shortcuts.includes(candidate) && !shortcuts.includes(entry)) continue;
        return word;
      }
      candidate=entry;
    }
    return candidate || word;
  }

  function kind(r) {
    if (/^\/(?:pechat|raskraski)\//.test(r.u)) return 'print';
    if (/^\/(?:en\/)?skazki\//.test(r.u)) return 'tales';
    if (/^\/bukva\//.test(r.u)) return 'letters';
    if (/^(?:Игры|Игра «Буквоша»|Тренажёр|Приключения|Тропа Буквоши)/.test(r.s) || /^\/igry\//.test(r.u)) return 'games';
    return '';
  }

  function lookup(q) {
    var original = norm(q.slice(0,80));
    if (!original) return {rows:[], phrase:''};
    var phrase = direct(original,original.split(' ')) ? original : original.split(' ').map(correct).join(' ');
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
        else if (word.length>=2 && r.title.includes(' '+word)) score+=5;
        else if (word.length>2 && r.title.includes(word)) score+=4;
        else if (word.length>2 && r.hay.includes(word)) score+=2;
        else continue;
        matched++;
      }
      if (!matched || matched<best) continue;
      // Если нашлась вся фраза, совпадения только по «слов» больше не нужны.
      if (matched>best) { best=matched; scored.length=0; }
      if (r.title.startsWith(' '+phrase)) score+=8;
      if (r.title.includes(' '+phrase+' ')) score+=24;
      if (r.title===' '+phrase+' ') score+=20;
      scored.push({ r: r, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    if (top) scored.unshift({r:top});
    return {rows:scored.map(function (x) {return x.r;}), phrase:phrase, corrected:original!==phrase};
  }

  function thumbnail(r) {
    return r.i
      ? '<span class="search-results__thumb"><img src="' + esc(r.i) + '" alt="" width="56" height="56" loading="lazy" decoding="async"></span>'
      : '<span class="search-results__thumb search-results__thumb--empty" aria-hidden="true">' + iconFor(r.s) + '</span>';
  }
  var filters = document.querySelector('[data-search-filters]');
  var correction = document.querySelector('[data-correction]');
  var selected = '';
  var timer;

  function run(q) {
    if (!out) return;
    var result = lookup(q);
    var matches = result.rows;
    if (!result.phrase) selected = '';
    if (filters) {
      filters.hidden = !result.phrase;
      filters.querySelectorAll('button').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.dataset.kind===selected);
      });
    }
    if (correction) {
      correction.hidden = !result.corrected;
      correction.textContent = result.corrected ? 'Искали «'+result.phrase+'»? Применить' : '';
    }
    var list = selected ? matches.filter(function (r) { return kind(r)===selected; }) : matches;
    render(list.slice(0,30),list.length,result.phrase);
  }
  if (filters) filters.addEventListener('click',function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    selected=btn.dataset.kind;
    run(input.value);
  });
  if (correction) correction.addEventListener('click',function () {
    input.value=lookup(input.value).phrase;
    input.focus();
    form.requestSubmit();
  });

  function render(list, total, q) {
    if (!out) return;
    if(form)form.closest('.hero-panel')?.classList.toggle('has-query',!!q);
    if (!q) {
      out.innerHTML = '';
      if (count) count.hidden = true;
      return;
    }
    var html = list.map(function (r) {
      return '        <li><a href="' + esc(r.u) + '">' + thumbnail(r) +
        '<span class="search-results__body"><b>' + esc(r.t) + '</b>' +
        '<span class="search-results__desc">' + esc(r.d) + '</span>' +
        '<em class="search-results__sec">' + esc(r.s) + '</em></span></a></li>';
    }).join('\n');
    out.innerHTML = html;
    if (count) {
      count.hidden = false;
      count.textContent = total
        ? 'Результаты · ' + total + (total > list.length ? ' · показаны первые ' + list.length : '')
        : selected ? 'В этом разделе совпадений нет. Нажмите «Всё», чтобы поискать в других разделах.'
        : 'Ничего не нашлось. Попробуйте «прописи», «лабиринт» или «Сад слов».';
    }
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
    input.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { run(input.value.trim()); }, 150);
    });
  }

  document.querySelectorAll('.site-search input[type="search"]').forEach(function (field) {
    var box=document.createElement('div');
    var en=document.documentElement.lang==='en';
    box.id=field.id+'-suggestions';
    box.className='search-suggest';
    box.setAttribute('role','listbox');
    box.setAttribute('aria-label',en?'Suggestions':'Подсказки');
    box.hidden=true;
    field.form.appendChild(box);
    field.setAttribute('role','combobox');
    field.setAttribute('aria-autocomplete','list');
    field.setAttribute('aria-controls',box.id);
    field.setAttribute('aria-expanded','false');
    var active=-1;
    var delay;

    function close() {
      clearTimeout(delay);
      active=-1;
      box.hidden=true;
      field.setAttribute('aria-expanded','false');
      field.removeAttribute('aria-activedescendant');
    }
    function show() {
      close();
      if (document.activeElement!==field || !field.value.trim()) return;
      var result=lookup(field.value);
      var choices=result.rows.slice(0,4);
      if (!choices.length) return;
      var prefix=result.corrected ? '<small role="presentation">'+(en?'Did you mean ':'Похоже на «')+esc(result.phrase)+(en?'?':'»')+'</small>' : '';
      box.innerHTML=prefix+choices.map(function (r,i) {
        return '<a role="option" aria-selected="false" tabindex="-1" id="'+box.id+'-'+i+'" href="'+esc(r.u)+'">'+
          thumbnail(r)+'<b>'+esc(r.t)+'</b></a>';
      }).join('');
      box.hidden=false;
      field.setAttribute('aria-expanded','true');
    }
    // Клик по подсказке не должен теряться из-за blur перед click.
    box.addEventListener('mousedown',function (e) {e.preventDefault();});
    box.addEventListener('click',function () {close();});
    field.addEventListener('blur',close);
    field.addEventListener('focus',show);
    field.addEventListener('input',function (e) {
      close();
      if (!e.isComposing && field.value) delay=setTimeout(show,100);
    });
    field.addEventListener('keydown',function (e) {
      if (e.isComposing) return;
      if (e.key==='ArrowDown' || e.key==='ArrowUp') {
        if (box.hidden) show();
        if (box.hidden) return;
        e.preventDefault();
        var links=box.querySelectorAll('a');
        if (active>=0) links[active].setAttribute('aria-selected','false');
        var last=links.length-1;
        active=e.key==='ArrowDown' ? (active+1)%links.length : active<=0 ? last : active-1;
        links[active].setAttribute('aria-selected','true');
        field.setAttribute('aria-activedescendant',links[active].id);
        links[active].scrollIntoView({block:'nearest'});
      } else if (!box.hidden && e.key==='Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (!box.hidden && e.key==='Enter' && active>=0) {
        e.preventDefault();
        box.querySelectorAll('a')[active].click();
      }
    });
    if (field===document.activeElement) show();
  });
})();
