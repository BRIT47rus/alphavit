/* Подборка занятий по квизу (/podbor/, 2026-12-08).
   Три вопроса (возраст / буквы / чтение) → набор ссылок на листы, игры и статьи.
   Ответы никуда не отправляются; результат собирается из статических наборов,
   без бэкенда. Стили - переиспользуем .quiz__* из main.css. */

/* Наборы по возрасту: [url, name, note] - ядро подборки. */
var CORE = {
  '2-3': [
    ['/raskraski/', 'Раскраски-азбука', 'от Арбуза до Яблока: раскрашиваем и называем букву'],
    ['/poleznoe/palcikovye-igry/', 'Пальчиковые игры', 'подготовка руки к письму - без карандаша'],
    ['/pechat/knizhki/', 'Книжки-малышки', 'мини-книжка из одного листа: раскрасьте и «почитайте»'],
    ['/pechat/mir/', 'Мир вокруг: дни недели', 'карточки-лесенки для первых знаний'],
    ['/poleznoe/razvivashki-dlya-rebenka-1-5-goda/', 'Развивашки в 1,5-3 года', 'что уже работает в этом возрасте'],
  ],
  '4-5': [
    ['/pechat/propisi/', 'Прописи букв А-Я', 'обводка, строчки и картинка - лист на каждую букву'],
    ['/pechat/labirinty/', 'Лабиринты с буквами', 'проведи котёнка и собери слово'],
    ['/poleznoe/stihi-dlya-bukv/', 'Стихи и загадки для букв', 'образ на букву - запоминается быстрее'],
    ['/igry/najdi-bukvu/', 'Игра «Найди букву»', 'зрительный поиск в игровой форме'],
    ['/pechat/trafarety/', 'Трафареты для вырезания', 'ножницы + буквы = тренировка руки'],
  ],
  '6-7': [
    ['/pechat/slogi/', 'Слоги: таблицы и карточки', '20 складов на листе - читайте по строчкам'],
    ['/pechat/teksty/', 'Тексты по слогам', 'первые тексты, которые ребёнок читает сам'],
    ['/pechat/diktanty/', 'Графические диктанты', 'рука, внимание и счёт клеток - перед школой'],
    ['/pechat/cifry/', 'Цифры и счёт', 'прописи цифр, примеры и домики состава числа'],
    ['/pechat/golovolomki/', 'Головоломки', 'ребусы, кроссворды и судоку для будущих первоклассников'],
  ],
};

/* Добавки по знанию букв. */
var LETTERS = {
  no: [
    ['/alfavit-online/', 'Алфавит онлайн', 'буква звучит вслух - слушаем и узнаём'],
    ['/poleznoe/s-kakih-bukv-nachinat/', 'С каких букв начинать', 'порядок изучения без зубрёжки'],
  ],
  some: [
    ['/poleznoe/trenazher-bukv/', 'Тренажёр буквы', 'одна буква за занятие - дособираем пропущенные'],
    ['/pechat/propisi-po-imeni/', 'Пропись с именем ребёнка', 'свои буквы интереснее чужих'],
  ],
  all: [
    ['/kubiki-zayceva/', 'Кубики Зайцева онлайн', 'складываем слова из слогов'],
    ['/pechat/hodilki/', 'Настольные ходилки', 'читайте слоги на дорожке - игра вдвоём'],
  ],
};

/* Добавки по чтению. */
var READS = {
  no: [
    ['/uchimsya-chitat-po-slogam/', 'Учимся читать по слогам', 'пошаговая статья: от букв к складам'],
    ['/pechat/slogi/sklady-zayceva/', 'Таблица складов по Зайцеву', 'повесьте на стену и читайте парами'],
  ],
  syl: [
    ['/pechat/slogi/kartochki-2-sloga/', 'Карточки слов из 2 слогов', 'разрежьте и соберите АР-БУЗ, РЫ-БА'],
    ['/igry/sobiraem-slova/', 'Игра «Собери слово»', 'те же слова - на экране, с озвучкой'],
  ],
  words: [
    ['/skazki/', 'Сказки для детей', 'читайте вместе - с картинками'],
    ['/poleznoe/mechanicheskoe-chtenie/', 'Механическое чтение', 'читает, но не понимает? что делать'],
  ],
};

(function () {
  'use strict';
  var form = document.querySelector('[data-podbor-form]');
  var status = document.querySelector('[data-podbor-status]');
  var result = document.querySelector('[data-podbor-result]');
  if (!form || !result) return;

  var titleEl = result.querySelector('[data-podbor-title]');
  var textEl = result.querySelector('[data-podbor-text]');
  var listEl = result.querySelector('[data-podbor-list]');
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  function chosen(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function run(restoring) {
    var age = chosen('age');
    var letters = chosen('letters');
    var reads = chosen('reads');
    status.hidden = false;
    if (!age || !letters || !reads) {
      status.textContent = 'Отметьте все три вопроса - тогда подборка соберётся точно.';
      result.hidden = true;
      return;
    }
    status.hidden = true;

    /* Сначала навык, затем дополнительные материалы по возрасту. */
    var seen = {};
    var links = [];
    var push = function (arr) {
      arr.forEach(function (l) {
        if (seen[l[0]]) return;
        seen[l[0]] = 1;
        links.push(l);
      });
    };
    var level = reads !== 'no' ? 'reading' : letters === 'all' ? 'syllables' : 'letters';
    var heading = {
      letters: 'Учимся узнавать буквы',
      syllables: 'Соединяем звуки в слоги',
      reading: reads === 'words' ? 'Читаем и понимаем историю' : 'От слогов к словам'
    };
    push([['/skazki/moya-kniga/?level=' + level, 'Занятие с котёнком', 'три карточки, своя книжка и лист по теме']]);
    if (level === 'syllables') push([['/trenazher-sliyaniya/', 'Тянем дорожку', 'соединяем М и А в МА']]);
    if (level === 'letters') push(LETTERS[letters]);
    if (level !== 'letters') push(READS[reads]);
    if (level !== 'letters') push(LETTERS[letters]);
    push(CORE[age]);

    titleEl.textContent = heading[level];
    textEl.textContent = reads === 'words'
      ? 'Для чтения вместе и обсуждения прочитанного.'
      : 'Можно распечатать задание и поиграть без экрана.';
    listEl.innerHTML = links.slice(0, 8).map(function (l) {
      return '          <li><a href="' + l[0] + '"><b>' + esc(l[1]) + '</b><span>' + esc(l[2]) + '</span></a></li>';
    }).join('\n');
    result.hidden = false;
    if (restoring) return;
    form.dispatchEvent(new CustomEvent('podbor:result',{detail:{age,letters,reads}}));
    if (location.hostname === 'bukwosha.ru' && typeof window.ym === 'function') {
      try { window.ym(114364041, 'reachGoal', 'podbor_result'); } catch (e) { /* пропускаем сбой счётчика */ }
    }
    titleEl.focus({preventScroll:true});
    result.scrollIntoView({ block: 'start' });
  }

  // При отключённом JS кнопка не должна отправлять ответы в строке запроса.
  form.querySelector('[data-podbor-go]').addEventListener('click', function () { run(false); });
  form.addEventListener('submit', function (e) { e.preventDefault(); run(false); });
  form.addEventListener('podbor:restore', function () { run(true); });
})();
