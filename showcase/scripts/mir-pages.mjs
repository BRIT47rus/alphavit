/* «Мир вокруг» (2026-12-08): /pechat/mir/ - хаб + 3 листа (дни недели,
   циферблат со стрелками для вырезания, карточки животных по слогам) +
   статьи /poleznoe/dni-nedeli/ и /poleznoe/uchim-vremya-chasy/.
   Слоги животных - scripts/syllables.mjs (общий модуль с «Чтением»). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';
import { syllableHtml } from './syllables.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/mir/';
const HUB_CRUMB = { name: 'Мир вокруг', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Дни недели ── */
/* Мягкий перенос (\u00AD) в длинных названиях: «ПОНЕДЕЛЬНИК» и «ВОСКРЕСЕНЬЕ»
   в карточке 4-в-ряд не влезали одной строкой и наезжали на соседнюю (баг 2026-12-08). */
const DAYS = [
  { name: 'ПОНЕ\u00ADДЕЛЬНИК', emoji: '📚', note: 'Начало недели - новые дела' },
  { name: 'ВТОРНИК', emoji: '⚽', note: 'День подвижных игр' },
  { name: 'СРЕДА', emoji: '🎨', note: 'День творчества' },
  { name: 'ЧЕТВЕРГ', emoji: '🎵', note: 'День музыки и песен' },
  { name: 'ПЯТНИЦА', emoji: '🍕', note: 'Скоро выходные' },
  { name: 'СУББОТА', emoji: '🎠', note: 'Гуляний день' },
  { name: 'ВОСКРЕ\u00ADСЕНЬЕ', emoji: '👨‍👩‍👧', note: 'Семейный день' },
];

const daysSheetBody = () => {
  const cards = DAYS.map((d) => `        <div class="day__card">
          <p class="day__emoji" aria-hidden="true">${d.emoji}</p>
          <p class="day__name">${esc(d.name)}</p>
          <p class="day__note">${esc(d.note)}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Дни недели</p>
      <p class="sheet__sub">Семь карточек: вырежьте и выстройте в неделю - от понедельника до воскресенья</p>
      <div class="day__grid">
${cards}
      </div>
      <p class="day__q">Задания: покажи сегодняшний день · покажи завтрашний · сколько дней до субботы?</p>`;
};

/* ── Часы: циферблат + стрелки для вырезания ── */
const clockSvg = (cell) => {
  const size = 100;
  const cx = 50;
  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const r1 = i % 3 === 0 ? 40 : 43;
    const x1 = cx + r1 * Math.sin(a);
    const y1 = cx - r1 * Math.cos(a);
    const x2 = cx + 46 * Math.sin(a);
    const y2 = cx - 46 * Math.cos(a);
    ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#2b2b2b" stroke-width="${i % 3 === 0 ? 1.6 : 0.8}"/>`);
  }
  const nums = [];
  for (let i = 1; i <= 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const x = cx + 35 * Math.sin(a);
    const y = cx - 35 * Math.cos(a) + 2.5;
    nums.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#2b2b2b">${i}</text>`);
  }
  return `<svg viewBox="0 0 ${size} ${size}" style="width:${cell}mm;height:${cell}mm" role="img" aria-label="Циферблат">
    <circle cx="${cx}" cy="${cx}" r="49" fill="#fff" stroke="#2b2b2b" stroke-width="1.6"/>
${ticks.join('\n')}
${nums.join('\n')}
    <circle cx="${cx}" cy="${cx}" r="1.6" fill="#2b2b2b"/>
</svg>`;
};

const handsSvg = () => `<svg viewBox="0 0 60 30" style="width:52mm;height:26mm" role="img" aria-label="Стрелки для вырезания">
  <g fill="none" stroke="#2b2b2b" stroke-width="1.6" stroke-linecap="round">
    <path d="M14,10 L14,26 L11,24 M14,26 L17,24"/>
    <path d="M34,6 L34,26 L31,24 M34,26 L37,24"/>
  </g>
</svg>`;

