/* «Игры на внимание» (2026-12-08): /pechat/vnimanie/ - хаб + 4 листа
   (таблицы Шульте 3×3 и 4×4 с генератором mulberry32, «Найди тень» -
   тени эмодзи через CSS-фильтр, мемори-карточки 12 пар) + статья
   /poleznoe/neyroigry-dlya-detey/. Данные внутри модуля. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/vnimanie/';
const HUB_CRUMB = { name: 'Игры на внимание', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

const hashCode = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = (rnd, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ── Таблицы Шульте ──
 * size: 3 (цифры 1-9) или 4 (1-16); count: сколько таблиц на листе.
 * Сетка задана случайно, детерминированно от имени листа. */
const shultePuzzles = (size, count, seed) => {
  const rnd = mulberry32(hashCode(`shulte-${size}-${seed}`));
  return Array.from({ length: count }, (_, i) => {
    const cells = shuffle(rnd, Array.from({ length: size * size }, (_, j) => j + 1));
    return cells;
  });
};

const shulteGrid = (size, cells) => {
  const rows = [];
  for (let r = 0; r < size; r++) {
    const row = cells.slice(r * size, (r + 1) * size)
      .map((v) => `<span class="sh__num">${v}</span>`).join('');
    rows.push(`<div class="sh__row">${row}</div>`);
  }
  return `<div class="sh__grid" style="--n:${size}" role="img" aria-label="Таблица Шульте ${size} на ${size}">${rows.join('\n')}</div>`;
};

const SHULTE_SETS = [
  { slug: 'shulte-3x3', title: 'Таблицы Шульте 3×3', size: 3, count: 4, age: '4-5 лет' },
  { slug: 'shulte-4x4', title: 'Таблицы Шульте 4×4', size: 4, count: 4, age: '6-8 лет' },
];

const shulteSheetBody = (set) => {
  const puzzles = shultePuzzles(set.size, set.count, set.slug);
  const items = puzzles.map((cells, i) => `        <div class="sh__item">
          ${shulteGrid(set.size, cells)}
          <p class="sh__time">время: <span class="sh__blank"></span> с</p>
        </div>`).join('\n');
  return `      <p class="sheet__title">Таблицы Шульте ${set.size}×${set.size}</p>
      <p class="sheet__sub">Находи цифры по порядку - от 1 до ${set.size * set.size}. Четыре таблицы - четыре рекорда</p>
      <div class="sh__layout">
${items}
      </div>
      <p class="sh__rule">Как заниматься: палец не убираем, взгляд ловит всю таблицу. Каждый день - быстрее.</p>`;
};

/* ── «Найди тень» ── */
const SHADOW_ITEMS = [
  { emoji: '🏠', name: 'дом' },
  { emoji: '🐟', name: 'рыба' },
  { emoji: '🍎', name: 'яблоко' },
  { emoji: '🌳', name: 'дерево' },
  { emoji: '🚗', name: 'машина' },
  { emoji: '⭐', name: 'звезда' },
  { emoji: '🌈', name: 'радуга' },
  { emoji: '🍦', name: 'мороженое' },
];

const shadowSheetBody = () => {
  const rnd = mulberry32(hashCode('naydi-ten'));
  const shadows = shuffle(rnd, SHADOW_ITEMS.map((_, i) => i));
  const left = SHADOW_ITEMS.map((it, i) => `        <div class="tn__pair">
          <span class="tn__obj" aria-hidden="true">${it.emoji}</span>
          <span class="tn__dot" data-n="${i + 1}">${i + 1}</span>
        </div>`).join('\n');
  const right = shadows.map((idx, i) => `        <div class="tn__shadowcell">
          <span class="tn__dot">${i + 1}</span>
          <span class="tn__shadow" aria-hidden="true">${SHADOW_ITEMS[idx].emoji}</span>
        </div>`).join('\n');
  return `      <p class="sheet__title">Найди тень</p>
      <p class="sheet__sub">Соедини линией предмет и его тень - на обеих сторонах свой порядок</p>
      <div class="tn__row">
        <div class="tn__col">
${left}
        </div>
        <div class="tn__col tn__col--shadows">
${right}
        </div>
      </div>
      <p class="tn__key">Ответы: ${shadows.map((idx, i) => `${i + 1} - ${SHADOW_ITEMS[idx].name}`).join(', ')}</p>`;
};

