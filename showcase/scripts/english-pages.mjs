/* «Английский для печати» (2026-12-08): /pechat/english/ - хаб + 4 листа
   (алфавит A-M и N-Z для обводки, карточки первых слов с переводом,
   цвета и числа) + статья /poleznoe/anglijskie-kartochki/.
   Подводка к «Буквоше EN» (/en/bukvosha/). Данные внутри модуля. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const EN_GAME_ROOT = 'https://en.game.bukwosha.ru';
const BASE = '/pechat/english/';
const HUB_CRUMB = { name: 'Английский для печати', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Алфавит A-Z (два листа) ── */
const ALPHABET_A = 'ABCDEFGHIJKLM'.split('');
const ALPHABET_B = 'NOPQRSTUVWXYZ'.split('');

const letterCell = (L) => `        <div class="enl__cell">
          <span class="enl__big enl__big--trace" aria-hidden="true">${L}</span>
          <span class="enl__low">${L.toLowerCase()}${L.toLowerCase()}</span>
        </div>`;

const alphabetSheetBody = (letters) => {
  const cells = letters.map(letterCell).join('\n');
  return `      <p class="sheet__title">Английский алфавит: ${letters[0]} - ${letters[letters.length - 1]}</p>
      <p class="sheet__sub">Обведи букву по контуру и напиши строчную рядом - названия букв скажи вслух: A [эй], B [би], C [си]…</p>
      <div class="enl__grid">
${cells}
      </div>`;
};

/* ── Карточки первых слов ── */
const WORDS = [
  { emoji: '🐱', en: 'CAT', ru: 'кот' },
  { emoji: '🐶', en: 'DOG', ru: 'собака' },
  { emoji: '🌞', en: 'SUN', ru: 'солнце' },
  { emoji: '🌙', en: 'MOON', ru: 'луна' },
  { emoji: '⭐', en: 'STAR', ru: 'звезда' },
  { emoji: '🏀', en: 'BALL', ru: 'мяч' },
  { emoji: '🍎', en: 'APPLE', ru: 'яблоко' },
  { emoji: '🌳', en: 'TREE', ru: 'дерево' },
  { emoji: '🏠', en: 'HOUSE', ru: 'дом' },
  { emoji: '🚗', en: 'CAR', ru: 'машина' },
  { emoji: '🐟', en: 'FISH', ru: 'рыба' },
  { emoji: '🌹', en: 'FLOWER', ru: 'цветок' },
];

const wordsSheetBody = () => {
  const cards = WORDS.map((w) => `        <div class="enw__card">
          <p class="enw__emoji" aria-hidden="true">${w.emoji}</p>
          <p class="enw__en">${esc(w.en)}</p>
          <p class="enw__ru">${esc(w.ru)}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Первые английские слова</p>
      <p class="sheet__sub">Вырежьте карточки: покажи - назови по-английски - назови по-русски</p>
      <div class="enw__grid">
${cards}
      </div>
      <p class="enw__q">Игры: что пропало? · найди предмет в комнате · беги к карточке, которую назвали</p>`;
};

/* Цвета и числа по-английски */
const COLORS = [
  { en: 'RED', ru: 'красный', hex: '#e05548' },
  { en: 'BLUE', ru: 'синий', hex: '#3b82c4' },
  { en: 'GREEN', ru: 'зелёный', hex: '#5ba85b' },
  { en: 'YELLOW', ru: 'жёлтый', hex: '#f2b705' },
  { en: 'ORANGE', ru: 'оранжевый', hex: '#f28c28' },
  { en: 'PURPLE', ru: 'фиолетовый', hex: '#8b5cb8' },
];
const NUMBERS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];