const clockSheetBody = () => {
  const small = clockSvg(42);
  const blank = clockSvg(42).replace('font-weight="700" fill="#2b2b2b"', 'font-weight="700" fill="#c9c9c9"');
  return `      <p class="sheet__title">Учим время: циферблат</p>
      <p class="sheet__sub">Вырежьте стрелки и закрепите их в центре канцелярской кнопкой</p>
      <div class="clock__row">
        <div class="clock__cell">${clockSvg(56)}</div>
        <div class="clock__cell clock__cell--side">
          <p class="clock__hands-title">Стрелки - вырезать:</p>
          ${handsSvg()}
          <p class="clock__hands-note">короткая - часовая,<br>длинная - минутная</p>
        </div>
      </div>
      <div class="clock__row clock__row--tasks">
        <div class="clock__cell">${small}</div>
        <div class="clock__cell">${blank}</div>
      </div>
      <p class="clock__q">Задания для двух нижних циферблатов: покажи 3 часа · 7 часов · 12 часов · полдень · 6:30</p>`;
};

/* ── Животные: карточки по слогам ── */
const ANIMALS = [
  { emoji: '🐱', word: 'КОШКА' },
  { emoji: '🐶', word: 'СОБАКА' },
  { emoji: '🐴', word: 'ЛОШАДКА' },
  { emoji: '🐮', word: 'КОРОВА' },
  { emoji: '🦊', word: 'ЛИСА' },
  { emoji: '🐺', word: 'ВОЛК' },
  { emoji: '🐰', word: 'ЗАЯЦ' },
  { emoji: '🐿️', word: 'БЕЛКА' },
  { emoji: '🦔', word: 'ЁЖИК' },
  { emoji: '🐘', word: 'СЛОН' },
  { emoji: '🦒', word: 'ЖИРАФ' },
  { emoji: '🐹', word: 'ХОМЯК' },
];

