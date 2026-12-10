/* Домашний квест «Найди клад» (/pechat/kvest-naydi-klad/).
   Сборка маршрута происходит только в браузере. В форму не вводятся имя или адрес. */
(function () {
  'use strict';

  var form = document.querySelector('[data-quest-form]');
  var output = document.querySelector('[data-quest-output]');
  var routePreview = document.querySelector('[data-quest-preview]');
  if (!form || !output || !routePreview) return;

  var status = form.querySelector('[data-quest-status]');
  var countEl = form.querySelector('[data-quest-count]');
  var requiredEl = form.querySelector('[data-quest-required]');
  var introEl = output.querySelector('[data-quest-sheet-intro]');
  var setupIntroEl = output.querySelector('[data-quest-setup-intro]');
  var setupListEl = output.querySelector('[data-quest-setup-list]');
  var cardsEl = output.querySelector('[data-quest-cards]');
  var previewTitleEl = routePreview.querySelector('[data-quest-preview-title]');
  var previewCopyEl = routePreview.querySelector('[data-quest-preview-copy]');
  var previewListEl = routePreview.querySelector('[data-quest-preview-list]');
  var themeSelect = form.querySelector('[data-quest-theme]');
  var shuffleButton = routePreview.querySelector('[data-quest-shuffle]');
  var sheetBrandEl = output.querySelector('[data-quest-sheet-brand]');
  var sheetTitleEl = output.querySelector('[data-quest-sheet-title]');
  var setupTitleEl = output.querySelector('[data-quest-setup-title]');
  var sheetFooterEl = output.querySelector('[data-quest-sheet-footer]');
  var customToggle = form.querySelector('[data-quest-custom-toggle]');
  var customFields = form.querySelector('[data-quest-custom]');
  var customName = form.querySelector('[data-quest-custom-name]');
  var customHint = form.querySelector('[data-quest-custom-hint]');
  var currentRoute = [];
  var currentLevel = 'letter';
  var currentTheme = 'pirate';

  var THEMES = {
    pirate: {
      brand: 'Буквоша · карта сокровищ',
      title: 'Найди клад!',
      intro: 'Капитан, следуй по подсказкам — клад ждёт в конце.',
      setupTitle: 'Капитану-взрослому: отрежьте эту полоску',
      setupIntro: 'Отдайте карточку 1 экипажу. Остальные разложите по маршруту:',
      previewTitle: 'Проверьте путь к кладу',
      previewCopy: 'Карточка 1 — стартовая. Стрелками можно поменять маршрут перед печатью.',
      cardFooter: 'Вперёд, кладоискатель! Ищи рядом, ничего не открывай.'
    },
    detective: {
      brand: 'Буквоша · секретное дело',
      title: 'Дело №1: пропавший клад',
      intro: 'Сыщик, собирай улики по подсказкам — след ведёт к кладу.',
      setupTitle: 'Взрослому-напарнику: отрежьте эту записку',
      setupIntro: 'Отдайте карточку 1 сыщику. Остальные разложите по порядку:',
      previewTitle: 'План расследования',
      previewCopy: 'Карточка 1 — начало дела. Стрелками можно поменять порядок до печати.',
      cardFooter: 'Ищи рядом. Ничего не открывай — сыщик действует аккуратно.'
    }
  };
  var treasureNote = form.querySelector('[data-quest-treasure-note]');

  var PLACES = {
    pillow: {
      name: 'Подушка',
      first: 'П',
      syllables: 'ПО-ДУШ-КА',
      emoji: '🛏️',
      place: 'у подушки',
      riddle: 'Я мягкая. На кровати на мне отдыхает голова.'
    },
    shoes: {
      name: 'Обувь',
      first: 'О',
      syllables: 'О-БУВЬ',
      emoji: '👟',
      place: 'рядом с обувью у двери',
      riddle: 'Я жду у двери, чтобы отправиться с тобой гулять.'
    },
    table: {
      name: 'Стол',
      first: 'С',
      syllables: 'СТОЛ',
      emoji: '🖍️',
      place: 'на столе',
      riddle: 'За мной едят, рисуют и собирают конструктор.'
    },
    toy: {
      name: 'Игрушка',
      first: 'И',
      syllables: 'И-ГРУШ-КА',
      emoji: '🧸',
      place: 'рядом с любимой игрушкой',
      riddle: 'Я твой любимый игрушечный друг, которого приятно обнять.'
    },
    bookshelf: {
      name: 'Книжная полка',
      first: 'К',
      syllables: 'КНИЖ-НА-Я ПОЛ-КА',
      emoji: '📚',
      place: 'у нижней книжной полки',
      riddle: 'На мне стоят книжки. Я невысокая, чтобы до них легко дотянуться.'
    },
    armchair: {
      name: 'Кресло',
      first: 'К',
      syllables: 'КРЕС-ЛО',
      emoji: '🪑',
      place: 'на сиденье кресла',
      riddle: 'На мне удобно сидеть, когда читаешь книжку.'
    },
    rug: {
      name: 'Ковёр',
      first: 'К',
      syllables: 'КО-ВЁР',
      emoji: '🟠',
      place: 'у края ковра, не на проходе',
      riddle: 'Я лежу на полу в комнате. Найди карточку у моего края, не на дорожке.'
    },
    blanket: {
      name: 'Плед',
      first: 'П',
      syllables: 'ПЛЕД',
      emoji: '🧣',
      place: 'рядом с пледом',
      riddle: 'Я согреваю, когда хочется укрыться и отдохнуть.'
    },
    fridge: {
      name: 'Холодильник',
      first: 'Х',
      syllables: 'ХО-ЛО-ДИЛЬ-НИК',
      emoji: '🧊',
      place: 'снаружи на холодильнике',
      riddle: 'Внутри у меня хранятся продукты. Ищи снаружи — дверцу открывать не нужно.'
    },
    washer: {
      name: 'Стиральная машина',
      first: 'С',
      syllables: 'СТИ-РАЛЬ-НА-Я МА-ШИ-НА',
      emoji: '🧺',
      place: 'рядом с закрытой стиральной машиной',
      riddle: 'Я помогаю стирать одежду. Ищи рядом, не открывая люк и не нажимая кнопки.'
    }
  };

  var selectedCount = function () {
    return form.querySelectorAll('input[name="place"]:checked').length;
  };

  var selectedStops = function () {
    var stops = form.querySelector('input[name="stops"]:checked');
    return stops ? Number(stops.value) : 4;
  };

  var selectedLevel = function () {
    var level = form.querySelector('input[name="level"]:checked');
    return level ? level.value : 'letter';
  };

  var selectedTheme = function () {
    return themeSelect && THEMES[themeSelect.value] ? themeSelect.value : 'pirate';
  };

  var customPlace = function () {
    var name = String(customName && customName.value || '').trim();
    var firstLetter = name.match(/[А-ЯЁ]/i);
    return {
      name: name,
      first: firstLetter ? firstLetter[0].toLocaleUpperCase('ru-RU') : name.charAt(0).toLocaleUpperCase('ru-RU'),
      emoji: '🔎',
      place: 'рядом с «' + name + '»',
      riddle: String(customHint && customHint.value || '').trim(),
      custom: true
    };
  };

  var updateCount = function () {
    var count = selectedCount();
    var required = selectedStops();
    var extra = form.querySelector('[data-quest-extra]');
    if (customFields) customFields.hidden = !customToggle || !customToggle.checked;
    countEl.textContent = String(count);
    requiredEl.textContent = String(required);
    if (count === required) {
      status.textContent = 'Отлично — мест достаточно. При сборке маршрут перемешается.';
    } else if (count < required) {
      status.textContent = 'Выбрано ' + count + ' из ' + required + '. Добавьте ещё ' + (required - count) + ' ' + (required - count === 1 ? 'место' : 'места') + '.';
      if (required === 5 && extra) extra.open = true;
    } else {
      status.textContent = 'Выбрано ' + count + ' из ' + required + '. Снимите отметку с лишнего места.';
    }
    output.hidden = true;
    routePreview.hidden = true;
  };

  var shuffle = function (items) {
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = items[i];
      items[i] = items[j];
      items[j] = temp;
    }
    return items;
  };

  var addText = function (parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  };

  var makeCard = function (place, index, level, theme) {
    var card = document.createElement('article');
    card.className = 'quest-card';
    card.setAttribute('aria-label', 'Подсказка ' + (index + 1));

    var top = document.createElement('div');
    top.className = 'quest-card__top';
    var number = addText(top, 'span', 'quest-card__number', String(index + 1));
    number.setAttribute('aria-hidden', 'true');
    var icon = addText(top, 'span', 'quest-card__emoji', place.emoji);
    icon.setAttribute('aria-hidden', 'true');
    card.appendChild(top);

    if (place.custom) {
      addText(card, 'p', 'quest-card__prompt', 'Загадка от взрослого');
      addText(card, 'p', 'quest-card__riddle', place.riddle);
    } else if (level === 'letter') {
      addText(card, 'p', 'quest-card__prompt', 'Найди место на букву');
      addText(card, 'p', 'quest-card__letter', place.first);
      addText(card, 'p', 'quest-card__word', place.name);
    } else if (level === 'syllables') {
      addText(card, 'p', 'quest-card__prompt', 'Прочитай по частям');
      addText(card, 'p', 'quest-card__word quest-card__word--syllables', place.syllables);
      addText(card, 'p', 'quest-card__answer', 'Какое это место? Найди его рядом.');
    } else {
      addText(card, 'p', 'quest-card__prompt', 'Отгадай загадку');
      addText(card, 'p', 'quest-card__riddle', place.riddle);
    }
    addText(card, 'p', 'quest-card__footer', theme.cardFooter);
    return card;
  };

  var renderRoutePreview = function (theme) {
    previewTitleEl.textContent = theme.previewTitle;
    previewCopyEl.textContent = theme.previewCopy;
    previewListEl.textContent = '';

    currentRoute.forEach(function (place, index) {
      var item = document.createElement('li');
      item.className = 'quest-route-preview__item';

      var details = document.createElement('div');
      details.className = 'quest-route-preview__place';
      addText(details, 'span', 'quest-route-preview__number', String(index + 1));
      var title = document.createElement('b');
      title.textContent = place.name;
      details.appendChild(title);
      if (place.custom) addText(details, 'small', '', 'ваша подсказка');
      item.appendChild(details);

      var controls = document.createElement('div');
      controls.className = 'quest-route-preview__controls';
      [
        { direction: 'up', label: 'Переместить ' + place.name + ' выше', text: '↑', disabled: index === 0 },
        { direction: 'down', label: 'Переместить ' + place.name + ' ниже', text: '↓', disabled: index === currentRoute.length - 1 }
      ].forEach(function (control) {
        var button = document.createElement('button');
        button.className = 'btn btn--outline quest-route-preview__move';
        button.type = 'button';
        button.textContent = control.text;
        button.setAttribute('aria-label', control.label);
        button.setAttribute('data-quest-move', control.direction);
        button.setAttribute('data-route-index', String(index));
        button.disabled = control.disabled;
        controls.appendChild(button);
      });
      item.appendChild(controls);
      previewListEl.appendChild(item);
    });
  };

  var renderQuest = function () {
    var theme = THEMES[currentTheme];
    var levelNames = { letter: 'подсказки по первым буквам', syllables: 'подсказки по слогам', riddle: 'подсказки-загадки' };
    var hasCustom = currentRoute.some(function (place) { return place.custom; });

    cardsEl.textContent = '';
    setupListEl.textContent = '';
    sheetBrandEl.textContent = theme.brand;
    sheetTitleEl.textContent = theme.title;
    sheetFooterEl.textContent = theme.cardFooter;
    introEl.textContent = theme.intro + ' ' + (currentRoute.length === 4 ? 'Четыре карточки: ' : 'Пять карточек: ') + levelNames[currentLevel] + '. Взрослый может прочитать их вслух.' + (hasCustom ? ' Для своего места используйте свою загадку.' : '');
    setupTitleEl.textContent = theme.setupTitle;
    setupIntroEl.textContent = theme.setupIntro;

    for (var i = 1; i < currentRoute.length; i++) {
      addText(setupListEl, 'li', '', 'Карточка ' + (i + 1) + ' — ' + currentRoute[i - 1].place + '.');
    }
    addText(setupListEl, 'li', '', 'Клад — ' + currentRoute[currentRoute.length - 1].place + '.');
    var prize = String(treasureNote && treasureNote.value || '').trim();
    if (prize) addText(setupListEl, 'li', '', 'Для клада приготовьте: ' + prize + '.');

    currentRoute.forEach(function (place, index) {
      cardsEl.appendChild(makeCard(place, index, currentLevel, theme));
    });
    renderRoutePreview(theme);
    output.hidden = false;
    routePreview.hidden = false;
  };

  form.addEventListener('change', updateCount);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var required = selectedStops();
    var selected = selectedCount();
    if (selected !== required) {
      var noun = required === 4 ? 'места' : 'мест';
      status.textContent = 'Выберите ровно ' + required + ' ' + noun + ' — сейчас выбрано ' + selected + '.';
      var extraPlaces = form.querySelector('[data-quest-extra]');
      if (required === 5 && extraPlaces) extraPlaces.open = true;
      var firstCheckbox = form.querySelector('input[name="place"]');
      if (firstCheckbox) firstCheckbox.focus();
      output.hidden = true;
      routePreview.hidden = true;
      return;
    }

    if (customToggle && customToggle.checked) {
      if (!customName.value.trim()) {
        status.textContent = 'Придумайте короткое название для своего места.';
        customName.focus();
        output.hidden = true;
        routePreview.hidden = true;
        return;
      }
      if (!customHint.value.trim()) {
        status.textContent = 'Добавьте подсказку, чтобы ребёнок понял, куда идти.';
        customHint.focus();
        output.hidden = true;
        routePreview.hidden = true;
        return;
      }
    }

    currentRoute = Array.prototype.map.call(
      form.querySelectorAll('input[name="place"]:checked'),
      function (input) { return input.value === 'custom' ? customPlace() : PLACES[input.value]; }
    );
    currentRoute = shuffle(currentRoute);
    currentLevel = selectedLevel();
    currentTheme = selectedTheme();
    renderQuest();
    routePreview.scrollIntoView({
      behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  });

  previewListEl.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-quest-move]');
    if (!button) return;
    var from = Number(button.getAttribute('data-route-index'));
    var to = from + (button.getAttribute('data-quest-move') === 'up' ? -1 : 1);
    if (to < 0 || to >= currentRoute.length) return;
    var place = currentRoute[from];
    currentRoute.splice(from, 1);
    currentRoute.splice(to, 0, place);
    renderQuest();
    previewTitleEl.focus({ preventScroll: true });
  });

  if (shuffleButton) {
    shuffleButton.addEventListener('click', function () {
      currentRoute = shuffle(currentRoute.slice());
      renderQuest();
      previewTitleEl.focus({ preventScroll: true });
    });
  }

  form.addEventListener('input', function (event) {
    if (event.target === customName || event.target === customHint || event.target === treasureNote) {
      output.hidden = true;
      routePreview.hidden = true;
    }
  });

  updateCount();
})();
