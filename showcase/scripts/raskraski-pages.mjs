/* Генератор раздела «Раскраски»: /raskraski/ (каталог) и /raskraski/bukva-{slug}/ (30 страниц).
   Данные букв - src/data/raskraski.mjs; стихи и загадки - из poleznoe/stihi-dlya-bukv.html
   (scripts/stihi.mjs, один источник правды с разделом /pechat/). Раздел ссылается с
   /poleznoe/ и /pechat/ и попадает в sitemap. */
import { RASKRASKI, RASKRASKI_PALETTE } from '../src/data/raskraski.mjs';
import { SYL_TABLES } from '../src/data/pechat.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { GAME_URL } from '../src/config.mjs';
import { readPoems } from './stihi.mjs';
import { relatedList, prevNextLinks } from './pechat-pages.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BASE = '/raskraski/';
const HOME = { name: 'Главная', url: '/' };
/* Крошки раскрасок проходят через хаб печатных материалов (2026-12-04, раздел /pechat/):
   «контент для принтера в одном месте» без переезда URL раскрасок. */
const PECHAT = { name: 'Печатные материалы', url: '/pechat/' };
const SECTION = { name: 'Раскраски', url: BASE };
const GAME_ROOT = GAME_URL.replace(/\/$/, '');

const POEMS = readPoems();
for (const r of RASKRASKI) {
  const p = POEMS.get(r.letter);
  if (!p || !p.poems.length || !p.riddle || !p.answer) {
    throw new Error(`raskraski: нет стиха или загадки для буквы ${r.letter} в poleznoe/stihi-dlya-bukv.html`);
  }
}

const head = ({ site, url, title, description, keywords, ogType, jsonld, links = '' }) => `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${site}${url}">
  <!--HREFLANG-->
  <meta name="theme-color" content="#a8d8ff">

  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${site}${url}">
  <meta property="og:image" content="${site}/img/og-cover.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Логотип игры Буквоша на фоне фирменного градиента">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="Буквоша">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${site}/img/og-cover.jpg">

  <link rel="icon" href="/img/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/img/icons/apple-touch-icon-180.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/css/theme.css">
  <link rel="stylesheet" href="/css/main.css">
  <link rel="stylesheet" href="/css/raskraski.css">
${links}${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

const crumbsHtml = (items) =>
  `<nav class="crumbs" aria-label="Навигация по разделу">` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `</nav>`;

const breadcrumbLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

const bodyHtml = (inner, extraScript = '') => `<body>
  <!--HEADER-->

  <main id="main">
    <div class="page page--narrow">
${inner}
    </div>
    <!--AD_SLOT-->
  </main>

  <!--FOOTER-->

