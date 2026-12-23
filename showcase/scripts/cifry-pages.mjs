/* Раздел «Цифры и счёт» (/pechat/cifry/, 2026-12-08): прописи цифр 1-10,
   примеры до 10 и 20 (+ генератор), домики состава числа. Страницы собираются
   по образцу pechat-pages.mjs / knizhki-pages.mjs: лист А4 живёт в HTML
   (класс .sheet), печать - /js/pechat.js, QR ведёт в игру.
   Три SEO-статьи «Полезного» генерируются из того же модуля:
   /poleznoe/uchim-cifry/, /poleznoe/sostav-chisla/, /poleznoe/primery-do-10-i-20/. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, qrSvg,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';
import {
  CIFRY, makeExamples, exampleHtml, examplesAnswerLine,
  pairsFor, DOMIKI_SHEETS, PRIMERY_SETS,
} from '../src/data/cifry.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/cifry/';
const HUB_CRUMB = { name: 'Цифры и счёт', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const TINY_ANSWERS = (list) => `Ответы для проверки: ${examplesAnswerLine(list)}`;

/* ── Лист: пропись цифры ── */
const cifraSheet = (c, qrUrl) => {
  const emojis = Array.from({ length: c.n }, () => c.emoji);
  const countPics = Array.from({ length: c.n }, () => (c.img
    ? `<img class="count-pic" src="/img/${c.img}.webp" width="128" height="128" alt="" aria-hidden="true">`
    : c.emoji));
  const deco = emojis.slice(0, Math.min(c.n, 4));
  const left = deco.slice(0, 2);
  const right = deco.slice(2, 4);
  const decoSpan = (list) => (list.length ? `<span class="sheet__deco" aria-hidden="true">${list.join('')}</span>` : '');
  const hint = (ch) => `<span class="wline__hint wline__hint--script">${ch}</span>`;
  const body = `      <p class="sheet__title">${decoSpan(left)} Цифра ${c.n} ${decoSpan(right)}</p>
      <div class="sheet__trace" aria-hidden="true">
        <span class="trace trace--outline">${c.n}</span><span class="trace">${c.n}</span><span class="trace">${c.n}</span><span class="trace">${c.n}</span>
      </div>
      <div class="sheet__lines" aria-label="Строчки для тренировки">
        <div class="wline">${hint(c.n)}${hint(c.n)}${hint(c.n)}</div>
        <div class="wline">${hint(c.n)}</div>
        <div class="wline"><span class="wline__hint wline__hint--script">${c.word.toLowerCase()}</span></div>
      </div>
      <div class="sheet__count" aria-label="Количество: ${esc(c.label)}">
        <span class="count-emoji" aria-hidden="true">${countPics.join('')}</span>
        <p class="count-label">${esc(c.label)}</p>
      </div>`;
  return sheetFrame(`Прописи · цифра ${c.n}`, body, qrUrl, GAME_NOTE);
};

const CIFRA_BASE = '/pechat/propisi-cifr/';
const cifraUrl = (c) => `${CIFRA_BASE}cifra-${c.n}/`;

