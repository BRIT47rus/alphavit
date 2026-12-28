/* Генератор раздела «Раскраски»: /raskraski/ (каталог) и /raskraski/bukva-{slug}/ (33 страницы).
   Данные букв - src/data/raskraski.mjs; стихи и загадки - из poleznoe/stihi-dlya-bukv.html
   (scripts/stihi.mjs, один источник правды с разделом /pechat/). Раздел ссылается с
   /poleznoe/ и /pechat/ и попадает в sitemap. */
import { COLOR_LETTERS as RASKRASKI, RASKRASKI_NY, RASKRASKI_PALETTE } from '../src/data/raskraski.mjs';
import { pictureGames, tabs } from './picture-games.mjs';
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

  <script src="/js/ad-fullscreen.js" defer></script>
${extraScript}  <script src="/js/main.js" defer></script>
</body>
</html>
`;

const slugOf = (r) => `bukva-${r.slug}`;
const urlOf = (r) => `${BASE}${slugOf(r)}/`;

/* Фильтр каталога по букве (2026-12-14): без JS видны все карточки,
   с JS - чипы А–Я оставляют только выбранную. Разметка карточек уже
   содержит data-letter, поэтому фильтр работает без перерисовки DOM. */
const letterFilterScript = `  <script>
  (function () {
    var nav = document.querySelector('[data-raskraski-filter]');
    if (!nav) return;
    var chips = nav.querySelectorAll('[data-letter]');
    var cards = [].slice.call(document.querySelectorAll('.raskraski-grid .raskraski-card'));
    var status = document.querySelector('[data-raskraski-count]');
    function apply(letter) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = !letter || card.getAttribute('data-letter') === letter;
        card.hidden = !match;
        if (match) shown++;
      });
      chips.forEach(function (chip) {
        var active = chip.getAttribute('data-letter') === letter;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (status) status.textContent = letter ? 'Показано: ' + shown + ' из ' + cards.length + ' раскрасок' : '';
    }
    nav.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-letter]');
      if (!chip) return;
      apply(chip.getAttribute('data-letter'));
    });
  })();
  </script>
