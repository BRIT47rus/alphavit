/* Логопедия (2026-12-08): /pechat/logopediya/ - хаб + карточки артикуляционной
   гимнастики (2 листа, 16 упражнений) + чистоговорки на звук Р + статьи
   /poleznoe/artikulyacionnaya-gimnastika/ и /poleznoe/postanovka-zvuka-r/.
   Тон статей - мягкий, без диагнозов: занятия дома не заменяют логопеда.
   Данные внутри модуля. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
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

/* ── Лист: карточки гимнастики (8 на лист, 4×2) ── */
const gymSheetBody = (list) => {
  const cards = list.map((ex) => `        <div class="gym__card">
          <p class="gym__name"><span class="gym__emoji" aria-hidden="true">${ex.emoji}</span> ${esc(ex.name)}</p>
          <p class="gym__how">${esc(ex.how)}</p>
          <p class="gym__count">${esc(ex.count)}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Карточки: артикуляционная гимнастика</p>
      <p class="sheet__sub">Вырежьте карточки и выбирайте 5-6 на занятие - перед зеркалом</p>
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
  const description = 'Карточки артикуляционной гимнастики для детей 3-7 лет: упражнения для губ, языка и щёк с описанием и счётом. Вырежьте и занимайтесь перед зеркалом. Бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Карточки артикуляционной гимнастики</h1>
        <p class="lead">Восемь упражнений на листе: губы, язык, щёки и дыхание. Вырежьте карточки, выбирайте 5-6 на занятие - 5 минут перед зеркалом.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Логопедия', gymSheetBody(list), GAME_ROOT, GAME_NOTE)}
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
  const title = 'Логопедические материалы: распечатать | Буквоша';
  const description = 'Печатные материалы для занятий речью дома: карточки артикуляционной гимнастики и чистоговорки на звук Р. Листы А4 бесплатно, с подсказками для родителей.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Логопедия: распечатай и занимайся</h1>
        <p class="lead">Материалы для занятий дома: карточки гимнастики для губ, языка и дыхания и чистоговорки для закрепления звука Р. Пять минут два раза в день.</p>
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
    gymArticle(site),
    rArticle(site),
  ];
}
