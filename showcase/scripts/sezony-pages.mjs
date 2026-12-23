/* Сезонные кластеры витрины (2026-12-07): 23 февраля и 8 марта.
   Каждый сезон: хаб + три материала - открытка-генератор (собирается в браузере
   тем же механизмом, что письмо Деду Морозу: novogodnie.js, атрибуты data-pismo),
   прописи слов и карточки слов. Шаблоны - общие с scripts/pechat-pages.mjs,
   данные - src/data/sezony.mjs. Публикуем заранее (декабрь), чтобы к сезону
   страницы уже были в индексе. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, relatedList,
} from './pechat-pages.mjs';
import { FEB_PROPIS, FEB_CARDS, MART_PROPIS, MART_CARDS } from '../src/data/sezony.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const FEB_BASE = '/pechat/23-fevralya/';
const MART_BASE = '/pechat/8-marta/';

/* Соседние листы того же сезона (открытка / прописи / карточки) для блока «С этим листом смотрят». */
const seasonSiblings = (base, url, hubName) => relatedList([
  ['otkrytka/', 'Открытка', 'заполните три поля и распечатайте'],
  ['propisi/', 'Прописи', 'обведите слово по контуру и напишите его'],
  ['kartochki/', 'Карточки слов', 'восемь слов с картинками на А4'],
].map(([p, name, note]) => [base + p, `${name} · ${hubName}`, note]).filter(([href]) => href !== url));

/* ── Тела листов ── */

/* Прописи сезона: контур + строчка-подсказка на каждое слово (как зимние). */
const propisiBody = (words, title, sub) => {
  const rows = words.map((word) => {
    const letters = [...word];
    return `        <div class="nrow">
          <div class="sheet__trace nrow__trace" aria-hidden="true">${letters.map((ch) => `<span class="trace trace--outline">${ch}</span>`).join('')}</div>
          <div class="wline">${letters.map((ch) => `<span class="wline__hint">${ch}</span>`).join('')}</div>
        </div>`;
  }).join('\n');
  return `      <p class="sheet__title">${title}</p>
      <p class="sheet__sub">${sub}</p>
      <div class="sheet__nrows" aria-label="Слова для прописи">
${rows}
      </div>`;
};

const kartochkiBody = (cards, title, sub) => {
  const items = cards.map((c) => `<span class="pcard">${c.img ? `<img class="pcard__pic" src="/img/${c.img}.webp" width="256" height="256" alt="" aria-hidden="true">` : `<span class="pcard__e" aria-hidden="true">${c.emoji}</span>`}<span class="pcard__w">${esc(c.word)}</span></span>`).join('\n');
  return `      <p class="sheet__title">${title}</p>
      <p class="sheet__sub">${sub}</p>
      <div class="sheet__pcards sheet__pcards--compact">
${items}
      </div>`;
};

/* Открытка: поля заполняются в форме, лист собирается в браузере.
   Зеркала - novogodnie.js: data-pismo="<имя поля формы>"; подпись ребёнка
   (child-sign) дублирует поле child. Род и фразы задаются параметрами. */
const otkrytkaBody = ({ greet, dear, wishPhrase, loveLine, drawHint }) => `      <div class="sheet__letter">
        <p class="otkrytka__greet">${greet}</p>
        <p>${dear} <span class="fill fill--name" data-pismo="to"></span>!</p>
        <p>${wishPhrase} <span class="fill fill--wide" data-pismo="wish"></span>.</p>
        <p>${loveLine}</p>
        <p class="sheet__sign">С любовью, <span class="fill fill--name" data-pismo="child-sign"></span></p>
      </div>
      <div class="sheet__drawbox"><span class="sheet__hint">${drawHint}</span></div>`;

/* ── Страницы сезона ── */