const animalsSheetBody = () => {
  const cards = ANIMALS.map((a) => `        <div class="an__card">
          <p class="an__emoji" aria-hidden="true">${a.emoji}</p>
          <p class="an__word">${syllableHtml(esc(a.word))}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Карточки: животные по слогам</p>
      <p class="sheet__sub">Вырежьте карточки: назови животное, прочитай слово по слогам, посчитай лапы</p>
      <div class="an__grid">
${cards}
      </div>
      <p class="an__q">Задания: кто так говорит («му», «мяу»)? · кто живёт дома, а кто в лесу? · раздели на двухногие и четырёхногие</p>`;
};

const SHEETS = [
  { slug: 'dni-nedeli', title: 'Дни недели: карточки', body: daysSheetBody },
  { slug: 'chasy', title: 'Учим время: циферблат', body: clockSheetBody },
  { slug: 'zhivotnye', title: 'Животные по слогам: карточки', body: animalsSheetBody },
];

const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 4-7 лет: распечатайте лист А4 бесплатно. Карточки для вырезания и задания для занятия без экрана.`;
  const next = SHEETS[SHEETS.indexOf(sheet) + 1];
  const howText = {
    'dni-nedeli': 'Вырежьте семь карточек и выстройте их в ряд - «лесенка недели». Утром находите сегодняшний день: так неделя становится осязаемой, а не абстрактным словом.',
    chasy: 'Сначала стрелки в руках у взрослого: «покажи 3 часа». Двигаем стрелки вместе, считаем по кругу «один, два, двенадцать». Потом ребёнок показывает время сам - и наоборот.',
    zhivotnye: 'Три прохода по каждой карточке: назвать, прочитать по слогам (гласные подсвечены) и посчитать лапы. Карточки склеиваются с чтением и речью сразу.',
  };
  const articleLink = {
    'dni-nedeli': '<a href="/poleznoe/dni-nedeli/">статья «Учим дни недели»</a>',
    chasy: '<a href="/poleznoe/uchim-vremya-chasy/">статья «Учим время по часам»</a>',
    zhivotnye: '<a href="/poleznoe/artikulyacionnaya-gimnastika/">карточки гимнастики</a>',
  };
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Лист А4 для занятия без экрана: карточки и задания для 5-10 минут вместе со взрослым.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Мир вокруг', sheet.body(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквошу»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>${howText[sheet.slug]}</p>
        <p class="subscribe__note">Подробный план - в ${articleLink[sheet.slug]}. Соседние листы раздела: ${SHEETS.filter((s) => s.slug !== sheet.slug).map((s) => `<a href="${BASE}${s.slug}/">${esc(s.title.toLowerCase())}</a>`).join(' и ')}.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nexts">
        <h2 id="nexts">Следующий лист</h2>
        <p><a href="${BASE}${next.slug}/">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/mir/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, карточки для детей а4, мир вокруг для дошкольников, задания для детей распечатать`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/mir/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Мир вокруг: распечатать для детей | Буквоша';
  const description = 'Карточки и листы про мир вокруг: дни недели, часы с стрелками для вырезания и животные по слогам. Листы А4 для занятий 5-10 минут.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Мир вокруг: распечатай</h1>
        <p class="lead">Время, дни недели и животные - первые «научные» темы дошкольника. Карточки, циферблат и задания на листах А4.</p>
      </div>

      <section class="section-card" aria-labelledby="list">
        <h2 id="list">Листы для печати</h2>
        <ul class="pechat-links">
${SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>лист А4 с заданиями</span></a></li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Почему это работает</h2>
        <p>Абстрактное становится осязаемым: неделя - это семь карточек, которые можно переставить; время - это стрелки в руках; животное - это картинка, слово и счёт лап. Всё связывается с уже знакомым: слоги - из <a href="/pechat/slogi/">слоговых таблиц</a>, счёт - из <a href="/poleznoe/schitat-do-10/">счёта до 10</a>.</p>
        <p>Статьи раздела: <a href="/poleznoe/dni-nedeli/">учим дни недели</a> и <a href="/poleznoe/uchim-vremya-chasy/">учим время по часам</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/mir/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'дни недели карточки распечатать, циферблат для детей распечатать, карточки животных по слогам, мир вокруг для дошкольников а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Статья: /poleznoe/dni-nedeli/ ── */
const daysArticle = (site) => {
  const url = '/poleznoe/dni-nedeli/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Дни недели', url }];
  const title = 'Учим дни недели: игры и карточки | Буквоша';
  const description = 'Как выучить дни недели с ребёнком 4-6 лет: календарь-лесенка, 5 игр и карточки для распечатки. Неделя становится осязаемой - без зубрёжки.';
  const faq = [
    {
      q: 'В каком возрасте ребёнок понимает дни недели?',
      a: 'Слово «завтра» осваивается к 4 годам, а «вчера-сегодня-завтра» и порядок недели - к 5-6. Учить дни имеет смысл, когда ребёнок уже уверенно пользуется «завтра» и любит ритуалы (какой сегодня день - стало событием).',
    },
    {
      q: 'Дни недели или сначала времена года?',
      a: 'Дни недели идут раньше: они видны каждый день в режиме семьи (сад - будни, выходные - дом). Времена года растянуты на месяцы и осваиваются позже, через наблюдения.',
    },
    {
      q: 'Ребёнок путает порядок дней. Это нормально?',
      a: 'Да: порядок - это последовательность без опоры. Помогает физическая «лесенка»: семь карточек в ряд, по ним можно ходить пальцем. Ещё лучше - привязка к событиям: «в среду у нас бассейн».',
    },
    {
      q: 'Нужно ли учить, что значит название каждого дня?',
      a: 'Не обязательно. Названия - просто имена, как дни рождения друзей. Этимология («вторник - второй») интересна взрослым, детям хватает порядка и привязки к событиям.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Учим дни недели: без зубрёжки</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> неделя становится понятной, когда её можно потрогать: семь карточек-ступенек, по которым ребёнок ходит пальцем каждое утро. Названия запоминаются сами, через события («в пятницу - печём пиццу»). 📅</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="gotovnost">
        <h2 id="gotovnost">Ребёнок готов, если…</h2>
        <ul>
          <li>уверенно пользуется «сегодня», «завтра», «вчера»;</li>
          <li>любит ритуалы: «какой сегодня день» - приятное утреннее событие;</li>
          <li>считает до 7-10 (не обязательно, но помогает).</li>
        </ul>
        <p>Обычно это 4-5 лет. Раньше - просто живите «сегодня-завтра», неделя подтянется.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="igry">
        <h2 id="igry">Пять игр на неделю</h2>
        <h3>1. «Лесенка недели»</h3>
        <p>Вырежьте <a href="${BASE}dni-nedeli/">семь карточек</a> и выстройте в ряд. Каждое утро ребёнок ставит фишку на сегодняшний день. Вечером - фишка «уезжает» на следующий.</p>
        <h3>2. «События на ступеньках»</h3>
        <p>У каждого дня - своё эмодзи-событие (бассейн, творчество, гости). Ребёнок «планирует» неделю сам: раскладывает картинки событий по дням.</p>
        <h3>3. «Какой день пропал?»</h3>
        <p>Выстройте 7 карточек по порядку, ребёнок закрывает глаза - уберите одну. Угадать пропавший день сложнее, чем цифру: придётся «прокрутить» всю неделю.</p>
        <h3>4. «Вчера - сегодня - завтра»</h3>
        <p>Три тарелочки: карточки раскладываются «что было, что будет». Так неделя перестаёт быть списком и становится движением.</p>
        <h3>5. Неделя из песен</h3>
        <p>Придумайте для каждого дня короткий куплет («в понедельник мы гуляем…») - мелодия запоминает порядок лучше любого списка.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="listy">
        <h2 id="listy">Лист для печати</h2>
        <p>Семь карточек с эмодзи-подсказками - <a href="${BASE}dni-nedeli/">«Дни недели»</a> на листе А4: вырезать, выстроить, играть. Соседний лист раздела - <a href="${BASE}chasy/">циферблат с стрелками</a>: время идёт рука об руку с днями.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Время и счёт в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> счёт и внимание - основа всех игр: неделя ляжет легче на подготовленный счёт. План занятий на месяц - в <a href="/poleznoe/kalendar-zanyatiy-30-dney/">календаре на 30 дней</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}dni-nedeli/">Распечатать карточки</a>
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
          <li><a href="/poleznoe/uchim-vremya-chasy/">Учим время по часам: этапы и игры</a></li>
          <li><a href="/poleznoe/schitat-do-10/">Как научить ребёнка считать до 10</a></li>
          <li><a href="/poleznoe/kalendar-zanyatiy-30-dney/">Календарь занятий на 30 дней</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/dni-nedeli/index.html',
    html: head({
      site, url, title, description,
      keywords: 'учим дни недели для детей, дни недели игры, дни недели карточки распечатать, как объяснить ребёнку дни недели',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Учим дни недели: лесенка, игры и карточки',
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

/* ── Статья: /poleznoe/uchim-vremya-chasy/ ── */
const clockArticle = (site) => {
  const url = '/poleznoe/uchim-vremya-chasy/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Учим время', url }];
  const title = 'Учим время по часам: этапы и игры | Буквоша';
  const description = 'Когда ребёнок готов понимать время по часам: этапы от «ровно час» до минут, игры с самодельным циферблатом и лист А4 для распечатки.';
  const faq = [
    {
      q: 'В каком возрасте дети понимают время по часам?',
      a: 'Ровные часы (стрелка на цифре) - к 5-5,5 годам. Половины и «без пяти» - к 6-7. Часы со стрелками вообще уходит в прошлое, но понимание «стрелка маленькая - это час» остаётся отличной тренировкой счёта до 12.',
    },
    {
      q: 'Электронные часы мешают пониманию времени?',
      a: 'Не мешают, но и не учат: на табло время просто «прочитывается». Механический циферблат показывает, что время - это движение по кругу, и именно его стоит собрать своими руками.',
    },
    {
      q: 'Как сделать учебные часы дома?',
      a: 'Распечатайте наш циферблат, вырежьте стрелки и закрепите их канцелярской кнопкой в центре (подложите ластик или кусочек картона). Стрелки должны крутиться свободно - это половина магии.',
    },
    {
      q: 'Ребёнок называет время «шесть тридцать», но не понимает, сколько это. Нормально?',
      a: 'Нормально: он запомнил формат со взрослой речи. Понятие длительности растёт от опыта: «мультфильм - это 10 минут, а дождаться бабушку - полчаса». Свяжите время с событиями, и цифры оживут.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Учим время по часам</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> время - абстракция, которую нужно «потрогать»: собрать циферблат своими руками, двигать стрелки и связывать часы с жизнью («в три часа - прогулка»). Порядок такой: ровный час → половина → минуты. ⏰</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="gotovnost">
        <h2 id="gotovnost">Ребёнок готов, если…</h2>
        <ul>
          <li>считает до 12 и понимает порядок чисел (не путает «за» и «до»);</li>
          <li>знает, что такое утро, день, вечер и ночь - и как они сменяются;</li>
          <li>умеет считать пятёрками (для этапа «минуты») - или готов учиться.</li>
        </ul>
        <p>Обычно это 5-6 лет. Раньше - часы превращаются в зубрёжку, которая отбивает интерес.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="etapy">
        <h2 id="etapy">Три этапа</h2>
        <h3>Этап 1. Ровный час</h3>
        <p>Только маленькая (часовая) стрелка: она «говорит», который час. Покажите 3, 7, 12 - стрелка на цифре. Игра: «сделай так, чтобы было 5 часов». Задача - стрелка и цифра соединяются в голове.</p>
        <h3>Этап 2. Половина</h3>
        <p>Добавьте большую стрелку: «полшестого» - большая на 6, маленькая между 5 и 6. Самая частая путаница - «полседьмого» и «полшестого»: отсчитывайте от цифры, на которую смотрит большая стрелка.</p>
        <h3>Этап 3. Минуты (6-7 лет)</h3>
        <p>Каждая цифра циферблата - это «пять минут». Считаем пятёрками по кругу: 5, 10, 15… «Без десяти два» = большая стрелка на 10. Это уже математика первого класса - спешить не нужно.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="igry">
        <h2 id="igry">Игры с самодельными часами</h2>
        <ul>
          <li>🕓 <strong>«Покажи мой день».</strong> Взрослый называет событие («завтрак», «прогулка», «мультфильм») - ребёнок выставляет время. Связь «время - событие» важнее точности.</li>
          <li>🔁 <strong>«Верно-неверно».</strong> Взрослый выставляет время и называет: «это 3 часа». Ребёнок проверяет: верно или нет - и исправляет.</li>
          <li>🏃 <strong>«Часы идут».</strong> Двигайте часовую стрелку по кругу со словами «день прошёл - ночь пришла»: полный круг = сутки.</li>
          <li>🎯 <strong>«Ловите момент».</strong> Раз в день - «сколько сейчас на наших часах?» Один вопрос в день работает лучше целого урока.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Лист для печати</h2>
        <p>Циферблат + стрелки для вырезания и два циферблата с заданиями - <a href="${BASE}chasy/">«Учим время: циферблат»</a> на листе А4. Соседний лист - <a href="${BASE}dni-nedeli/">дни недели</a>: дни и часы осваиваются вместе.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Счёт в игре</h2>
        <p>Часы держатся на счёте до 12 и на пятёрках - <a href="/poleznoe/schitat-do-10/">счёт до 10</a> и <a href="/poleznoe/sostav-chisla/">состав числа</a> готовят почву. В <a href="/bukvosha/">«Буквоше»</a> счёт тренируется без тетрадей.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}chasy/">Распечатать циферблат</a>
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
          <li><a href="/poleznoe/dni-nedeli/">Учим дни недели: игры и карточки</a></li>
          <li><a href="/poleznoe/sostav-chisla/">Состав числа до 10: домики, игры и карточки</a></li>
          <li><a href="/poleznoe/chek-list-k-shkole/">Что уметь ребёнку к школе: чек-лист</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/uchim-vremya-chasy/index.html',
    html: head({
      site, url, title, description,
      keywords: 'учим время по часам для детей, как научить ребёнка времени, часы для детей распечатать, циферблат своими руками',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Учим время по часам: этапы от ровного часа до минут',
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

export function mirPages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), daysArticle(site), clockArticle(site)];
}