`;

const indexPage = (site) => {
  const items = [HOME, PECHAT, SECTION];
  /* Каталог грузит превью 320 px (img/raskraski/preview/, 2× retina карточки ~160 px);
     полноразмерные 1024 px остаются на страницах букв - они нужны канвасу и печати А4. */
  const cards = RASKRASKI.map((r) => `        <li class="raskraski-card" data-letter="${r.letter}">
          <a href="${urlOf(r)}">
            <img src="/img/raskraski/preview/${r.id}.webp" width="320" height="320" loading="lazy" alt="Раскраска: буква ${r.letter}, ${esc(r.word)}">
            <span class="raskraski-card__title"><b>${r.letter}</b> ${esc(r.word)}</span>
          </a>
        </li>`).join('\n');
  const letterChips = RASKRASKI.map((r) => `          <button class="raskraski-alpha__chip" type="button" data-letter="${r.letter}" aria-pressed="false">${r.letter}</button>`).join('\n');
  const title = 'Раскраски для детей — 33 буквы онлайн и на А4 | Буквоша';
  const description = 'Игры и раскраски для всех 33 букв русского алфавита. Найдите картинки в большой букве, раскрасьте рисунки по буквам или распечатайте задания на А4 бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Раскраски для детей</h1>
        <p class="lead">Выберите любую из 33 букв. Ищите спрятанные картинки, раскрашивайте по буквам или рисуйте кисточкой. Под каждой игрой можно распечатать задание на А4.</p>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="letters">
        <h2 id="letters" class="visually-hidden">Все раскраски</h2>
        <nav class="raskraski-alpha" data-raskraski-filter aria-label="Фильтр раскрасок по букве">
          <button class="raskraski-alpha__chip is-active" type="button" data-letter="" aria-pressed="true">Все</button>
${letterChips}
        </nav>
        <p class="visually-hidden" role="status" aria-live="polite" data-raskraski-count></p>
        <ul class="raskraski-grid">
${cards}
        </ul>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="ny">
        <h2 id="ny"><a href="${BASE}novogodnie/">Новогодние раскраски: сезонная подборка</a></h2>
        <p>Ёлочка, снеговик, снежинка, подарки, варежка и ещё три зимние картинки - отдельным разделом к празднику.</p>
        <p><a class="btn btn--outline" href="${BASE}novogodnie/">Раскрасить к Новому году</a></p>
      </section>

      <div class="mascot-wrap">
      <section class="section-card has-mascot" aria-labelledby="how">
        <h2 id="how">Как пользоваться</h2>
        <p>Выберите букву, закрасьте картинку пальцем или мышкой, нажмите «Распечатать А4» - и лист уйдёт на принтер. Готовый рисунок можно сохранить файлом.</p>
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
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n' + letterFilterScript),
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
  const title = `Раскраска буквы ${r.letter} — ${r.word}, игры и печать А4 | Буквоша`;
  const description = `Буква ${r.letter} и слово «${r.word}». Найдите шесть картинок в букве, раскрасьте по буквам или рисуйте кисточкой онлайн. Распечатайте три листа А4 для детей бесплатно.`;
  const gameLink = `${GAME_ROOT}/coloring-canvas?id=${r.id}`;
  /* Уникальный текст по букве (2026-12-08) + «С этим листом смотрят». */
  const note = LETTER_NOTES[r.letter];
  if (!note) throw new Error(`letterNotes: нет текста для буквы ${r.letter}`);
  const hl = (w, letter) => w.split('').map((ch) => (ch.toUpperCase() === letter ? `<b>${esc(ch)}</b>` : esc(ch))).join('');
  const syl = SYL_TABLES.find((t) => t.vowel === r.letter);
  const rel = [
    [`/bukva/${r.slug}/`, `Всё о букве ${r.letter}`, 'стих, загадка, слова, листы и игра на одной странице'],
    [`/pechat/propisi/bukva-${r.slug}/`, `Прописи: буква ${r.letter}`, 'обведите ту же букву на строчках - лист А4'],
    ...(!r.siteOnly ? [[`/pechat/labirinty/bukva-${r.slug}/`, `Лабиринт: ${esc(r.word)}`, 'проведите котёнка и соберите слово по буквам']] : []),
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
        <p class="lead">Выбери игру или раскрась картинку кисточкой.</p>
        ${tabs}
      </div>

      ${pictureGames(r,idx,urlOf(next || RASKRASKI[0]))}
      <section class="section-card" id="lp-2" role="tabpanel" aria-labelledby="lp-tab-2">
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
            <img class="raskraska__lines" loading="eager" data-lines src="/img/raskraski/${r.id}.webp" width="1024" height="1024" alt="Раскраска: буква ${r.letter}, ${esc(r.word)}">
          </div>
          <div class="raskraska__actions">
            <button class="btn js-only" type="button" data-download>Скачать картинку</button>
            <button class="btn btn--outline js-only" type="button" data-print>Распечатать А4</button>
            ${r.siteOnly ? '' : `<a class="btn btn-cta" href="${gameLink}" target="_blank" rel="noopener">Открыть в приложении Буквоша</a>`}
          </div>
        </div>
        <p class="subscribe__note">Выбери цвет и рисуй пальцем или мышкой. Ластик сотрёт лишнее. Можно скачать рисунок или распечатать его.</p>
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
        <p class="subscribe__note">Распечатайте <a href="/pechat/propisi/bukva-${r.slug}/">прописи с буквой ${r.letter}</a>${r.siteOnly ? '' : ` или пройдите <a href="/pechat/labirinty/bukva-${r.slug}/">лабиринт «${esc(r.word)}»</a>`}.</p>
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

  const extraScript = '  <script src="/js/raskraska.js" defer></script>\n  <script src="/js/picture-games.js" defer></script>\n';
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
  return [
    indexPage(site),
    ...RASKRASKI.map((r, idx) => letterPage(site, r, idx)),
    novogodnieIndexPage(site),
    ...RASKRASKI_NY.map((r, idx) => novogodniPage(site, r, idx)),
  ];
}

/* ── Новогодние раскраски (2026-12-08): сезонный мини-кластер /raskraski/novogodnie/.
   Движок тот же (canvas + линии поверх), контуры - SVG в src/assets/raskraski/ng-*.svg:
   векторные линии несут и превью карточки, и печать А4. Сезонные запросы
   («новогодние раскраски распечатать») - пик 15-31 декабря. ── */
const NY_SECTION = { name: 'Новогодние раскраски', url: `${BASE}novogodnie/` };
const nyUrl = (r) => `${BASE}novogodnie/${r.slug}/`;
const nyImg = (r) => `/img/raskraski/ng-${r.slug}.svg`;

const novogodniPage = (site, r, idx) => {
  const url = nyUrl(r);
  const items = [HOME, PECHAT, SECTION, NY_SECTION, { name: r.word, url }];
  const prev = RASKRASKI_NY[idx - 1];
  const next = RASKRASKI_NY[idx + 1];
  const letter = r.word[0].toUpperCase();
  const title = `Новогодняя раскраска «${r.word}» — распечатать А4 | Буквоша`.length > 65
    ? `Новогодняя раскраска «${r.word}» | Буквоша`
    : `Новогодняя раскраска «${r.word}» — распечатать А4 | Буквоша`;
  const description = `Новогодняя раскраска «${r.word}» для детей 2–7 лет: раскрасьте онлайн на телефоне или компьютере, скачайте картинку или распечатайте лист А4. Бесплатно.`;
  const n = RASKRASKI_NY.length;
  const rel = [
    ...[2, 3, 4].map((step) => RASKRASKI_NY[(idx + step) % n]).map((o) => [nyUrl(o), `Раскраска «${o.word}»`, 'новогодняя раскраска для детей 2–7 лет']),
    ['/pechat/novogodnie/propisi/', 'Новогодние прописи', 'слова ЁЛКА, СНЕГ, ДЕД и ЗИМА по контуру'],
    ['/pechat/novogodnie/labirint/', 'Лабиринт «Дорога к Деду Морозу»', 'соберите слово ПОДАРОК по буквам'],
    ['/pechat/novogodnie/kartochki/', 'Карточки зимних слов', 'восемь слов для вырезания и чтения'],
    ['/pismo-dedu-morozu/', 'Письмо Деду Морозу', 'заполните три поля - лист А4 соберётся сам'],
  ].filter(([href]) => href !== url);
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${nyUrl(prev)}">← ${esc(prev.word)}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${NY_SECTION.url}">Новогодние раскраски</a>`,
    next ? `<a class="btn btn--outline" href="${nyUrl(next)}" data-next>${esc(next.word)} →</a>` : '<span></span>',
  ].join('\n        ');

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Новогодняя раскраска: ${esc(r.word)}</h1>
        <p class="lead">Выберите цвет и закрасьте картинку. Ластик исправит ошибки, «Очистить» начнёт заново.</p>
      </div>

      <section class="section-card" aria-labelledby="paint">
        <h2 id="paint" class="visually-hidden">Онлайн-раскраска</h2>
        <div class="raskraska" data-raskraska data-letter="${letter}" data-word="${esc(r.word)}" data-slug="ng-${r.slug}" data-title="${esc(r.word)} — новогодняя раскраска" data-file="raskraska-${r.slug}">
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
            <img class="raskraska__lines" data-lines src="${nyImg(r)}" width="1024" height="1024" alt="Новогодняя раскраска: ${esc(r.word)}">
          </div>
          <div class="raskraska__actions">
            <button class="btn js-only" type="button" data-download>Скачать картинку</button>
            <button class="btn btn--outline js-only" type="button" data-print>Распечатать А4</button>
            <a class="btn btn-cta" href="/pechat/novogodnie/">Все новогодние листы</a>
          </div>
        </div>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="how">
        <h2 id="how">Как раскрасить ${esc(r.word.toLowerCase())}</h2>
        <p><strong>Цвета:</strong> ${esc(r.colors)}.</p>
        <p>${esc(r.text)}</p>
        <p class="subscribe__note">Раскрашенную картинку можно подписать и повесить на стену, а можно вложить в <a href="/pismo-dedu-morozu/">письмо Деду Морозу</a> - рисунки там как раз ждут.</p>
      </section>