const seasonHub = (site, { base, name, title, description, keywords, lead, cards, more, extraNote }) => {
  const items = [HOME, SECTION, { name, url: base }];
  const card = (edge, href, id, cardTitle, text, btn) => `        <section class="section-card accent-edge--${edge}" aria-labelledby="${id}">
          <h2 id="${id}"><a href="${href}">${cardTitle}</a></h2>
          <p>${text}</p>
          <p><a class="btn btn--outline" href="${href}">${btn}</a></p>
        </section>`;
  const moreLinks = more.map((m) => `          <li class="pechat-link"><a href="${m.href}"><b>${m.name}</b><span>${m.note}</span></a></li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${name}: листы для печати</h1>
        <p class="lead">${lead}</p>
      </div>

${cards.map((c) => card(c.edge, c.href, c.id, c.title, c.text, c.btn)).join('\n\n')}

      <section class="section-card" aria-labelledby="more">
        <h2 id="more">Ещё к празднику</h2>
        <ul class="pechat-links">
${moreLinks}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как распечатать</h2>
        <p>Откройте материал и нажмите «Распечатать / сохранить PDF». Все листы бесплатные и собираются без регистрации. ${extraNote}</p>
      </section>`;
  return {
    url: base,
    dist: base.replace(/^\//, '').replace(/\/$/, '') + '/index.html',
    html: head({
      site, url: base, title, description, keywords,
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + base, inLanguage: 'ru', audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 7 } },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

/* Открытка-генератор сезона (форма + лист). */
const otkrytkaPage = (site, o) => {
  const items = [HOME, SECTION, { name: o.hubName, url: o.base }, { name: o.h1, url: o.url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${o.h1}</h1>
        <p class="lead">${o.lead}</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Заполните открытку</h2>
        <form class="sheet-form" data-pismo-form>
          <label for="otk-to">${o.toLabel}</label>
          <input id="otk-to" name="to" type="text" maxlength="20" autocomplete="off" placeholder="${o.toPlaceholder}">
          <label for="otk-child">Имя ребёнка</label>
          <input id="otk-child" name="child" type="text" maxlength="20" autocomplete="off" placeholder="Например, Аня">
          <label for="otk-wish">${o.wishLabel}</label>
          <textarea id="otk-wish" name="wish" maxlength="120" rows="2" placeholder="${o.wishPlaceholder}"></textarea>
        </form>
        <p class="subscribe__note">Открытка собирается в браузере: ничего не отправляется и не сохраняется.</p>
      </section>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(o.tag, otkrytkaBody({ greet: o.greet, dear: o.dear, wishPhrase: o.wishPhrase, loveLine: o.loveLine, drawHint: o.drawHint }), `${site}${o.base}`, o.note, { header: false })}
        ${printActions(o.base, o.hubName)}
      </section>

${seasonSiblings(o.base, o.url, o.hubName)}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">${o.howTitle}</h2>
        ${o.how}
        <p class="subscribe__note">Все листы сезона - в разделе <a href="${o.base}">«${o.hubName}»</a>.</p>
      </section>`;
  return {
    url: o.url,
    dist: o.url.replace(/^\//, '').replace(/\/$/, '') + '/index.html',
    html: head({
      site, url: o.url, title: o.title, description: o.description, keywords: o.keywords,
      ogType: 'article',
      jsonld: [
        creativeLd(site, o.url, o.title, o.description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/novogodnie.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* Лист сезона без формы (прописи, карточки). */
const seasonSheetPage = (site, o) => {
  const items = [HOME, SECTION, { name: o.hubName, url: o.base }, { name: o.h1, url: o.url }];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${o.h1}</h1>
        <p class="lead">${o.lead}</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(o.tag, o.body, GAME_ROOT, o.note, { header: false })}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

${seasonSiblings(o.base, o.url, o.hubName)}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">${o.howTitle}</h2>
        ${o.how}
        <p class="subscribe__note">Все листы сезона - в разделе <a href="${o.base}">«${o.hubName}»</a>.</p>
      </section>`;
  return {
    url: o.url,
    dist: o.url.replace(/^\//, '').replace(/\/$/, '') + '/index.html',
    html: head({
      site, url: o.url, title: o.title, description: o.description, keywords: o.keywords,
      ogType: 'article',
      jsonld: [
        creativeLd(site, o.url, o.title, o.description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── 23 февраля ── */
const fevralPages = (site) => [
  seasonHub(site, {
    base: FEB_BASE,
    name: '23 февраля',
    title: '23 февраля для детей: открытка, прописи, карточки | Буквоша',
    description: 'Листы к 23 февраля для детей 3–7 лет: открытка папе (заполните три поля), прописи слов ПАПА и ДЕД, карточки слов. Печать А4 без регистрации.',
    keywords: '23 февраля для детей, открытка папе распечатать, поделки 23 февраля детям, прописи папа, задания 23 февраля дошкольники',
    lead: 'Открытка папе, прописи и карточки слов - материалы для занятий к 23 февраля. Открытка собирается из трёх полей и печатается на А4.',
    cards: [
      { edge: 'gold', href: `${FEB_BASE}otkrytka/`, id: 'f23-otkrytka', title: 'Открытка папе', text: 'Заполните имя, пару добрых слов и имя ребёнка - открытка соберётся на листе А4. Ребёнок допишет подпись и нарисует картинку.', btn: 'Сделать открытку' },
      { edge: 'green', href: `${FEB_BASE}propisi/`, id: 'f23-propisi', title: 'Прописи к 23 февраля', text: 'Слова «ПАПА», «ДЕД», «ФЛАГ», «САМОЛЁТ»: обведите контур и напишите слово на строчке рядом.', btn: 'Смотреть прописи' },
      { edge: 'blue', href: `${FEB_BASE}kartochki/`, id: 'f23-kartochki', title: 'Карточки слов к 23 февраля', text: 'Восемь слов с картинками: ПАПА, ДЕД, ФЛАГ, РАКЕТА и другие. Разрежьте по пунктиру и читайте.', btn: 'Смотреть карточки' },
    ],
    more: [
      { href: '/poleznoe/trafarety-k-23-fevralya/', name: 'Трафареты к 23 февраля', note: 'флаг, звезда, танки и самолёты - вырежьте и раскрасьте' },
      { href: MART_BASE, name: 'Листы к 8 марта', note: 'открытка маме, прописи МАМА и БАБУШКА, карточки' },
      { href: '/pechat/novogodnie/', name: 'Новогодние листы', note: 'адвент-лента, прописи, лабиринт и письмо Деду Морозу' },
      { href: '/pechat/propisi-po-imeni/', name: 'Пропись с именем', note: 'имя ребёнка по контуру и строчки для письма' },
    ],
    extraNote: 'Открытку лучше распечатать заранее: у ребёнка будет время спокойно подписать и раскрасить её до праздника.',
  }),
  otkrytkaPage(site, {
    base: FEB_BASE,
    hubName: '23 февраля',
    url: `${FEB_BASE}otkrytka/`,
    h1: 'Открытка папе с 23 февраля',
    title: 'Открытка папе с 23 февраля — сделать и распечатать | Буквоша',
    description: 'Открытка папе к 23 февраля для ребёнка 3–7 лет: заполните имя, добрые слова и имя ребёнка - лист А4 соберётся сам. Печать в один клик.',
    keywords: 'открытка папе 23 февраля, открытка папе распечатать, открытка папе от ребенка, открытка 23 февраля сделать самому',
    lead: 'Три поля - и открытка готова: ребёнок подписывает её сам и рисует картинку. Получится подарок, сделанный руками ребёнка, а не купленный.',
    toLabel: 'Кому открытка (папа, дедушка, брат)',
    toPlaceholder: 'папа',
    wishLabel: 'Каким он был в этом году',
    wishPlaceholder: 'самым сильным, добрым и весёлым',
    greet: 'С 23 февраля!',
    dear: 'Дорогой',
    wishPhrase: 'В этом году ты был',
    loveLine: 'Я очень тебя люблю и горжусь тобой!',
    tag: 'Открытка · 23 февраля',
    note: 'Все листы к 23 февраля: <b>bukwosha.ru</b>',
    drawHint: 'Нарисуй с папой ваш любимый вид спорта',
    howTitle: 'Как подарить открытку',
    how: '<p>Заполните поля вместе с ребёнком: спросите, каким папа был в этом году, и запишите его слова - так открытка станет по-настоящему детской.</p><p>Подпись и рисунок ребёнок делает сам. Даже каракули трогают взрослых сильнее типографской открытки.</p>',
  }),
  seasonSheetPage(site, {
    base: FEB_BASE,
    hubName: '23 февраля',
    url: `${FEB_BASE}propisi/`,
    h1: 'Прописи к 23 февраля',
    title: 'Прописи к 23 февраля: слова ПАПА, ДЕД, ФЛАГ — А4 | Буквоша',
    description: 'Прописи к 23 февраля для детей 3–7 лет: слова ПАПА, ДЕД, ФЛАГ и САМОЛЁТ. Обведите контур по буквам и напишите слово на строчке. Лист А4 бесплатно.',
    keywords: 'прописи 23 февраля, прописи папа распечатать, прописи флаг, слова к 23 февраля для детей',
    lead: 'Четыре слова праздника на одном листе: сначала обведите буквы по контуру, затем напишите слово на строчке рядом.',
    body: propisiBody(FEB_PROPIS, 'Прописи к 23 февраля', 'Обведи слово по контуру и напиши его на строчке рядом'),
    tag: 'Прописи · 23 февраля',
    note: 'Слова праздника в игре: <b>bukwosha.ru</b>',
    howTitle: 'Как заниматься',
    how: '<p>Начните со слова «ДЕД» - оно короткое. Проговаривайте буквы вслух: Д-Е-Д. Затем «ПАПА» - в нём дважды повторяется слог ПА.</p><p>После прописи попросите ребёнка написать слово «ПАПА» на открытке - занятие сразу превращается в подарок.</p>',
  }),
  seasonSheetPage(site, {
    base: FEB_BASE,
    hubName: '23 февраля',
    url: `${FEB_BASE}kartochki/`,
    h1: 'Карточки слов к 23 февраля',
    title: 'Карточки слов к 23 февраля для детей — А4 | Буквоша',
    description: 'Карточки слов к 23 февраля для вырезания: ПАПА, ДЕД, ФЛАГ, САМОЛЁТ, РАКЕТА, МЕДАЛЬ, ЗВЕЗДА, ПОДАРОК. Восемь карточек с картинками на листе А4.',
    keywords: 'карточки слов 23 февраля, карточки папа дед, слова к 23 февраля для детей, карточки флаг ракета',
    lead: 'Восемь слов с картинками. Разрежьте лист по пунктиру и раскладывайте карточки на столе: ребёнок читает слово и находит картинку.',
    body: kartochkiBody(FEB_CARDS, 'Слова праздника', '✂ Разрежьте по пунктиру - 8 карточек. Прочитайте слово и найдите картинку'),
    tag: 'Карточки · 23 февраля',
    note: 'Собери слово в игре бесплатно: <b>bukwosha.ru</b>',
    howTitle: 'Как играть с карточками',
    how: '<p>Покажите карточку и попросите прочитать слово самому. Затем переверните карточку картинкой вниз и спросите, что было написано.</p><p>Разложите карточки в ряд и попросите найти слова, которые начинаются с буквы П: ПАПА и ПОДАРОК.</p>',
  }),
];

/* ── 8 марта ── */
const martaPages = (site) => [
  seasonHub(site, {
    base: MART_BASE,
    name: '8 марта',
    title: '8 марта для детей: открытка, прописи, карточки | Буквоша',
    description: 'Листы к 8 марта для детей 3–7 лет: открытка маме (заполните три поля), прописи слов МАМА и БАБУШКА, карточки слов. Печать А4 без регистрации.',
    keywords: '8 марта для детей, открытка маме распечатать, поделки 8 марта детям, прописи мама, задания 8 марта дошкольники',
    lead: 'Открытка маме, прописи и карточки слов - материалы для занятий к 8 марта. Открытка собирается из трёх полей и печатается на А4.',
    cards: [
      { edge: 'purple', href: `${MART_BASE}otkrytka/`, id: 'm8-otkrytka', title: 'Открытка маме', text: 'Заполните имя, пару добрых слов и имя ребёнка - открытка соберётся на листе А4. Ребёнок допишет подпись и нарисует букет.', btn: 'Сделать открытку' },
      { edge: 'green', href: `${MART_BASE}propisi/`, id: 'm8-propisi', title: 'Прописи к 8 марта', text: 'Слова «МАМА», «БАБУШКА», «ЦВЕТОК», «ТЮЛЬПАН»: обведите контур и напишите слово на строчке рядом.', btn: 'Смотреть прописи' },
      { edge: 'blue', href: `${MART_BASE}kartochki/`, id: 'm8-kartochki', title: 'Карточки слов к 8 марта', text: 'Восемь слов с картинками: МАМА, БАБУШКА, ЦВЕТОК, ТЮЛЬПАН и другие. Разрежьте по пунктиру и читайте.', btn: 'Смотреть карточки' },
    ],
    more: [
      { href: '/poleznoe/trafarety-k-8-marta/', name: 'Трафареты к 8 марта', note: 'цветы, сердечки и подарки - вырежьте и раскрасьте' },
      { href: FEB_BASE, name: 'Листы к 23 февраля', note: 'открытка папе, прописи ПАПА и ДЕД, карточки' },
      { href: '/pechat/novogodnie/', name: 'Новогодние листы', note: 'адвент-лента, прописи, лабиринт и письмо Деду Морозу' },
      { href: '/pechat/propisi-po-imeni/', name: 'Пропись с именем', note: 'имя ребёнка по контуру и строчки для письма' },
    ],
    extraNote: 'Открытку лучше распечатать заранее: у ребёнка будет время спокойно подписать и раскрасить её до праздника.',
  }),
  otkrytkaPage(site, {
    base: MART_BASE,
    hubName: '8 марта',
    url: `${MART_BASE}otkrytka/`,
    h1: 'Открытка маме с 8 марта',
    title: 'Открытка маме с 8 марта — сделать и распечатать | Буквоша',
    description: 'Открытка маме к 8 марта для ребёнка 3–7 лет: заполните имя, добрые слова и имя ребёнка - лист А4 соберётся сам. Печать в один клик.',
    keywords: 'открытка маме 8 марта, открытка маме распечатать, открытка маме от ребенка, открытка 8 марта сделать самому',
    lead: 'Три поля - и открытка готова: ребёнок подписывает её сам и рисует маме букет. Подарок от ребёнка, а не из магазина.',
    toLabel: 'Кому открытка (мама, бабушка, сестра)',
    toPlaceholder: 'мама',
    wishLabel: 'Какая она у тебя',
    wishPlaceholder: 'самая красивая, добрая и любимая',
    greet: 'С 8 марта!',
    dear: 'Дорогая',
    wishPhrase: 'Ты у меня',
    loveLine: 'Я очень тебя люблю!',
    tag: 'Открытка · 8 марта',
    note: 'Все листы к 8 марта: <b>bukwosha.ru</b>',
    drawHint: 'Нарисуй маме букет цветов',
    howTitle: 'Как подарить открытку',
    how: '<p>Заполните поля вместе с ребёнком: спросите, какая у него мама, и запишите его слова - «самая красивая» из уст ребёнка звучит лучше любых стихов.</p><p>Подпись и рисунок ребёнок делает сам. Букет нарисованных тюльпанов мама сохранит дольше настоящих.</p>',
  }),
  seasonSheetPage(site, {
    base: MART_BASE,
    hubName: '8 марта',
    url: `${MART_BASE}propisi/`,
    h1: 'Прописи к 8 марта',
    title: 'Прописи к 8 марта: МАМА, БАБУШКА, ЦВЕТОК — А4 | Буквоша',
    description: 'Прописи к 8 марта для детей 3–7 лет: слова МАМА, БАБУШКА, ЦВЕТОК и ТЮЛЬПАН. Обведите контур по буквам и напишите слово на строчке. Лист А4 бесплатно.',
    keywords: 'прописи 8 марта, прописи мама распечатать, прописи бабушка, слова к 8 марта для детей',
    lead: 'Четыре слова праздника на одном листе: сначала обведите буквы по контуру, затем напишите слово на строчке рядом.',
    body: propisiBody(MART_PROPIS, 'Прописи к 8 марта', 'Обведи слово по контуру и напиши его на строчке рядом'),
    tag: 'Прописи · 8 марта',
    note: 'Слова праздника в игре: <b>bukwosha.ru</b>',
    howTitle: 'Как заниматься',
    how: '<p>Начните со слова «МАМА» - в нём дважды повторяется слог МА. Проговаривайте вслух: М-А-М-А.</p><p>Затем попросите ребёнка написать слово «МАМА» на открытке - занятие сразу превращается в подарок.</p>',
  }),
  seasonSheetPage(site, {
    base: MART_BASE,
    hubName: '8 марта',
    url: `${MART_BASE}kartochki/`,
    h1: 'Карточки слов к 8 марта',
    title: 'Карточки слов к 8 марта для детей — А4 | Буквоша',
    description: 'Карточки слов к 8 марта для вырезания: МАМА, БАБУШКА, ЦВЕТОК, ТЮЛЬПАН, СЕРДЦЕ, ПОДАРОК, ШАРФ, ПИРОГ. Восемь карточек с картинками на листе А4.',
    keywords: 'карточки слов 8 марта, карточки мама бабушка, слова к 8 марта для детей, карточки цветок тюльпан',
    lead: 'Восемь слов с картинками. Разрежьте лист по пунктиру и раскладывайте карточки на столе: ребёнок читает слово и находит картинку.',
    body: kartochkiBody(MART_CARDS, 'Слова праздника', '✂ Разрежьте по пунктиру - 8 карточек. Прочитайте слово и найдите картинку'),
    tag: 'Карточки · 8 марта',
    note: 'Собери слово в игре бесплатно: <b>bukwosha.ru</b>',
    howTitle: 'Как играть с карточками',
    how: '<p>Покажите карточку и попросите прочитать слово самому. Затем переверните карточку картинкой вниз и спросите, что было написано.</p><p>Разложите карточки в ряд и попросите найти слова на букву М: МАМА и МАРТ. А на букву П: ПОДАРОК и ПИРОГ.</p>',
  }),
];

export function sezonyPages(site) {
  return [...fevralPages(site), ...martaPages(site)];
}
