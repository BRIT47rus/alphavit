/* Тексты для чтения по слогам (2026-12-08): /pechat/teksty/ - хаб + 3 листа А4
   (первые тексты, мини-истории, «Репка» по слогам) и SEO-статья «Полезного»
   /poleznoe/teksty-dlya-chteniya-po-slogam/ с теми же текстами. Слоговое деление -
   scripts/syllables.mjs (правило букваря). Листы собираются по образцу cifry-pages.mjs. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';
import { paragraphSyllHtml } from './syllables.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/teksty/';
const HUB_CRUMB = { name: 'Тексты по слогам', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* ── Данные: 8 мини-текстов (короткие слова, повторы, знакомые буквы) ── */
export const MINI_TEXTS = {
  first: [
    { emoji: '🧺', title: 'Мама и рама', lines: ['Мама мыла раму.', 'Мила сушила бельё.'] },
    { emoji: '🐈', title: 'Кот', lines: ['Вот кот.', 'Кот ел кашу.', 'Кот урчит: мур-мур.'] },
    { emoji: '🦉', title: 'Сова', lines: ['Сова жила в лесу.', 'Сова спит днём.'] },
    { emoji: '🐟', title: 'Лиса и река', lines: ['Лиса любила рыбу.', 'Лиса ловила рыбу в реке.'] },
  ],
  stories: [
    { emoji: '🐕', title: 'Дружок', lines: ['У Жучки был друг Дружок.', 'Дружок бегал в саду.', 'Он любил играть с мячом.'] },
    { emoji: '🍎', title: 'Яблоки', lines: ['Мама купила яблоки.', 'Яблоки лежали в вазе.', 'Оля дала одно яблоко маме.'] },
    { emoji: '🌳', title: 'В лесу', lines: ['Мы ходили в лес.', 'В лесу росли ёлочки и берёзы.', 'Белка несла шишку к дуплу.'] },
    { emoji: '🚤', title: 'Дождик', lines: ['Дождик разлил лужи.', 'Дети пускают кораблики.', 'Лодочки плывут по луже.'] },
  ],
};

/* Репка (авторский пересказ «Буквоши» из src/data/skazki.mjs) - читается при сборке,
   чтобы тексты не разъехались: разделы сказок и лист печатают один и тот же текст. */
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
const repkaParagraphs = () =>
  SKAZKI_SECTIONS.find((s) => s.slug === 'narodnye').tales.find((t) => t.slug === 'repka').paragraphs;

/* ── Лист: первые тексты / мини-истории ── */
const textRows = (texts, big) => texts.map((t) => `        <div class="txrow${big ? '' : ' txrow--small'}">
          <span class="txrow__e" aria-hidden="true">${t.emoji}</span>
          <div class="txrow__body">
            <p class="txrow__title">${esc(t.title)}</p>
            ${t.lines.map((l) => `<p class="txrow__text">${paragraphSyllHtml(l)}</p>`).join('\n            ')}
          </div>
        </div>`).join('\n');

const firstSheetBody = () => `      <p class="sheet__title">Первые тексты: читаем по слогам</p>
      <p class="sheet__sub">Прочитай текст два раза: сначала по слогам, потом целиком</p>
      <div class="sheet__texts">
${textRows(MINI_TEXTS.first, true)}
      </div>`;

const storiesSheetBody = () => `      <p class="sheet__title">Мини-истории: читаем по слогам</p>
      <p class="sheet__sub">Тексты подлиннее - по три предложения</p>
      <div class="sheet__texts">
${textRows(MINI_TEXTS.stories, false)}
      </div>`;

const repkaSheetBody = () => `      <p class="sheet__title">Репка - по слогам</p>
      <p class="sheet__sub">Прочитай сказку сам - и расскажи её по ролям</p>
      <div class="sheet__repka">
        ${repkaParagraphs().map((p) => `<p>${paragraphSyllHtml(p)}</p>`).join('\n        ')}
      </div>`;

const SHEETS = [
  { slug: 'teksty-kratkie', title: 'Первые тексты по слогам', body: firstSheetBody, tag: 'Чтение · слоги', big: true },
  { slug: 'teksty-istorii', title: 'Мини-истории по слогам', body: storiesSheetBody, tag: 'Чтение · слоги', big: false },
  { slug: 'repka-po-slogam', title: 'Репка по слогам', body: repkaSheetBody, tag: 'Чтение · сказка', big: false },
];