const cifraPage = (site, c, idx) => {
  const url = cifraUrl(c);
  const items = [HOME, SECTION, { name: 'Прописи цифр', url: CIFRA_BASE }, { name: `Цифра ${c.n}`, url }];
  const prev = CIFRY[idx - 1];
  const next = CIFRY[idx + 1];
  const title = `Прописи цифра ${c.n} (${c.word.toLowerCase()}) — распечатать А4 | Буквоша`;
  const description = `Прописи цифры ${c.n} для детей 4-7 лет: обведи цифру по контуру, потренируйся на строчках и посчитай столько же ${c.label}. Лист А4 бесплатно, без регистрации.`;
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${cifraUrl(prev)}">← Цифра ${prev.n}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${CIFRA_BASE}">Все цифры</a>`,
    next ? `<a class="btn btn--outline" href="${cifraUrl(next)}" data-next>Цифра ${next.n} →</a>` : '<span></span>',
  ].join('\n        ');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Прописи: цифра ${c.n} (${c.word.toLowerCase()})</h1>
        <p class="lead">Обведите цифру по контуру, повторите на строчках и посчитайте столько же предметов: цифра соединяется с количеством.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${cifraSheet(c, GAME_ROOT)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с листом</h2>
        <p>Сначала посчитайте предметы в нижнем ряду вслух: ${esc(c.label)}. Затем обведите цифру ${c.n} пальцем и карандашом и повторите её на строчках - сначала по серым подсказкам, потом самостоятельно.</p>
        <p>Проверьте понимание: попросите ребёнка принести столько же ложек, кубиков или машинок - «столько, сколько ${esc(c.label)}». Так цифра остаётся именем количества, а не закорючкой.</p>
        <p>Дальше по теме: <a href="/poleznoe/uchim-cifry/">статья «Учим цифры от 1 до 10»</a>, <a href="/pechat/sostav-chisla/">домики состава числа</a> и <a href="/pechat/primery/">примеры для распечатки</a>.</p>
      </section>

      <nav class="tale-nav" aria-label="Соседние цифры">
        ${navLinks}
      </nav>`;
  return {
    url,
    dist: `pechat/propisi-cifr/cifra-${c.n}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `прописи цифра ${c.n}, цифра ${c.n} распечатать, прописи цифр для дошкольников, ${c.word.toLowerCase()} для детей, обвести цифру`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Прописи: цифра ${c.n} (${c.word.toLowerCase()})`, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const propisiCatalog = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Прописи цифр', url: CIFRA_BASE }];
  const title = 'Прописи цифр 1-10 для детей: распечатать А4 | Буквоша';
  const description = 'Прописи всех цифр от 1 до 10 для печати на А4: обведи цифру по контуру, потренируйся на строчках и посчитай предметы. Бесплатно, без регистрации.';
  const cards = CIFRY.map((c) => `        <li class="pechat-card">
          <a href="${cifraUrl(c)}">
            <span class="pechat-card__letter">${c.n}</span>
            <span class="pechat-card__title">${esc(c.word.toLowerCase())}</span>
          </a>
        </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Прописи цифр от 1 до 10</h1>
        <p class="lead">Лист на каждую цифру: контур для обводки, строчки для тренировки и ряд предметов для счёта. Распечатайте А4 - и занимайтесь без экрана.</p>
      </div>

      <section class="section-card" aria-labelledby="list">
        <h2 id="list" class="visually-hidden">Все цифры</h2>
        <ul class="pechat-grid pechat-grid--letters">
${cards}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Начните с предметов, а не с письма: посчитайте нижний ряд вслух, отсчитайте столько же кубиков. Потом обведите цифру и напишите её на строчках. Идеальный порядок - от количества к знаку, а не наоборот.</p>
        <p class="subscribe__note">С чего начать счёт и как связать цифру с количеством - в статье <a href="/poleznoe/uchim-cifry/">«Учим цифры от 1 до 10»</a>. Дальше по теме: <a href="/pechat/sostav-chisla/">состав числа</a> и <a href="/pechat/primery/">примеры</a>.</p>
      </section>`;
  return {
    url: CIFRA_BASE,
    dist: 'pechat/propisi-cifr/index.html',
    html: head({
      site, url: CIFRA_BASE, title, description,
      keywords: 'прописи цифр распечатать, прописи цифр для дошкольников, цифры 1-10 прописи, учим цифры распечатать, прописи цифра а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + CIFRA_BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: CIFRY.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: `Цифра ${c.n}`, url: site + cifraUrl(c) })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Лист: примеры ── */
const primerySheetBody = (set) => {
  const list = makeExamples({ mode: set.mode, max: set.max, count: set.count, seed: set.slug });
  const cells = list.map((e) => `          <span class="prim">${exampleHtml(e)}</span>`).join('\n');
  return `      <p class="sheet__title">${esc(set.title)}</p>
      <p class="sheet__sub">${esc(set.task)}</p>
      <div class="sheet__primery" style="grid-template-columns:repeat(${set.cols},minmax(0,1fr))" aria-label="Примеры">
${cells}
      </div>
      <p class="prim-answers">${esc(TINY_ANSWERS(list))}</p>`;
};

const primerySheet = (set, qrUrl) => sheetFrame(`Примеры · ${set.max === 20 ? 'до 20' : 'до 10'}`, primerySheetBody(set), qrUrl, GAME_NOTE);

const PRIMERY_BASE = '/pechat/primery/';
const primeryUrl = (set) => `${PRIMERY_BASE}${set.slug}/`;

const primerySetPage = (site, set, idx) => {
  const url = primeryUrl(set);
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Примеры', url: PRIMERY_BASE }, { name: set.title, url }];
  const next = PRIMERY_SETS[idx + 1];
  const title = `${set.title} — распечатать А4 | Буквоша`;
  const description = `${set.title} для детей 5-7 лет: ${set.count} примеров на листе А4, ответы для проверки внизу. Распечатайте бесплатно - и решайте по 10 примеров в день.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(set.title)}</h1>
        <p class="lead">${esc(set.count)} примеров на одном листе А4: печатайте и решайте понемногу - по 10-15 примеров за занятие.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${primerySheet(set, GAME_ROOT)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с листом</h2>
        <p>Не решайте весь лист сразу: отрежьте или закройте полосу из 10 примеров - короткое занятие работает лучше длинного. Ответы для проверки - мелкой строкой внизу листа: сверяйте после решения, а не во время.</p>
        <p>Если ребёнок решает медленно - вернитесь к <a href="/pechat/sostav-chisla/">домикам состава числа</a>: примеры решаются быстро, когда состав числа знает наизусть.</p>
        <p>Лист закончился? Соберите новый на <a href="${PRIMERY_BASE}generator/">генераторе примеров</a> - бесплатно и без регистрации.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nextset">
        <h2 id="nextset">Следующий набор</h2>
        <p><a href="${primeryUrl(next)}">${esc(next.title)}</a> - ${esc(next.count)} примеров на листе А4.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/primery/${set.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${set.title.toLowerCase()} распечатать, примеры по математике ${set.max} для детей, примеры до ${set.max} для дошкольников, математика распечатать а4`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, set.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Страница: генератор примеров ── */
const GENERATOR_URL = '/pechat/primery/generator/';

const primeryGeneratorPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Примеры', url: PRIMERY_BASE }, { name: 'Генератор', url: GENERATOR_URL }];
  const title = 'Генератор примеров по математике для детей | Буквоша';
  const description = 'Генератор примеров до 10 и 20: сложение, вычитание и примеры с окошками. Выберите вариант - лист А4 соберётся сразу, печатайте новые наборы каждый день.';
  const opt = (arr) => arr.map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join('');
  const defaultSet = PRIMERY_SETS[0];
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Генератор примеров по математике</h1>
        <p class="lead">Выберите тип примеров и предел - лист А4 соберётся прямо в браузере. Каждый вариант новый: печатайте свежий набор хоть каждый день.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Вариант листа</h2>
        <form class="sheet-form" data-primery-form novalidate>
          <label for="primery-mode">Тип примеров</label>
          <select id="primery-mode" name="mode">${opt([
    { value: 'add', label: 'Сложение' },
    { value: 'sub', label: 'Вычитание' },
    { value: 'mix', label: 'Сложение и вычитание' },
    { value: 'miss', label: 'С окошками (найди пропущенное число)' },
  ])}</select>
          <label for="primery-max">Предел</label>
          <select id="primery-max" name="max">${opt([{ value: 10, label: 'до 10' }, { value: 20, label: 'до 20' }])}</select>
          <label for="primery-count">Сколько примеров</label>
          <select id="primery-count" name="count">${opt([{ value: 16, label: '16' }, { value: 24, label: '24' }, { value: 40, label: '40' }])}</select>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать примеры</button>
          </div>
        </form>
        <p class="subscribe__note">Всё считается прямо в браузере - примеры никуда не отправляются. Без JS на странице остаётся готовый лист со сложением до 10.</p>
      </section>

      <section class="section-card" data-sheet-holder data-primery aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Примеры · до 10</span>
            </div>
            <div class="sheet__body" data-primery-body>
${primerySheetBody(defaultSet)}
            </div>
            <div class="sheet__foot">
              ${qrSvg(GAME_ROOT)}
              <span class="sheet__qr-note">${GAME_NOTE}</span>
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="why">
        <h2 id="why">Зачем каждый день новые примеры</h2>
        <p>Дети быстро запоминают порядок примеров в одном листе - и решают «по памяти», а не по составу числа. Свежий набор каждый день держит счёт честным: ребёнок считает, а не вспоминает.</p>
        <p>Достаточно 10-15 примеров в день. Если решение идёт медленно - вернитесь к <a href="/pechat/sostav-chisla/">домикам состава числа</a> и к статье <a href="/poleznoe/primery-do-10-i-20/">«Примеры до 10 и 20: как учить»</a>.</p>
      </section>`;
  return {
    url: GENERATOR_URL,
    dist: 'pechat/primery/generator/index.html',
    html: head({
      site, url: GENERATOR_URL, title, description,
      keywords: 'генератор примеров по математике, генератор примеров до 10, генератор примеров распечатать, примеры для первоклассника генератор',
      ogType: 'website',
      jsonld: [
        creativeLd(site, GENERATOR_URL, 'Генератор примеров по математике', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/primery.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const primeryCatalog = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Примеры', url: PRIMERY_BASE }];
  const title = 'Примеры по математике до 10 и 20: распечатать | Буквоша';
  const description = 'Готовые листы примеров для детей 5-7 лет: сложение и вычитание до 10 и 20, примеры с окошками. Ответы для проверки на листе, генератор новых наборов.';
  const cards = PRIMERY_SETS.map((set, i) => `
      <section class="section-card accent-edge--${['blue', 'green', 'gold', 'purple'][i % 4]}" aria-labelledby="p-${set.slug}">
        <h2 id="p-${set.slug}"><a href="${primeryUrl(set)}">${esc(set.title)}</a></h2>
        <p>${esc(set.count)} примеров на листе А4, ответы для проверки внизу. ${esc(set.task)}.</p>
        <p><a class="btn btn--outline" href="${primeryUrl(set)}">Распечатать лист</a></p>
      </section>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Примеры по математике: до 10 и до 20</h1>
        <p class="lead">Готовые листы А4 и генератор новых наборов. Начните с сложения до 10, добавьте вычитание - и решайте по 10-15 примеров в день.</p>
      </div>

${cards}

      <section class="section-card accent-edge--blue" aria-labelledby="gen">
        <h2 id="gen">Генератор примеров</h2>
        <p>Выберите тип (сложение, вычитание, с окошками) и предел (10 или 20) - и соберите свежий лист: каждый вариант новый, «по памяти» решать не получится.</p>
        <p><a class="btn btn-cta" href="${GENERATOR_URL}">Собрать примеры</a></p>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">С чего начать</h2>
        <p>Примеры решаются быстро, когда ребёнок знает <a href="/pechat/sostav-chisla/">состав числа</a> - из каких частей собирается 5, 7 или 10. Как понять, что он готов, и как заниматься - в статье <a href="/poleznoe/primery-do-10-i-20/">«Примеры до 10 и 20: как учить и распечатать»</a>.</p>
      </section>`;
  return {
    url: PRIMERY_BASE,
    dist: 'pechat/primery/index.html',
    html: head({
      site, url: PRIMERY_BASE, title, description,
      keywords: 'примеры до 10 распечатать, примеры по математике для дошкольников, примеры до 20 для детей, сложение и вычитание распечатать а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + PRIMERY_BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: PRIMERY_SETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + primeryUrl(s) })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Лист: домики состава числа ── */
const domikHtml = (n, { compact = false, blank = false } = {}) => {
  const rows = blank
    ? Array.from({ length: 4 }, () => `<div class="domik__pair${compact ? ' domik__pair--compact' : ''}"><span class="domik__cell--empty"></span><span class="domik__plus">+</span><span class="domik__cell--empty"></span></div>`)
    : pairsFor(n).map(([a, b]) => `<div class="domik__pair${compact ? ' domik__pair--compact' : ''}"><span>${a}</span><span class="domik__plus">+</span><span>${b}</span></div>`);
  const roof = blank ? '<span class="domik__cell--empty"></span>' : `<span>${n}</span>`;
  return `        <div class="domik">
          <div class="domik__roof">${roof}</div>
          <div class="domik__rows">
${rows.join('\n')}
          </div>
        </div>`;
};

const domikiSheetBody = (sheet) => {
  const houses = [];
  for (let n = sheet.from; n <= sheet.to; n++) houses.push(domikHtml(n, { compact: sheet.compact }));
  return `      <p class="sheet__title">${esc(sheet.title)}</p>
      <p class="sheet__sub">Сколько способов собрать каждое число? Проверь пары</p>
      <div class="sheet__domiki${sheet.compact ? ' sheet__domiki--compact' : ''}" aria-label="Домики состава числа">
${houses.join('\n')}
      </div>`;
};

const blankDomikiSheetBody = () => `      <p class="sheet__title">Домик состава числа</p>
      <p class="sheet__sub">Впишите число на крыше и все пары - сколько способов его собрать</p>
      <div class="sheet__domiki sheet__domiki--blank" aria-label="Шаблон домика">
${domikHtml(0, { blank: true })}
${domikHtml(0, { blank: true })}
      </div>`;

const SOSTAV_BASE = '/pechat/sostav-chisla/';
const sostavUrl = (sheet) => `${SOSTAV_BASE}${sheet.slug}/`;

const sostavSheetPage = (site, sheet, idx) => {
  const url = sostavUrl(sheet);
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Состав числа', url: SOSTAV_BASE }, { name: sheet.title, url }];
  const next = DOMIKI_SHEETS[idx + 1];
  const nums = [];
  for (let n = sheet.from; n <= sheet.to; n++) nums.push(n);
  const title = `Состав числа ${sheet.from}-${sheet.to}: домики — распечатать А4 | Буквоша`;
  const description = `Домики состава чисел ${sheet.from}-${sheet.to} на листе А4: из каких пар собирается каждое число. Основа быстрого счёта и примеров без пальцев. Бесплатно.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Домики для чисел ${nums.join(', ')}: в каждом «этаже» - пара, из которой собирается число. Карточка-опора для счёта в уме.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Состав числа', domikiSheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с домиками</h2>
        <p>Возьмите одно число (например, 5) и проговорите все пары: «5 - это 1 и 4, 2 и 3, 3 и 2, 4 и 1». Затем закройте лист и попросите назвать пары по памяти - сначала любые, потом по порядку.</p>
        <p>Игра «засели жильцов»: в домике 5 живёт двое жильцов на каждом этаже, их сумма всегда 5. Ребёнок «заселяет» кубики, пуговицы или конфеты - руки запоминают быстрее глаз.</p>
        <p class="subscribe__note">Как и зачем учить состав - в статье <a href="/poleznoe/sostav-chisla/">«Состав числа до 10: домики, игры и карточки»</a>. Дальше: <a href="/pechat/primery/">примеры для распечатки</a>.</p>
      </section>
${next ? `
      <section class="section-card accent-edge--blue" aria-labelledby="nextset">
        <h2 id="nextset">Следующий лист</h2>
        <p><a href="${sostavUrl(next)}">${esc(next.title)}</a>.</p>
      </section>` : ''}`;
  return {
    url,
    dist: `pechat/sostav-chisla/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `состав числа ${sheet.from}-${sheet.to}, домики состава числа распечатать, состав числа 1 класс, домики чисел для детей а4`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const BLANK_SHEET = { slug: 'domik-shablon', title: 'Шаблон: впиши состав' };

const sostavBlankPage = (site) => {
  const url = `${SOSTAV_BASE}${BLANK_SHEET.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Состав числа', url: SOSTAV_BASE }, { name: 'Шаблон домика', url }];
  const title = 'Домик состава числа: пустой шаблон А4 | Буквоша';
  const description = 'Пустой шаблон домика состава числа: впишите число и все пары. Проверка знания состава, работа у доски и повторение перед примерами. Лист А4 бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Пустой домик состава числа</h1>
        <p class="lead">Шаблон для проверки: впишите число на крыше и все пары, из которых оно собирается. Ребёнок заполняет окошки по памяти.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Состав числа', blankDomikiSheetBody(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как пользоваться шаблоном</h2>
        <p>Напишите на крыше число (например, 7) - и попросите ребёнка заселить все этажи парами: 1 и 6, 2 и 5, 3 и 4… Пропуск пары сразу показывает, какая часть состава «провисает».</p>
        <p>Проверяйте заполненные домики раз в неделю: состав, который вспоминается мгновенно, можно не повторять - а «провисшие» числа возвращаются в занятия.</p>
        <p class="subscribe__note">Заполненные домики всех чисел - на листах <a href="${sostavUrl(DOMIKI_SHEETS[0])}">«Домики 2-5»</a> и <a href="${sostavUrl(DOMIKI_SHEETS[1])}">«Домики 6-10»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/sostav-chisla/${BLANK_SHEET.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'состав числа шаблон, домик состава числа пустой, состав числа карточка распечатать, проверка состава числа',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Пустой домик состава числа', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const sostavCatalog = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB, { name: 'Состав числа', url: SOSTAV_BASE }];
  const title = 'Состав числа до 10: домики распечатать | Буквоша';
  const description = 'Домики состава чисел 2-10 на листах А4: пары для каждого числа, пустой шаблон для проверки. Основа быстрого счёта в уме - бесплатно, без регистрации.';
  const all = [...DOMIKI_SHEETS, BLANK_SHEET];
  const cards = all.map((sheet, i) => `
      <section class="section-card accent-edge--${['gold', 'green', 'purple'][i % 3]}" aria-labelledby="d-${sheet.slug}">
        <h2 id="d-${sheet.slug}"><a href="${sostavUrl(sheet)}">${esc(sheet.title)}</a></h2>
        <p>${sheet === BLANK_SHEET
    ? 'Пустые домики: впишите число и все пары по памяти - раз в неделю, для проверки.'
    : `Домики для чисел ${(() => { const a = []; for (let n = sheet.from; n <= sheet.to; n++) a.push(n); return a.join(', '); })()}: все пары на одном листе.`}</p>
        <p><a class="btn btn--outline" href="${sostavUrl(sheet)}">Распечатать</a></p>
      </section>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Состав числа: домики</h1>
        <p class="lead">«Пять - это два и три». Когда состав числа знает наизусть, примеры решаются без пальцев и без счёта по единице.</p>
      </div>

${cards}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Одно число в неделю: проговорите пары, поиграйте «в жильцов» и в конце недели заполните пустой шаблон. Подробный план - в статье <a href="/poleznoe/sostav-chisla/">«Состав числа до 10: домики, игры и карточки»</a>.</p>
        <p class="subscribe__note">Дальше по теме: <a href="/pechat/primery/">примеры до 10 и 20</a> и <a href="${CIFRA_BASE}">прописи цифр</a>.</p>
      </section>`;
  return {
    url: SOSTAV_BASE,
    dist: 'pechat/sostav-chisla/index.html',
    html: head({
      site, url: SOSTAV_BASE, title, description,
      keywords: 'состав числа до 10 распечатать, домики состава числа, состав числа для дошкольников, домики чисел 1 класс а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + SOSTAV_BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: all.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + sostavUrl(s) })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/cifry/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Цифры и счёт: прописи, примеры и домики А4 | Буквоша';
  const description = 'Печатные материалы про цифры и счёт: прописи цифр 1-10, примеры до 10 и 20 с генератором, домики состава числа. Листы А4 бесплатно, без регистрации.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Цифры и счёт: распечатай и реши</h1>
        <p class="lead">Математика на бумаге для детей 4-7 лет: от первой цифры до примеров без пальцев. Каждое занятие - 10 минут, листы А4 печатаются бесплатно.</p>
      </div>

      <section class="section-card accent-edge--blue" aria-labelledby="c-propisi">
        <h2 id="c-propisi"><a href="${CIFRA_BASE}">Прописи цифр 1-10</a></h2>
        <p>Лист на каждую цифру: большой контур для обводки, строчки для тренировки и ряд предметов для счёта - цифра всегда соединена с количеством.</p>
        <p><a class="btn btn--outline" href="${CIFRA_BASE}">Распечатать прописи</a></p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="c-primery">
        <h2 id="c-primery"><a href="${PRIMERY_BASE}">Примеры до 10 и 20</a></h2>
        <p>Готовые листы: сложение, вычитание, смешанные примеры и «окошки» - найди пропущенное число. Ответы для проверки внизу листа.</p>
        <p><a class="btn btn--outline" href="${PRIMERY_BASE}">Смотреть примеры</a></p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="c-gen">
        <h2 id="c-gen"><a href="${GENERATOR_URL}">Генератор примеров</a></h2>
        <p>Выберите тип и предел - соберите свежий лист примеров прямо в браузере. Каждый вариант новый: решать «по памяти» не получится.</p>
        <p><a class="btn btn--outline" href="${GENERATOR_URL}">Собрать примеры</a></p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="c-sostav">
        <h2 id="c-sostav"><a href="${SOSTAV_BASE}">Состав числа: домики</a></h2>
        <p>Из каких пар собирается 5, 7 или 10? Домики состава - главная карточка-опора перед примерами и переходом через десяток.</p>
        <p><a class="btn btn--outline" href="${SOSTAV_BASE}">Распечатать домики</a></p>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по 10 минут</h2>
        <p>Порядок работает такой: сначала считаем предметы вслух (2-4 года), потом знакомимся с цифрами на прописях (4-5 лет), затем учим состав числа по домикам (5-6 лет) - и только после этого переходим к примерам (6-7 лет).</p>
        <p>Статьи по теме: <a href="/poleznoe/schitat-do-10/">как научить считать до 10</a>, <a href="/poleznoe/uchim-cifry/">учим цифры от 1 до 10</a>, <a href="/poleznoe/sostav-chisla/">состав числа</a>, <a href="/poleznoe/primery-do-10-i-20/">примеры до 10 и 20</a>.</p>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="play">
        <h2 id="play">Игра «Цифры» в разработке</h2>
        <p>Мы готовим обучающую игру «Цифры» в стиле «Буквоши» - с озвучкой и крупными кнопками. А пока считайте на бумаге и тренируйтесь в <a href="/poleznoe/trenazher-scheta/">онлайн-тренажёре счёта</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/poleznoe/trenazher-scheta/">Тренажёр счёта</a>
          <a class="btn btn--outline" href="/cifry/">Страница игры «Цифры»</a>
          <a class="btn btn--outline" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/cifry/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'прописи цифр распечатать, примеры до 10 распечатать, состав числа домики, генератор примеров, математика для дошкольников а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Прописи цифр 1-10', url: site + CIFRA_BASE },
            { '@type': 'ListItem', position: 2, name: 'Примеры до 10 и 20', url: site + PRIMERY_BASE },
            { '@type': 'ListItem', position: 3, name: 'Генератор примеров', url: site + GENERATOR_URL },
            { '@type': 'ListItem', position: 4, name: 'Состав числа: домики', url: site + SOSTAV_BASE },
          ],
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Статьи «Полезного» ── */
const articleShell = ({ site, url, crumb, title, description, keywords, headline, date, jsonldExtra = [], inner, scripts = '', section = { name: 'Полезное', url: '/poleznoe/' } }) => {
  const items = [HOME, section, { name: crumb, url }];
  return {
    url,
    dist: url.replace(/^\//, '').replace(/\/$/, '') + '/index.html',
    html: head({
      site, url, title, description, keywords,
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline, description, inLanguage: 'ru',
          datePublished: date, dateModified: date,
          author: { '@type': 'Organization', name: 'Destiny' },
          publisher: { '@type': 'Organization', name: 'Destiny' },
          mainEntityOfPage: `${site}${url}`,
        },
        breadcrumbLd(site, items),
        ...jsonldExtra,
      ],
    }) + '\n' + bodyHtml(inner, scripts),
  };
};

const ARTICLE_DATE = '2026-12-08';

/* Считалки про цифры от Буквоша (оригинальные двустишия). */
const DIGIT_RHYMES = [
  { n: 1, lines: ['Один - как солнце над рекой:', 'одно светило над землёй.'] },
  { n: 2, lines: ['Два - крылья у птицы, два - глаза,', 'пара сапог и два башмака.'] },
  { n: 3, lines: ['Три - треугольный наш шатёр:', 'три стороны, три угла.'] },
  { n: 4, lines: ['Четыре - лапы у кота:', 'раз, два, три, четыре - красота.'] },
  { n: 5, lines: ['Пять - пальчики в кулаке:', 'сосчитай их по порядку - и держи!'] },
  { n: 6, lines: ['Шесть - точек у божьей коровки,', 'шесть - граней у кубика.'] },
  { n: 7, lines: ['Семь - ноток в песенке простой,', 'семь - дней в неделе, друг мой.'] },
  { n: 8, lines: ['Восемь - как снеговик-снежинка:', 'два колечка - и вся картинка.'] },
  { n: 9, lines: ['Девять - шестёрка с хвостом:', 'перевернём - и снова кувыркнём!'] },
  { n: 10, lines: ['Десять - нолик и один:', 'два брата, а счёт - десяток один.'] },
];

const uchimCifryArticle = (site) => {
  const url = '/poleznoe/uchim-cifry/';
  const title = 'Учим цифры от 1 до 10: игры и задания | Буквоша';
  const description = 'Как выучить цифры от 1 до 10 без зубрёжки: количество раньше знака, считалки про каждую цифру и 6 домашних игр. Плюс прописи цифр для распечатки.';
  const rhymes = DIGIT_RHYMES.map((r) => `        <li><b>${r.n}</b> - ${r.lines[0]}<br>${r.lines[1]}</li>`).join('\n');
  const faq = [
    {
      q: 'С какого возраста учить цифры?',
      a: 'Знакомить со счётом - с 2-3 лет, но в пределах трёх предметов и в быту. Цифры как знаки комфортно учить в 4-5 лет, когда ребёнок уже умеет отсчитывать нужное количество предметов.',
    },
    {
      q: 'Ребёнок путает 6 и 9. Это нормально?',
      a: 'Да, это одна из самых частых путаниц - цифры-«перевёртыши». Помогает привязка к предметам: 6 - точки на божьей коровке, 9 - «шестёрка с хвостом». Проверьте также, как ребёнок пишет цифры: зеркальное письмо проходит к 6-7 годам.',
    },
    {
      q: 'Нужно ли писать цифры, если мы ещё считаем по единице?',
      a: 'Письмо - не раньше устойчивого соотнесения цифры и количества. Пока ребёнок не может принести «три ложки», обводить цифру рано: сначала счёт в жизни, потом знак на бумаге.',
    },
    {
      q: 'Что делать после прописей цифр?',
      a: 'Учить состав числа по домикам - из каких пар собирается 5, 7 или 10. Это база быстрых примеров: у нас есть листы «Состав числа» и статья, как с ними заниматься.',
    },
  ];
  const inner = `      ${crumbsHtml([HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Учим цифры', url }])}
      <div class="page-panel hero-panel">
        <h1>Учим цифры от 1 до 10: без зубрёжки и слёз</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> цифра - это имя количества. Пока ребёнок не умеет отсчитать «три ложки», писать и узнавать знак рано. Порядок такой: считаем предметы, соотносим цифру и количество, и только потом обводим цифру на прописях. 🔢</p>
      </div>

      <figure class="article-ill">
        <img src="/img/poleznoe/uchim-cifry.webp" alt="Котёнок в берете показывает цифры на доске" width="1200" height="750" loading="lazy" decoding="async">
      </figure>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="poryadok">
        <h2 id="poryadok">Три шага к каждой цифре</h2>
        <p>Если вы ещё не начинали счёт - сначала прочитайте <a href="/poleznoe/schitat-do-10/">«Как научить ребёнка считать до 10»</a>: счёт предметов идёт впереди цифр. Дальше на каждую цифру работайте в три шага:</p>
        <ol>
          <li><strong>Считаем.</strong> Берём цифру недели (например, 4) и считаем всё вокруг: четыре тарелки, четыре шага, четыре кубика. В нижнем ряду нашей прописки как раз столько предметов.</li>
          <li><strong>Соотносим.</strong> «Вот знак - четыре. Он значит столько же, сколько лап у кота». Ребёнок кладёт рядом с цифрой 4 кубика, пуговицы или наклейки.</li>
          <li><strong>Пишем.</strong> Обводим цифру пальцем, потом карандашом, потом пишем на строчках. Буква этого шага - лист прописки.</li>
        </ol>
        <p>Одна цифра в неделю - нормальный темп для 4 лет. В 5-6 лет можно две цифры в неделю.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="schitalki">
        <h2 id="schitalki">Считалки про цифры от Буквоша</h2>
        <p>Короткие двустишия для запоминания - повторяйте, пока обводите цифру или считаете предметы. Писали специально для этого раздела:</p>
        <ul class="article-list">
${rhymes}
        </ul>
        <p>Двустишие про 9 и 6 неслучайное: «перевёрнутые» цифры - самая частая путаница. Привязка к картинке («шестёрка с хвостом») работает лучше напоминаний «посмотри внимательно».</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="igry">
        <h2 id="igry">6 игр, чтобы цифра запомнилась</h2>
        <h3>1. «Цифра на тарелке»</h3>
        <p>Выложите на тарелке из ягод, нарезанных бананов или макарон цифру недели - и съешьте её по кусочку, считая вслух.</p>
        <h3>2. «Найди цифру в доме»</h3>
        <p>Цифры окружают нас: на упаковках, часах, пультах, календарях. Устройте охоту: «найди четыре» - и отмечайте, кто первый увидел.</p>
        <h3>3. «Лепим и выкладываем»</h3>
        <p>Цифру недели лепим из пластилина, выкладываем шнурком, рисуем пальцем на манке. Рука запоминает форму лучше, чем глаз.</p>
        <h3>4. «Столько же»</h3>
        <p>Покажите цифру - ребёнок приносит столько же предметов: «три - это три машинки». И обратно: вы даёте горсть кубиков, ребёнок выбирает цифру.</p>
        <h3>5. «Счёт в движении»</h3>
        <p>Хлопните четыре раза, прыгните пять раз, топните два. Тело считает вместе с головой - непоседам это нужнее таблиц.</p>
        <h3>6. «Цифры-соседи»</h3>
        <p>Разложите карточки 1-10 по порядку, одну уберите. Какая спряталась? Так цифры встают в ряд и запоминаются не по одной, а системой.</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы для печати</h2>
        <p>Все цифры 1-10 - по одному листу А4 на каждую: контур для обводки, строчки для тренировки и ряд предметов для счёта:</p>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${CIFRA_BASE}"><b>Прописи цифр 1-10</b><span>лист на каждую цифру - обведи, напиши, посчитай</span></a></li>
          <li class="pechat-link"><a href="${SOSTAV_BASE}"><b>Состав числа: домики</b><span>следующий шаг после цифр - пары чисел</span></a></li>
          <li class="pechat-link"><a href="${PRIMERY_BASE}"><b>Примеры до 10 и 20</b><span>для тех, кто уже уверенно считает</span></a></li>
        </ul>
        <p class="subscribe__note">Список дел по счёту на месяц - в <a href="/poleznoe/kalendar-zanyatiy-30-dney/">календаре занятий на 30 дней</a>.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Цифры в игре</h2>
        <p>Мы готовим отдельную обучающую игру <a href="/cifry/">«Цифры»</a> в стиле «Буквоши» - с озвучкой заданий и крупными кнопками. Оставьте почту на странице игры - напишем в день запуска.</p>
        <p>А пока счёт отлично тренируется на бумаге: печать + руки ребёнка работают лучше любого экрана.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/cifry/">Страница игры «Цифры»</a>
          <a class="btn btn--outline" href="${CIFRA_BASE}">Распечатать прописи цифр</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/sostav-chisla/">Состав числа до 10: домики, игры и карточки</a></li>
          <li><a href="/poleznoe/primery-do-10-i-20/">Примеры до 10 и 20: как учить и распечатать</a></li>
          <li><a href="/poleznoe/schitat-do-10/">Как научить ребёнка считать до 10: пошаговая методика</a></li>
        </ul>
      </section>`;
  return articleShell({
    site, url, crumb: 'Учим цифры', title, description,
    keywords: 'учим цифры, цифры для детей 4-5 лет, как выучить цифры, цифры игры для дошкольников, прописи цифр',
    headline: 'Учим цифры от 1 до 10: количество раньше знака',
    date: ARTICLE_DATE,
    jsonldExtra: [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }],
    inner,
  });
};

const sostavChislaArticle = (site) => {
  const url = '/poleznoe/sostav-chisla/';
  const title = 'Состав числа до 10: домики, игры, карточки | Буквоша';
  const description = 'Что такое состав числа и зачем его учить: методика «домиков», 5 игр и готовые листы А4 для распечатки. База быстрых примеров без пальцев.';
  const faq = [
    {
      q: 'С какого возраста учить состав числа?',
      a: 'Когда ребёнок уверенно считает до 10 и понимает, что за цифрой стоит количество - обычно в 5-6 лет. Раньше состава числа не бывает: сначала «пять конфет», потом «пять - это два и три».',
    },
    {
      q: 'Почему нельзя просто решать примеры?',
      a: 'Можно, но медленно: ребёнок будет присчитывать по единице на пальцах. Состав числа - это «таблица умножения» сложения: зная, что 8 - это 5 и 3, пример 5+3 решается мгновенно, без пересчёта.',
    },
    {
      q: 'Как понять, что состав усвоен?',
      a: 'Назовите число (например, 7) и попросите назвать пары. Если ребёнок называет их за несколько секунд и не пропускает ни одной - состав усвоен, можно переходить к примерам. Раз в неделю полезно проверять на пустом шаблоне домика.',
    },
    {
      q: 'Нужно ли учить состав всех чисел или только 10?',
      a: 'Все числа от 2 до 10: пары внутри «домика» - это и есть будущие примеры. Отдельно выделите состав 10 - он нужен для перехода через десяток (8+5 = 8+2+3).',
    },
  ];
  const inner = `      ${crumbsHtml([HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Состав числа', url }])}
      <div class="page-panel hero-panel">
        <h1>Состав числа до 10: методика «домиков»</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> состав числа - это знание, из каких пар собирается каждое число: «5 - это 1 и 4, 2 и 3, 3 и 2, 4 и 1». Когда пары знает наизусть, примеры решаются в уме, без пальцев и присчитывания. 🏠</p>
      </div>

      <figure class="article-ill">
        <img src="/img/poleznoe/sostav-chisla.webp" alt="Домик состава числа с парами на этажах" width="1200" height="750" loading="lazy" decoding="async">
      </figure>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="chto">
        <h2 id="chto">Что такое состав числа и зачем он нужен</h2>
        <p>Состав числа - «таблица умножения» для сложения и вычитания. Ребёнок, который знает, что 8 - это 5 и 3, решает пример 5+3 одним взглядом. Ребёнок, который не знает, - пересчитывает по единице, устаёт и теряет строку.</p>
        <p>Состав числа нужен не для хвастаемых скоростей. На нём держится всё дальше: примеры в пределах 10, переход через десяток (8+5 - это 8+2 и ещё 3), а потом и столбик. Пропуск состава - самая частая причина «математика не идёт» в 1 классе.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="domik">
        <h2 id="domik">Метод «домиков»: как учить по листу</h2>
        <p>Домик - классическая наглядная опора: число на крыше, на каждом «этаже» - пара, из которой оно собирается. У нас состав числа собран на трёх листах А4: <a href="${sostavUrl(DOMIKI_SHEETS[0])}">домики 2-5</a>, <a href="${sostavUrl(DOMIKI_SHEETS[1])}">домики 6-10</a> и <a href="${sostavUrl(BLANK_SHEET)}">пустой шаблон для проверки</a>.</p>
        <p>Занятие по одному числу (10-15 минут):</p>
        <ol>
          <li><strong>Проговорить.</strong> «Пять - это 1 и 4, 2 и 3, 3 и 2, 4 и 1». Прохлопать каждую пару: один хлопок - четыре хлопка.</li>
          <li><strong>Показать на предметах.</strong> Пять кубиков - отодвиньте один: 1 и 4. Теперь два: 2 и 3. Ребёнок видит, что пары не «придуманы», а реальные.</li>
          <li><strong>Спрятать и угадать.</strong> Пять кубиков под платок, два остались на столе - сколько спряталось? Первая игра «на состав», даже без листа.</li>
          <li><strong>Проверить по памяти.</strong> В конце недели заполните пустой домик: какие пары вспоминаются мгновенно, а какие «провисают»?</li>
        </ol>
        <p>Одно число в неделю - нормальный темп. Состав 10 заслуживает отдельной недели: он нужен для перехода через десяток.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="igry">
        <h2 id="igry">5 игр на состав числа</h2>
        <h3>1. «Засели жильцов»</h3>
        <p>В домике на каждом этаже живёт двое жильцов, а всего в доме - 5 (или 7, или 10) жителей. Ребёнок «заселяет» пуговицы, кубики или конфеты: на первом этаже 1 и 4, на втором 2 и 3…</p>
        <h3>2. «Сколько спряталось?»</h3>
        <p>Отсчитайте число предметов, спрячьте часть под чашку: сколько под ней? Игра «на вычитание», но учит она именно составу.</p>
        <h3>3. «Пальцы-помощники»</h3>
        <p>Состав чисел до 5 живёт на одной руке: «Покажи 4 - сколько пальцев спрятал?» Вторая рука добавляет состав 6-10.</p>
        <h3>4. «Пары-лотерея»</h3>
        <p>Напишите на карточках пары: 1-4, 2-3… и числа-«крыши». Ребёнок подбирает карточки к каждому домику. Карточки удобно вырезать из нашего листа - пары уже напечатаны.</p>
        <h3>5. «Магазин»</h3>
        <p>Цена - состав: «кирпичик стоит 6, плати парой: 4 и 2». Игровая валюта - пуговицы или детали конструктора.</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы для печати</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${sostavUrl(DOMIKI_SHEETS[0])}"><b>Домики 2-5</b><span>первая неделя состава - числа от 2 до 5</span></a></li>
          <li class="pechat-link"><a href="${sostavUrl(DOMIKI_SHEETS[1])}"><b>Домики 6-10</b><span>второй лист - числа от 6 до 10</span></a></li>
          <li class="pechat-link"><a href="${sostavUrl(BLANK_SHEET)}"><b>Пустой шаблон</b><span>впишите число и пары по памяти - проверка раз в неделю</span></a></li>
        </ul>
        <p class="subscribe__note">После состава переходите к <a href="${PRIMERY_BASE}">примерам до 10 и 20</a> - они решаются легко именно на знании пар.</p>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Состав числа в игре</h2>
        <p>В готовой игре <a href="/bukvosha/">«Буквоша»</a> есть задания на внимание к деталям и группировку - они тренируют «схватывание» количества. А отдельная игра <a href="/cifry/">«Цифры»</a> с блоком «состав числа» - в разработке: оставьте почту на её странице, напишем в день запуска.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${SOSTAV_BASE}">Распечатать домики</a>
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
          <li><a href="/poleznoe/primery-do-10-i-20/">Примеры до 10 и 20: как учить и распечатать</a></li>
          <li><a href="/poleznoe/uchim-cifry/">Учим цифры от 1 до 10: игры и задания</a></li>
          <li><a href="/poleznoe/schitat-do-10/">Как научить ребёнка считать до 10</a></li>
        </ul>
      </section>`;
  return articleShell({
    site, url, crumb: 'Состав числа', title, description,
    keywords: 'состав числа, состав числа до 10, домики состава числа, состав числа 1 класс, как выучить состав числа',
    headline: 'Состав числа до 10: домики, игры и карточки',
    date: ARTICLE_DATE,
    jsonldExtra: [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }],
    inner,
  });
};

const primeryArticle = (site) => {
  const url = '/poleznoe/primery-do-10-i-20/';
  const title = 'Примеры до 10 и 20: как учить и распечатать | Буквоша';
  const description = 'Когда ребёнку можно давать примеры и как заниматься с листами: опора на состав числа, «окошки», 10-15 примеров в день. Готовые листы и генератор.';
  const faq = [
    {
      q: 'Когда ребёнку можно решать примеры?',
      a: 'Когда он уверенно считает до 10 и знает состав чисел (что 7 - это 3 и 4, а 8 - это 5 и 3). Обычно это 5,5-7 лет. Примеры без знания состава превращаются в медленный счёт по пальцам - это не тренировка, а наказание.',
    },
    {
      q: 'Отучить от пальцев?',
      a: 'Не запрещать, а давать опору быстрее: пальцы - легальный способ, пока состав в процессе. Когда пары «5 - это 2 и 3» вспоминаются мгновенно, пальцы отпадают сами. Запреты лишь закрепляют привычку хитрить.',
    },
    {
      q: 'Сколько примеров решать в день?',
      a: '10-15 примеров, 3-4 раза в неделю. Лучше короткие занятия каждый день, чем длинный лист раз в неделю: счёт - это навык, он растёт от регулярности.',
    },
    {
      q: 'Что такое примеры с окошками и зачем они?',
      a: 'Это примеры с пропущенным числом: 4 + ▢ = 7. Они учат обратному ходу - от суммы к слагаемому. Именно «окошки» готовят к вычитанию и к уравнениям в школе.',
    },
  ];
  const inner = `      ${crumbsHtml([HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Примеры до 10 и 20', url }])}
      <div class="page-panel hero-panel">
        <h1>Примеры до 10 и 20: как учить и распечатать</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> примеры - третий этап математики: сначала счёт предметов, потом цифры и состав числа, и только потом примеры. Заниматься лучше по 10-15 примеров в день - коротко и регулярно. ➕</p>
      </div>

      <figure class="article-ill">
        <img src="/img/poleznoe/primery-do-10-i-20.webp" alt="Тетрадь с примерами и счётные палочки" width="1200" height="750" loading="lazy" decoding="async">
      </figure>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="gotovnost">
        <h2 id="gotovnost">Ребёнок готов к примерам, если…</h2>
        <ul>
          <li>считает до 10 и обратно без подсказок;</li>
          <li>знает состав чисел: на вопрос «7 - это сколько и сколько?» называет пары за пару секунд;</li>
          <li>понимает знаки +, - и = («плюс - собрать вместе», «минус - убрать», «равно - столько же»).</li>
        </ul>
        <p>Если хотя бы один пункт «провисает» - вернитесь на шаг: <a href="/poleznoe/schitat-do-10/">счёт до 10</a> и <a href="/poleznoe/sostav-chisla/">состав числа</a>. Это не потеря времени: примеры на прочном фундаменте идут сами, а на слабом - через слёзы.</p>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="kak">
        <h2 id="kak">Как заниматься с листами примеров</h2>
        <ol>
          <li><strong>Начните со сложения до 10.</strong> Наш лист «Сложение до 10» - 40 примеров, но решайте по 10: закройте или отрежьте полосу.</li>
          <li><strong>Добавьте вычитание.</strong> Отдельный лист «Вычитание до 10» - минус вводится спокойнее, когда плюс уже знаком.</li>
          <li><strong>Смешайте.</strong> В смешанных листах ребёнок учится сначала посмотреть на знак - половина ошибок первоклассников это «не заметил минус».</li>
          <li><strong>Решите «окошки».</strong> Примеры с пропущенным числом - мостик к вычитанию и уравнениям: «4 плюс сколько - это 7?»</li>
          <li><strong>Поднимите предел до 20.</strong> Когда состав числа в пределах 10 «щелкается», примеры до 20 идут почти без новой теории.</li>
        </ol>
        <p>Проверяйте по ответам внизу листа - после решения, а не по ходу. Ошибка - это не «плохо», а место, куда вернуться.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="trudnosti">
        <h2 id="trudnosti">Типичные трудности и что делать</h2>
        <h3>Считает по пальцам и медленно</h3>
        <p>Пальцы - не враг, а костыль на время. Вернитесь к домикам состава: пример решается быстро, когда пары вспоминаются сами. У нас есть <a href="/poleznoe/sostav-chisla/">отдельная статья про состав числа</a>.</p>
        <h3>Путает плюс и минус</h3>
        <p>Подписывайте знаки: «плюс - вместе в один мешок», «минус - отдали». Раз в неделю решайте смешанный лист, где знак меняется - внимание к знаку тренируется только так.</p>
        <h3>Теряет строку и «съезжает» по листу</h3>
        <p>Закройте линейку картошки: решаем ровно одну полосу из 10 примеров. Меньше на странице - меньше ошибок «не туда».</p>
        <h3>Скучно</h3>
        <p>Печатайте новый вариант каждый день на <a href="${GENERATOR_URL}">генераторе примеров</a>: порядок примеров всегда свежий, и «решать по памяти» не получится.</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="listy">
        <h2 id="listy">Листы и генератор</h2>
        <ul class="pechat-links">
          <li class="pechat-link"><a href="${primeryUrl(PRIMERY_SETS[0])}"><b>Сложение до 10</b><span>40 примеров, ответы внизу листа</span></a></li>
          <li class="pechat-link"><a href="${primeryUrl(PRIMERY_SETS[1])}"><b>Вычитание до 10</b><span>40 примеров на остаток</span></a></li>
          <li class="pechat-link"><a href="${primeryUrl(PRIMERY_SETS[2])}"><b>До 20: сложение и вычитание</b><span>смешанный лист для продвинутых</span></a></li>
          <li class="pechat-link"><a href="${primeryUrl(PRIMERY_SETS[3])}"><b>Примеры с окошками</b><span>найди пропущенное число</span></a></li>
          <li class="pechat-link"><a href="${GENERATOR_URL}"><b>Генератор примеров</b><span>соберите свежий лист - любой тип и предел</span></a></li>
        </ul>
      </section>

      <section class="section-card" aria-labelledby="in-game">
        <h2 id="in-game">Потренироваться онлайн</h2>
        <p>В <a href="/poleznoe/trenazher-scheta/">онлайн-тренажёре счёта</a> можно решать примеры до 10, 20 и 100, тренировать таблицу умножения по одной цифре и искать пропущенное число в любом месте равенства.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/poleznoe/trenazher-scheta/">Начать тренироваться</a>
          <a class="btn btn--outline" href="${PRIMERY_BASE}">Все листы примеров</a>
          <a class="btn btn--outline" href="${GENERATOR_URL}">Собрать примеры</a>
        </div>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
${faq.map((f) => `        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>`).join('\n')}
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что почитать дальше</h2>
        <ul>
          <li><a href="/poleznoe/sostav-chisla/">Состав числа до 10: домики, игры и карточки</a></li>
          <li><a href="/poleznoe/schitat-do-10/">Как научить ребёнка считать до 10</a></li>
          <li><a href="/poleznoe/chek-list-k-shkole/">Что уметь ребёнку к школе: чек-лист по возрастам</a></li>
        </ul>
      </section>`;
  return articleShell({
    site, url, crumb: 'Примеры до 10 и 20', title, description,
    keywords: 'примеры до 10, примеры до 20 для детей, примеры по математике распечатать, примеры для первоклассника, сложение и вычитание в пределах 10',
    headline: 'Примеры до 10 и 20: как учить и распечатать',
    date: ARTICLE_DATE,
    jsonldExtra: [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question', name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }],
    inner,
  });
};

const countTrainerArticle = (site) => {
  const url = '/poleznoe/trenazher-scheta/';
  const title = 'Тренажёр счёта и таблица умножения онлайн | Буквоша';
  const description = 'Бесплатный тренажёр для детей: сложение и вычитание до 100, таблица умножения целиком или по одной цифре. Пропущенное число можно искать в любой части примера.';
  const inner = `      ${crumbsHtml([HOME, { name: 'Родителям', url: '/roditelyam/' }, { name: 'Тренажёр счёта онлайн', url }])}
      <div class="page-panel hero-panel">
        <h1>Тренажёр счёта онлайн</h1>
        <p>Инструмент для родителей · <a href="/roditelyam/">Все инструменты</a></p>
        <p class="lead">Решай примеры и вписывай пропущенное число. Тренируй сложение и вычитание до 100 или умножение: всю таблицу сразу либо одну выбранную цифру. Пропуск может быть в любой части: <strong>2 + □ = 4</strong>, <strong>□ + 2 = 4</strong>, <strong>3 × □ = 12</strong> или <strong>3 × 4 = □</strong>.</p>
      </div>

      <section class="section-card count-trainer" data-count-trainer aria-labelledby="count-trainer-title">
        <h2 id="count-trainer-title">Потренируемся считать? 🧮</h2>
        <p class="count-trainer__intro">Выбери вид тренировки и нажми «Начать». В раунде будет 10 примеров.</p>
        <p class="count-trainer__privacy">Ответы не отправляются на сервер и не сохраняются.</p>
        <div data-trainer-setup>
          <fieldset class="count-trainer__choices" data-level-choices>
            <legend>Сложность</legend>
            <div class="count-trainer__choice-row">
              <button class="count-trainer__choice is-selected" type="button" data-level="10" aria-pressed="true"><strong>До 10</strong><span>Начинаю</span></button>
              <button class="count-trainer__choice" type="button" data-level="20" aria-pressed="false"><strong>До 20</strong><span>Уверенно считаю</span></button>
              <button class="count-trainer__choice" type="button" data-level="100" aria-pressed="false"><strong>До 100</strong><span>Хочу посложнее</span></button>
            </div>
          </fieldset>
          <fieldset class="count-trainer__choices">
            <legend>Примеры</legend>
            <div class="count-trainer__choice-row count-trainer__choice-row--ops">
              <button class="count-trainer__choice is-selected" type="button" data-operation="mix" aria-pressed="true">Вперемешку</button>
              <button class="count-trainer__choice" type="button" data-operation="add" aria-pressed="false">Сложение +</button>
              <button class="count-trainer__choice" type="button" data-operation="sub" aria-pressed="false">Вычитание −</button>
              <button class="count-trainer__choice" type="button" data-operation="mul" aria-pressed="false">Умножение ×</button>
            </div>
          </fieldset>
          <fieldset class="count-trainer__choices" data-table-choices hidden>
            <legend>Таблица умножения</legend>
            <p class="count-trainer__table-hint">Выбери все таблицы или одну цифру для тренировки.</p>
            <div class="count-trainer__choice-row count-trainer__choice-row--tables">
              <button class="count-trainer__choice is-selected" type="button" data-table-digit="all" aria-pressed="true">Все таблицы</button>
              ${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button class="count-trainer__choice" type="button" data-table-digit="${n}" aria-label="Таблица умножения на ${n}" aria-pressed="false">× ${n}</button>`).join('')}
            </div>
          </fieldset>
          <button class="btn btn-cta count-trainer__start" type="button" data-start>Начать 🚀</button>
        </div>

        <div class="count-trainer__play" data-trainer-play hidden>
          <div class="count-trainer__status-row"><span data-progress-label>Пример 1 из 10</span><span data-score-label>Верно: 0</span><span class="count-trainer__streak" data-streak-label>Серия: 0</span></div>
          <p class="count-trainer__mode-label" data-mode-label hidden></p>
          <progress class="count-trainer__progress" data-progress value="0" max="10" aria-label="Прогресс раунда"></progress>
          <p class="count-trainer__prompt">Какое число пропущено?</p>
          <form data-answer-form novalidate>
            <div class="count-trainer__equation" data-equation aria-label="Пример"></div>
            <div class="count-trainer__keypad" aria-label="Клавиатура для ввода ответа">
              ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-digit="${n}" aria-label="Цифра ${n}">${n}</button>`).join('')}
              <button type="button" class="count-trainer__key-action" data-clear aria-label="Очистить ответ">Стереть</button>
              <button type="button" data-digit="0" aria-label="Цифра 0">0</button>
              <button type="button" class="count-trainer__key-action" data-backspace aria-label="Удалить последнюю цифру">⌫</button>
            </div>
            <p class="count-trainer__feedback" data-trainer-feedback role="status" aria-live="polite"></p>
            <div class="count-trainer__actions">
              <button class="btn btn-cta" type="submit" data-check>Проверить</button>
              <button class="btn btn--outline" type="button" data-next hidden>Дальше →</button>
              <button class="btn btn--outline" type="button" data-settings>Настройки</button>
            </div>
          </form>
        </div>
        <div class="count-trainer__result" data-trainer-result hidden>
          <p class="count-trainer__result-emoji" aria-hidden="true">🌟</p>
          <h3 data-result-title tabindex="-1">Раунд завершён!</h3>
          <p data-result-copy></p>
          <button class="btn btn--outline count-trainer__recommendation-toggle" type="button" data-recommendation-toggle aria-controls="count-trainer-recommendation" aria-expanded="false" hidden>Что повторить?</button>
          <section class="count-trainer__recommendation" id="count-trainer-recommendation" data-recommendation-panel role="status" aria-live="polite" aria-label="Совет для следующей тренировки" hidden>
            <h4>Давай повторим!</h4>
            <p data-recommendation-text></p>
            <p class="count-trainer__recommendation-examples"><strong>Попробуй такие примеры:</strong> <span data-recommendation-examples></span></p>
          </section>
          <div class="count-trainer__result-actions">
            <button class="btn btn-cta" type="button" data-again>Сыграть ещё раз</button>
            <button class="btn btn--outline" type="button" data-result-settings>Изменить тренировку</button>
          </div>
        </div>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="how-it-works">
        <h2 id="how-it-works">Как устроен тренажёр</h2>
        <ul>
          <li><strong>До 10</strong> — первые примеры на сложение и вычитание.</li>
          <li><strong>До 20</strong> — следующий шаг, когда примеры до 10 уже получаются.</li>
          <li><strong>До 100</strong> — задания для тех, кто готов к большим числам.</li>
          <li><strong>Умножение</strong> — все таблицы сразу или одна выбранная, например таблица на 7.</li>
          <li>В любом режиме пропуск может оказаться слева, между числами или после знака равно.</li>
        </ul>
        <p>Если примеры пока даются трудно, можно вернуться к <a href="/poleznoe/sostav-chisla/">составу числа</a> или потренироваться на <a href="/pechat/primery/generator/">печатных листах примеров</a>.</p>
      </section>
      <section class="section-card" aria-labelledby="math-links">
        <h2 id="math-links">Ещё про счёт</h2>
        <ul>
          <li><a href="/poleznoe/schitat-do-10/">Как научить ребёнка считать до 10</a></li>
          <li><a href="/poleznoe/uchim-cifry/">Учим цифры от 1 до 10</a></li>
          <li><a href="/poleznoe/primery-do-10-i-20/">Примеры до 10 и 20: как учить и распечатать</a></li>
        </ul>
      </section>
      <section class="section-card accent-edge--green" aria-labelledby="more-trainers">
        <h2 id="more-trainers">Другие тренажёры на сайте</h2>
        <ul>
          <li><a href="/trenazher-chteniya/">Чтение по слогам: слова трёх уровней с озвучкой</a></li>
          <li><a href="/poleznoe/trenazher-bukv/">Буквы: тренажёр в игре «Буквоша» - алфавит по одной букве</a></li>
          <li><a href="/treker-bukv/">Трекер букв: отметить выученное и увидеть следующую букву</a></li>
        </ul>
      </section>`;
  return articleShell({
    site, url, crumb: 'Тренажёр счёта онлайн', title, description,
    keywords: 'тренажёр счёта онлайн, таблица умножения онлайн для детей, тренажёр таблицы умножения по одной цифре, примеры с окошками, сложение и вычитание до 100',
    headline: 'Тренажёр счёта онлайн для детей', date: '2026-12-10', inner,
    section: { name: 'Родителям', url: '/roditelyam/' },
    scripts: '  <script src="/js/tropa.js" defer></script>\n  <script src="/js/trenazher-scheta.js" defer></script>\n',
  });
};

/* ── Экспорт ── */
export function cifryPages(site) {
  return [
    hubPage(site),
    propisiCatalog(site),
    ...CIFRY.map((c, idx) => cifraPage(site, c, idx)),
    primeryCatalog(site),
    ...PRIMERY_SETS.map((set, idx) => primerySetPage(site, set, idx)),
    primeryGeneratorPage(site),
    sostavCatalog(site),
    ...DOMIKI_SHEETS.map((sheet, idx) => sostavSheetPage(site, sheet, idx)),
    sostavBlankPage(site),
    uchimCifryArticle(site),
    sostavChislaArticle(site),
    primeryArticle(site),
    countTrainerArticle(site),
  ];
}
