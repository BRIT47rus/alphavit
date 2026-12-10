/* «Сказка с именем ребёнка и буквой» (/skazki/s-imenem/, 2026-12-10).
   Авторские тексты с подстановкой: {имя}, {Б} / {б} - буква, {Слово} / {слово} - слово
   с буквы из общего списка, {мужской/женский} - глагол по полу героя. Текст строится
   через DOM (textContent), так что имя ребёнка не может сломать разметку. */
(function () {
  var A = window.BUKVOSHA_AZBUKA;
  var form = document.querySelector('[data-tale-form]');
  var out = document.querySelector('[data-tale-out]');
  var textEl = document.querySelector('[data-tale-text]');
  if (!form || !out || !textEl || !A) return;

  var nameEl = form.querySelector('[data-tale-name]');
  var errorEl = form.querySelector('[data-tale-error]');
  var genderEl = form.querySelector('[data-tale-gender]');
  var letterEl = form.querySelector('[data-tale-letter]');
  var plotEl = form.querySelector('[data-tale-plot]');

  var PLOTS = [
    {
      id: 'kruzhok',
      title: 'Волшебный кружок с буквой {Б}',
      paras: [
        'Однажды {имя} {пошёл/пошла} гулять на солнечную поляну. Там, под большим кустом, {нашёл/нашла} блестящий кружок. На нём была нарисована буква {Б}.',
        'Буква подмигнула и тихонько сказала: «Привет, {имя}! Я помогаю всем, кто хочет научиться читать. Давай поищем слова, которые начинаются со мной».',
        'Они пошли по тропинке. Первым в гости пришло слово «{Слово}». «Вот и я!» - отозвалась буква {Б}, и все весело засмеялись. Так {имя} {понял/поняла}, что {б} живёт в самых разных словах.',
        'Вечером {имя} {положил/положила} кружок на подушку, чтобы буква {б} не скучала. Завтра можно снова отправиться на поиски.'
      ]
    },
    {
      id: 'zvezdochka',
      title: 'Ночная звёздочка с буквой {Б}',
      paras: [
        'Ночью, когда все игрушки уже спят, на небе зажглась звёздочка с буквой {Б}. Она очень хотела, чтобы её кто-нибудь заметил.',
        '{имя} {выглянул/выглянула} в окошко и {увидел/увидела} звёздочку. «Привет, звёздочка с буквой {Б}!» - {прошептал/прошептала} {имя}.',
        'Звёздочка засияла ярче и рассказала секрет: буква {б} живёт в каждом слове, которое {имя} знает. Нужно только внимательно послушать.',
        'Звёздочка показала на тёмную комнату и тихо сказала: «Вот {слово}. Мы с ним старые знакомые!»',
        '{имя} {улыбнулся/улыбнулась} и {уснул/уснула}. Звёздочка мигнула в последний раз: до завтра!'
      ]
    },
    {
      id: 'puteshestvie',
      title: 'Путешествие {имя} за буквой {Б}',
      paras: [
        'Утром {имя} {собрал/собрала} рюкзачок: карандаш, листок и любимую книжку. Пора было отправиться на поиски буквы {Б}.',
        '{имя} {встретил/встретила} на тропинке ёжика и спросил: «Знаешь, где живёт буква {б}?» Ёжик задумался и покачал иголками: «Она живёт там, где слово начинается с её звука!»',
        'На поляне {имя} {нашёл/нашла} слово «{Слово}». Буква {б} спряталась в самом начале, как хороший секрет.',
        'Домой {имя} {вернулся/вернулась} с листком, на котором уже красовалась большая буква {Б}. Завтра можно найти ещё одно слово.'
      ]
    }
  ];

  var fill = function (template, ctx) {
    var text = template.replace(/\{([^{}\/]+)\/([^{}\/]+)\}/g, function (_, male, female) {
      return ctx.gender === 'f' ? female : male;
    });
    return text
      .split('{имя}').join(ctx.name)
      .split('{Слово}').join(ctx.wordCap)
      .split('{слово}').join(ctx.word)
      .split('{Б}').join(ctx.letter)
      .split('{б}').join(ctx.letterLow);
  };

  var fillTitle = function (plot, ctx) {
    return fill(plot.title, ctx);
  };

  PLOTS.forEach(function (plot) {
    var opt = document.createElement('option');
    opt.value = plot.id;
    opt.textContent = plot.title.replace('{Б}', '').replace('{имя}', '').replace(/\s+/g, ' ').trim();
    plotEl.appendChild(opt);
  });

  A.LETTERS.forEach(function (entry) {
    var opt = document.createElement('option');
    opt.value = entry.letter;
    opt.textContent = entry.letter + ' - ' + entry.word;
    if (entry.letter === 'Б') opt.selected = true;
    letterEl.appendChild(opt);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = String(nameEl.value || '').trim().slice(0, 20);
    if (!name) {
      errorEl.textContent = 'Напишите имя - оно будет героем сказки.';
      nameEl.focus();
      return;
    }
    errorEl.textContent = '';

    var entry = A.findLetter(letterEl.value) || A.LETTERS[1];
    var plot = PLOTS.filter(function (p) { return p.id === plotEl.value; })[0] || PLOTS[0];
    var ctx = {
      name: name,
      gender: genderEl.value === 'f' ? 'f' : 'm',
      letter: entry.letter,
      letterLow: entry.letter.toLocaleLowerCase('ru-RU'),
      word: entry.word.toLocaleLowerCase('ru-RU'),
      wordCap: entry.word
    };

    textEl.textContent = '';
    var h = document.createElement('h3');
    h.textContent = fillTitle(plot, ctx);
    textEl.appendChild(h);
    plot.paras.forEach(function (para) {
      var p = document.createElement('p');
      p.textContent = fill(para, ctx);
      textEl.appendChild(p);
    });

    out.hidden = false;
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  A.printOut(out);
})();