${relatedList(rel)}

      <nav class="tale-nav" aria-label="Соседние новогодние раскраски">
        ${navLinks}
      </nav>

      <div class="print-sheet" aria-hidden="true">
        <p class="print-sheet__title">${esc(r.word)} - новогодняя раскраска</p>
        <img class="print-sheet__img" data-print-img src="${nyImg(r)}" width="1024" height="1024" alt="Новогодняя раскраска: ${esc(r.word)}">
        <p class="print-sheet__footer"><img src="/img/logo-360.webp" width="40" height="40" alt="">Буквоша - развивающие игры, сказки и раскраски для детей: bukwosha.ru</p>
      </div>`;

  const extraScript = '  <script src="/js/raskraska.js" defer></script>\n';
  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description,
      keywords: `новогодняя раскраска ${r.slug}, раскраска ${r.word.toLowerCase()} распечатать, зимняя раскраска для детей, раскраска ${r.word.toLowerCase()} а4`,
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': ['CreativeWork', 'LearningResource'],
          name: `Новогодняя раскраска: ${r.word}`,
          description,
          url: site + url,
          image: `${site}${nyImg(r)}`,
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
      links: prevNextLinks(site, prev ? nyUrl(prev) : null, next ? nyUrl(next) : null),
    }) + '\n' + bodyHtml(inner, extraScript),
  };
};

const novogodnieIndexPage = (site) => {
  const url = NY_SECTION.url;
  const items = [HOME, PECHAT, SECTION, { name: 'Новогодние', url }];
  const cards = RASKRASKI_NY.map((r) => `        <li class="raskraski-card">
          <a href="${nyUrl(r)}">
            <img src="${nyImg(r)}" width="320" height="320" loading="lazy" alt="Новогодняя раскраска: ${esc(r.word)}">
            <span class="raskraski-card__title"><b>${r.emoji}</b> ${esc(r.word)}</span>
          </a>
        </li>`).join('\n');
  const title = 'Новогодние раскраски для детей — распечатать А4 | Буквоша';
  const description = 'Новогодние раскраски для детей 2–7 лет: ёлочка, снеговик, снежинка, подарки и пряничный человечек. Раскрасьте онлайн или распечатайте лист А4 бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Новогодние раскраски</h1>
        <p class="lead">Восемь зимних картинок: ёлочка, снеговик, снежинка, ёлочный шар, подарки, варежка, колокольчик и пряничный человечек. Раскрасьте онлайн или распечатайте.</p>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="ny-list">
        <h2 id="ny-list" class="visually-hidden">Все новогодние раскраски</h2>
        <ul class="raskraski-grid">
${cards}
        </ul>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="ny-how">
        <h2 id="ny-how">Как пользоваться</h2>
        <p>Выберите картинку, закрасьте её пальцем или мышкой и нажмите «Распечатать А4». Готовую работу можно скачать файлом и отправить бабушке, а можно вложить в <a href="/pismo-dedu-morozu/">письмо Деду Морозу</a>.</p>
        <p>К каждой раскраске - подсказка «Как раскрасить»: цвета и идея, чтобы картинка получилась нарядной даже у трёхлетки.</p>
        <p class="subscribe__note">Больше зимних занятий: <a href="/pechat/novogodnie/">новогодние прописи, лабиринт и карточки слов</a>, <a href="/novogodniy-advent/">адвент на 24 дня</a> и <a href="/raskraski/">раскраски-азбука</a>.</p>
      </section>`;
  return {
    url,
    dist: `${url.slice(1)}index.html`,
    html: head({
      site, url, title, description,
      keywords: 'новогодние раскраски распечатать, зимние раскраски для детей, раскраски к новому году а4, раскраска ёлка снеговик',
      ogType: 'website',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: title,
          description,
          url: site + url,
          inLanguage: 'ru',
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};