/* ── Мемори: 12 пар карточек ── */
const MEMORY_PAIRS = [
  '🐱', '🐶', '🐰', '🐻', '🦊', '🐸',
  '🍎', '🍓', '🥕', '🌸', '⭐', '🚗',
];

const memorySheetBody = () => {
  const cards = MEMORY_PAIRS.map((e, i) => `
        <div class="mem__card"><span aria-hidden="true">${e}</span></div>
        <div class="mem__card"><span aria-hidden="true">${e}</span></div>`).join('');
  return `      <p class="sheet__title">Мемори: пары для вырезания</p>
      <p class="sheet__sub">24 карточки = 12 пар. Вырежьте, перемешайте, разложите рубашкой вверх - ищите одинаковые</p>
      <div class="mem__grid">
${cards}
      </div>
      <p class="mem__rule">Играйте вдвоём: кто нашёл пару - забирает и делает ещё один ход. Побеждает не быстрота, а память.</p>`;
};

const SHEETS = [
  { slug: 'shulte-3x3', title: 'Таблицы Шульте 3×3', body: () => shulteSheetBody(SHULTE_SETS[0]) },
  { slug: 'shulte-4x4', title: 'Таблицы Шульте 4×4', body: () => shulteSheetBody(SHULTE_SETS[1]) },
  { slug: 'naydi-ten', title: 'Найди тень', body: shadowSheetBody },
  { slug: 'memori', title: 'Мемори: пары для вырезания', body: memorySheetBody },
];

const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 4-8 лет: распечатайте лист А4 бесплатно. Тренировка внимания за 5 минут - без экрана, с рекордами и играми.`;
  const next = SHEETS[SHEETS.indexOf(sheet) + 1];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Занятие на 5 минут: внимание тренируется коротко и каждый день - как и всё остальное.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Внимание', sheet.body(), null, '')}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквошу»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Одна таблица (или одна игра) за раз - не весь лист. Засеките время и запишите рекорд на листе: соревнование «с самим собой» мотивирует лучше любого приза. Важно не спешить с выводами: медленно сегодня - не значит «не получается».</p>
        <p class="subscribe__note">Ещё игры на внимание - в статье <a href="/poleznoe/neyroigry-dlya-detey/">«Игры на внимание: нейроигры дома»</a>. Соседние листы: ${SHEETS.filter((s) => s.slug !== sheet.slug).map((s) => `<a href="${BASE}${s.slug}/">${esc(s.title.toLowerCase())}</a>`).join(', ')}.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nexts">
        <h2 id="nexts">Следующий лист</h2>
        <p><a href="${BASE}${next.slug}/">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/vnimanie/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, игры на внимание для детей а4, таблицы шульте для детей, развитие внимания дошкольников`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/vnimanie/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Игры на внимание: распечатать | Буквоша';
  const description = 'Игры на внимание для детей 4-8 лет: таблицы Шульте 3×3 и 4×4, «Найди тень», мемори-карточки. Листы А4 с рекордами - бесплатно, без регистрации.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Игры на внимание</h1>
        <p class="lead">Внимание - мышца: 5 минут в день, коротко и с интересом. Таблицы Шульте с личными рекордами, тени и мемори - на листах А4.</p>
      </div>

      <section class="section-card" aria-labelledby="list">
        <h2 id="list">Листы для печати</h2>
        <ul class="pechat-links">
${SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>лист А4 - печать в один клик</span></a></li>`).join('\n')}
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Почему «нейроигры» работают</h2>
        <p>Шульте тренирует «широкий взгляд» - глаза видят всю таблицу сразу, а не выхватывают по клетке. Тени учат узнавать форму по силуэту - то же, что в чтении: узнать слово целиком. Мемори - рабочая память: держать в голове, где какая карточка.</p>
        <p>Все игры без экрана и с рекордом на листе - соревнование с самим собой. Ещё 10 упражнений - в статье <a href="/poleznoe/neyroigry-dlya-detey/">«Игры на внимание дома»</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/vnimanie/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'игры на внимание распечатать, таблицы шульте для детей а4, нейроигры для дошкольников, развитие внимания игры',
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

/* ── Статья: /poleznoe/neyroigry-dlya-detey/ ── */
const articlePage = (site) => {
  const url = '/poleznoe/neyroigry-dlya-detey/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Игры на внимание', url }];
  const title = 'Игры на внимание: нейроигры дома | Буквоша';
  const description = 'Нейроигры для детей 4-8 лет: что тренирует внимание, 10 упражнений дома (Шульте, тени, запрещённое движение) и готовые листы для печати.';
  const faq = [
    {
      q: 'Что такое нейроигры и не мошенничество ли это?',
      a: 'Под «нейроиграми» в разговорной речи понимают упражнения на внимание, память и координацию. Магии в них нет - это обычные проверенные игры: таблицы Шульте существуют почти сто лет, «запрещённое движение» - классика детских площадок. Польза простая: регулярная практика внимания.',
    },
    {
      q: 'Сколько заниматься?',
      a: '5 минут в день достаточно. Внимание - «мышца»: лучше одна таблица Шульте каждый день, чем весь лист раз в неделю. Занятие заканчивайте до усталости.',
    },
    {
      q: 'Ребёнок отвлекается на каждой таблице. Это проблема?',
      a: 'Нет, это исходная точка. Уменьшите нагрузку (3×3 вместо 4×4), добавьте мотивацию (личный рекорд на листе) и уберите фоновый шум - мультики и разговоры съедают внимание раньше упражнений.',
    },
    {
      q: 'Когда внимание становится «плохим» и нужен специалист?',
      a: 'Если ребёнок не удерживает внимание на игре дольше минуты в любом возрасте, это мешает каждому занятию и усиливается - обсудите с неврологом или нейропсихологом очно. Одной таблицы для диагнозов не существует.',
    },
  ];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Игры на внимание: нейроигры дома</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> внимание - навык, а не черта характера. Он растёт от коротких регулярных игр: таблицы Шульте, тени, «запрещённое движение». Пять минут в день - и перед школой ребёнок умеет дослушать инструкцию до конца. 🎯</p>
      </div>

    <!--AD_SLOT-->

      <figure class="article-ill">
        <img src="/img/poleznoe/neyroigry-dlya-detey.webp" alt="Игры на внимание: нейроигры дома" width="1200" height="750" loading="lazy">
      </figure>

      <section class="section-card accent-edge--gold" aria-labelledby="tri">
        <h2 id="tri">Три вида внимания</h2>
        <ul>
          <li><strong>Концентрация.</strong> Удержаться на задаче, не «сползая» на мультики и разговоры. Тренируют таблицы Шульте и «найди тень».</li>
          <li><strong>Переключение.</strong> Быстро перейти от одного правила к другому. Тренируют игры «на отмену»: «запрещённое движение».</li>
          <li><strong>Рабочая память.</strong> Держать в голове инструкцию или карточку. Тренируют мемори и графические диктанты.</li>
        </ul>
        <p>Ребёнку нужен не «сильный взгляд», а привычка возвращаться к задаче - она и есть цель.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="upr">
        <h2 id="upr">Десять упражнений дома</h2>
        <ol>
          <li><strong>Таблицы Шульте.</strong> <a href="${BASE}shulte-3x3/">3×3</a> с 4-5 лет, <a href="${BASE}shulte-4x4/">4×4</a> с 6. Находить цифры по порядку, засекать время, записывать рекорд на листе.</li>
          <li><strong>«Найди тень».</strong> <a href="${BASE}naydi-ten/">Соединить предмет и силуэт</a> - узнавание формы, база узнавания букв.</li>
          <li><strong>Мемори.</strong> <a href="${BASE}memori/">Вырезать 12 пар</a> и играть вдвоём - рабочая память в чистом виде.</li>
          <li><strong>«Запрещённое движение».</strong> Взрослый показывает движения, ребёнок повторяет - кроме одного заранее названного. Классика переключения.</li>
          <li><strong>«Правая-левая».</strong> Команды «правая рука», «левое ухо», «правая нога» - на скорость. Заодно профилактика путаницы Б и Д.</li>
          <li><strong>«Замри».</strong> Музыка/хлопки - двигаемся, тишина - замираем. Торможение импульса - половина «сидеть на уроке».</li>
          <li><strong>«Что изменилось?»</strong> 5-6 предметов на столе, ребёнок закрывает глаза - поменять местами два. Вариант «чего не стало» из <a href="/poleznoe/schitat-do-10/">игр на счёт</a>.</li>
          <li><strong>Графические диктанты.</strong> Услышал команду - удержал - выполнил: <a href="/poleznoe/graficheskie-diktanty/">диктанты по клеточкам</a> работают и на внимание.</li>
          <li><strong>«Хлопок на слог».</strong> Прохлопать слова по слогам - внимание + звуковой анализ для чтения.</li>
          <li><strong>Сортировка на скорость.</strong> Пуговицы/детали конструктора по цветам на время - с рекордом, как в Шульте.</li>
        </ol>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="pravila">
        <h2 id="pravila">Четыре правила «нейрозанятий»</h2>
        <ul>
          <li>⏱ <strong>Коротко.</strong> 5 минут в день. Длинные «тренировки внимания» утомляют и дают обратный эффект.</li>
          <li>🏆 <strong>Рекорд, а не оценка.</strong> Сравнивайте ребёнка с его вчерашним временем - не с другими детьми.</li>
          <li>🤫 <strong>Тишина вокруг.</strong> Выключенный телевизор важнее любого упражнения: фоновый шум съедает концентрацию быстрее всего.</li>
          <li>😄 <strong>Заканчивать на «хочу ещё».</strong> Последнее упражнение - самое любимое из всех.</li>
        </ul>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы для печати</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${BASE}shulte-3x3/"><b>Шульте 3×3</b><span>4 таблицы и поля для рекордов, 4-5 лет</span></a></li>
          <li class="pechat-link"><a href="${BASE}shulte-4x4/"><b>Шульте 4×4</b><span>4 таблицы, 6-8 лет</span></a></li>
          <li class="pechat-link"><a href="${BASE}naydi-ten/"><b>Найди тень</b><span>8 предметов и 8 силуэтов</span></a></li>
          <li class="pechat-link"><a href="${BASE}memori/"><b>Мемори</b><span>24 карточки = 12 пар</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Внимание в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> внимание тренируется в игре: «Найди и покажи», «Мемори», «Найди букву» - те же навыки, что и на бумаге. Печатные листы и игра идут в паре.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Все листы на внимание</a>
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
          <li><a href="/poleznoe/graficheskie-diktanty/">Графические диктанты по клеточкам</a></li>
          <li><a href="/poleznoe/rebusy-dlya-detey/">Ребусы для детей: правила и 20 ребусов</a></li>
          <li><a href="/poleznoe/chek-list-k-shkole/">Что уметь ребёнку к школе: чек-лист</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/neyroigry-dlya-detey/index.html',
    html: head({
      site, url, title, description,
      keywords: 'нейроигры для детей, игры на внимание 5 лет, упражнения на внимание дома, таблицы шульте дети',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Игры на внимание: нейроигры дома для детей 4-8 лет',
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

export function vnimaniePages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), articlePage(site)];
}
