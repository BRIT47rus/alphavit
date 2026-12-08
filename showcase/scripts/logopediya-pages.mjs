/* Логопедия (2026-12-08): /pechat/logopediya/ - хаб + карточки артикуляционной
   гимнастики (2 листа, 16 упражнений) + чистоговорки на звук Р + статьи
   /poleznoe/artikulyacionnaya-gimnastika/ и /poleznoe/postanovka-zvuka-r/.
   Тон статей - мягкий, без диагнозов: занятия дома не заменяют логопеда.
   Данные внутри модуля. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, relatedList,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/logopediya/';
const HUB_CRUMB = { name: 'Логопедия: распечатай', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Артикуляционная гимнастика: 16 упражнений ──
   group: 'губы' | 'язык' | 'щёки и дыхание' */
export const EXERCISES = [
  { emoji: '🙋', name: 'Улыбка', group: 'губы', how: 'Растяни губы в широкой улыбке, зубы сомкнуты и не видны. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '💋', name: 'Трубочка', group: 'губы', how: 'Вытяни губы в узкую трубочку, как для поцелуя. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '🚪', name: 'Заборчик', group: 'губы', how: 'Улыбнись так, чтобы были видны верхние и нижние зубы. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '🥁', name: 'Улыбка-трубочка', group: 'губы', how: 'Чередуй: широкая улыбка - узкая трубочка. Движения плавные, под счёт.', count: '8-10 раз' },
  { emoji: '⏰', name: 'Часики', group: 'язык', how: 'Рот открыт, язык двигается к уголкам рта: тик-так, как маятник.', count: '8-10 раз' },
  { emoji: '🎠', name: 'Качели', group: 'язык', how: 'Рот открыт, язык тянется вверх - к носу, потом вниз - к подбородку.', count: '8-10 раз' },
  { emoji: '🐴', name: 'Лошадка', group: 'язык', how: 'Цокай языком, как копыта лошадки. Верхняя губа спокойная.', count: '10-15 раз' },
  { emoji: '🍄', name: 'Грибок', group: 'язык', how: 'Присоси язык к небу («гриб»), нижняя челюсть тянется вниз. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '🥞', name: 'Лопаточка', group: 'язык', how: 'Широкий расслабленный язык лежит на нижней губе. Держи 5-10 секунд.', count: '5 повторов' },
  { emoji: '⚡', name: 'Иголочка', group: 'язык', how: 'Узкий напряжённый язык вытяни вперёд остриём. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '☕', name: 'Чашечка', group: 'язык', how: 'Широкий язык сложи «чашечкой» и подними к верхней губе. Держи 5 секунд.', count: '5 повторов' },
  { emoji: '🪥', name: 'Чистим зубки', group: 'язык', how: 'Рот открыт, языком «почисти» нижние зубы с внутренней стороны, слева направо.', count: '8 раз' },
  { emoji: '🎈', name: 'Шарик', group: 'щёки и дыхание', how: 'Надуй обе щёки и держи 5 секунд. Потом надувай щёки по очереди.', count: '4-6 раз' },
  { emoji: '💨', name: 'Ветерок', group: 'щёки и дыхание', how: 'Улыбнись, положи широкий язык на нижнюю губу и дуй по центру: «пфф».', count: '5 раз' },
  { emoji: '⚽', name: 'Фокус', group: 'щёки и дыхание', how: 'Положи на нос кусочек бумаги, язык «чашечкой» - выдуй бумажку вверх.', count: '5 раз' },
  { emoji: '😮', name: 'Окошко', group: 'щёки и дыхание', how: 'Открой рот широким «окошком», потом закрой. Челюсть спокойная, без рывков.', count: '8 раз' },
];

const CHISTOGOVORKI_R = [
  'РА-РА-РА - начинается игра.',
  'РО-РО-РО - новое ведро.',
  'РУ-РУ-РУ - катаю шар к двору.',
  'РЫ-РЫ-РЫ - налетели комары.',
  'АР-АР-АР - закипел самовар.',
  'ОР-ОР-ОР - спелый красный помидор.',
  'ИР-ИР-ИР - мой любимый кефир.',
  'УР-УР-УР - у нас с собой зонт и шнур.',
  'ТРА-ТРА-ТРА - встаёт заря.',
  'ТРО-ТРО-ТРО - панцирем облито ведро.',
  'ДРА-ДРА-ДРА - утром в дверь: «Доброе утро!»',
  'ВРА-ВРА-ВРА - быстро прыгать в игру пора.',
];

/* ── Волна логопедии (2026-12-08): чистоговорки на Л, Ш, Ж, С, слова для
   автоматизации Р и Л и два листа дифференциации (Р-Л и С-Ш). Все тексты
   авторские; тон прежний: «домашняя зарядка», не замена логопеда. ── */
const CHISTOGOVORKI_L = [
  'ЛА-ЛА-ЛА - быстро крутится юла.',
  'ЛО-ЛО-ЛО - в доме светло и тепло.',
  'ЛУ-ЛУ-ЛУ - я любуюсь на луну.',
  'ЛЫ-ЛЫ-ЛЫ - вымыты все полы.',
  'ОЛ-ОЛ-ОЛ - упала ложка под стол.',
  'УЛ-УЛ-УЛ - Володя сел на стул.',
  'ИЛ-ИЛ-ИЛ - зелёный крокодил.',
  'ЕЛ-ЕЛ-ЕЛ - весь кисель я доел.',
  'ЕЛЬ-ЕЛЬ-ЕЛЬ - в лесу растёт ель.',
  'ПОЛ-ПОЛ-ПОЛ - я подмёл весь пол.',
];

const CHISTOGOVORKI_SH = [
  'ША-ША-ША - мама моет малыша.',
  'ШО-ШО-ШО - я пишу хорошо.',
  'ШУ-ШУ-ШУ - я письмо пишу.',
  'ШИ-ШИ-ШИ - хороши пироги.',
  'АШ-АШ-АШ - вот карандаш.',
  'УШ-УШ-УШ - в ванной тёплый душ.',
  'ИШ-ИШ-ИШ - где малыш?',
  'ШЕ-ШЕ-ШЕ - шёпот в камыше.',
  'ШАР-ШАР-ШАР - летит воздушный шар.',
  'ШИЛ-ШИЛ-ШИЛ - шапку Шура сшил.',
  'ШЁЛ-ШЁЛ-ШЁЛ - куда ты шёл?',
  'ШЛА-ШЛА-ШЛА - Маша в школу шла.',
];

const CHISTOGOVORKI_ZH = [
  'ЖА-ЖА-ЖА - есть иголки у ежа.',
  'ЖО-ЖО-ЖО - у ежа всё хорошо.',
  'ЖУ-ЖУ-ЖУ - молоко даю ужу.',
  'ЖИ-ЖИ-ЖИ - в мире живут ежи.',
  'ЁЖ-ЁЖ-ЁЖ - очень колкий ёж.',
  'ЖУК-ЖУК-ЖУК - жук жужжит вокруг.',
  'ЖУР-ЖУР-ЖУР - в ручье журчит вода.',
];

const CHISTOGOVORKI_S = [
  'СА-СА-СА - в лесу бегает лиса.',
  'СО-СО-СО - у Сони колесо.',
  'СУ-СУ-СУ - было холодно в лесу.',
  'СЫ-СЫ-СЫ - у сома усы.',
  'АС-АС-АС - у нас дома ананас.',
  'ОС-ОС-ОС - я несу насос.',
  'САД-САД-САД - я иду в сад.',
  'СОН-СОН-СОН - мне приснился сон.',
  'СОК-СОК-СОК - у Сони сок.',
  'САМ-САМ-САМ - я всё сделаю сам.',
];

/* Слова для автоматизации: [группа, слова] */
const SLOVA_R = [
  ['Р в начале', ['РАК', 'РОТ', 'РУКА', 'РЫБА', 'РОЗА', 'РУЧКА', 'РАДИО']],
  ['Р в середине', ['КОРОВА', 'ГОРА', 'ТОРТ', 'КАРТА', 'ГИТАРА', 'ЗАБОР', 'ПЕРО']],
  ['Р в конце', ['ДАР', 'ЖАР', 'ТОПОР', 'ЗВЕРЬ', 'ДВЕРЬ']],
];

const SLOVA_L = [
  ['Л в начале', ['ЛАМПА', 'ЛОСЬ', 'ЛУК', 'ЛЫЖИ', 'ЛОДКА', 'ЛИСА']],
  ['Л в середине', ['СТОЛ', 'ПИЛА', 'ВОЛК', 'МЫЛО', 'ШКОЛА', 'ПОЛКА']],
  ['Л в конце', ['МЕЛ', 'УГОЛ', 'СТУЛ', 'ОРЁЛ']],
];

/* Дифференциация: пары слов, различающихся одним звуком */
const DIFF_R_L = ['РАК - ЛАК', 'РАМА - ЛАМА', 'РОТ - ЛОТ', 'ИГРА - ИГЛА', 'ДАР - ДАЛ', 'ПИР - ПИЛ'];
const DIFF_S_SH = ['КАССА - КАША', 'СУТКИ - ШУТКИ', 'УСЫ - УШИ', 'МИСКА - МЫШКА', 'НАС - НАШ', 'МЫС - МЫШЬ'];

/* ── Лист: карточки гимнастики (8 на лист, 4×2) ── */
const gymSheetBody = (list) => {
  const cards = list.map((ex) => `        <div class="gym__card">
          <p class="gym__name"><span class="gym__emoji" aria-hidden="true">${ex.emoji}</span> ${esc(ex.name)}</p>
          <p class="gym__how">${esc(ex.how)}</p>
          <p class="gym__count">${esc(ex.count)}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Артикуляция</p>
      <p class="sheet__sub">Вырежьте и выбирайте 5-6 на занятие перед зеркалом</p>
      <div class="gym__grid">
${cards}
      </div>`;
};

const KARTOCHKI = [
  { slug: 'kartochni-1', title: 'Артикуляционная гимнастика, часть 1', from: 0, to: 8 },
  { slug: 'kartochni-2', title: 'Артикуляционная гимнастика, часть 2', from: 8, to: 16 },
];

const gymSheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Карточки гимнастики', url }];
  const list = EXERCISES.slice(sheet.from, sheet.to);
  const title = `${sheet.title} — распечатать | Буквоша`;
  const groups = [...new Set(list.map((ex) => ex.group))].join(', ');
  const description = `${sheet.title} для детей 3-7 лет: ${list.length} упражнений (${groups}). Распечатайте А4 и занимайтесь перед зеркалом.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Карточки артикуляционной гимнастики</h1>
        <p class="lead">Восемь упражнений на листе: губы, язык, щёки и дыхание. Вырежьте карточки, выбирайте 5-6 на занятие - 5 минут перед зеркалом.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Логопедия', gymSheetBody(list), null, '')}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с карточками</h2>
        <p>Выберите 5-6 карточек (по одной из каждой группы) и занимайтесь перед зеркалом 5 минут - лучше два раза в день. Взрослый показывает вместе с ребёнком: гимнастика, где взрослый делает сам, идёт втрое охотнее.</p>
        <p>Правило: игра, а не упражнение. «Покажи, как улыбается кот» - работает лучше, чем «выполни движение».</p>
        <p class="subscribe__note">Как выбрать упражнения под звук - в статье <a href="/poleznoe/artikulyacionnaya-gimnastika/">«Артикуляционная гимнастика: правила и упражнения»</a>. Дальше: <a href="/poleznoe/postanovka-zvuka-r/">звук Р дома</a> и <a href="${BASE}chistogovorki-r/">чистоговорки на Р</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/logopediya/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'карточки артикуляционной гимнастики распечатать, артикуляционная гимнастика в картинках, упражнения для языка распечатать, логопедические карточки а4',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Чистоговорки на другие звуки + слова + дифференциация (2026-12-08) ──
   Общий конструктор: лист со строками (чистоговорки, слова или пары) +
   уникальная секция «как заниматься» + перелинковка звуков между собой. */
const soundSheetBody = (title, sub, lines) => {
  const rows = lines.map((l) => `        <p class="chist">${esc(l)}</p>`).join('\n');
  return `      <p class="sheet__title">${esc(title)}</p>
      <p class="sheet__sub">${esc(sub)}</p>
      <div class="chist__list">
${rows}
      </div>`;
};

const soundSheetPage = (site, { slug, h1, lead, title, description, keywords, sheetTitle, sheetSub, lines, howTitle, how, rel }) => {
  const url = `${BASE}${slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: h1, url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(h1)}</h1>
        <p class="lead">${esc(lead)}</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Логопедия', soundSheetBody(sheetTitle, sheetSub, lines), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">${esc(howTitle)}</h2>
        ${how}
        <p class="subscribe__note">Все листы раздела - в <a href="${BASE}">«Логопедии»</a>. Статьи по теме: <a href="/poleznoe/artikulyacionnaya-gimnastika/">гимнастика</a> и <a href="/poleznoe/postanovka-zvuka-r/">звук Р дома</a>.</p>
      </section>

${relatedList(rel)}`;
  return {
    url,
    dist: `pechat/logopediya/${slug}/index.html`,
    html: head({
      site, url, title, description, keywords,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, h1, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const soundPages = (site) => {
  return [
    soundSheetPage(site, {
      slug: 'chistogovorki-l',
      h1: 'Чистоговорки на звук Л',
      lead: 'Когда язык научился подниматься, звук Л закрепляют в слогах и словах. Десять коротких рифмовок - и твёрдое Л, и мягкое Ль.',
      title: 'Чистоговорки на звук Л — распечатать А4 | Буквоша',
      description: 'Чистоговорки на звук Л для детей 4-7 лет: ЛА-ЛА-ЛА, ОЛ-ОЛ-ОЛ. Десять рифмовок для закрепления - и твёрдого Л, и мягкого Ль. Проговаривайте три раза в день.',
      keywords: 'чистоговорки на звук л распечатать, чистоговорки л для детей, автоматизация звука л, ль чистоговорки а4',
      sheetTitle: 'Чистоговорки на звук Л',
      sheetSub: 'Проговори каждую три раза: медленно, потом быстрее',
      lines: CHISTOGOVORKI_L,
      howTitle: 'Как заниматься с чистоговорками на Л',
      how: '<p>Кончик языка поднимается к бугоркам за верхними зубами - покажите это перед зеркалом. Твёрдое Л (ЛА, ЛО, ЛУ) и мягкое Ль (ЕЛЬ) идут в разных строчках: сначала отрабатывайте только твёрдое, мягкое добавляйте на второй неделе.</p><p>Если Л получается «в паре с воздухом» (лямбда с призвуком) - вернитесь к «Лопаточке» и «Качелям» из <a href="/poleznoe/artikulyacionnaya-gimnastika/">гимнастики</a>: язык должен лежать спокойно и широким.</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-r/', 'Чистоговорки на звук Р', 'тот же формат для самого сложного звука'],
        ['/pechat/logopediya/slova-zvuk-l/', 'Слова со звуком Л', 'три столбика слов для автоматизации'],
        ['/pechat/logopediya/diff-r-l/', 'Дифференциация Р и Л', 'пары слов: рак - лак, игра - игла'],
        ['/poleznoe/chistogovorki-i-skorogovorki/', 'Чистоговорки и скороговорки', 'статья о домашних занятиях со звуками'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'chistogovorki-sh',
      h1: 'Чистоговорки на звук Ш',
      lead: 'Шипящий Ш любит широкий язык и «чашечку». Двенадцать рифмовок - от ША-ША-ША до «куда ты шёл?» - для мягкого закрепления без зубрёжки.',
      title: 'Чистоговорки на звук Ш — распечатать А4 | Буквоша',
      description: 'Чистоговорки на звук Ш для детей 4-7 лет: ША-ША-ША, ШАР-ШАР-ШАР. Двенадцать рифмовок для шипящего - проговаривайте медленно, потом быстрее. Лист А4.',
      keywords: 'чистоговорки на звук ш распечатать, чистоговорки ш для детей, шипящие чистоговорки а4, звук ш закрепление',
      sheetTitle: 'Чистоговорки на звук Ш',
      sheetSub: 'Язык широкий, «чашечкой» - проговори три раза',
      lines: CHISTOGOVORKI_SH,
      howTitle: 'Как заниматься с чистоговорками на Ш',
      how: '<p>Секрет Ш - широкий язык, поднятый «чашечкой» к верхней губе. Проверьте подготовку: «Лопаточка» и «Чашечка» из <a href="/poleznoe/artikulyacionnaya-gimnastika/">гимнастики</a> должны получаться легко, иначе звук «съедется» в С.</p><p>Если Ш выходит слишком похоже на С - вернитесь на шаг: подуйте на широкий язык «ветерком» и только потом добавляйте голос в слогах.</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-s/', 'Чистоговорки на звук С', 'свистящий - частая пара для дифференциации'],
        ['/pechat/logopediya/diff-s-sh/', 'Дифференциация С и Ш', 'пары слов: касса - каша, сутки - шутки'],
        ['/pechat/logopediya/chistogovorki-r/', 'Чистоговорки на звук Р', 'самый сложный звук - отдельный лист'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'chistogovorki-zh',
      h1: 'Чистоговорки на звук Ж',
      lead: 'Ж - «звонкий брат» звука Ш: губы и язык те же, но горлышко жужжит. Семь рифмовок с ежами, жуками и журчанием.',
      title: 'Чистоговорки на звук Ж — распечатать А4 | Буквоша',
      description: 'Чистоговорки на звук Ж для детей 4-7 лет: ЖА-ЖА-ЖА - есть иголки у ежа. Семь рифмовок для жужжащего звука. Проговаривайте три раза в день. А4 бесплатно.',
      keywords: 'чистоговорки на звук ж распечатать, чистоговорки ж для детей, звук ж закрепление а4, жужжащие чистоговорки',
      sheetTitle: 'Чистоговорки на звук Ж',
      sheetSub: 'Приложи ладошку к горлышку - оно жужжит',
      lines: CHISTOGOVORKI_ZH,
      howTitle: 'Как заниматься с чистоговорками на Ж',
      how: '<p>Проверка «звонкости»: приложите ладошку ребёнка к своему горлышку и пожужжите - оно дрожит. Так понятна разница между Ш (тихий) и Ж (жужжащий).</p><p>Ж часто появляется сам, когда Ш уже чистый: если Ш ещё «съезжает», сначала закрепите его листом на Ш, и только потом берите этот.</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-sh/', 'Чистоговорки на звук Ш', 'сначала тихая пара, потом звонкая'],
        ['/pechat/logopediya/chistogovorki-l/', 'Чистоговорки на звук Л', 'ещё один «верхний» звук'],
        ['/poleznoe/chistogovorki-i-skorogovorki/', 'Чистоговорки и скороговорки', 'статья: как выбирать звук для занятия'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'chistogovorki-s',
      h1: 'Чистоговорки на звук С',
      lead: 'Свистящий С - первый звук, который различают на слух будущие читатели. Десять рифмовок с лисой, сомом и ананасом.',
      title: 'Чистоговорки на звук С — распечатать А4 | Буквоша',
      description: 'Чистоговорки на звук С для детей 4-7 лет: СА-СА-СА - в лесу бегает лиса. Десять рифмовок для свистящего звука - база и для речи, и для письма. А4 бесплатно.',
      keywords: 'чистоговорки на звук с распечатать, чистоговорки с для детей, свистящие звуки а4, звук с автоматизация',
      sheetTitle: 'Чистоговорки на звук С',
      sheetSub: 'Язык узкий, струя холодная - дуй на ладошку',
      lines: CHISTOGOVORKI_S,
      howTitle: 'Как заниматься с чистоговорками на С',
      how: '<p>Проверка: поднесите ладошку ко рту - на С струя холодная и узкая, как из соломинки. Если воздух тёплый и «по всей ладони» - язык ещё не узкий: помогут «Иголочка» и «Ветерок» из <a href="/poleznoe/artikulyacionnaya-gimnastika/">гимнастики</a>.</p><p>С - база для письма: дети, которые чётко слышат С-З-Ц, реже пропускают буквы в тетради. Поэтому свистящим уделяйте по паре минут даже «просто так», в дороге.</p>',
      rel: [
        ['/pechat/logopediya/diff-s-sh/', 'Дифференциация С и Ш', 'пары слов для различения свистящего и шипящего'],
        ['/pechat/logopediya/chistogovorki-sh/', 'Чистоговорки на звук Ш', 'шипящая пара звука С'],
        ['/poleznoe/fonematicheskiy-sluh-igry/', 'Фонематический слух: 15 игр', 'слышать звуки - играя, без карточек'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'slova-zvuk-r',
      h1: 'Слова со звуком Р',
      lead: 'Автоматизация звука Р: 19 слов в трёх столбиках - Р в начале, в середине и в конце слова. Один столбик - одно короткое занятие.',
      title: 'Слова со звуком Р для автоматизации — распечатать А4 | Буквоша',
      description: 'Слова со звуком Р для автоматизации: 19 слов в трёх столбиках - Р в начале, в середине и в конце слова. Читайте по столбику в день. Лист А4 бесплатно.',
      keywords: 'слова со звуком р, автоматизация звука р в словах, карточки звук р распечатать, слова на букву р для детей',
      sheetTitle: 'Слова со звуком Р',
      sheetSub: 'Читай по столбику: сначала медленно, шёпотом не считается',
      lines: SLOVA_R.flatMap(([group, words]) => [group, ...words]),
      howTitle: 'Как читать слова на Р',
      how: '<p>Начало слова - самый лёгкий вариант: звук «приготовился» заранее. Средина требует переключения (КО-РОВА), конец - самый тонкий (ТОПОР). Отсюда и порядок столбиков.</p><p>Читая, слегка выделяйте Р голосом - как будто слово катится на машинке. И не гонитесь за скоростью: медленное правильное Р полезнее быстрого «французского».</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-r/', 'Чистоговорки на звук Р', 'предыдущий этап: звук в слогах'],
        ['/pechat/logopediya/diff-r-l/', 'Дифференциация Р и Л', 'когда оба звука есть, но путаются'],
        ['/poleznoe/postanovka-zvuka-r/', 'Звук Р дома: этапы', 'статья о «моторчике» и автоматизации'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'slova-zvuk-l',
      h1: 'Слова со звуком Л',
      lead: 'Автоматизация звука Л: 16 слов в трёх столбиках - Л в начале, в середине и в конце. По одному столбику за занятие, шёпот для разминки.',
      title: 'Слова со звуком Л для автоматизации — распечатать А4 | Буквоша',
      description: 'Слова со звуком Л для автоматизации: 16 слов в трёх столбиках - Л в начале, в середине и в конце слова. Читайте по столбику, добавляйте свои слова. А4 бесплатно.',
      keywords: 'слова со звуком л, автоматизация звука л в словах, карточки звук л распечатать, слова на букву л для детей',
      sheetTitle: 'Слова со звуком Л',
      sheetSub: 'Читай по столбику: язык поднимается спокойно, без спешки',
      lines: SLOVA_L.flatMap(([group, words]) => [group, ...words]),
      howTitle: 'Как читать слова на Л',
      how: '<p>Если Л пока «густоват» или заменяется на В (СЫР - «сыв») - вернитесь к гимнастике на неделю: «Качели», «Лопаточка», «Чистим зубки». Слова пойдут легче после неё.</p><p>Добавляйте свои слова с Л из кухни и детской (ЛОЖКА, ЛЕЙКА, ЛЯЛЬКА) - знакомые предметы автоматизируются быстрее карточных.</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-l/', 'Чистоговорки на звук Л', 'предыдущий этап: звук в слогах'],
        ['/pechat/logopediya/diff-r-l/', 'Дифференциация Р и Л', 'пары слов, различающихся одним звуком'],
        ['/poleznoe/artikulyacionnaya-gimnastika/', 'Артикуляционная гимнастика', 'подготовка языка к любому звуку'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'diff-r-l',
      h1: 'Дифференциация Р и Л',
      lead: 'Оба звука уже есть, но путаются? Шесть пар слов, различающихся только Р/Л: читайте парами - и ухо учится ловить разницу на слух.',
      title: 'Дифференциация Р и Л: пары слов — А4 | Буквоша',
      description: 'Дифференциация Р и Л для детей 5-7 лет: шесть пар слов - рак и лак, игра и игла. Читайте парами и ловите разницу. Лист А4 бесплатно для домашнего занятия.',
      keywords: 'дифференциация р и л, пары слов р л, смешение звуков р л, рак лак игра игла распечатать',
      sheetTitle: 'Пары: Р и Л',
      sheetSub: 'Прочитай пару. В каком слове Р, в каком Л? Покажи',
      lines: DIFF_R_L,
      howTitle: 'Как играть с парами',
      how: '<p>Правило: взрослый читает пару (РАК - ЛАК), ребёнок показывает, где Р: поднимает руку, топает или подкладывает карточку-букву. Физический ответ держит внимание лучше устного «тут».</p><p>Затем меняйтесь: ребёнок читает, вы «ошибаетесь» раз из пяти - и пусть он вас ловит. Найденная ошибка взрослого - лучшая награда в этой игре.</p>',
      rel: [
        ['/pechat/logopediya/slova-zvuk-r/', 'Слова со звуком Р', 'автоматизация каждого звука по отдельности'],
        ['/pechat/logopediya/slova-zvuk-l/', 'Слова со звуком Л', 'второй из пары - тоже отдельно'],
        ['/poleznoe/rebenok-putaet-bukvy/', 'Ребёнок путает буквы', 'если путаница уже в буквах, а не звуках'],
      ],
    }),
    soundSheetPage(site, {
      slug: 'diff-s-sh',
      h1: 'Дифференциация С и Ш',
      lead: '«Касса» или «каша»? Шесть пар слов для различения свистящего С и шипящего Ш - классика подготовки к письму, где эти буквы путают чаще всего.',
      title: 'Дифференциация С и Ш: пары слов — А4 | Буквоша',
      description: 'Дифференциация С и Ш для детей 5-7 лет: шесть пар слов - касса и каша, сутки и шутки, усы и уши. Читайте парами, ловите разницу на слух. Лист А4 бесплатно.',
      keywords: 'дифференциация с и ш, пары слов с ш, смешение звуков с ш, касса каша сутки шутки распечатать',
      sheetTitle: 'Пары: С и Ш',
      sheetSub: 'Прочитай пару. Где свистит С, где шипит Ш?',
      lines: DIFF_S_SH,
      howTitle: 'Как играть с парами',
      how: '<p>Сначала - на слух с закрытыми глазами: вы говорите слово, ребёнок поднимает руку «тут Ш» или встаёт «тут С». Только потом подключайте чтение пар с листа.</p><p>Эта пара - страховка перед школой: дети, которые уверенно различают С-Ш на слух, почти не пишут «шобака» и «касса/каша» наоборот в тетради.</p>',
      rel: [
        ['/pechat/logopediya/chistogovorki-s/', 'Чистоговорки на звук С', 'отработка каждого звука по отдельности'],
        ['/pechat/logopediya/chistogovorki-sh/', 'Чистоговорки на звук Ш', 'шипящая половина пары'],
        ['/poleznoe/fonematicheskiy-sluh-igry/', 'Фонематический слух: 15 игр', 'большая подборка игр на различение звуков'],
      ],
    }),
  ];
};

/* ── Лист: чистоговорки на Р ── */
const chistSheetBody = () => {
  const lines = CHISTOGOVORKI_R.map((l) => `        <p class="chist">${paragraphLike(l)}</p>`).join('\n');
  return `      <p class="sheet__title">Чистоговорки на звук Р</p>
      <p class="sheet__sub">Проговори каждую три раза: медленно, потом быстрее</p>
      <div class="chist__list">
${lines}
      </div>`;
};

/* Чистоговорки - короткие, разбивать на слоги не нужно: крупный кегль. */
const paragraphLike = (text) => {
  const escLocal = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escLocal(text);
};

const chistPage = (site) => {
  const url = `${BASE}chistogovorki-r/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Чистоговорки на Р', url }];
  const title = 'Чистоговорки на звук Р — распечатать А4 | Буквоша';
  const description = '12 чистоговорок на звук Р для детей 4-7 лет: РА-РА-РА, ТРА-ТРА-ТРА. Проговаривайте три раза в день - звук закрепляется в речи без зубрёжки. Бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Чистоговорки на звук Р</h1>
        <p class="lead">Когда «моторчик» завёлся, звук Р нужно закрепить в слогах и словах. Чистоговорки - самый короткий путь: три раза в день по 2 минуты.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Логопедия', chistSheetBody(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с чистоговорками</h2>
        <p>Сначала медленно вместе со взрослым, потом ребёнок один, потом быстрее - и последним шагом с движением (хлопки, шаги). Третий день подряд - покажите чистоговорку родственникам: похвала закрепляет звук лучше упражнений.</p>
        <p class="subscribe__note">Этапы звука Р - в статье <a href="/poleznoe/postanovka-zvuka-r/">«Звук Р: упражнения для занятий дома»</a>. Подготовка - <a href="/poleznoe/artikulyacionnaya-gimnastika/">артикуляционная гимнастика</a>.</p>
      </section>`;
  return {
    url,
    dist: 'pechat/logopediya/chistogovorki-r/index.html',
    html: head({
      site, url, title, description,
      keywords: 'чистоговорки на звук р распечатать, чистоговорки р для детей, закрепление звука р дома, логопедические чистоговорки а4',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Чистоговорки на звук Р', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/logopediya/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Логопедия: листы и чистоговорки — распечатать | Буквоша';
  const description = 'Печатные материалы для занятий речью дома: карточки гимнастики, чистоговорки на Р, Л, Ш, Ж и С, слова для автоматизации и пары дифференциации. Листы А4 бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Логопедия: распечатай и занимайся</h1>
        <p class="lead">Материалы для занятий дома: карточки гимнастики, чистоговорки на Р, Л, Ш, Ж и С, слова для автоматизации и пары для дифференциации. Пять минут два раза в день.</p>
      </div>

      <section class="section-card accent-edge--blue" aria-labelledby="l-gym">
        <h2 id="l-gym">Карточки артикуляционной гимнастики</h2>
        <p>16 упражнений на двух листах: вырежьте карточки и выбирайте 5-6 на занятие. Взрослый делает вместе с ребёнком - перед зеркалом.</p>
        <div class="btn-row">
          <a class="btn btn--outline" href="${BASE}kartochni-1/">Карточки, часть 1</a>
          <a class="btn btn--outline" href="${BASE}kartochni-2/">Карточки, часть 2</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="l-chist">
        <h2 id="l-chist"><a href="${BASE}chistogovorki-r/">Чистоговорки на звук Р</a></h2>
        <p>12 коротких рифмовок для закрепления звука: РА-РА-РА, ТРА-ТРА-ТРА. Проговаривайте три раза в день - медленно, потом быстрее.</p>
        <p><a class="btn btn--outline" href="${BASE}chistogovorki-r/">Распечатать</a></p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="l-sounds">
        <h2 id="l-sounds">Чистоговорки на другие звуки</h2>
        <p>Л, Ш, Ж и С - те же листы формата «слог + рифма»: по 7-12 строчек на лист, проговариваются за две минуты.</p>
        <div class="btn-row">
          <a class="btn btn--outline" href="${BASE}chistogovorki-l/">Звук Л</a>
          <a class="btn btn--outline" href="${BASE}chistogovorki-sh/">Звук Ш</a>
          <a class="btn btn--outline" href="${BASE}chistogovorki-zh/">Звук Ж</a>
          <a class="btn btn--outline" href="${BASE}chistogovorki-s/">Звук С</a>
        </div>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="l-slova">
        <h2 id="l-slova">Слова для автоматизации</h2>
        <p>Когда звук выходит в чистоговорках, переходите к словам: три столбика - звук в начале, в середине и в конце слова.</p>
        <div class="btn-row">
          <a class="btn btn--outline" href="${BASE}slova-zvuk-r/">Слова на Р</a>
          <a class="btn btn--outline" href="${BASE}slova-zvuk-l/">Слова на Л</a>
        </div>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="l-diff">
        <h2 id="l-diff">Дифференциация: пары похожих звуков</h2>
        <p>Оба звука есть, но путаются? Пары слов, различающихся одним звуком: РАК - ЛАК, КАССА - КАША. Страховка перед школой: на слух и при чтении.</p>
        <div class="btn-row">
          <a class="btn btn--outline" href="${BASE}diff-r-l/">Пары Р - Л</a>
          <a class="btn btn--outline" href="${BASE}diff-s-sh/">Пары С - Ш</a>
        </div>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="l-art">
        <h2 id="l-art">Статьи по теме</h2>
        <ul>
          <li><a href="/poleznoe/artikulyacionnaya-gimnastika/">Артикуляционная гимнастика: правила, 16 упражнений, как выбрать под звук</a></li>
          <li><a href="/poleznoe/postanovka-zvuka-r/">Звук Р дома: этапы от «моторчика» до чистоговорок - и когда к логопеду</a></li>
          <li><a href="/poleznoe/chistogovorki-i-skorogovorki/">Чистоговорки и скороговорки на звуки Р, Л, Ш, С</a></li>
        </ul>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="l-note">
        <h2 id="l-note">Важно знать</h2>
        <p>Материалы раздела - для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий, ребёнку больше 5,5-6 лет или вас что-то беспокоит - покажите ребёнка специалисту. Диагностика по картинкам из интернета не работает.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/logopediya/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'логопедические материалы распечатать, артикуляционная гимнастика карточки, чистоговорки на р а4, занятия по речи дома',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Карточки гимнастики, часть 1', url: site + BASE + 'kartochni-1/' },
            { '@type': 'ListItem', position: 2, name: 'Карточки гимнастики, часть 2', url: site + BASE + 'kartochni-2/' },
            { '@type': 'ListItem', position: 3, name: 'Чистоговорки на звук Р', url: site + BASE + 'chistogovorki-r/' },
            { '@type': 'ListItem', position: 4, name: 'Чистоговорки на звук Л', url: site + BASE + 'chistogovorki-l/' },
            { '@type': 'ListItem', position: 5, name: 'Чистоговорки на звук Ш', url: site + BASE + 'chistogovorki-sh/' },
            { '@type': 'ListItem', position: 6, name: 'Чистоговорки на звук Ж', url: site + BASE + 'chistogovorki-zh/' },
            { '@type': 'ListItem', position: 7, name: 'Чистоговорки на звук С', url: site + BASE + 'chistogovorki-s/' },
            { '@type': 'ListItem', position: 8, name: 'Слова со звуком Р', url: site + BASE + 'slova-zvuk-r/' },
            { '@type': 'ListItem', position: 9, name: 'Слова со звуком Л', url: site + BASE + 'slova-zvuk-l/' },
            { '@type': 'ListItem', position: 10, name: 'Дифференциация Р и Л', url: site + BASE + 'diff-r-l/' },
            { '@type': 'ListItem', position: 11, name: 'Дифференциация С и Ш', url: site + BASE + 'diff-s-sh/' },
          ],
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Статья «Полезного»: /poleznoe/artikulyacionnaya-gimnastika/ ── */
const gymArticle = (site) => {
  const url = '/poleznoe/artikulyacionnaya-gimnastika/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Артикуляционная гимнастика', url }];
  const title = 'Артикуляционная гимнастика: 16 упражнений | Буквоша';
  const description = 'Артикуляционная гимнастика для детей 3-7 лет: правила занятий, 16 упражнений для губ, языка и дыхания и как выбрать под звук Р, Л или Ш.';
  const faq = [
    {
      q: 'С какого возраста заниматься артикуляционной гимнастикой?',
      a: 'С 3 лет - в игровой форме и по 3-4 упражнения. С 4-5 лет - полноценный комплекс по 5-6 упражнений перед зеркалом. Для малышей важнее не точность, а «поиграть губами и языком» вместе со взрослым.',
    },
    {
      q: 'Нужно ли выполнять все 16 упражнений?',
      a: 'Нет. На занятие берите 5-6 карточек: по одному-два из каждой группы. Полный комплекс - только если его подобрал логопед под конкретный звук.',
    },
    {
      q: 'Как понять, что упражнение делается правильно?',
      a: 'Перед зеркалом: ребёнок видит себя и вас одновременно, и вы делаете вместе с ним. Правильно - значит спокойно, без гримас и усилий: если язык дрожит от натуги, дайте отдохнуть и покажите упражнение проще.',
    },
    {
      q: 'Гимнастика заменяет логопеда?',
      a: 'Нет. Гимнастика - ежедневная зарядка и подготовка. Если звук не появляется после месяца регулярных занятий, ребёнку больше 5,5-6 лет или речь отстаёт заметно - обратитесь к логопеду очно. Диагностика по интернету не работает.',
    },
  ];
  const groups = [
    { id: 'gub', name: 'Губы', edge: 'gold', icon: '💋' },
    { id: 'yazyk', name: 'Язык', edge: 'blue', icon: '👅' },
    { id: 'dihanie', name: 'Щёки и дыхание', edge: 'green', icon: '💨' },
  ];
  const groupSections = groups.map((g) => {
    const list = EXERCISES.filter((ex) => ex.group === g.name.toLowerCase());
    const rows = list.map((ex) => `        <p class="tx-p"><span class="tx-emoji" aria-hidden="true">${ex.emoji}</span> <strong>${esc(ex.name)}.</strong> ${esc(ex.how)} <em>(${esc(ex.count)})</em></p>`).join('\n');
    return `      <section class="section-card accent-edge--${g.edge}" aria-labelledby="${g.id}">
        <h2 id="${g.id}">${g.icon} ${esc(g.name)}</h2>
${rows}
      </section>`;
  }).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Артикуляционная гимнастика для детей</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> артикуляционная гимнастика - это «зарядка для губ и языка». Пять минут перед зеркалом в день делают звуки возможными: сначала органы речи учатся нужным движениям, и только потом звук закрепляется. Ниже 16 упражнений и правила занятий. 🪞</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="rules">
        <h2 id="rules">Пять правил занятий</h2>
        <ol>
          <li><strong>Перед зеркалом.</strong> Ребёнок должен видеть и себя, и вас: вы показываете движение одновременно с ним.</li>
          <li><strong>Игра, а не упражнение.</strong> «Покажи, как трубочка пьёт сок», «а теперь кот улыбается» - названия и сюжеты важнее точности.</li>
          <li><strong>5 минут, два раза в день.</strong> Лучше коротко и регулярно, чем «комплекс» раз в неделю. Занятие заканчивается до скуки.</li>
          <li><strong>Без насилия.</strong> Не получается - значит сегодня не ваш день. Верните упражнение через пару дней, сначала упростив.</li>
          <li><strong>Хвалите за попытку.</strong> «Старался, язык почти дотянулся» - гимнастика должна оставаться удовольствием.</li>
        </ol>
        <p class="subscribe__note">Карточки с этими же упражнениями - на печать: <a href="${BASE}kartochni-1/">часть 1</a> и <a href="${BASE}kartochni-2/">часть 2</a>.</p>
      </section>

${groupSections}

      <section class="section-card accent-edge--purple" aria-labelledby="pod-zvuk">
        <h2 id="pod-zvuk">Какие упражнения для какого звука</h2>
        <ul>
          <li><strong>Звук Р</strong> (позже - статья <a href="/poleznoe/postanovka-zvuka-r/">«Звук Р дома»</a>): «Чашечка», «Грибок», «Лошадка», «Иголочка», «Барабанщик» - язык должен уметь подниматься и дрожать у бугорков за верхними зубами.</li>
          <li><strong>Звуки Л, Ш, Ж, Ч:</strong> «Лопаточка», «Чашечка», «Качели», «Чистим зубки» - широкий язык и верхний подъём.</li>
          <li><strong>Свистящие С, З, Ц:</strong> «Улыбка», «Заборчик», «Иголочка», «Ветерок» - узкий язык и холодная струя.</li>
        </ul>
        <p>Если звук не получается у ребёнка старше 5,5-6 лет после месяца регулярных занятий - сходите к логопеду очно. Это не «сложный ребёнок», а обычная история: у половины первоклассников звук Р ещё «заводится».</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Речь в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> все задания озвучены: ребёнок слышит чистую речь и сам повторяет звуки и слоги. Плюс <a href="/poleznoe/chistogovorki-i-skorogovorki/">чистоговорки и скороговорки</a> на самые сложные звуки.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Распечатать карточки</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/postanovka-zvuka-r/">Звук Р: упражнения для занятий дома</a></li>
          <li><a href="/poleznoe/palcikovye-igry/">Пальчиковые игры для детей 2-5 лет</a></li>
          <li><a href="/poleznoe/multiki-i-rech-rebenka/">Мультики и речь ребёнка 3-5 лет</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/artikulyacionnaya-gimnastika/index.html',
    html: head({
      site, url, title, description,
      keywords: 'артикуляционная гимнастика для детей, упражнения для языка 3-4 года, артикуляционная гимнастика в картинках, логопедическая гимнастика дома',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Артикуляционная гимнастика: правила и 16 упражнений',
          description, inLanguage: 'ru',
          datePublished: ARTICLE_DATE, dateModified: ARTICLE_DATE,
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
        {
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: faq.map((f) => ({
            '@type': 'Question', name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

/* ── Статья «Полезного»: /poleznoe/postanovka-zvuka-r/ ── */
const rArticle = (site) => {
  const url = '/poleznoe/postanovka-zvuka-r/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Звук Р', url }];
  const title = 'Звук Р дома: этапы и упражнения | Буквоша';
  const description = 'Как «завести» звук Р дома: гимнастика, «моторчик», слоги и чистоговорки. Возрастные нормы, чего делать не нужно и когда идти к логопеду.';
  const faq = [
    {
      q: 'В каком возрасте ребёнок должен выговаривать звук Р?',
      a: 'Норма появления - 5-5,5 лет, у многих - к 6. «Картавое» произношение в 3-4 года - вариант нормы: язык ещё не дорос до вибрации. Беспокоиться стоит после 6 лет - тогда пора к логопеду очно.',
    },
    {
      q: 'Можно ли ставить звук Р самостоятельно, механически - зондом или шпателем?',
      a: 'Нет. Механическая постановка - работа специалиста: неудачное давление может навредить. Дома работают только подражание («заведи моторчик») и гимнастика. Если звук не заводится - логопед.',
    },
    {
      q: 'Ребёнок рычит в чистоговорках, но в речи говорит по-старому. Это нормально?',
      a: 'Да, это этап автоматизации: звук сначала появляется «по заказу», а в спонтанной речи закрепляется последним. Нужны ежедневные чистоговорки и мягкие напоминания («скажи красиво»), 2-4 недели обычно хватает.',
    },
    {
      q: 'Почему звук Р такой сложный?',
      a: 'Он требует вибрации кончика языка - движения, которого нет больше нигде в речи. Языку нужны сила и подвижность: поэтому сначала две недели гимнастики («Чашечка», «Грибок», «Лошадка»), и только потом сам звук.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Звук Р: как «завести» дома</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> звук Р - самый поздний и самый сложный в детской речи. Путь такой: гимнастика (2 недели) → «моторчик» → слоги РА-РО-РУ → чистоговорки → самостоятельная речь. Если после 6 лет звук не появился - к логопеду, это обычная и рабочая история. 🚗</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="norma">
        <h2 id="norma">Когда это норма, а когда пора к специалисту</h2>
        <p>«Картавый» или пропущенный Р в 3-4 года - норма: язык физически не готов к вибрации. У многих детей звук «заводится» только к 5,5-6 годам. Не форсируйте раньше времени - обида на «непослушный язык» дороже лишнего месяца ожидания.</p>
        <p>К логопеду - если:</p>
        <ul>
          <li>ребёнку больше 6 лет, а Р по-прежнему отсутствует или горловое;</li>
          <li>кроме Р не получаются ещё несколько звуков, и речь заметно «отстаёт»;</li>
          <li>месяц регулярных занятий дома не сдвинул ничего;</li>
          <li>вас беспокоит что-то ещё - прикус, темп речи, понимание инструкций.</li>
        </ul>
        <p class="subscribe__note">И главное: механические инструменты (зонд, шпатель) дома не используются. Постановка «руками» - работа специалиста.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="etapy">
        <h2 id="etapy">Четыре этапа звука Р</h2>
        <h3>Этап 1. Гимнастика (1-2 недели)</h3>
        <p>Ежедневно 5-6 упражнений из <a href="/poleznoe/artikulyacionnaya-gimnastika/">артикуляционной гимнастики</a>: «Чашечка», «Грибок», «Лошадка», «Иголочка», «Лопаточка». Цель - язык умеет подниматься к бугоркам за верхними зубами и держаться там.</p>
        <h3>Этап 2. «Моторчик»</h3>
        <p>«Барабанщик»: кончик языка за верхними зубами, произносим быстрое «д-д-д-д» - язык должен «отбивать» за бугорками. Потом добавляем «д-д-д-ы»: на «ы» часто завибрирует - это и есть Р. Помогает игра: «заведи мотор самолёта», «порычи как лев».</p>
        <h3>Этап 3. Слоги и слова</h3>
        <p>Прямые слоги: РА, РО, РУ, РЫ - по 5 раз каждое. Затем слова: РАК, РОТ, РУКА, РЫБА, РАДИО. Родитель говорит слог - ребёнок повторяет. Пять минут в день.</p>
        <h3>Этап 4. Чистоговорки и речь</h3>
        <p>Закрепление: чистоговорки «РА-РА-РА», «ТРА-ТРА-ТРА» - у нас есть <a href="${BASE}chistogovorki-r/">лист для печати</a>. Потом считалки и мягкие напоминания в быту: «скажи красиво». Автоматизация занимает 2-4 недели - это нормально.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="oshibki">
        <h2 id="oshibki">Чего делать не нужно</h2>
        <ul>
          <li>❌ Не ругайте за «картавость» - насилие закрепляет привычку прятать речь, а не исправлять звук.</li>
          <li>❌ Не ставьте звук механически (зонд, шпатель) - это работа специалиста.</li>
          <li>❌ Не сравнивайте с другими детьми и не занимайтесь «при всех».</li>
          <li>✅ Делайте коротко, в игре и каждый день - гласные «заводят» звук лучше любых повторов через силу.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы для печати</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${BASE}kartochni-1/"><b>Карточки гимнастики, часть 1</b><span>губы и язык: 8 упражнений</span></a></li>
          <li class="pechat-link"><a href="${BASE}kartochni-2/"><b>Карточки гимнастики, часть 2</b><span>язык и дыхание: 8 упражнений</span></a></li>
          <li class="pechat-link"><a href="${BASE}chistogovorki-r/"><b>Чистоговорки на звук Р</b><span>12 рифмовок для закрепления</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Звуки в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> слова и слоги озвучены записями, а «Пианино слогов» и <a href="/kubiki-zayceva/">склады Зайцева</a> тренируют то, на чём держится звук Р - слоговую работу. Плюс <a href="/poleznoe/chistogovorki-i-skorogovorki/">скороговорки на Р, Л, Ш, С</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Материалы по логопедии</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/artikulyacionnaya-gimnastika/">Артикуляционная гимнастика: правила и 16 упражнений</a></li>
          <li><a href="/poleznoe/chistogovorki-i-skorogovorki/">Чистоговорки и скороговорки на звуки Р, Л, Ш, С</a></li>
          <li><a href="/poleznoe/multiki-i-rech-rebenka/">Мультики и речь ребёнка 3-5 лет</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/postanovka-zvuka-r/index.html',
    html: head({
      site, url, title, description,
      keywords: 'звук р постановка дома, как научить ребёнка говорить р, рычание моторчик упражнения, звук р упражнения 5-6 лет',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Звук Р дома: этапы от «моторчика» до чистоговорок',
          description, inLanguage: 'ru',
          datePublished: ARTICLE_DATE, dateModified: ARTICLE_DATE,
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
        {
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: faq.map((f) => ({
            '@type': 'Question', name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function logopediyaPages(site) {
  return [
    hubPage(site),
    ...KARTOCHKI.map((s) => gymSheetPage(site, s)),
    chistPage(site),
    ...soundPages(site),
    gymArticle(site),
    rArticle(site),
  ];
}