const colorsSheetBody = () => {
  const colorCards = COLORS.map((c) => `        <div class="enc__card">
          <span class="enc__swatch" style="background:${c.hex}" aria-hidden="true"></span>
          <p class="enc__en">${esc(c.en)}</p>
          <p class="enc__ru">${esc(c.ru)}</p>
        </div>`).join('\n');
  const numCards = NUMBERS.map((n, i) => `        <div class="enc__num">
          <p class="enc__digit">${i + 1}</p>
          <p class="enc__word">${esc(n)}</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Цвета и числа по-английски</p>
      <p class="sheet__sub">Цвета: назови и найди такой же предмет дома. Числа: считай по порядку - one, two, three…</p>
      <div class="enc__grid">
${colorCards}
      </div>
      <div class="enc__nums">
${numCards}
      </div>
      <p class="enc__q">Игры: «I spy something RED» - «я вижу красное» · посчитай игрушки по-английски до ten</p>`;
};

const SHEETS = [
  { slug: 'alfavit-a-m', title: 'Английский алфавит A-M', body: () => alphabetSheetBody(ALPHABET_A) },
  { slug: 'alfavit-n-z', title: 'Английский алфавит N-Z', body: () => alphabetSheetBody(ALPHABET_B) },
  { slug: 'kartochki-slova', title: 'Первые английские слова: карточки', body: wordsSheetBody },
  { slug: 'colors-numbers', title: 'Цвета и числа по-английски', body: colorsSheetBody },
];

const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 4-8 лет: лист А4 для печати бесплатно. Английский в игре: карточки, обводка и счёт вслух - без зубрёжки.`;
  const next = SHEETS[SHEETS.indexOf(sheet) + 1];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Лист А4 для первого английского: распечатайте и играйте - язык запоминается в движении, а не в тетради.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('English', sheet.body(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквошу»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Английский в этом возрасте - это «зарядка на слух и движение»: 5-10 минут, всё вслух, всё в игре. Взрослому не нужно знать язык идеально - произношение каждой карточки можно услышать в игре.</p>
        <p class="subscribe__note">Как играть с карточками - в статье <a href="/poleznoe/anglijskie-kartochki/">«Английские карточки для детей»</a>. Поиграть по-английски: <a href="${EN_GAME_ROOT}/" rel="noopener">«Буквоша EN»</a>.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nexts">
        <h2 id="nexts">Следующий лист</h2>
        <p><a href="${BASE}${next.slug}/">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/english/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, английский для детей карточки а4, английский алфавит для детей распечатать, английский для малышей`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/english/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Английский для печати: карточки и алфавит | Буквоша';
  const description = 'Английский для детей 4-8 лет на листах А4: алфавит A-Z для обводки, карточки первых слов с переводом, цвета и числа. Бесплатно, без регистрации.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Английский для печати</h1>
        <p class="lead">Первый английский - игра, а не урок: обводим буквы, играем с карточками, считаем по-английски. Четыре листа А4.</p>
      </div>

      <section class="section-card" aria-labelledby="list">
        <h2 id="list">Листы для печати</h2>
        <ul class="pechat-links">
${SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>лист А4 - печать в один клик</span></a></li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Пять минут в день и ноль «уроков»: карточки в игре (что пропало? найди в комнате!), буквы - пальцем по контуру, счёт - по-английски во время уборки игрушек. Родителю хватит школьного английского: произношение можно услышать в игре.</p>
        <p>Полный план и правила - в статье <a href="/poleznoe/anglijskie-kartochki/">«Английские карточки для детей»</a>. Те же буквы и слова - в игре <a href="${EN_GAME_ROOT}/" rel="noopener">«Буквоша EN»</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${EN_GAME_ROOT}/" rel="noopener">Играть в «Буквошу EN»</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/english/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'английский для детей распечатать, английские карточки слов для детей, английский алфавит прописи а4, первый английский для малышей',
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

/* ── Статья: /poleznoe/anglijskie-kartochki/ ── */
const articlePage = (site) => {
  const url = '/poleznoe/anglijskie-kartochki/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Английские карточки', url }];
  const title = 'Английские карточки для детей: игры | Буквоша';
  const description = 'Английский для детей 4-8 лет без уроков: 5 игр с карточками (что пропало, найди в комнате, беги к слову), алфавит для обводки и первые слова.';
  const faq = [
    {
      q: 'С какого возраста начинать английский?',
      a: 'Знакомиться - с любого возраста, систематически учить - с 4-5 лет. До этого важнее родная речь: у малыша она ещё «собирается». Подробно - в статье «Со скольки лет учить английский».',
    },
    {
      q: 'Родитель не говорит по-английски. Подойдёт?',
      a: 'Да, для карточек достаточно словаря в 20 слов, а произношение можно услышать в «Буквоше EN» - каждая буква и слово озвучены носителем. Родитель - партнёр по игре, а не учитель.',
    },
    {
      q: 'Нужно ли учить чтение по-английски до школы?',
      a: 'Нет. В английском буквы и звуки не совпадают (cat - «кэт»), и раннее чтение по-русски-правилам портит произношение. До школы - только слух, карточки и игры. Чтение - phonics в школе.',
    },
    {
      q: 'Сколько слов нужно малышу?',
      a: 'Первые 20-30 слов (члены семьи, еда, игрушки, цвета) дают настоящую уверенность. Лучше 20 слов в играх, чем 100 на плакате.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Английские карточки для детей</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> первый английский - это карточки, движения и 5 минут в день. Никаких уроков: «что пропало?», «беги к слову SUN», «покажи что-то RED». Ниже - наши листы и 5 игр для них. 🇬🇧</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="gotovnost">
        <h2 id="gotovnost">С чего начать</h2>
        <p>Английский «заводится» на знакомых предметах: кот, собака, солнце, мяч, яблоко. Не начинайте с алфавита: буквы - это «как звучит», а сначала нужно «что звучит». Порядок такой:</p>
        <ol>
          <li><strong>Слова-карточки.</strong> 12 первых слов - <a href="${BASE}kartochki-slova/">лист «Первые английские слова»</a>.</li>
          <li><strong>Цвета и числа.</strong> Следующий шаг - <a href="${BASE}colors-numbers/">«Цвета и числа»</a>: с ними можно играть в «I spy» и считать игрушки.</li>
          <li><strong>Алфавит.</strong> Когда слова уже звучат - <a href="${BASE}alfavit-a-m/">листы A-M</a> и <a href="${BASE}alfavit-n-z/">N-Z</a>: обводим буквы и учим их названия вслух.</li>
        </ol>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="igry">
        <h2 id="igry">Пять игр с карточками</h2>
        <h3>1. «Что пропало?»</h3>
        <p>Выложите 4-6 карточек, ребёнок закрывает глаза - уберите одну. Угадать пропавшее слово можно, только «прокрутив» все: слова повторяются сами собой.</p>
        <h3>2. «Беги к слову»</h3>
        <p>Карточки на полу, взрослый называет по-английски - ребёнок бежит к нужной. Потом меняются: ребёнок называет, взрослый бежит (и иногда «путается» - детям смешно исправлять).</p>
        <h3>3. «Найди в комнате»</h3>
        <p>Карточку - к настоящему предмету: SUN - к окну, FISH - к аквариуму. Слово закрепляется местом и предметом.</p>
        <h3>4. «Молчаливый учитель»</h3>
        <p>Ребёнок достаёт карточку и молча показывает предмет/действие - родитель угадывает по-английски. Угадали - ход переходит.</p>
        <h3>5. «Счёт по-английски»</h3>
        <p>Убирая игрушки, считайте их: one, two, three… Десять слов из листа <a href="${BASE}colors-numbers/">«Цвета и числа»</a> усваиваются за неделю уборки.</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Наши листы для печати</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${BASE}kartochki-slova/"><b>Первые английские слова</b><span>12 карточек с переводом</span></a></li>
          <li class="pechat-link"><a href="${BASE}colors-numbers/"><b>Цвета и числа</b><span>6 цветов и счёт до ten</span></a></li>
          <li class="pechat-link"><a href="${BASE}alfavit-a-m/"><b>Алфавит A-M</b><span>13 букв для обводки</span></a></li>
          <li class="pechat-link"><a href="${BASE}alfavit-n-z/"><b>Алфавит N-Z</b><span>13 букв для обводки</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Английский в игре</h2>
        <p>В <a href="${EN_GAME_ROOT}/" rel="noopener">«Буквоше EN»</a> все буквы и слова озвучены, а задания - те же, что дети уже знают по русской версии: «Найди букву», «Мемори», «3 в ряд». Карточки с листа и игра повторяют друг друга.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${EN_GAME_ROOT}/" rel="noopener">Играть в «Буквошу EN»</a>
          <a class="btn btn--outline" href="${BASE}">Все листы английского</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/so-skolki-let-uchit-anglijskij/">Со скольки лет учить английский с ребёнком</a></li>
          <li><a href="/poleznoe/anglijskie-pesenki/">Английские песенки для малышей с текстом и переводом</a></li>
          <li><a href="/poleznoe/pervye-50-anglijskih-slov/">Первые 50 английских слов для малышей</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/anglijskie-kartochki/index.html',
    html: head({
      site, url, title, description,
      keywords: 'английские карточки для детей распечатать, английский для малышей игры, первые английские слова карточки, английский 4-5 лет',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Английские карточки для детей: 5 игр и листы для печати',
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

export function englishPages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), articlePage(site)];
}