const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 4-6 лет: слова разбиты на слоги, гласные выделены цветом. Распечатайте лист А4 и читайте вместе по 5 минут в день.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Слова разбиты на слоги, гласные выделены: ребёнок видит части слова и читает сам, без подсказок взрослого.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(sheet.tag, sheet.body(), null, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с листом</h2>
        <p>Прочитайте текст сами, показывая слоги. Затем пусть ребёнок читает: сначала слог за слогом, потом слово целиком. Второй проход - по предложению: так чтение собирается в смысл, а не в набор звуков.</p>
        <p>Пять минут в день достаточно. Когда лист читается легко - переходите к следующему: <a href="${BASE}teksty-istorii/">мини-историям</a> и сказкам <a href="/skazki/po-slogam/">по слогам</a>.</p>
        <p class="subscribe__note">Подготовка к этим текстам: <a href="/pechat/slogi/">слоговые таблицы</a> и <a href="/pechat/slogi/kartochki-2-sloga/">карточки слов по слогам</a>. План занятия - в статье <a href="/poleznoe/teksty-dlya-chteniya-po-slogam/">«Тексты для чтения по слогам»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/teksty/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, тексты по слогам а4, чтение по слогам тексты для детей, тексты для дошкольников по слогам`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/teksty/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Тексты для чтения по слогам: распечатать | Буквоша';
  const description = 'Листы А4 с первыми текстами по слогам: короткие фразы, мини-истории и сказка «Репка» - слова по слогам, гласные выделены. Бесплатно, без регистрации.';
  const cards = SHEETS.map((sheet, i) => `
      <section class="section-card accent-edge--${['blue', 'green', 'gold'][i % 3]}" aria-labelledby="t-${sheet.slug}">
        <h2 id="t-${sheet.slug}"><a href="${BASE}${sheet.slug}/">${esc(sheet.title)}</a></h2>
        <p>${sheet.slug === 'teksty-kratkie'
    ? 'Четыре текста по 2-3 коротких предложения: «Мама мыла раму» - с этого начинается самостоятельное чтение.'
    : sheet.slug === 'teksty-istorii'
      ? 'Четыре истории по 3 предложения: слова подлиннее, но по-прежнему знакомые.'
      : 'Вся «Репка» по слогам: читай по ролям и рассказывай вместе.'}</p>
        <p><a class="btn btn--outline" href="${BASE}${sheet.slug}/">Распечатать лист</a></p>
      </section>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Тексты для чтения по слогам</h1>
        <p class="lead">Первые тексты, которые ребёнок читает сам: короткие слова, повторы и картинки-подсказки. Гласные выделены цветом - слоги «прыгают» на глазах.</p>
      </div>

${cards}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">С чего начать</h2>
        <p>Перед текстами - <a href="/pechat/slogi/">слоговые таблицы</a> и карточки слов: ребёнок должен уверенно читать слоги «МА», «КО», «АР». Дальше - эти тексты, а потом сказки <a href="/skazki/po-slogam/">по слогам</a> и полные версии в <a href="/skazki/narodnye/">народных сказках</a>.</p>
        <p>Полный план занятий - в статье <a href="/poleznoe/teksty-dlya-chteniya-po-slogam/">«Тексты для чтения по слогам»</a>.</p>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/teksty/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'тексты для чтения по слогам распечатать, первые тексты по слогам, тексты по слогам для дошкольников, чтение по слогам а4',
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

/* ── Статья «Полезного»: /poleznoe/teksty-dlya-chteniya-po-slogam/ ── */
const articlePage = (site) => {
  const url = '/poleznoe/teksty-dlya-chteniya-po-slogam/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Тексты по слогам', url }];
  const title = '8 коротких текстов для чтения по слогам с вопросами | Буквоша';
  const description = 'Восемь коротких текстов для чтения по слогам. Читайте с выделенными гласными и без подсказок, отвечайте на вопросы. Два листа А4 и занятие на пять минут.';
  const faq = [
    {
      q: 'Когда ребёнку можно давать тексты по слогам?',
      a: 'Когда он уверенно читает слоги и короткие слова: таблицы «МА-МО-МИ», карточки слов из 3-4 букв не вызывают запинки. Обычно это 4,5-6 лет. Если слог ещё «складывается» с трудом - вернитесь к слоговым таблицам на неделю-две.',
    },
    {
      q: 'Выделять гласные обязательно?',
      a: 'Нет. Попробуйте прочитать одну строку с выделенными гласными, затем откройте тот же текст без подсказок под рассказом. Если слово пока даётся трудно, вернитесь к строке с разметкой.',
    },
    {
      q: 'Ребёнок угадывает слова по картинкам. Это плохо?',
      a: 'Это нормальный этап. Эмодзи здесь подсказка смысла, а не замена чтения: закройте картинку листом и прочитайте текст без неё - так ребёнок вернётся к буквам.',
    },
    {
      q: 'Что читать после этих текстов?',
      a: 'Сказки по слогам: «Репка», «Колобок», «Теремок» - полные тексты с той же разметкой. Потом те же сказки без слогов - и обычные детские книжки.',
    },
  ];
  const questions = {
    'Мама и рама': 'Кто сушил бельё, а кто мыл раму?',
    'Кот': 'Что ел кот? Покажи, как он урчит.',
    'Сова': 'Где жила сова и когда она спала?',
    'Лиса и река': 'Зачем лиса пришла к реке?',
    'Дружок': 'Где бегал Дружок? Во что он любил играть?',
    'Яблоки': 'Где лежали яблоки? Кому Оля дала одно из них?',
    'В лесу': 'Что несла белка и куда она направлялась?',
    'Дождик': 'Откуда взялась вода для корабликов?',
  };
  const textBlock = (texts) => texts.map((t) => `        <div class="tx-story">
          <p class="tx-p"><span class="tx-emoji" aria-hidden="true">${t.emoji}</span> <strong>${esc(t.title)}.</strong> ${t.lines.map(l => paragraphSyllHtml(l)).join(' ')}</p>
          <p><b>Обсудим.</b> ${esc(questions[t.title])}</p>
          <details class="disclosure">
            <summary>«${esc(t.title)}» без подсказок <span class="disclosure__chevron" aria-hidden="true">▾</span></summary>
            <div class="disclosure__body"><p class="tx-p">${esc(t.lines.join(' '))}</p></div>
          </details>
        </div>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>8 коротких текстов для чтения по слогам</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · Обновлено <time datetime="2026-12-30">30 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead">Выберите <a href="#teksty1">короткий текст</a> или <a href="#teksty2">мини-историю</a>. Прочитайте вместе, обсудите и откройте тот же текст без деления на слоги. Для первого раза подойдёт <a href="#plan">занятие про кота на пять минут</a>.</p>
      </div>

      <figure class="article-ill">
        <img src="/img/poleznoe/teksty-dlya-chteniya-po-slogam.webp" alt="Открытая книга, в которой гласные выделены цветом" width="1200" height="750" loading="lazy" decoding="async">
      </figure>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="gotovnost">
        <h2 id="gotovnost">Ребёнок готов к текстам, если…</h2>
        <ul>
          <li>уверенно читает слоги: таблицы «МА-МО-МИ», «КО-КУ» не вызывают запинки;</li>
          <li>собирает слова из 2 слогов без подсказки: <a href="/pechat/slogi/kartochki-2-sloga/">карточки слов</a> «РЫ-БА», «КО-ШКА» идут без ошибок;</li>
          <li>знает все буквы и не путает похожие (Б-Д, З-В): если путает - сначала <a href="/poleznoe/rebenok-putaet-bukvy/">статья о путанице</a>.</li>
        </ul>
        <p>Если целая строка пока даётся трудно, читайте её вдвоём. Начните предложение сами и оставьте ребёнку одно знакомое слово.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="teksty1">
        <h2 id="teksty1">Первые тексты: по 2-3 коротких предложения</h2>
${textBlock(MINI_TEXTS.first)}
        <p class="subscribe__note">Эти же тексты - на листе А4: <a href="${BASE}teksty-kratkie/">«Первые тексты по слогам»</a> - распечатайте и читайте с карандашом.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="teksty2">
        <h2 id="teksty2">Второй шаг: мини-истории</h2>
${textBlock(MINI_TEXTS.stories)}
        <p class="subscribe__note">Все четыре истории можно <a href="${BASE}teksty-istorii/">распечатать на одном листе А4</a>.</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="plan">
        <h2 id="plan">Пять минут с рассказом «Кот»</h2>
        <ol>
          <li><strong>Первая минута.</strong> Найдите в рассказе слово «кот». Сколько раз оно встречается без заголовка? В каждом из трёх предложений по одному разу.</li>
          <li><strong>Ещё две минуты.</strong> Взрослый читает «Вот», ребёнок заканчивает «кот». Во втором предложении поменяйтесь ролями. «Мур-мур» произнесите хором.</li>
          <li><strong>Четвёртая минута.</strong> Закройте рассказ ладонью. Спросите, что ел кот. Если ребёнок забыл, вместе найдите предложение со словом «кашу».</li>
          <li><strong>Последняя минута.</strong> Откройте «Кот» без подсказок. Предложите перечитать одно любимое предложение целиком.</li>
        </ol>
        <p>Если хочется продолжить, выберите «Сову». Попросите ребёнка придумать, что делал кот, пока сова спала.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Чтение в игре</h2>
        <p>В <a href="/bukvosha/">«Буквоше»</a> слоги и слова озвучены записями: «Собери слово», «Пианино слогов» и <a href="/kubiki-zayceva/">склады Зайцева</a> готовят руку и слух к текстам. Печатные материалы и игра - одна и та же линия обучения.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}">Листы «Тексты по слогам»</a>
          <a class="btn btn--outline" href="/skazki/po-slogam/">Сказки по слогам</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/kak-nauchit-rebenka-chitat/">Как научить ребёнка читать: пошаговая методика</a></li>
          <li><a href="/poleznoe/slova-iz-3-i-4-bukv/">Слова из 3 и 4 букв для первого чтения</a></li>
          <li><a href="/poleznoe/chtenie-po-slogam-ne-poluchaetsya/">Чтение по слогам не получается: что делать</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/teksty-dlya-chteniya-po-slogam/index.html',
    html: head({
      site, url, title, description,
      keywords: 'тексты для чтения по слогам, первые тексты по слогам, тексты по слогам 1 класс, короткие тексты для дошкольников, читать по слогам распечатать',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: '8 коротких текстов для чтения по слогам',
          description, inLanguage: 'ru',
          datePublished: ARTICLE_DATE, dateModified: '2026-12-30',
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

export function tekstyPages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), articlePage(site)];
}
