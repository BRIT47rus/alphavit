/* «Рисуем поэтапно» (2026-12-08): /pechat/poetapno/ - хаб + 3 листа (кошка,
   машинка, снеговик - рисунок собран из SVG-примитивов, каждый шаг = надмножество
   предыдущего) + статьи /poleznoe/kak-narisovat-poetapno/ (6 объектов × 5 шагов)
   и /poleznoe/applikatsii-iz-bumagi/ (идеи из готовых трафаретов). Данные внутри. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/poetapno/';
const HUB_CRUMB = { name: 'Рисуем поэтапно', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Объекты: этапы рисования ──
   Каждый этап - массив SVG-элементов (viewBox 0 0 100 100, stroke #2b2b2b);
   шаг k = первые k этапов, поэтому рисунок «нарастает». */
export const DRAWINGS = [
  {
    slug: 'elka',
    name: 'Ёлочка',
    intro: 'Три яруса, ствол и игрушки - от вершины вниз.',
    steps: [
      ['<polyline points="50,12 38,34 62,34 50,12" fill="none"/>'],
      ['<polyline points="38,34 24,58 76,58 62,34" fill="none"/>'],
      ['<polyline points="24,58 10,86 90,86 76,58" fill="none"/>'],
      ['<rect x="44" y="86" width="12" height="12" fill="none"/>'],
      ['<circle cx="50" cy="8" r="5" fill="none"/>', '<circle cx="50" cy="46" r="4" fill="none"/>', '<circle cx="50" cy="70" r="4" fill="none"/>'],
    ],
  },
  {
    slug: 'domik',
    name: 'Домик',
    intro: 'Стены, крыша, дверь и окно - классический первый рисунок.',
    steps: [
      ['<rect x="20" y="42" width="60" height="40" fill="none"/>'],
      ['<polyline points="16,42 50,14 84,42" fill="none"/>'],
      ['<rect x="42" y="58" width="16" height="24" fill="none"/>'],
      ['<rect x="28" y="52" width="14" height="14" fill="none"/>', '<line x1="35" y1="52" x2="35" y2="66"/>', '<line x1="28" y1="59" x2="42" y2="59"/>'],
      ['<rect x="66" y="20" width="8" height="14" fill="none"/>', '<path d="M70,16 q4,-5 0,-9" fill="none"/>', '<path d="M70,12 q5,-6 -1,-10" fill="none"/>'],
    ],
  },
  {
    slug: 'mashinka',
    name: 'Машинка',
    intro: 'Кузов, колёса, окна и дорога - для любителей техники.',
    steps: [
      ['<polyline points="10,66 10,52 30,52 38,40 66,40 74,52 90,52 90,66 10,66" fill="none"/>'],
      ['<circle cx="26" cy="66" r="8" fill="none"/>', '<circle cx="72" cy="66" r="8" fill="none"/>'],
      ['<polyline points="40,44 64,44 69,51 38,51 40,44" fill="none"/>'],
      ['<circle cx="14" cy="58" r="3" fill="none"/>', '<circle cx="86" cy="58" r="3" fill="none"/>', '<line x1="40" y1="60" x2="56" y2="60"/>'],
      ['<line x1="4" y1="76" x2="96" y2="76"/>', '<line x1="8" y1="82" x2="20" y2="82"/>', '<line x1="84" y1="82" x2="94" y2="82"/>'],
    ],
  },
  {
    slug: 'koshka',
    name: 'Кошка',
    intro: 'Голова, уши, спинка, мордочка и хвост - сидит и ждёт.',
    steps: [
      ['<circle cx="50" cy="32" r="15" fill="none"/>'],
      ['<polyline points="40,23 36,10 48,20" fill="none"/>', '<polyline points="60,23 64,10 52,20" fill="none"/>'],
      ['<path d="M38,44 C30,68 38,82 50,82 C62,82 70,68 62,44" fill="none"/>'],
      ['<circle cx="44" cy="30" r="2"/>', '<circle cx="56" cy="30" r="2"/>', '<polyline points="47,36 50,39 53,36" fill="none"/>', '<line x1="50" y1="39" x2="50" y2="43"/>'],
      ['<line x1="42" y1="38" x2="30" y2="36"/>', '<line x1="42" y1="40" x2="31" y2="42"/>', '<line x1="58" y1="38" x2="70" y2="36"/>', '<line x1="58" y1="40" x2="69" y2="42"/>', '<path d="M62,70 C76,74 80,62 72,58" fill="none"/>'],
    ],
  },
  {
    slug: 'cvetok',
    name: 'Ромашка',
    intro: 'Серединка, лепестки, стебель и листики - подарок маме.',
    steps: [
      ['<circle cx="50" cy="34" r="7" fill="none"/>'],
      ['<circle cx="50" cy="20" r="7" fill="none"/>', '<circle cx="63" cy="27" r="7" fill="none"/>', '<circle cx="63" cy="41" r="7" fill="none"/>', '<circle cx="50" cy="48" r="7" fill="none"/>', '<circle cx="37" cy="41" r="7" fill="none"/>', '<circle cx="37" cy="27" r="7" fill="none"/>'],
      ['<line x1="50" y1="55" x2="50" y2="88"/>'],
      ['<path d="M50,66 C40,62 34,54 32,48 C42,50 48,58 50,64" fill="none"/>', '<path d="M50,76 C60,72 66,64 68,58 C58,60 52,68 50,74" fill="none"/>'],
      ['<polyline points="20,88 36,84 50,88 64,84 80,88" fill="none"/>'],
    ],
  },
  {
    slug: 'snegovik',
    name: 'Снеговик',
    intro: 'Три кома, ведро и метла - зимний любимец.',
    steps: [
      ['<circle cx="50" cy="72" r="20" fill="none"/>'],
      ['<circle cx="50" cy="46" r="14" fill="none"/>'],
      ['<circle cx="50" cy="26" r="10" fill="none"/>'],
      ['<rect x="40" y="10" width="20" height="12" fill="none"/>', '<line x1="36" y1="22" x2="64" y2="22"/>'],
      ['<circle cx="47" cy="24" r="1.6"/>', '<circle cx="53" cy="24" r="1.6"/>', '<polyline points="50,28 58,31 50,31" fill="none"/>', '<circle cx="50" cy="40" r="1.6"/>', '<circle cx="50" cy="48" r="1.6"/>', '<circle cx="50" cy="56" r="1.6"/>', '<line x1="68" y1="86" x2="76" y2="60"/>', '<line x1="76" y1="60" x2="80" y2="50"/>', '<line x1="72" y1="62" x2="84" y2="58"/>'],
    ],
  },
  {
    slug: 'lyagushka',
    name: 'Лягушка',
    intro: 'Два глаза, круглый живот и лапки - квакушка с пруда.',
    steps: [
      ['<circle cx="34" cy="30" r="13" fill="none"/>', '<circle cx="66" cy="30" r="13" fill="none"/>'],
      ['<ellipse cx="50" cy="62" rx="32" ry="26" fill="none"/>'],
      ['<path d="M22,58 C34,70 66,70 78,58" fill="none"/>'],
      ['<circle cx="34" cy="30" r="5" fill="#2b2b2b"/>', '<circle cx="66" cy="30" r="5" fill="#2b2b2b"/>', '<circle cx="44" cy="50" r="2" fill="#2b2b2b"/>', '<circle cx="56" cy="50" r="2" fill="#2b2b2b"/>'],
      ['<path d="M24,80 L12,92" fill="none"/>', '<path d="M24,82 L20,94" fill="none"/>', '<path d="M32,86 L30,96" fill="none"/>', '<path d="M76,80 L88,92" fill="none"/>', '<path d="M76,82 L80,94" fill="none"/>', '<path d="M68,86 L70,96" fill="none"/>'],
    ],
  },
  {
    slug: 'zaychik',
    name: 'Зайчик',
    intro: 'Голова, длинные уши, туловище и хвостик - длинноухий прыгун.',
    steps: [
      ['<circle cx="50" cy="48" r="17" fill="none"/>'],
      ['<ellipse cx="41" cy="18" rx="6" ry="16" fill="none"/>', '<ellipse cx="59" cy="18" rx="6" ry="16" fill="none"/>'],
      ['<ellipse cx="50" cy="78" rx="19" ry="15" fill="none"/>'],
      ['<circle cx="44" cy="46" r="2.2" fill="#2b2b2b"/>', '<circle cx="56" cy="46" r="2.2" fill="#2b2b2b"/>', '<polyline points="46,52 50,56 54,52" fill="none"/>', '<line x1="50" y1="56" x2="50" y2="59"/>'],
      ['<circle cx="71" cy="82" r="5" fill="none"/>', '<ellipse cx="40" cy="92" rx="7" ry="3.5" fill="none"/>', '<ellipse cx="60" cy="92" rx="7" ry="3.5" fill="none"/>', '<line x1="42" y1="51" x2="30" y2="49"/>', '<line x1="42" y1="54" x2="31" y2="57"/>', '<line x1="58" y1="51" x2="70" y2="49"/>', '<line x1="58" y1="54" x2="69" y2="57"/>'],
    ],
  },
  {
    slug: 'ezhik',
    name: 'Ёжик',
    intro: 'Колючая спинка-зигзаг, носик и яблоко - лесной колючка.',
    steps: [
      ['<path d="M22,72 C22,40 80,44 80,72" fill="none"/>'],
      ['<polyline points="22,72 28,58 34,70 40,52 46,68 52,46 58,68 64,52 70,70 76,58 80,72" fill="none"/>'],
      ['<path d="M22,72 C12,70 8,60 18,59" fill="none"/>', '<circle cx="24" cy="64" r="2.4" fill="#2b2b2b"/>'],
      ['<circle cx="10" cy="66" r="2.4" fill="#2b2b2b"/>', '<line x1="18" y1="72" x2="82" y2="72"/>'],
      ['<line x1="30" y1="72" x2="30" y2="80"/>', '<line x1="46" y1="72" x2="46" y2="80"/>', '<line x1="62" y1="72" x2="62" y2="80"/>', '<line x1="74" y1="72" x2="74" y2="80"/>', '<circle cx="52" cy="34" r="7" fill="none"/>', '<path d="M52,27 q4,-6 10,-5" fill="none"/>'],
    ],
  },
  {
    slug: 'babochka',
    name: 'Бабочка',
    intro: 'Крылья-половинки, тельце и усики - симметрия на ладошке.',
    steps: [
      ['<line x1="50" y1="28" x2="50" y2="78"/>'],
      ['<circle cx="50" cy="22" r="5" fill="none"/>'],
      ['<path d="M48,40 C32,18 10,24 14,44 C18,62 38,60 48,52" fill="none"/>', '<path d="M52,40 C68,18 90,24 86,44 C82,62 62,60 52,52" fill="none"/>'],
      ['<path d="M48,54 C36,64 20,70 26,82 C34,92 46,78 50,68" fill="none"/>', '<path d="M52,54 C64,64 80,70 74,82 C66,92 54,78 50,68" fill="none"/>'],
      ['<path d="M46,18 C42,10 36,8 30,6" fill="none"/>', '<path d="M54,18 C58,10 64,8 70,6" fill="none"/>', '<circle cx="30" cy="6" r="2.4" fill="#2b2b2b"/>', '<circle cx="70" cy="6" r="2.4" fill="#2b2b2b"/>', '<circle cx="30" cy="42" r="4" fill="none"/>', '<circle cx="70" cy="42" r="4" fill="none"/>'],
    ],
  },
  {
    slug: 'rybka',
    name: 'Рыбка',
    intro: 'Овал, хвост-треугольник, плавники и чешуя - золотая рыбка.',
    steps: [
      ['<ellipse cx="44" cy="52" rx="30" ry="20" fill="none"/>'],
      ['<polyline points="74,52 92,36 86,52 92,68 74,52" fill="none"/>'],
      ['<circle cx="28" cy="46" r="2.6" fill="#2b2b2b"/>', '<path d="M16,58 C20,61 25,61 28,58" fill="none"/>'],
      ['<path d="M38,34 C42,22 56,22 60,34" fill="none"/>', '<path d="M38,70 C42,82 56,82 60,70" fill="none"/>'],
      ['<path d="M46,42 q7,7 14,0" fill="none"/>', '<path d="M46,52 q7,7 14,0" fill="none"/>', '<path d="M46,62 q7,7 14,0" fill="none"/>', '<circle cx="10" cy="34" r="3" fill="none"/>', '<circle cx="4" cy="24" r="2" fill="none"/>'],
    ],
  },
  {
    slug: 'gribok',
    name: 'Грибок',
    intro: 'Шляпка-дуга, ножка, пятнышки и трава - боровичок.',
    steps: [
      ['<path d="M18,50 C18,24 82,24 82,50 Z" fill="none"/>'],
      ['<path d="M40,50 L40,78 C40,85 60,85 60,78 L60,50" fill="none"/>'],
      ['<path d="M18,50 C30,56 70,56 82,50" fill="none"/>'],
      ['<circle cx="36" cy="40" r="5" fill="none"/>', '<circle cx="58" cy="35" r="6" fill="none"/>', '<circle cx="70" cy="44" r="4" fill="none"/>'],
      ['<polyline points="10,88 16,78 22,88" fill="none"/>', '<polyline points="76,88 82,78 88,88" fill="none"/>', '<line x1="8" y1="88" x2="92" y2="88"/>'],
    ],
  },
  {
    slug: 'korablik',
    name: 'Кораблик',
    intro: 'Корпус-лодочка, мачта, два паруса и волны - вперёд к приключениям.',
    steps: [
      ['<polyline points="16,64 84,64 70,84 30,84 16,64" fill="none"/>'],
      ['<line x1="50" y1="64" x2="50" y2="14"/>'],
      ['<polyline points="50,18 80,56 50,56" fill="none"/>'],
      ['<polyline points="50,26 26,56 50,56" fill="none"/>'],
      ['<path d="M8,90 q10,-8 20,0 t20,0 t20,0 t20,0" fill="none"/>', '<polygon points="50,14 64,18 50,22" fill="none"/>'],
    ],
  },
];

