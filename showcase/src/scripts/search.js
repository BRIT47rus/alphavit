/* Один локальный поиск для /poisk/ и подсказок в меню. Остальные страницы
   загружают этот файл и индекс только при первом непустом запросе.
   Если индекс недоступен, обычная GET-форма в меню продолжает работать. */
(function init() {
  'use strict';
  if (!window.BUKWOSHA_SEARCH) {
    var script = document.createElement('script');
    script.src = '/js/search-index.js?v=reading-1';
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
  // Для коротких запросов используем только адреса из каталога. Текст
  // запроса никогда не становится адресом или названием результата.
  function collection(paths) {
    var items = Array.from(new Set(paths)).map(function (path) { return byPath.get(path); }).filter(Boolean);
    return items.length ? items : null;
  }
  var pairs = [
    ['б','д','/trenazhor-b-i-d/'], ['п','т','/trenazhor-p-i-t/'],
    ['ш','щ','/trenazhor-sh-i-shch/'], ['е','ё','/trenazhor-e-i-yo/'],
    ['и','й','/trenazhor-i-i-y/'], ['з','в','/trenazhor-z-i-v/']
  ];
  var pairGuide = '/poleznoe/rebenok-putaet-bukvy/';
  function similar(q) {
    var match = /(?:^| )([а-яё]) (?:и |с |или )?([а-яё])(?: |$)/.exec(q);
    if (!match) return null;
    var pair = pairs.find(function (p) {
      return (p[0]===match[1] && p[1]===match[2]) || (p[1]===match[1] && p[0]===match[2]);
    });
    if (!pair && !/пута|различ|отлич|похож/.test(q)) return null;
    return collection([pair && pair[2],pairGuide,'/chto-delat-esli/']);
  }

  // Длительность берём из тех же текстов, что в библиотеке. Для вечерней
  // подборки отдаём приоритет коротким историям с мягким финалом.
  var minutes = window.BUKWOSHA_SEARCH.minutes || {};
  var eveningReads = ['teremok','repka','veter-i-solntse','printsessa-na-goroshine','masha-i-medved','zimovie-zverey'];
  function storyTime(row) {
    var n=minutes[row.u];
    return Number.isInteger(n) && n>0 ? n : 0;
  }
  function storiesFor(q) {
    var night = /(?:на ночь|перед сном|на вечер|ко сну|уснуть)/.test(q);
    var short = /коротк|недолг|небольш/.test(q);
    var duration = /(?:^| )(\d{1,2}) ?мин(?:ут[уыа]?)?(?: |$)/.exec(q);
    if (!/(?:сказк|сказочк|чита|почит|прочесть|рассказ|книжк)/.test(q) || !(night||short||duration)) return null;
    var limit=duration?Number(duration[1]):short||night?5:0;
    var syllables=/по слогам/.test(q);
    var list=rows.filter(function (row) {
      if (!row.u.startsWith('/skazki/') || row.u==='/skazki/moya-kniga/' || !storyTime(row)) return false;
      if (syllables!==row.u.startsWith('/skazki/po-slogam/')) return false;
      return !row.u.startsWith('/skazki/s-dorogami/');
    });
    if (!list.length) return collection([syllables?'/skazki/po-slogam/':'/skazki/']);
    // Указанное название важнее общей подборки. Если сказка длиннее
    // доступного времени, предлагаем изменить лимит, не подменяем название.
    var named=list.filter(function (row) {
      var name=norm(row.t.split(/ [-–—:] | по слогам|:/)[0]);
      return name.length>2 && (' '+q+' ').includes(' '+name+' ');
    });
    if (named.length) list=named;
    function priority(row) {
      var index=eveningReads.indexOf(row.u.split('/').at(-2));
      return night && index>=0 ? index : eveningReads.length;
    }
    return list.filter(function (row) {return storyTime(row)<=limit;}).sort(function (a,b) {
      return priority(a)-priority(b) || storyTime(a)-storyTime(b);
    });
  }

  function suggestions(q) {
    var reading=storiesFor(q);
    if (reading) return reading;
    if (/пута|различ|отлич|похож|^[а-яё] (?:и )?[а-яё]$/.test(q)) {
      var pairList=similar(q);
      if (pairList) return pairList;
      if (/букв/.test(q) && !/цифр|зву/.test(q))return collection([pairGuide,'/chto-delat-esli/'].concat(pairs.map(function (p) {return p[2];})));
    }
    if (/зна[ею]т.*букв|букв.*зна[ею]т/.test(q) && /не (?:чит|мож|уме|получ|склад)|трудно/.test(q)) {
      return collection(['/poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/','/trenazher-sliyaniya/','/trenazher-chteniya/']);
    }
    if (/слог/.test(q) && /не получ|трудно|не уме|не мож/.test(q)) {
      return collection(['/trenazher-sliyaniya/','/poleznoe/chtenie-po-slogam-ne-poluchaetsya/','/trenazher-chteniya/']);
    }
    if (/^(?:мультик|мультфильм) (?:из букв имени|из имени|с именем)$|^именной мульт/.test(q) && byPath.has('/teatr/')) {
      var studio=byPath.get('/teatr/');
      return [{u:'/teatr/#name',t:'Мультик из имени',d:'Посмотрите, как оживают буквы имени, и скачайте видео.',s:'Киностудия',i:studio.i},studio];
    }
    if (/^(?:моя студия|мои мультики|мои фильмы|киностудия|снять мультик|создать мультфильм)$/.test(q)) return collection(['/teatr/','/pervaya-kniga/']);
    if (/^(?:оживить книгу|моя первая книга|создать сказку|сочинить сказку)$/.test(q)) return collection(['/pervaya-kniga/','/teatr/']);
    var age=/(?:^| )([2-7])(?: ([3-7]))? ?(?:года?|лет|годика?)(?: |$)/.exec(q);
    if (age && !/сказк|раскрас|пропис|лабиринт|(?:букв[ауеы]|буквой) [а-яё]$/.test(q)
        && /игр|занят|букв|алфавит|азбук|чтени|читать|научить|подготов|развива|чем занять|^ребенку |^[2-7]/.test(q)) {
      var years=Number(age[1]);
      if(years===2) return collection(['/poleznoe/bukvy-v-2-3-goda/','/igry/najdi-bukvu/','/podbor/']);
      if(years<=4) return collection(['/vozrast/3-4-goda/','/alfavit-online/','/igry/najdi-bukvu/','/raskraski/','/skazki/narodnye/repka/']);
      if(years===5) return collection(['/vozrast/5-6-let/','/trenazher-sliyaniya/','/igry/sobiraem-slova/','/pechat/slogi/','/skazki/po-slogam/']);
      return collection(['/vozrast/6-7-let/','/igry/sobiraem-predlozheniya/','/trenazher-chteniya/','/pechat/teksty/','/skazki/po-slogam/']);
    }
    if (/(букв|азбук|алфавит)/.test(q) && /с нуля|с чего нач|первые букв|начать учить/.test(q)) {
      return collection(['/bukva/','/alfavit-online/','/igry/najdi-bukvu/','/podbor/']);
    }
    return null;
  }

  function direct(q,words) {
    for (var i=0;i<destinations.length;i++) {
      var pair=destinations[i];
      if (pair[0].test(q)) return typeof pair[1]==='string' ? byPath.get(pair[1]) : pair[1];
    }
    // В «с буквой М» предлог «с» не должен определять букву.
    var match=/(?:^| )букв(?:а|у|е|ой|ы) ([а-яё])(?: |$)/.exec(q);
    if (match && /^(?:в|с|у|к|о|и|а)$/.test(match[1]) && /(?:^| )буквы [всукоиа] ./.test(q)) match=null;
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
    if (/^\/(?:vozrast\/|trenazhor-|trenazher-|teatr\/|pervaya-kniga\/|alfavit-online\/)/.test(r.u)) return 'games';
    if (/^(?:Игры|Игра «Буквоша»|Тренажёр|Приключения|Тропа Буквоши)/.test(r.s) || /^\/igry\//.test(r.u)) return 'games';
    return '';
  }

  function lookup(q) {
    var original = norm(q.slice(0,80));
    if (!original) return {rows:[], phrase:''};
    var guided=suggestions(original);
    if (guided) return {rows:guided,phrase:original};
    var phrase = direct(original,original.split(' ')) ? original : original.split(' ').map(correct).join(' ');
    var tokens = phrase.split(' ');
    if (original!==phrase) {
      guided=suggestions(phrase);
      if (guided) return {rows:guided,phrase:phrase,corrected:true};
    }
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
        if (r.u.endsWith('/bukva-'+letterPage[1]+'/') || r.u==='/pechat/slogi/slogi-'+letterPage[1]+'/' ||
            r.u==='/pechat/slogi/tablitsa-'+letterPage[1]+'/') scored.push({r:r,score:1});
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
    return {rows:scored.map(function (x) {return x.r;}), phrase:phrase, corrected:original!==phrase, partial:best<words.length};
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
  var finder = document.querySelector('[data-finder]');
  var again = document.querySelector('[data-find-again]');
  var kinds = document.getElementById('find-kinds');
  var options = document.getElementById('find-options');
  var choices = document.querySelector('[data-find-choices]');
  var more = document.querySelector('[data-find-more]');
  var visible = 30;
  var lastQuery = '';
  var mode = '';
  var headings={letters:'Выберите букву',age:'Сколько лет ребёнку?',pairs:'Какие буквы похожи?',tales:'Сколько времени на сказку?'};

  function toggleGroup(id) {
    mode=id;
    options.hidden=!mode;
    kinds.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-expanded',String(b.dataset.find===mode));
    });
    if (!mode) return;
    document.getElementById('find-heading').textContent=headings[mode];
    choices.replaceChildren();
    choices.dataset.group=mode;
    function choice(label,query) {
      var element=document.createElement('button');
      element.type='button';
      element.textContent=label;
      element.dataset.query=query;
      element.setAttribute('aria-label',query);
      choices.append(element);
    }
    if (mode==='letters') {
      Array.from('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ').forEach(function (c) {
        if (letters.has(c.toLowerCase())) choice(c,'Буква '+c);
      });
    }
    if (mode==='pairs') pairs.forEach(function (pair) {
      if (!byPath.has(pair[2])) return;
      var label=pair[0].toUpperCase()+' и '+pair[1].toUpperCase();
      choice(label,'Путает '+label);
    });
    if (mode==='age') ['2 года','3–4 года','5–6 лет','6–7 лет'].forEach(function (label) {
      choice(label,'Занятия для детей '+label);
    });
    if (mode==='tales') [2,3,5,10].forEach(function (n) {
      choice('До '+n+' мин','Сказка на ночь до '+n+' минут');
    });
    if (options.scrollIntoView) options.scrollIntoView({block:'nearest'});
  }

  function showFinder(hasQuery) {
    if (!finder)return;
    finder.hidden=false;
    again.hidden=!hasQuery;
    again.setAttribute('aria-expanded',String(!hasQuery));
    kinds.hidden=hasQuery;
    toggleGroup('');
  }
  if (finder) {
    again.addEventListener('click',function () {
      kinds.hidden=!kinds.hidden;
      again.setAttribute('aria-expanded',String(!kinds.hidden));
      if(kinds.hidden) toggleGroup('');
    });
    kinds.addEventListener('click',function (e) {
      var b=e.target.closest('button');
      if (b)toggleGroup(mode===b.dataset.find?'':b.dataset.find);
    });
    choices.addEventListener('click',function (e) {
      var b=e.target.closest('button');
      if (!b)return;
      input.value=b.dataset.query;
      selected='';
      visible=30;
      showFinder(true);
      form.requestSubmit();
      again.focus({preventScroll:true});
      form.scrollIntoView?.({block:'start'});
    });
  }
  if (more) more.addEventListener('click',function () {
    var from=visible;
    visible+=30;
    run(input.value);
    out.children[from]?.querySelector('a')?.focus();
  });

  // Перебираем предложенные сказки без повторов до конца списка.
  // Выбор не открывает страницу и ничего не сохраняет на устройстве.
  var pick=document.querySelector('[data-find-story]');
  var remaining=[];
  if(pick)pick.addEventListener('click',function () {
    var last=out.querySelector('.is-pick');
    if (last) {
      last.classList.remove('is-pick');
      last.querySelector('.find-pick-tag').remove();
    }
    if (!remaining.length) remaining=Array.from(out.children);
    if (!remaining.length) return;
    var at=Math.floor(Math.random()*remaining.length);
    if (remaining[at]===last) at=(at+1)%remaining.length;
    var item=remaining.splice(at,1)[0];
    out.prepend(item);
    item.classList.add('is-pick');
    var tag=document.createElement('span');
    tag.className='find-pick-tag';
    tag.textContent='Выбор Буквоши';
    item.querySelector('.search-results__body').prepend(tag);
    pick.querySelector('[data-pick-label]').textContent='Ещё вариант';
    var announce=document.createElement('span');
    announce.className='visually-hidden';
    announce.textContent=' Выбор Буквоши — '+item.querySelector('b').textContent;
    count.querySelector('.visually-hidden')?.remove();
    count.append(announce);
    if(item.getBoundingClientRect().bottom>window.innerHeight)pick.scrollIntoView?.({block:'start'});
  });

  // Classify locally on explicit searches only. Store just the pending code
  // until the optional audience module has finished loading.
  function report(result) {
    if (!result.phrase) return;
    var code='search:found';
    if (!result.rows.length || result.partial) {
      var formats = {paint:/раскрас/,trace:/пропис/,book:/сказк|сказоч/,game:/игр/,riddle:/загад/,print:/печат/};
      var topics = {
        dino:/динозавр/,space:/космос|планет|ракет|космич/,robots:/робот/,unicorn:/единорог/,
        princess:/принцесс/,auto:/машин|транспорт|автомоб|самолет|поезд|автобус/,
        animals:/животн|звер|котик|котен|кошк|собак|заяц|зайчик|лисичк|птиц/,
        season:/времен[а]? года|зим[ауы]|весн|лето|осен/,holiday:/нов[а-я]* год|праздник|день рождения/,
        sea:/морск|море|рыбк/,nature:/природ|растен|дерев|цветок/,food:/фрукт|овощ|ягод|еда/,
        chess:/шахмат/,music:/музык|песн|нот[аы]/,english:/англ|english/,
        math:/математ|цифр|счет|счита|числ|сложени|вычитан/,logic:/логик|логич/,
        crossword:/кроссворд/,tongue:/скороговор/,sound:/зву[кч]|логопед/,syllable:/слог/,
        letter:/букв|алфавит|азбук/,read:/чтени|читать/
      };
      var match=function (list,other) {
        return Object.keys(list).find(function (id) {return list[id].test(result.phrase);}) || other;
      };
      code=(result.rows.length?'partial:':'miss:')+match(formats,'all')+':'+match(topics,'other');
    }
    document.documentElement.dataset.searchCounter=code;
    document.dispatchEvent(new window.Event('search:submitted'));
  }

  function run(q, submitted) {
    if (!out) return;
    var result = lookup(q);
    if (submitted) report(result);
    var matches = result.rows;
    if (q!==lastQuery) {
      selected='';
      visible=30;
      lastQuery=q;
    }
    showFinder(!!result.phrase);
    if (filters) {
      filters.hidden = !result.phrase;
      filters.querySelectorAll('button').forEach(function (btn) {
        btn.hidden=!!btn.dataset.kind && !matches.some(function (r) {return kind(r)===btn.dataset.kind;});
        btn.setAttribute('aria-pressed', btn.dataset.kind===selected);
      });
      filters.hidden=!result.phrase || new Set(matches.map(kind)).size<2;
    }
    if (correction) {
      correction.hidden = !result.corrected;
      correction.textContent = result.corrected ? 'Искали «'+result.phrase+'»? Применить' : '';
    }
    var list = selected ? matches.filter(function (r) { return kind(r)===selected; }) : matches;
    if (pick) {
      remaining=[];
      pick.hidden=list.length<2||!list.every(function (row) {return storyTime(row)>0;});
      pick.querySelector('[data-pick-label]').textContent='Выбери сказку';
    }
    if (more) more.hidden=list.length<=visible;
    render(list.slice(0,visible),list.length,result.phrase);
  }
  if (filters) filters.addEventListener('click',function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    selected=btn.dataset.kind;
    visible=30;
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
        '<em class="search-results__sec">' + esc(r.s) + (storyTime(r)?' · около '+storyTime(r)+' мин':'') + '</em></span></a></li>';
    }).join('\n');
    out.innerHTML = html;
    if (count) {
      count.hidden = false;
      count.textContent = total
        ? 'Результаты · ' + total + (total > list.length ? ' · показаны первые ' + list.length : '')
        : selected ? 'В этом разделе совпадений нет. Нажмите «Всё», чтобы поискать в других разделах.'
        : /мин/.test(q)&&/сказк|чита/.test(q) ? 'На это время сказок пока нет. Попробуйте выбрать чуть больше минут.'
        : 'Совпадений нет. Попробуйте выбрать занятие по картинкам.';
      if (!total && !selected && finder) {
        kinds.hidden=false;
        again.setAttribute('aria-expanded','true');
      }
    }
  }

  var initial = '';
  try { initial = new URLSearchParams(location.search).get('q') || ''; } catch (e) { /* старые браузеры */ }
  if (input && initial) input.value = initial.slice(0,80);
  run(input ? input.value : '',!!initial);

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(timer);
      var v = input ? input.value.trim() : '';
      try {
        history.replaceState(null, '', v ? '?q=' + encodeURIComponent(v) : location.pathname);
      } catch (e2) { /* приватный режим */ }
      if (typeof window.ym === 'function') window.ym(114364041, 'reachGoal', 'search_submit');
      run(v,true);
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
          thumbnail(r)+'<b>'+(storyTime(r)?'≈ '+storyTime(r)+' мин · ':'')+esc(r.t)+'</b></a>';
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