${extraScript}  <script src="/js/main.js" defer></script>
</body>
</html>
`;

const slugOf = (r) => `bukva-${r.slug}`;
const urlOf = (r) => `${BASE}${slugOf(r)}/`;

const indexPage = (site) => {
  const items = [HOME, PECHAT, SECTION];
  /* Каталог грузит превью 320 px (img/raskraski/preview/, 2× retina карточки ~160 px);
     полноразмерные 1024 px остаются на страницах букв - они нужны канвасу и печати А4. */
  const cards = RASKRASKI.map((r) => `        <li class="raskraski-card">
          <a href="${urlOf(r)}">
            <img src="/img/raskraski/preview/${r.id}.webp" width="320" height="320" loading="lazy" alt="Раскраска: буква ${r.letter}, ${esc(r.word)}">
            <span class="raskraski-card__title"><b>${r.letter}</b> ${esc(r.word)}</span>
          </a>
        </li>`).join('\n');
  const title = 'Раскраски для детей 2–7 лет: буквы А–Я | Буквоша';
  const description = 'Раскраски по буквам русского алфавита для детей 2–7 лет: 30 картинок от Арбуза до Яблока. Раскрасьте онлайн или скачайте лист А4 бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Раскраски для детей</h1>
        <p class="lead">Буквы от А до Я с картинками-подсказками. Раскрасьте картинку прямо в браузере или скачайте лист А4 и распечатайте.</p>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="letters">
        <h2 id="letters" class="visually-hidden">Все раскраски</h2>
        <ul class="raskraski-grid">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card has-mascot" aria-labelledby="how">
        <h2 id="how">Как пользоваться</h2>
        <p>Выберите букву, закрасьте картинку пальцем или мышкой и нажмите «Распечатать А4» - лист уйдёт на принтер без кнопок сайта. Готовую картинку можно скачать файлом.</p>
        <p>Стихи и загадки для каждой буквы - в разделе <a href="/poleznoe/stihi-dlya-bukv/">Стихи и загадки для букв</a>.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-top-paint-22.webp" width="150" height="180" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>`;
  return {
    url: BASE,
    dist: `${BASE.slice(1)}index.html`,
    html: head({
      site, url: BASE, title, description,
      keywords: 'раскраски для детей, раскраска буквы, раскраски по алфавиту, распечатать раскраску А4, раскраска онлайн',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru' },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

const palette = (firstColor) => RASKRASKI_PALETTE.map((p, i) => {
  const pressed = p.color === firstColor ? 'true' : 'false';
  return `          <button class="raskraska__swatch" type="button" data-color="${p.color}" style="background:${p.color}" aria-label="Цвет: ${p.label}" aria-pressed="${pressed}"></button>`;
}).join('\n');

const letterPage = (site, r, idx) => {
  const poems = POEMS.get(r.letter);
  const url = urlOf(r);
  const items = [HOME, PECHAT, SECTION, { name: `Буква ${r.letter}`, url }];
  const prev = RASKRASKI[idx - 1];
  const next = RASKRASKI[idx + 1];
  const title = `Раскраска Буква ${r.letter} (${r.word}) для детей 2–7 лет | Буквоша`;
  const description = `Раскраска буквы ${r.letter} - ${r.word} для детей 2–7 лет. Раскрасьте онлайн на телефоне или компьютере, скачайте картинку или распечатайте лист А4.`;
  const gameLink = `${GAME_ROOT}/coloring-canvas?id=${r.id}`;
  /* Уникальный текст по букве (2026-12-08) + «С этим листом смотрят». */
  const note = LETTER_NOTES[r.letter];
  if (!note) throw new Error(`letterNotes: нет текста для буквы ${r.letter}`);
  const hl = (w, letter) => w.split('').map((ch) => (ch.toUpperCase() === letter ? `<b>${esc(ch)}</b>` : esc(ch))).join('');
  const syl = SYL_TABLES.find((t) => t.vowel === r.letter);
  const rel = [
    [`/pechat/propisi/bukva-${r.slug}/`, `Прописи: буква ${r.letter}`, 'обведите ту же букву на строчках - лист А4'],
    [`/pechat/labirinty/bukva-${r.slug}/`, `Лабиринт: ${esc(r.word)}`, 'проведите котёнка и соберите слово по буквам'],
    ...(syl ? [[`/pechat/slogi/${syl.slug}/`, `Слоги с буквой ${r.letter}`, 'таблица складов с этой гласной']] : []),
    ['/pechat/propisi-po-imeni/', 'Пропись с именем ребёнка', 'свой лист с буквами имени - собирается за минуту'],
    ['/poleznoe/stihi-dlya-bukv/', 'Стихи и загадки для букв', `стих и загадка на букву ${r.letter}`],
  ];
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${urlOf(prev)}">← ${prev.letter}, ${esc(prev.word)}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${BASE}">Все раскраски</a>`,
    next ? `<a class="btn btn--outline" href="${urlOf(next)}" data-next>${next.letter}, ${esc(next.word)} →</a>` : '<span></span>',
  ].join('\n        ');
  const poemBlocks = poems.poems.map((t) => `        <p class="raskraska-poem">${t}</p>`).join('\n');

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Раскраска: буква ${r.letter} - ${esc(r.word)}</h1>
        <p class="lead">Выберите цвет и закрасьте картинку. Ластик стирает ошибки, «Очистить» начинает заново.</p>
      </div>

      <section class="section-card" aria-labelledby="paint">
        <h2 id="paint" class="visually-hidden">Онлайн-раскраска</h2>
        <div class="raskraska" data-raskraska data-letter="${r.letter}" data-word="${esc(r.word)}" data-slug="${r.slug}" data-id="${r.id}">
          <div class="raskraska__tools js-only" role="toolbar" aria-label="Инструменты раскраски">
            <div class="raskraska__palette">
${palette('#FF3B30')}
            </div>
            <div class="raskraska__tool-row">
              <button class="btn btn--outline raskraska__tool" type="button" data-eraser aria-pressed="false">Ластик</button>
              <button class="btn btn--outline raskraska__tool" type="button" data-clear>Очистить</button>
            </div>
          </div>
          <div class="raskraska__board" data-board>
            <canvas class="raskraska__ink" data-ink width="1024" height="1024" aria-label="Холст для раскраски"></canvas>
            <img class="raskraska__lines" data-lines src="/img/raskraski/${r.id}.webp" width="1024" height="1024" alt="Раскраска: буква ${r.letter}, ${esc(r.word)}">
          </div>
          <div class="raskraska__actions">
            <button class="btn js-only" type="button" data-download>Скачать картинку</button>
            <button class="btn btn--outline js-only" type="button" data-print>Распечатать А4</button>
            <a class="btn btn-cta" href="${gameLink}" target="_blank" rel="noopener">Открыть в приложении Буквоша</a>
          </div>
        </div>
        <p class="subscribe__note">Раскраска открывается в игре «Буквоша» тем же рисунком: там буква и слово произносятся вслух.</p>
      </section>

      <section class="section-card" aria-labelledby="poems">
        <h2 id="poems">Стихи на букву ${r.letter}</h2>
${poemBlocks}
      </section>

      <section class="section-card" aria-labelledby="riddle">
        <h2 id="riddle">Загадка на букву ${r.letter}</h2>
        <p class="raskraska-poem">${poems.riddle}</p>
        <details class="raskraska-answer">
          <summary>Показать отгадку</summary>
          <p>Отгадка: <strong>${esc(poems.answer)}</strong></p>
        </details>
        <p class="subscribe__note">Ещё стихи и загадки для букв - в разделе <a href="/poleznoe/stihi-dlya-bukv/">«Стихи и загадки для букв»</a>.</p>
      </section>

      <section class="section-card" aria-labelledby="about-letter">
        <h2 id="about-letter">Что сказать ребёнку про букву ${r.letter}</h2>
        <p>${note.focus}</p>
        <p><strong>Типичная ошибка.</strong> ${note.mistake}</p>
        <p><strong>Как проверить.</strong> ${note.check}</p>
        <p>Слова для устного разбора: ${note.words.map((w) => hl(w, r.letter)).join(', ')}.</p>
        <p class="subscribe__note">Раскраска продолжает занятие без экрана: распечатайте <a href="/pechat/propisi/bukva-${r.slug}/">прописи с буквой ${r.letter}</a> и <a href="/pechat/labirinty/bukva-${r.slug}/">лабиринт «${esc(r.word)}»</a>.</p>
      </section>

${relatedList(rel)}

      <nav class="tale-nav" aria-label="Соседние раскраски">
        ${navLinks}
      </nav>

      <div class="print-sheet" aria-hidden="true">
        <p class="print-sheet__title">Буква ${r.letter} - ${esc(r.word)}</p>
        <img class="print-sheet__img" data-print-img src="/img/raskraski/${r.id}.webp" width="1024" height="1024" alt="Раскраска: буква ${r.letter}, ${esc(r.word)}">
        <p class="print-sheet__footer"><img src="/img/logo-360.webp" width="40" height="40" alt="">Буквоша - развивающие игры, сказки и раскраски для детей: bukwosha.ru</p>
      </div>`;

  const extraScript = '  <script src="/js/raskraska.js" defer></script>\n';
  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description,
      keywords: `раскраска буквы ${r.letter.toLowerCase()}, раскраска ${r.word.toLowerCase()}, раскраска ${r.letter.toLowerCase()} распечатать, раскраска для детей ${r.letter.toLowerCase()}`,
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': ['CreativeWork', 'LearningResource'],
          name: `Раскраска: буква ${r.letter} - ${r.word}`,
          description,
          url: site + url,
          image: `${site}/img/raskraski/${r.id}.webp`,
          inLanguage: 'ru',
          isAccessibleForFree: true,
          isFamilyFriendly: true,
          learningResourceType: 'Раскраска для печати (А4) и онлайн',
          educationalLevel: 'Дошкольное образование',
          typicalAgeRange: '2-7',
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
        },
        breadcrumbLd(site, items),
      ],
      links: prevNextLinks(site, prev ? urlOf(prev) : null, next ? urlOf(next) : null),
    }) + '\n' + bodyHtml(inner, extraScript),
  };
};

export function raskraskiPages(site) {
  return [indexPage(site), ...RASKRASKI.map((r, idx) => letterPage(site, r, idx))];
}