/* Названия всех схем - для хаба и статьи (список растёт, числа не хардкодим). */
const DRAW_COUNT = DRAWINGS.length;
const DRAW_NAMES = DRAWINGS.map((d) => d.name.toLowerCase()).join(', ');

/* SVG одного шага (или набора шагов). */
const stepSvg = (els, size) => `<svg class="pt__svg" viewBox="0 0 100 100" style="width:${size};height:${size}" role="img" aria-hidden="true"><rect x="0" y="0" width="100" height="100" fill="transparent"/>${els.map((e) => `<g fill="none" stroke="#2b2b2b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${e}</g>`).join('')}</svg>`;

const stagesOf = (drawing, upTo) => drawing.steps.slice(0, upTo).flat();

/* ── Лист: один объект, 5 шагов + рамка «твой рисунок» ── */
const sheetBody = (d) => {
  const steps = d.steps.map((els, i) => `        <div class="pt__cell">
          ${stepSvg(stagesOf(d, i + 1), '32mm')}
          <p class="pt__stepnum">Шаг ${i + 1}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Рисуем поэтапно: ${esc(d.name.toLowerCase())}</p>
      <p class="sheet__sub">Рисуй по шагам слева направо - затем повтори всё в большой рамке</p>
      <div class="pt__row">
${steps}
      </div>
      <div class="pt__frame" aria-label="Место для твоего рисунка">
        <p class="pt__frame-hint sheet__hint">Твой рисунок - повтори все шаги в этой рамке</p>
      </div>`;
};

const SHEETS = DRAWINGS.map((d) => ({
  slug: `poetapno-${d.slug}`,
  title: `Рисуем поэтапно: ${d.name.toLowerCase()}`,
  body: () => sheetBody(d),
  d,
}));

const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.d.name, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 4-7 лет: ${sheet.d.intro} Пять шагов на листе А4 и рамка, чтобы повторить рисунок самому.`;
  const next = SHEETS[SHEETS.indexOf(sheet) + 1];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Пять шагов: каждый добавляет одну деталь. Сначала «обводите» шаги пальцем, потом ребёнок рисует сам - и повторяет в большой рамке.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Рисуем поэтапно', sheet.body(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквошу»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Проговаривайте, что добавляется: «сначала голова-кружок, потом ушки…». Затем попросите повторить рисунок в рамке - смотрит на образец и рисует по памяти, это сложнее и полезнее.</p>
        <p class="subscribe__note">Больше схем и правил рисования - в статье <a href="/poleznoe/kak-narisovat-poetapno/">«Как рисовать поэтапно»</a>. Раскрасить вырезанных героев - <a href="/poleznoe/trafarety-zhivotnye/">трафареты</a>.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nextd">
        <h2 id="nextd">Следующий рисунок</h2>
        <p><a href="${BASE}${next.slug}/">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/poetapno/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, как нарисовать ${sheet.d.name.toLowerCase()} поэтапно для детей, поэтапное рисование а4`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/poetapno/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Рисуем поэтапно: распечатать | Буквоша';
  const description = `Поэтапное рисование для детей 4-7 лет: ${DRAW_COUNT} листов А4 - ёлочка, домик, лягушка, зайчик, ёжик, кораблик и другие. 5 шагов и рамка для рисунка. Бесплатно.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Рисуем поэтапно</h1>
        <p class="lead">Рисунок из пяти шагов: каждый шаг добавляет одну деталь. Первый «урок рисования», который ребёнок проходит сам.</p>
      </div>

      <section class="section-card" aria-labelledby="list">
        <h2 id="list">Листы для печати</h2>
        <ul class="pechat-links">
${SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>5 шагов + рамка для своего рисунка</span></a></li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Почему поэтапно работает</h2>
        <p>Ребёнку сложно нарисовать «кошку» - и легко нарисовать «кружок». Поэтапное рисование разбивает форму на простые шаги: кружок, ушки, спинка. Это тренировка внимания к форме - тот же навык, что в <a href="/bukvosha/">«Рисовалке» «Буквоши»</a>.</p>
        <p>Все ${DRAW_COUNT} схем - на странице статьи <a href="/poleznoe/kak-narisovat-poetapno/">«Как рисовать поэтапно»</a>: ${DRAW_NAMES}.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/poetapno/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'рисуем поэтапно для детей распечатать, как нарисовать поэтапно лягушку зайчика ёжика, поэтапное рисование а4 для дошкольников',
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

/* ── Статья: /poleznoe/kak-narisovat-poetapno/ ── */
const drawArticle = (site) => {
  const url = '/poleznoe/kak-narisovat-poetapno/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Рисуем поэтапно', url }];
  const title = `Как рисовать поэтапно: ${DRAW_COUNT} схем | Буквоша`;
  const description = `Поэтапное рисование для детей 4-7 лет: ${DRAW_COUNT} схем - от ёлочки и домика до лягушки, ёжика и кораблика. 5 шагов к каждому рисунку прямо на странице.`;
  const faq = [
    {
      q: 'С какого возраста можно рисовать поэтапно?',
      a: 'С 4 лет - простые формы (ёлочка, домик, ромашка). В 5-6 лет - машинка и снеговик с деталями. Главное правило: взрослый рисует рядом на своём листе, а не «рукой ребёнка».',
    },
    {
      q: 'Ребёнок расстраивается, что «не похоже». Что делать?',
      a: 'Хвалите не похожесть, а следование шагам: «ты нарисовал кружок, потом ушки - всё по плану». Похожесть приходит с рукой, которая слушает. В 4-6 лет кривовато - это норма.',
    },
    {
      q: 'Рисовать по клеточкам или свободно?',
      a: 'Наши схемы - без сетки: линии свободные, форма важнее точности. Клеточные техники (графические диктанты) - отдельное упражнение, они про счёт и направления.',
    },
    {
      q: 'Что делать с рисунком потом?',
      a: 'Раскрасить, вырезать и разыграть сценку: нарисованная кошка «ловит» нарисованных мышек. Поделки из рисунка закрепляют интерес к рисованию сильнее новых схем.',
    },
  ];
  const drawBlocks = DRAWINGS.map((d, i) => {
    const cells = d.steps.map((els, j) => `        <div class="pt__cell">
          ${stepSvg(stagesOf(d, j + 1), '96px')}
          <p class="pt__stepnum">Шаг ${j + 1}</p>
        </div>`).join('\n');
    return `      <section class="section-card accent-edge--${['gold', 'blue', 'green', 'purple'][i % 4]}" aria-labelledby="d-${d.slug}">
        <h2 id="d-${d.slug}">${esc(d.name)} - 5 шагов</h2>
        <p>${esc(d.intro)}</p>
        <div class="pt__row pt__row--article">
${cells}
        </div>
${SHEETS.some((s) => s.d.slug === d.slug) ? `        <p class="subscribe__note">Схема на листе А4 - <a href="${BASE}poetapno-${d.slug}/">«${esc(d.name.toLowerCase())} поэтапно»</a> для печати.</p>` : ''}
      </section>`;
  }).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Как рисовать поэтапно: ${DRAW_COUNT} схем для детей</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> поэтапное рисование - это форма, разбитая на 5 простых шагов: кружок, ушки, спинка, мордочка, хвост. Ребёнок проходит шаги по образцу и повторяет рисунок сам. Ниже ${DRAW_COUNT} схем - ${DRAW_NAMES}. 🎨</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="rules">
        <h2 id="rules">Четыре правила поэтапного рисования</h2>
        <ol>
          <li><strong>Взрослый рисует рядом.</strong> На своём листе, шаг за шагом - а не «рукой ребёнка по его листу».</li>
          <li><strong>Проговаривайте форму.</strong> «Кружок - голова. Два треугольника - ушки». Слова делают форму осознанной.</li>
          <li><strong>Повтор - главная часть.</strong> После образца ребёнок рисует тот же рисунок по памяти: сложнее и полезнее, чем обводить.</li>
          <li><strong>Раскрасить и обыграть.</strong> Готовый рисунок раскрашивается и «оживает» в сценке - так появляется желание рисовать ещё.</li>
        </ol>
      </section>

${drawBlocks}

      <section class="section-card accent-edge--green" aria-labelledby="links">
        <h2 id="links">Что дальше</h2>
        <ul>
          <li>✂️ <strong>Аппликации:</strong> вырежьте фигуры по готовым шаблонам - <a href="/poleznoe/applikatsii-iz-bumagi/">«Аппликации из бумаги: шаблоны и идеи»</a>.</li>
          <li>📐 <strong>По клеточкам:</strong> счёт и направления - <a href="/poleznoe/graficheskie-diktanty/">графические диктанты</a>.</li>
          <li>🖼 <strong>Раскраски:</strong> буквы с картинками - <a href="/raskraski/">раскраски-азбука</a>.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Листы для печати</a>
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
          <li><a href="/poleznoe/podelki-iz-bumagi-dlya-detey-4-let/">Простые поделки из бумаги для детей 4 лет</a></li>
          <li><a href="/poleznoe/palcikovye-igry/">Пальчиковые игры для детей 2-5 лет</a></li>
          <li><a href="/poleznoe/graficheskie-diktanty/">Графические диктанты по клеточкам</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/kak-narisovat-poetapno/index.html',
    html: head({
      site, url, title, description,
      keywords: 'как нарисовать поэтапно для детей, поэтапное рисование 4-5 лет, как нарисовать кошку поэтапно, схемы рисования для дошкольников',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: `Как рисовать поэтапно: ${DRAW_COUNT} схем для детей 4-7 лет`,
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

/* ── Статья: /poleznoe/applikatsii-iz-bumagi/ ── */
const applArticle = (site) => {
  const url = '/poleznoe/applikatsii-iz-bumagi/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Аппликации из бумаги', url }];
  const title = 'Аппликации из бумаги: шаблоны и идеи | Буквоша';
  const description = 'Аппликации из бумаги для детей 3-7 лет: что нужно, 6 идей по возрастам и готовые шаблоны - трафареты животных и праздников на листах А4.';
  const faq = [
    {
      q: 'С какого возраста можно аппликации?',
      a: 'С 2-3 лет - клей-карандаш и готовые детали: ребёнок просто прикладывает. С 4 лет - сам наклеивает. С 5-6 лет - сам вырезает по контуру (ножницы с закруглёнными концами) и составляет композицию.',
    },
    {
      q: 'Какой клей лучше?',
      a: 'Клей-карандаш - самый чистый вариант для бумаги. ПВА сильнее держит, но течёт: с ним работают только вместе со взрослым и на клеёнке. Клеевой пистолет - только для взрослого.',
    },
    {
      q: 'Где взять шаблоны?',
      a: 'У нас - раздел трафаретов: животные, снежинки, цветы, танки и кораблики - 200+ фигур на листах А4, каждая в трёх вариантах. Распечатайте, вырежьте - и это уже заготовки для аппликации.',
    },
    {
      q: 'Что делать с готовой аппликацией?',
      a: 'Оформить: подписать, повесить на «выставку» (дверь или холодильник), подарить бабушке. Готовая работа, которой гордятся, - лучшая мотивация делать следующую.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Аппликации из бумаги: что клеить</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> аппликация - это картинки из вырезанных деталей: самая доступная поделка для 3-7 лет. Нужны только бумага, клей-карандаш и шаблоны. Ниже - шесть идей по возрастам и где взять фигуры. ✂️</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="nuzhno">
        <h2 id="nuzhno">Что нужно для аппликации</h2>
        <ul>
          <li>цветная бумага и картон (основа);</li>
          <li>клей-карандаш (самый чистый вариант) или ПВА - со взрослым;</li>
          <li>ножницы с закруглёнными концами - с 5 лет ребёнок режет сам;</li>
          <li>шаблоны фигур: у нас - <a href="/pechat/trafarety/">раздел трафаретов</a>, 200+ фигур на листах А4.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="idei">
        <h2 id="idei">Шесть идей по возрастам</h2>
        <h3>1. Коллаж «Любимый дом» (2-3 года)</h3>
        <p>Ребёнок наклеивает готовые детали на лист: домик, солнышко, облачко. Детали вырезает взрослый - задача малыша «приложить и прижать».</p>
        <h3>2. Гусеница из кругов (3-4 года)</h3>
        <p>Круги подряд - это и счёт, и чередование цветов: «красный, жёлтый, красный». Голова - с глазками и улыбкой.</p>
        <h3>3. Зверята из фигур (4-5 лет)</h3>
        <p>Шаблоны из <a href="/poleznoe/trafarety-zhivotnye/">трафаретов животных</a>: ёжик, кот, заяц. Ребёнок наклеивает фигуру и дорисовывает фломастером детали: усы, глазки.</p>
        <h3>4. Открытка к празднику (4-6 лет)</h3>
        <p>Согните лист пополам - и украсьте: цветы к 8 марта (<a href="/poleznoe/trafarety-k-8-marta/">трафареты</a>), звёзды и танки к 23 февраля. Подпись внутри - рука ребёнка.</p>
        <h3>5. Пейзаж по сезонам (5-6 лет)</h3>
        <p>Осень: ствол из коричневой полоски + крона из кусочков рваной жёлтой бумаги (рваная бумага - отдельное удовольствие). Зима: снеговик из трёх кругов и ватные снежинки.</p>
        <h3>6. Сюжетная аппликация «Мой день» (6-7 лет)</h3>
        <p>Ребёнок сам придумывает сцену (дом, дорога, машинка, солнце) и вырезает всё сам из цветной бумаги. Это уже не поделка, а рисунок объёмом.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="shablony">
        <h2 id="shablony">Шаблоны: откуда брать фигуры</h2>
        <p>Вырезать фигуру «с нуля» трудно - начните с готовых контуров. У нас на сайте 200+ трафаретов на листах А4: <a href="/pechat/trafarety/">животные, снежинки, цветы, танки, кораблики</a> - каждый в трёх вариантах (контур, «форменная» вырезалка, силуэт). Распечатайте, дайте ребёнку вырезать - готовые детали ложатся в любую аппликацию.</p>
        <p>Первая аппликация из трафарета: ёжик из <a href="/pechat/trafarety/ezhik/">трафарета</a> + иголки из рваной тёмной бумаги.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Поделки и игра</h2>
        <p>Фигуры из аппликаций - те же слова, что и в <a href="/bukvosha/">«Буквоше»</a>: наклеили кота - найдите слово «КОТ» в игре или соберите из <a href="/pechat/slogi/kartochki-3-4-bukvy/">карточек</a>. Поделка и игра укрепляют друг друга.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/pechat/trafarety/">Шаблоны для вырезания</a>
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
          <li><a href="/poleznoe/podelki-iz-bumagi-dlya-detey-4-let/">Простые поделки из бумаги для детей 4 лет</a></li>
          <li><a href="/poleznoe/kak-narisovat-poetapno/">Как рисовать поэтапно: ${DRAW_COUNT} схем</a></li>
          <li><a href="/poleznoe/novogodnie-trafarety/">Новогодние трафареты для вырезания</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/applikatsii-iz-bumagi/index.html',
    html: head({
      site, url, title, description,
      keywords: 'аппликации из бумаги для детей, аппликация шаблоны распечатать, поделки из цветной бумаги 4-5 лет, аппликации для дошкольников',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Аппликации из бумаги: 6 идей и готовые шаблоны',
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

export function poetapnoPages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), drawArticle(site), applArticle(site)];
}
