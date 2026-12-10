/* Навигатор для родителей: выбор ситуации -> один бережный шаг и ссылки на материалы.
   Все ответы статические и обрабатываются в браузере, без сбора данных. */
(function () {
  'use strict';

  var form = document.querySelector('[data-parent-navigator-form]');
  var result = document.querySelector('[data-parent-navigator-result]');
  var status = document.querySelector('[data-parent-navigator-status]');
  if (!form || !result) return;

  var title = result.querySelector('[data-parent-navigator-title]');
  var advice = result.querySelector('[data-parent-navigator-advice]');
  var steps = result.querySelector('[data-parent-navigator-steps]');
  var links = result.querySelector('[data-parent-navigator-links]');

  var PATHS = {
    confusing: {
      title: 'Похожие буквы: сравнить, а не заучивать',
      advice: 'Выберите одну пару и спокойно поищите, чем буквы отличаются. Если ребёнок устал, остановитесь на этом.',
      steps: ['Покажите две буквы рядом и вместе найдите одну заметную деталь.', 'Слепите или обведите буквы пальцем, называя их без спешки.', 'В другой день поищите эти буквы в знакомых словах.'],
      links: [
        ['/poleznoe/rebenok-putaet-bukvy/', 'Ребёнок путает буквы', 'Почему это бывает и какие домашние упражнения попробовать'],
        ['/pechat/paket-po-bukvam/', 'Пакет листов по путаемым буквам', 'Выберите пару букв и распечатайте листы'],
        ['/igry/najdi-bukvu/', 'Игра «Найди букву»', 'Слушаем задание и ищем нужную букву']
      ]
    },
    'letters-reading': {
      title: 'От знакомых букв — к первым слогам',
      advice: 'Знание букв и чтение — разные шаги. Не нужно снова проходить весь алфавит: попробуйте соединить один знакомый согласный с гласным.',
      steps: ['Произнесите протяжный звук, например [м], и плавно добавьте [а].', 'Повторите только 2–3 слога, например МА и МО, без требования читать слово.', 'Если ребёнку интересно, на следующем занятии соберите знакомое короткое слово.'],
      links: [
        ['/poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/', 'Знает буквы, но не читает', 'Пошаговый переход от букв к первому слову'],
        ['/uchimsya-chitat-po-slogam/', 'Слоговое пианино', 'Нажимайте на клавиши и слушайте слоги'],
        ['/pechat/slogi/', 'Таблицы и карточки слогов', 'Можно распечатать и заниматься без экрана']
      ]
    },
    syllables: {
      title: 'Сделайте слог короче и медленнее',
      advice: 'Если слияние не получается, уменьшите шаг. Не просите угадать и не сравнивайте с другими детьми.',
      steps: ['Возьмите один простой слог с уже знакомыми буквами.', 'Сначала протяните согласный, затем добавьте гласный и произнесите слитно.', 'Закончите после нескольких попыток — можно вернуться к этому позже.'],
      links: [
        ['/poleznoe/chtenie-po-slogam-ne-poluchaetsya/', 'Если слоги не складываются', 'Частые причины и что попробовать дома'],
        ['/igry/sobiraem-slova/', 'Игра «Собери слово»', 'Слоги звучат вслух во время игры'],
        ['/pechat/slogi/kartochki-2-sloga/', 'Карточки слов из двух слогов', 'Разрежьте карточки и собирайте слова вместе']
      ]
    },
    tired: {
      title: 'Сначала интерес и пауза',
      advice: 'Не обязательно заканчивать задание. Предложите выбор между двумя короткими занятиями или перенесите его на другой день.',
      steps: ['Спросите, что ребёнок хочет: поиграть, порисовать или послушать историю.', 'Ограничьтесь несколькими минутами и завершите, пока занятие ещё приятно.', 'Хвалите за попытку и совместное время, а не за скорость или число правильных ответов.'],
      links: [
        ['/poleznoe/rebenok-ne-hochet-uchit-bukvy/', 'Если ребёнок не хочет учить буквы', 'Спокойные способы вернуть интерес без давления'],
        ['/zadanie-na-segodnya/', 'Одно задание на сегодня', 'Можно пропустить день — ничего не нужно наверстывать'],
        ['/bukvosha/', 'Открыть игры «Буквоши»', 'Выберите игру вместе, без обязательной последовательности']
      ]
    },
    meaning: {
      title: 'Обсудите прочитанное своими словами',
      advice: 'После короткого текста поговорите о том, что произошло. Не превращайте чтение в опрос: можно начать с собственного впечатления взрослого.',
      steps: ['Выберите небольшой знакомый рассказ или сказку.', 'После чтения спросите, какой момент понравился или удивил.', 'Попросите ребёнка пересказать один эпизод — или перескажите его по очереди.'],
      links: [
        ['/poleznoe/mechanicheskoe-chtenie/', 'Читает, но не понимает смысл', 'Разбор возможных причин и домашних шагов'],
        ['/skazki/', 'Сказки для чтения вместе', 'Выберите короткую или знакомую историю'],
        ['/skazki/po-slogam/', 'Первые сказки по слогам', 'Текст для совместного и самостоятельного чтения']
      ]
    },
    start: {
      title: 'Начните с текущего интереса ребёнка',
      advice: 'Не нужно выбирать идеальную программу. Возраст и знакомые навыки помогут сузить выбор, а первое занятие можно сделать совсем коротким.',
      steps: ['Ответьте на три вопроса о возрасте, буквах и чтении.', 'Выберите из подборки одну игру или один лист, который понравился ребёнку.', 'После занятия отметьте буквы в трекере только если уверены сами.'],
      links: [
        ['/podbor/', 'Подборка занятий', 'Игры, листы и статьи по возрасту и уровню'],
        ['/plan-na-nedelyu/', 'План на неделю', 'Выберите возраст и доступное время'],
        ['/vozrast/', 'Занятия по возрасту', 'Готовые подборки для разных возрастов']
      ]
    }
  };

  function addText(parent, tag, text) {
    var node = document.createElement(tag);
    node.textContent = text;
    parent.appendChild(node);
  }

  function render(path) {
    title.textContent = path.title;
    advice.textContent = path.advice;
    steps.textContent = '';
    links.textContent = '';

    path.steps.forEach(function (step) { addText(steps, 'li', step); });
    path.links.forEach(function (item) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      var name = document.createElement('b');
      var note = document.createElement('span');
      link.href = item[0];
      name.textContent = item[1];
      note.textContent = item[2];
      link.appendChild(name);
      link.appendChild(note);
      li.appendChild(link);
      links.appendChild(li);
    });

    result.hidden = false;
    if (status) status.hidden = true;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    result.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    title.focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var selected = form.querySelector('input[name="challenge"]:checked');
    if (!selected || !PATHS[selected.value]) {
      if (status) {
        status.textContent = 'Сначала выберите ситуацию — тогда подберу следующий шаг.';
        status.hidden = false;
      }
      return;
    }
    render(PATHS[selected.value]);
  });
})();
