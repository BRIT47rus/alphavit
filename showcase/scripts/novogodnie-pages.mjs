/* Новогодний кластер витрины (2026-12-07): адвент на 24 дня, письмо Деду Морозу,
   хаб зимних листов /pechat/novogodnie/ и три листа А4 (прописи, лабиринт, карточки).
   Шаблоны (head, sheetFrame, mazeSvg...) - общие с scripts/pechat-pages.mjs.
   Данные - src/data/novogodnie.mjs. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, mazeSvg,
} from './pechat-pages.mjs';
import { ADVENT, WINTER_CARDS, WINTER_PROPIS, WINTER_MAZE } from '../src/data/novogodnie.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const NY_BASE = '/pechat/novogodnie/';
const ADVENT_URL = '/novogodniy-advent/';
const PISMO_URL = '/pismo-dedu-morozu/';
const NY_HOME = { name: 'Новогодние листы', url: NY_BASE };

/* ── Адвент ── */
const DAY_MONTH = 'декабря';

const adventPage = (site) => {
  const items = [HOME, { name: 'Новогодний адвент', url: ADVENT_URL }];
  const title = 'Новогодний адвент для детей: 24 задания до Нового года | Буквоша';
  const description = 'Адвент на 24 дня: каждый день - буква или слово и задание на 5 минут для детей 3–7 лет. Отмечайте выполненное - прогресс сохранится на этом устройстве.';
  const days = ADVENT.map((d, i) => {
    const link = d.href ? `\n        <p class="advent-day__link"><a href="${d.href}">${esc(d.label)} →</a></p>` : '';
    return `      <li class="advent-item">
        <label class="advent-day">
          <input type="checkbox" data-advent="${i + 1}">
          <span class="advent-day__check" aria-hidden="true"></span>
          <span class="advent-day__body">
            <span class="advent-day__date">${i + 1} ${DAY_MONTH}</span>
            <span class="advent-day__word">${esc(d.word)}</span>
            <span class="advent-day__task">${esc(d.task)}</span>
          </span>
        </label>${link}
      </li>`;
  }).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Новогодний адвент «Буквоша»</h1>
        <p class="lead">Двадцать четыре дня до праздника - двадцать четыре коротких задания на букву или слово. Каждое занимает около пяти минут и не требует подготовки.</p>
        <p class="subscribe__note">Задания не привязаны к дате: начните с любого дня. Отметки сохраняются в браузере этого устройства.</p>
      </div>

      <section class="section-card" aria-labelledby="progress">
        <h2 id="progress">Ваш прогресс</h2>
        <p class="advent-count" data-advent-count aria-live="polite">0 из ${ADVENT.length}</p>
        <div class="advent-progress" data-advent-progress role="progressbar" aria-label="Выполнено заданий адвента" aria-valuemin="0" aria-valuemax="${ADVENT.length}" aria-valuenow="0">
          <span class="advent-progress__bar" data-advent-bar></span>
        </div>
      </section>

      <section class="section-card" aria-labelledby="days">
        <h2 id="days">Задания по дням</h2>
        <ol class="advent-list">
${days}
        </ol>
      </section>

      <section class="section-card" aria-labelledby="after">
        <h2 id="after">Что дальше</h2>
        <p>После адвента зимние листы остаются в разделе: <a href="${NY_BASE}">новогодние прописи, лабиринт и карточки слов</a> можно распечатать и повторить в январе - зимой малыши любят возвращаться к знакомым словам.</p>
        <p>Письмо Деду Морозу можно написать на <a href="${PISMO_URL}">отдельной странице</a> - оно соберётся на листе А4 из трёх ответов.</p>
        <p>Любите адвент на стене? <a href="${NY_BASE}advent/">Распечатайте ленту из 24 карточек</a> - разрежьте по пунктиру и снимайте по одной в день.</p>
      </section>`;
  return {
    url: ADVENT_URL,
    dist: 'novogodniy-advent/index.html',
    html: head({
      site, url: ADVENT_URL, title, description,
      keywords: 'новогодний адвент для детей, адвент буквы, задания до нового года, новогодние задания для детей 3-7 лет, адвент календарь',
      ogType: 'article',
      jsonld: [
        creativeLd(site, ADVENT_URL, 'Новогодний адвент «Буквоша»: 24 задания', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/novogodnie.js" defer></script>\n'),
  };
};

/* ── Письмо Деду Морозу ── */
const pismoPage = (site) => {
  const url = PISMO_URL;
  const items = [HOME, { name: 'Письмо Деду Морозу', url }];
  const title = 'Письмо Деду Морозу: шаблон для печати А4 | Буквоша';
  const description = 'Письмо Деду Морозу для ребёнка 3–7 лет: заполните имя, возраст и желание - лист А4 соберётся сам. Печать в один клик, данные никуда не отправляются.';
  const qr = `${site}${NY_BASE}`;
  const letter = `      <p class="sheet__title">Письмо Деду Морозу</p>
      <div class="sheet__letter">
        <p>Дорогой Дедушка Мороз!</p>
        <p>Меня зовут <span class="fill fill--name" data-pismo="child"></span>, мне <span class="fill fill--short" data-pismo="age"></span> лет. В этом году я старался быть добрым и слушался маму и папу.</p>
        <p>Пожалуйста, принеси мне: <span class="fill fill--wide" data-pismo="wish"></span>.</p>
        <p>А ещё я оставлю тебе печенье и молоко. Спасибо!</p>
        <p class="sheet__sign">С любовью, <span class="fill fill--name" data-pismo="child-sign"></span></p>
      </div>
      <div class="sheet__drawbox"><span class="sheet__hint">Нарисуй здесь себя и Деда Мороза</span></div>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Письмо Деду Морозу</h1>
        <p class="lead">Заполните три поля - письмо соберётся на листе А4. Ребёнок допишет подпись и нарисует картинку, а родитель отправит письмо в конверте или принесёт на утренник.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Заполните письмо</h2>
        <form class="sheet-form" data-pismo-form>
          <label for="pismo-child">Имя ребёнка</label>
          <input id="pismo-child" name="child" type="text" maxlength="20" autocomplete="off" placeholder="Например, Аня">
          <label for="pismo-age">Возраст</label>
          <input id="pismo-age" name="age" type="number" min="1" max="12" inputmode="numeric" placeholder="4">
          <label for="pismo-wish">Что хочешь получить в подарок</label>
          <textarea id="pismo-wish" name="wish" maxlength="160" rows="2" placeholder="Например, конструктор и мягкого зайца"></textarea>
        </form>
        <p class="subscribe__note">Письмо собирается в браузере: ничего не отправляется и не сохраняется.</p>
      </section>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Письмо · Дед Мороз', letter, qr, `Больше новогодних листов: <b>bukwosha.ru</b>`, { header: false })}
        ${printActions(`${NY_BASE}`, 'Новогодние листы')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как отправить письмо</h2>
        <p>Прочитайте письмо вместе с ребёнком, спросите, что он хочет попросить, и вместе допишите пожелание. Подпись и рисунок - его собственные: так письмо становится по-настоящему детским.</p>
        <p>Опустите письмо в почтовый ящик или отнесите на ёлку в детском саду - у многих утренников есть «почтовый ящик Деда Мороза».</p>
      </section>`;
  return {
    url,
    dist: 'pismo-dedu-morozu/index.html',
    html: head({
      site, url, title, description,
      keywords: 'письмо деду морозу шаблон, письмо деду морозу распечатать, письмо от ребенка деду морозу, шаблон письма деду морозу для детей',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Письмо Деду Морозу: шаблон для печати', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/novogodnie.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Зимние листы: хаб ── */
const winterHub = (site) => {
  const items = [HOME, SECTION, NY_HOME];
  const title = 'Новогодние листы для печати: прописи и карточки | Буквоша';
  const description = 'Зимние листы А4 для детей 3–7 лет: прописи слов «ёлка» и «снег», лабиринт «Дорога к Деду Морозу», карточки зимних слов. Печать без регистрации.';
  const card = (edge, href, name, text, btn) => `        <section class="section-card accent-edge--${edge}" aria-labelledby="${href.replace(/\W+/g, '-')}">
          <h2 id="${href.replace(/\W+/g, '-')}"><a href="${href}">${name}</a></h2>
          <p>${text}</p>
          <p><a class="btn btn--outline" href="${href}">${btn}</a></p>
        </section>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Новогодние листы для печати</h1>
        <p class="lead">Зимние прописи, лабиринт и карточки слов - листы А4 для занятий до праздника и после него. Адвент на 24 дня и письмо Деду Морозу - на отдельных страницах.</p>
      </div>

${card('gold', `${NY_BASE}propisi/`, 'Новогодние прописи', 'Слова «ЁЛКА», «СНЕГ», «ДЕД», «ЗИМА»: обведите контур и напишите слово на строчке рядом.', 'Смотреть прописи')}

${card('green', `${NY_BASE}labirint/`, 'Лабиринт «Дорога к Деду Морозу»', 'Помогите котёнку дойти до звёздочки и соберите слово ПОДАРОК по буквам.', 'Смотреть лабиринт')}

${card('blue', `${NY_BASE}labirint-sanki/`, 'Лабиринт «Санки» (простой)', 'Пять букв на дорожке к санкам - первый лабиринт, который ребёнок пройдёт сам.', 'Смотреть лабиринт')}

${card('purple', `${NY_BASE}labirint-snegovik/`, 'Лабиринт «Снеговик» (посложнее)', 'Восемь букв и запутанная дорога к снеговику - для уверенно читающих.', 'Смотреть лабиринт')}

${card('blue', `${NY_BASE}kartochki/`, 'Карточки зимних слов', 'Восемь слов с картинками: ЁЛКА, СНЕГ, ШАР, САНКИ и другие. Разрежьте по пунктиру и читайте.', 'Смотреть карточки')}

${card('purple', `${NY_BASE}advent/`, 'Адвент-лента на стену', 'Двадцать четыре карточки с заданиями на одном листе А4: разрежьте по пунктиру и вешайте по одной в день.', 'Распечатать ленту')}

${card('green', '/pechat/trafarety/', 'Трафареты для вырезания', 'Снежинка, снеговик, олень, ёлочка и другие фигуры: обведите по контуру или вырежьте, соберите гирлянду из мини-копий.', 'Смотреть трафареты')}

      <section class="section-card" aria-labelledby="more">
        <h2 id="more">Ещё к празднику</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="/raskraski/novogodnie/"><b>Новогодние раскраски</b><span>восемь зимних картинок: ёлочка, снеговик, подарки - онлайн и на А4</span></a></li>
          <li class="pechat-link"><a href="${ADVENT_URL}"><b>Новогодний адвент</b><span>24 задания: буква или слово в каждый день</span></a></li>
          <li class="pechat-link"><a href="${PISMO_URL}"><b>Письмо Деду Морозу</b><span>заполните три поля - лист А4 соберётся сам</span></a></li>
          <li class="pechat-link"><a href="/pechat/propisi-po-imeni/"><b>Пропись с именем</b><span>имя ребёнка по контуру и строчки для письма</span></a></li>
          <li class="pechat-link"><a href="/poleznoe/novogodnie-stihi-dlya-detey/"><b>Новогодние стихи</b><span>короткие стихи для детей 3–7 лет к празднику</span></a></li>
          <li class="pechat-link"><a href="/pechat/trafarety/"><b>Трафареты для вырезания</b><span>снежинка, снеговик, олень, ёлочка и другие фигуры на А4</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как распечатать</h2>
        <p>Откройте лист и нажмите «Распечатать / сохранить PDF»: в диалоге печати можно сразу отправить лист на принтер или сохранить PDF. Все материалы бесплатные.</p>
        <p>На каждом листе - QR-код: наведите камеру, и игра «Буквоша» откроется с новогодними словами, которые звучат вслух.</p>
      </section>`;
  return {
    url: NY_BASE,
    dist: 'pechat/novogodnie/index.html',
    html: head({
      site, url: NY_BASE, title, description,
      keywords: 'новогодние прописи распечатать, зимние листы для детей, новогодние карточки слов, лабиринт дед мороз, задания на зиму для дошкольников',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + NY_BASE, inLanguage: 'ru', audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 7 } },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

/* ── Зимние листы: три страницы-листа ── */
const winterSheetPage = (site, { slug, title, description, h1, lead, body, tag, note, keywords, howTitle, how, gameLink, gameLabel }) => {
  /* gameLink одновременно ведёт QR-код листа и кнопку «Открыть игру» */
  const url = `${NY_BASE}${slug}/`;
  const items = [HOME, SECTION, NY_HOME, { name: h1, url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${h1}</h1>
        <p class="lead">${lead}</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(tag, body, gameLink, note, { header: false })}
        ${printActions(gameLink, gameLabel)}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">${howTitle}</h2>
        ${how}
        <p class="subscribe__note">Все новогодние листы - в разделе <a href="${NY_BASE}">«Новогодние листы»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/novogodnie/${slug}/index.html`,
    html: head({
      site, url, title, description, keywords,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const winterPropisiBody = () => {
  const rows = WINTER_PROPIS.map((word) => {
    const letters = [...word];
    return `        <div class="nrow">
          <div class="sheet__trace nrow__trace" aria-hidden="true">${letters.map((ch) => `<span class="trace trace--outline">${ch}</span>`).join('')}</div>
          <div class="wline">${letters.map((ch) => `<span class="wline__hint wline__hint--script">${ch.toUpperCase()}</span>`).join('')}</div>
        </div>`;
  }).join('\n');
  return `      <p class="sheet__title">Новогодние прописи</p>
      <p class="sheet__sub">Обведи слово по контуру и напиши его на строчке рядом</p>
      <div class="sheet__nrows" aria-label="Слова для прописи">
${rows}
      </div>`;
};

const winterLabirintBody = () => {
  const slots = [...WINTER_MAZE.word].map(() => '_').join(' ');
  return `      <p class="sheet__title">Дорога к Деду Морозу</p>
      <p class="sheet__sub">Помоги котёнку дойти до звёздочки и собери буквы слова по порядку</p>
      <div class="sheet__maze">
        ${mazeSvg(WINTER_MAZE.word, WINTER_MAZE.letter)}
      </div>
      <p class="sheet__task">Слово: <b>${slots}</b></p>`;
};

/* Дополнительные зимние лабиринты (2026-12-08): тот же генератор mazeSvg,
   новые слова - «Снеговик» (8 букв, сложный) и «Санки» (5 букв, полегче). */
const winterMazeBody = (word, title, sub) => {
  const slots = [...word].map(() => '_').join(' ');
  return `      <p class="sheet__title">${title}</p>
      <p class="sheet__sub">${sub}</p>
      <div class="sheet__maze">
        ${mazeSvg(word, word[0])}
      </div>
      <p class="sheet__task">Слово: <b>${slots}</b></p>`;
};

const winterCardsBody = () => {
  const cards = WINTER_CARDS.map((c) => `<span class="pcard"><span class="pcard__e" aria-hidden="true">${c.emoji}</span><span class="pcard__w">${esc(c.word)}</span></span>`).join('\n');
  return `      <p class="sheet__title">Слова зимы</p>
      <p class="sheet__sub">✂ Разрежьте по пунктиру - 8 карточек. Прочитайте слово и найдите картинку</p>
      <div class="sheet__pcards sheet__pcards--winter">
${cards}
      </div>`;
};

/* ── Адвент-лента: те же 24 дня, но печатная - карточки для стены ── */
const adventLentaBody = () => {
  const cards = ADVENT.map((d, i) => `        <div class="lenta-card">
          <span class="lenta-card__head"><span class="lenta-card__date">${i + 1}</span><span class="lenta-card__e" aria-hidden="true">${d.emoji}</span></span>
          <span class="lenta-card__word">${esc(d.word)}</span>
          <span class="lenta-card__task">${esc(d.short)}</span>
        </div>`).join('\n');
  return `      <p class="sheet__title">Адвент-лента «Буквоша»</p>
      <p class="sheet__sub">✂ Разрежьте по пунктиру - 24 карточки. Вешайте на стену по одной</p>
      <div class="sheet__lenta" aria-label="Карточки адвента, 24 дня">
${cards}
      </div>`;
};

export function novogodniePages(site) {
  return [
    adventPage(site),
    pismoPage(site),
    winterHub(site),
    winterSheetPage(site, {
      slug: 'propisi',
      title: 'Новогодние прописи «ёлка», «снег» — распечатать А4 | Буквоша',
      description: 'Новогодние прописи для детей 3–7 лет: слова ЁЛКА, СНЕГ, ДЕД и ЗИМА. Обведите контур по буквам и напишите слово на строчке. Лист А4 бесплатно.',
      h1: 'Новогодние прописи',
      lead: 'Четыре зимних слова на одном листе: сначала обведите буквы по контуру, затем напишите слово на строчке рядом.',
      body: winterPropisiBody(),
      tag: 'Прописи · Новый год',
      note: 'Слова зимы в игре: <b>bukwosha.ru</b>',
      keywords: 'новогодние прописи распечатать, прописи ёлка, прописи зима, прописи снег, зимние прописи для детей',
      howTitle: 'Как заниматься',
      how: '<p>Сначала ребёнок обводит слово по контуру пальцем, потом карандашом. Проговаривайте буквы вслух: Ё-Л-К-А, С-Н-Е-Г.</p><p>Слово «ДЕД» - самое короткое, с него удобно начинать. Затем попросите ребёнка написать свой первый зимний рисунок и подписать его.</p>',
      gameLink: GAME_ROOT,
      gameLabel: 'Открыть игру «Буквоша»',
    }),
    winterSheetPage(site, {
      slug: 'labirint',
      title: 'Лабиринт «Дорога к Деду Морозу» — распечатать А4 | Буквоша',
      description: 'Новогодний лабиринт для детей 4–7 лет: проведи котёнка к звёздочке и собери слово ПОДАРОК по буквам. Распечатайте лист А4 и играйте карандашом.',
      h1: 'Лабиринт «Дорога к Деду Морозу»',
      lead: 'Котёнок ждёт в левом верхнем углу. Проведите линию по дорожке и соберите слово ПОДАРОК по буквам - черточки внизу листа подскажут место.',
      body: winterLabirintBody(),
      tag: 'Лабиринт · Новый год',
      note: 'Игры про зиму: <b>bukwosha.ru</b>',
      keywords: 'новогодний лабиринт распечатать, лабиринт дед мороз, лабиринт для детей 4-7 лет, зимний лабиринт с буквами',
      howTitle: 'Как проходить лабиринт',
      how: '<p>Ведите линию карандашом, не пересекая стен. Буквы на верной дорожке читайте вслух по порядку - из них сложится слово ПОДАРОК.</p><p>После листа можно вспомнить, что слово начинается с буквы П, и поискать такую же букву в тексте новогодней открытки.</p>',
      gameLink: GAME_ROOT,
      gameLabel: 'Открыть игру «Буквоша»',
    }),
    winterSheetPage(site, {
      slug: 'labirint-snegovik',
      title: 'Лабиринт «Снеговик» — распечатать А4 | Буквоша',
      description: 'Зимний лабиринт для детей 5–7 лет: проведи линию к снеговику и собери слово СНЕГОВИК из восьми букв. Распечатайте лист А4 и проходите карандашом.',
      h1: 'Лабиринт «Снеговик»',
      lead: 'Лабиринт посложнее: восемь букв на дорожке к снеговику. Ведите линию карандашом и читайте буквы вслух - из них сложится слово СНЕГОВИК.',
      body: winterMazeBody('СНЕГОВИК', 'Дорога к снеговику', 'Проведи котёнка к снеговику и собери буквы слова по порядку'),
      tag: 'Лабиринт · Новый год',
      note: 'Игры про зиму: <b>bukwosha.ru</b>',
      keywords: 'лабиринт снеговик распечатать, зимний лабиринт для детей 5-7 лет, лабиринт с буквами а4, лабиринт слово снеговик',
      howTitle: 'Как проходить лабиринт',
      how: '<p>Это лабиринт для тех, кто уже уверенно читает: букв восемь, дорожка длиннее, чем в «Дороге к Деду Морозу». Сначала пройдите дорожку глазами, потом - карандашом.</p><p>Соберите слово и спросите ребёнка: сколько в слове слогов? (Три: СНЕ-ГО-ВИК.) Какой слог первый?</p>',
      gameLink: GAME_ROOT,
      gameLabel: 'Открыть игру «Буквоша»',
    }),
    winterSheetPage(site, {
      slug: 'labirint-sanki',
      title: 'Лабиринт «Санки» — распечатать А4 | Буквоша',
      description: 'Простой зимний лабиринт для детей 4–5 лет: проведи котёнка к санкам и собери слово САНКИ из пяти букв. Лист А4 бесплатно, для карандаша.',
      h1: 'Лабиринт «Санки»',
      lead: 'Пять букв и одна извилистая дорожка к санкам. Этот лабиринт проще «Дороги к Деду Морозу» - хорош для первого самостоятельного прохождения.',
      body: winterMazeBody('САНКИ', 'Дорога к санкам', 'Помоги котёнку доехать на санках и собери буквы слова по порядку'),
      tag: 'Лабиринт · Новый год',
      note: 'Игры про зиму: <b>bukwosha.ru</b>',
      keywords: 'лабиринт санки распечатать, лабиринт для детей 4-5 лет, простой лабиринт с буквами, зимний лабиринт а4',
      howTitle: 'Как проходить лабиринт',
      how: '<p>Начните с пальца, а карандаш подключайте, когда дорожка найдена: так маленькие дети не боятся «испортить» лист ошибкой.</p><p>Слово САНКИ короткое - попросите ребёнка назвать первый звук и придумать ещё одно слово на «С» (снег, стул, сокол).</p>',
      gameLink: GAME_ROOT,
      gameLabel: 'Открыть игру «Буквоша»',
    }),
    winterSheetPage(site, {
      slug: 'kartochki',
      title: 'Карточки зимних слов для детей — распечатать А4 | Буквоша',
      description: 'Карточки новогодних слов для вырезания: ЁЛКА, СНЕГ, ШАР, ЗИМА, САНКИ, ЛЁД, ШАПКА, ЗВЕЗДА. Восемь карточек с картинками на листе А4 бесплатно.',
      h1: 'Карточки зимних слов',
      lead: 'Восемь коротких слов с картинками. Разрежьте лист по пунктиру и раскладывайте карточки на столе: ребёнок читает слово и находит картинку.',
      body: winterCardsBody(),
      tag: 'Карточки · Новый год',
      note: 'Собери слово в игре бесплатно: <b>bukwosha.ru</b>',
      keywords: 'карточки зимних слов распечатать, новогодние карточки слов, карточки ёлка снег, слова про зиму для детей',
      howTitle: 'Как играть с карточками',
      how: '<p>Покажите карточку и попросите прочитать слово самому. Затем переверните карточку картинкой вниз и спросите, что было написано.</p><p>Разложите карточки в ряд и попросите найти слово, которое начинается с буквы С: СНЕГ и САНКИ.</p>',
      gameLink: GAME_ROOT,
      gameLabel: 'Собрать слово в игре',
    }),
    winterSheetPage(site, {
      slug: 'advent',
      title: 'Адвент-лента на стену: 24 карточки — А4 | Буквоша',
      description: 'Лента адвента: 24 карточки с заданиями на листе А4. Разрежьте по пунктиру и вешайте по одной - обратный отсчёт до Нового года с буквами и словами.',
      h1: 'Адвент-лента на стену',
      lead: 'Двадцать четыре карточки на одном листе А4: разрежьте по пунктиру и вешайте на стену по одной. Задания те же, что в интерактивном адвенте - по пять минут в день.',
      body: adventLentaBody(),
      tag: 'Лента · Новый год',
      note: 'Интерактивный адвент: <b>bukwosha.ru</b>',
      keywords: 'адвент календарь распечатать, адвент лента на стену, новогодний календарь заданий, адвент для детей распечатать бесплатно',
      howTitle: 'Как пользоваться лентой',
      how: '<p>Разрежьте лист по пунктиру и закрепите карточки на стене в ряд. Каждый день снимайте одну карточку и выполняйте задание - оно займёт около пяти минут.</p><p>Снятую карточку можно отдавать ребёнку как «билетик дня»: так обратный отсчёт до праздника становится осязаемым, а слова и буквы повторяются сами.</p>',
      gameLink: `${site}${ADVENT_URL}`,
      gameLabel: 'Открыть интерактивный адвент',
    }),
  ];
}
