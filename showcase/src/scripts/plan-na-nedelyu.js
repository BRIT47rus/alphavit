/* «План занятий на неделю» (/plan-na-nedelyu/, 2026-12-10).
   Таблица на 7 дней из уже существующих страниц сайта: игры, листы и сказки по возрасту.
   Ротация - по дню недели, без случайности: один и тот же параметр даёт один и тот же план. */
(function () {
  var form = document.querySelector('[data-plan-form]');
  var out = document.querySelector('[data-plan-out]');
  var tableEl = document.querySelector('[data-plan-table]');
  if (!form || !out || !tableEl) return;

  var DAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];

  var PLAN = {
    '3-4': {
      games: [
        ['/igry/shariki/', 'Шарики: лопаем буквы'],
        ['/igry/memory/', 'Мемори: найди пару'],
        ['/igry/risovalka/', 'Рисовалка: обводим буквы'],
        ['/igry/najdi-bukvu/', 'Найди букву'],
        ['/igry/bukva-poteryalas/', 'Буква потерялась'],
        ['/igry/mozaika/', 'Мозаика']
      ],
      sheets: [
        ['/pechat/propisi/', 'Прописи: обвести букву'],
        ['/pechat/labirinty/', 'Лабиринт с буквами'],
        ['/raskraski/', 'Раскраска по букве'],
        ['/pechat/trafarety/', 'Трафареты для вырезания']
      ],
      stories: [
        ['/skazki/narodnye/', 'Народная сказка вслух'],
        ['/skazki/s-imenem/', 'Сказка с именем ребёнка']
      ]
    },
    '5-6': {
      games: [
        ['/igry/najdi-bukvu/', 'Найди букву'],
        ['/igry/sobiraem-slova/', 'Собери слово'],
        ['/igry/zmeyka/', 'Змейка: собираем буквы'],
        ['/igry/tri-v-ryad/', '3 в ряд'],
        ['/uchimsya-chitat-po-slogam/', 'Учимся читать по слогам'],
        ['/igry/risovalka/', 'Рисовалка: обводим буквы']
      ],
      sheets: [
        ['/pechat/slogi/', 'Слоговые таблицы'],
        ['/pechat/propisi/', 'Прописи'],
        ['/pechat/labirinty/', 'Лабиринт с буквами'],
        ['/pechat/golovolomki/', 'Головоломки'],
        ['/pechat/cifry/', 'Цифры и счёт']
      ],
      stories: [
        ['/skazki/narodnye/', 'Народная сказка вслух'],
        ['/skazki/avtorskie/', 'Сказка русского писателя'],
        ['/skazki/s-imenem/', 'Сказка с именем ребёнка']
      ]
    },
    '6-7': {
      games: [
        ['/igry/sobiraem-slova/', 'Собери слово'],
        ['/igry/sobiraem-predlozheniya/', 'Собери предложение'],
        ['/kubiki-zayceva/', 'Кубики Зайцева'],
        ['/trenazher-chteniya/', 'Тренажёр чтения'],
        ['/igry/zmeyka/', 'Змейка: собираем буквы'],
        ['/igry/tri-v-ryad/', '3 в ряд']
      ],
      sheets: [
        ['/pechat/teksty/', 'Тексты для чтения по слогам'],
        ['/pechat/diktanty/', 'Графические диктанты'],
        ['/pechat/golovolomki/', 'Головоломки'],
        ['/pechat/cifry/', 'Счёт до 10']
      ],
      stories: [
        ['/skazki/po-slogam/', 'Сказка по слогам'],
        ['/skazki/zarubezh/', 'Зарубежная классика'],
        ['/skazki/s-imenem/', 'Сказка с именем ребёнка']
      ]
    }
  };

  var link = function (item) {
    var a = document.createElement('a');
    a.href = item[0];
    a.textContent = item[1];
    return a;
  };

  var pick = function (list, i) {
    return list[i % list.length];
  };

  var cell = function (content) {
    var td = document.createElement('td');
    if (typeof content === 'string') {
      td.textContent = content;
    } else {
      td.appendChild(content);
    }
    return td;
  };

  var build = function (age, minutes) {
    var plan = PLAN[age];
    var table = document.createElement('table');
    table.className = 'azbuka-table';

    var caption = document.createElement('caption');
    caption.textContent = 'Неделя для возраста ' + age + ' лет, по ' + minutes + ' минут в день';
    table.appendChild(caption);

    var head = document.createElement('tr');
    ['День', 'Игра на сайте', 'Лист для печати', minutes >= 15 ? 'Сказка или чтение' : '', '✓'].forEach(function (text) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.textContent = text;
      if (text) head.appendChild(th);
    });
    table.appendChild(head);

    DAYS.forEach(function (day, i) {
      var tr = document.createElement('tr');
      var dayCell = document.createElement('th');
      dayCell.scope = 'row';
      dayCell.textContent = day;
      tr.appendChild(dayCell);

      var isRepeat = i === 6;
      if (isRepeat) {
        var repeat = document.createElement('td');
        repeat.colSpan = 2;
        repeat.textContent = 'Повтор недели: вспомните буквы, которые попадались на неделе';
        tr.appendChild(repeat);
        if (minutes >= 15) {
          var repeatStory = document.createElement('td');
          repeatStory.appendChild(link(['/treker-bukv/', 'Отметить буквы в трекере']));
          tr.appendChild(repeatStory);
        }
        tr.appendChild(cell('☐'));
      } else {
        tr.appendChild(cell(link(pick(plan.games, i))));
        tr.appendChild(cell(link(pick(plan.sheets, i))));
        if (minutes >= 15) {
          tr.appendChild(cell(link(pick(plan.stories, i))));
        }
        tr.appendChild(cell('☐'));
      }
      table.appendChild(tr);
    });

    return table;
  };

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var ageEl = form.querySelector('input[name="age"]:checked');
    var minEl = form.querySelector('input[name="minutes"]:checked');
    var age = ageEl ? ageEl.value : '5-6';
    var minutes = minEl ? parseInt(minEl.value, 10) : 15;
    tableEl.textContent = '';
    tableEl.appendChild(build(age, minutes));
    out.hidden = false;
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  var printBtn = out.querySelector('[data-print]');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }
})();
