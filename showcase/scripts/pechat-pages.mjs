/* Генератор раздела «Распечатай и играй» (/pechat/): хаб + прописи (66 буквенных и 7 зимних листов),
   слоги (таблицы по гласным, склады Зайцева, карточки слов) и бумажные лабиринты (30).
   Лист А4 живёт прямо в HTML (класс .sheet) - на экране это превью (container queries),
   в @media print весь остальной документ скрывается, печатается один лист.
   QR на листе - inline SVG, энкодер scripts/vendor/toqr.mjs (сборка, не браузер).
   Данные - src/data/pechat.mjs; стихи и загадки - poleznoe/stihi-dlya-bukv.html (scripts/stihi.mjs). */
import { toQR } from './vendor/toqr.mjs';
import { readPoems } from './stihi.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DRAW_LETTERS, SYL_CONSONANTS, SYL_TABLES, ZAYCEV_VOWELS,
  WORDS_SHORT, WORDS_SYL2, WORDS_SYL3, LABIRINTY,
} from '../src/data/pechat.mjs';
import { LETTER_NOTES, VOWEL_NOTES } from '../src/data/letterNotes.mjs';
import { LETTERS as PROPISI, WINTER } from '../src/data/propisi.mjs';
import { letterArt, winterArt } from './propisi-art.mjs';
import { LETTER_MAZES } from '../src/data/letterMazes.mjs';
import { SLOGI_CONSONANT_ORDER, SLOGI_CONSONANT_WORDS } from '../src/data/slogiWords.mjs';
import { exercise, forPractice } from './syllable-exercises.mjs';
import { COLOR_LETTERS as RASKRASKI } from '../src/data/raskraski.mjs';
import { GAME_URL } from '../src/config.mjs';
import { imyaBody } from '../src/scripts/imya-page.js';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BASE = '/pechat/';
export const HOME = { name: 'Главная', url: '/' };
export const SECTION = { name: 'Печатные материалы', url: BASE };
const GAME_ROOT = GAME_URL.replace(/\/$/, '');

/* Превью листов для каталога (2026-12-14): снимает scripts/pechat-previews.mjs
   в src/assets/pechat/preview/<тип>-<slug>.webp. Нет файла - карточка остаётся
   текстовой, поэтому каталог можно собирать до генерации превью. */
const PREVIEW_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'pechat', 'preview');
const sheetPreview = (type, href) => {
  const slug = href.split('/').filter(Boolean).pop();
  const name = `${type}-${slug}.webp`;
  return fs.existsSync(path.join(PREVIEW_DIR, name)) ? `/img/pechat/preview/${name}` : '';
};

/* ── QR: модули → один path со склейкой горизонтальных серий ── */
export const qrSvg = (url) => {
  const bits = toQR(url, 1);
  const n = Math.round(Math.sqrt(bits.length));
  let d = '';
  for (let y = 0; y < n; y++) {
    let run = 0;
    let start = 0;
    for (let x = 0; x <= n; x++) {
      const on = x < n && bits[y * n + x] === 1;
      if (on && run === 0) start = x;
      if (!on && run > 0) {
        d += `M${start + 4} ${y + 4}h${run}v1h-${run}z`;
        run = 0;
      }
      if (on) run++;
    }
  }
  /* +4 = тихая зона 4 модуля (спецификация QR) */
  const side = n + 8;
  return `<svg class="sheet__qr" viewBox="0 0 ${side} ${side}" role="img" aria-label="QR-код: ${esc(url)}" shape-rendering="crispEdges"><rect width="${side}" height="${side}" fill="#ffffff"/><path fill="#000000" d="${d}"/></svg>`;
};

/* ── Лабиринт: детерминированный «recursive backtracker» + BFS-путь ──
   Сид от буквы - сборка воспроизводима, каждый лист уникален. */
const hashCode = (s) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
};
const mulberry32 = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const buildMaze = (w, h, rnd) => {
  /* vw[y][x] - стена справа от клетки (x,y); hw[y][x] - стена снизу от (x,y) */
  const vw = Array.from({ length: h }, () => Array(w - 1).fill(true));
  const hw = Array.from({ length: h - 1 }, () => Array(w).fill(true));
  const vis = Array.from({ length: h }, () => Array(w).fill(false));
  const stack = [[0, 0]];
  vis[0][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [];
    if (x > 0 && !vis[y][x - 1]) nb.push([x - 1, y, 'vw', y, x - 1]);
    if (x < w - 1 && !vis[y][x + 1]) nb.push([x + 1, y, 'vw', y, x]);
    if (y > 0 && !vis[y - 1][x]) nb.push([x, y - 1, 'hw', y - 1, x]);
    if (y < h - 1 && !vis[y + 1][x]) nb.push([x, y + 1, 'hw', y, x]);
    if (!nb.length) {
      stack.pop();
      continue;
    }
    const [nx, ny, type, wy, wx] = nb[(rnd() * nb.length) | 0];
    (type === 'vw' ? vw : hw)[wy][wx] = false;
    vis[ny][nx] = true;
    stack.push([nx, ny]);
  }
  /* «Расплетение»: убираем ~12 % стен - несколько дорог, детям 4–7 лет легче */
  for (let y = 0; y < h; y++) for (let x = 0; x < w - 1; x++) if (vw[y][x] && rnd() < 0.12) vw[y][x] = false;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (hw[y][x] && rnd() < 0.12) hw[y][x] = false;
  /* Кратчайший путь (0,0) → (w-1,h-1) по открытым стенам */
  const prev = new Map();
  const queue = [[0, 0]];
  const seen = new Set(['0,0']);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === w - 1 && y === h - 1) break;
    const steps = [
      x > 0 && !vw[y][x - 1] ? [x - 1, y] : null,
      x < w - 1 && !vw[y][x] ? [x + 1, y] : null,
      y > 0 && !hw[y - 1][x] ? [x, y - 1] : null,
      y < h - 1 && !hw[y][x] ? [x, y + 1] : null,
    ];
    for (const to of steps) {
      if (!to) continue;
      const key = to.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      prev.set(key, [x, y]);
      queue.push(to);
    }
  }
  const path = [];
  let cur = [w - 1, h - 1];
  while (cur) {
    path.push(cur);
    cur = prev.get(cur.join(','));
  }
  path.reverse();
  return { vw, hw, path };
};

/* Лабиринт → inline SVG. Буквы слова раскладываются вдоль верного пути по порядку. */
export const mazeSvg = (word, letter) => {
  const n = word.length;
  const w = n <= 3 ? 8 : n <= 5 ? 10 : 12;
  const rnd = mulberry32(hashCode(letter + '-' + word));
  const { vw, hw, path } = buildMaze(w, w, rnd);
  const lines = [];
  for (let y = 0; y < w; y++) for (let x = 0; x < w - 1; x++) if (vw[y][x]) lines.push(`M${x + 1} ${y}v1`);
  for (let y = 0; y < w - 1; y++) for (let x = 0; x < w; x++) if (hw[y][x]) lines.push(`M${x} ${y + 1}h1`);
  /* Буквы - в случайных точках верного пути (без старта и финиша), по порядку пути.
     Сид тот же, что у клиентского maze-word.js: лист воспроизводим. */
  const inner = Array.from({ length: path.length - 2 }, (_, k) => k + 1);
  for (let i = inner.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [inner[i], inner[j]] = [inner[j], inner[i]];
  }
  const cells = inner
    .slice(0, n)
    .sort((p, q) => p - q)
    .map((idx) => path[idx]);
  const letters = cells
    .map(([x, y], i) => `<text x="${x + 0.5}" y="${y + 0.68}" class="maze__letter">${esc(word[i])}</text>`)
    .join('');
  return `<svg class="sheet__maze-img" viewBox="0 0 ${w} ${w}" role="img" aria-label="Лабиринт: собери слово ${esc(word)}">
  <rect x="0" y="0" width="${w}" height="${w}" fill="none" stroke="none"/>
  <path class="maze__walls" d="M0 0h${w} M0 ${w}h${w} M0 0v${w} M${w} 0v${w} ${lines.join(' ')}"/>
  <text x="0.5" y="0.72" class="maze__mark maze__mark--start">🐱</text>
  <text x="${w - 0.5}" y="${w - 0.32}" class="maze__mark maze__mark--finish">⭐</text>
  ${letters}
</svg>`;
};

/* ── Шаблоны ── */
export const head = ({ site, url, title, description, keywords, ogType, jsonld, links = '', ogImage = '', ogAlt = '' }) => `<!DOCTYPE html>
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
  <meta property="og:image" content="${ogImage ? site + ogImage : site + '/img/og-cover.jpg'}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ogAlt || 'Логотип игры Буквоша на фоне фирменного градиента')}">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="Буквоша">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ogImage ? site + ogImage : site + '/img/og-cover.jpg'}">

  <link rel="icon" href="/img/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/img/icons/apple-touch-icon-180.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/css/theme.css">
  <link rel="stylesheet" href="/css/main.css">
  <link rel="stylesheet" href="/css/pechat.css">
${links}${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

export const crumbsHtml = (items) =>
  `<nav class="crumbs" aria-label="Навигация по разделу">` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `</nav>`;

export const breadcrumbLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

export const bodyHtml = (inner, extraScript = '') => `<body>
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

export const audienceLd = { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 7 };
/* 2026-12-08: тип LearningResource + возраст/уровень - листы и таблицы витрины
   суть учебные материалы; раскладка @type-массивом валидна по schema.org. */
export const creativeLd = (site, url, name, description, letterWord) => ({
  '@context': 'https://schema.org',
  '@type': ['CreativeWork', 'LearningResource'],
  name,
  description,
  url: site + url,
  inLanguage: 'ru',
  isAccessibleForFree: true,
  isFamilyFriendly: true,
  learningResourceType: 'Рабочий лист для печати (А4)',
  educationalLevel: 'Дошкольное образование',
  typicalAgeRange: '3-7',
  audience: audienceLd,
  ...(letterWord ? { teaches: `Буква ${letterWord}` } : {}),
});

/* «С этим листом смотрят»: список ссылок из пар [url, name, note].
   Класс related-list живёт в main.css: блок используется и листами /pechat/
   (pechat.css), и раскрасками /raskraski/ (без pechat.css). */
export const relatedList = (links) => `      <section class="section-card accent-edge--green" aria-labelledby="related">
        <h2 id="related">С этим листом смотрят</h2>
        <ul class="related-list">
${links.map(([href, name, note]) => `          <li><a href="${href}"><b>${name}</b><span>${note}</span></a></li>`).join('\n')}
        </ul>
      </section>`;

/* <link rel="prev/next"> для серийных страниц (прописи, лабиринты, таблицы). */
export const prevNextLinks = (site, prevUrl, nextUrl) => {
  const out = [];
  if (prevUrl) out.push(`  <link rel="prev" href="${site}${prevUrl}">`);
  if (nextUrl) out.push(`  <link rel="next" href="${site}${nextUrl}">`);
  return out.length ? out.join('\n') + '\n' : '';
};

/* Подсветить букву в слове (для ассоциации на листе прописей).
   Важно: сохраняем исходный регистр буквы слова (Подъезд, Сыр, Медведь) -
   раньше буква заменялась заглавной и слова Ъ/Ы/Ь становились «ПодЪезд». */
const highlightLetter = (word, letter) =>
  word
    .split('')
    .map((ch) => (ch.toUpperCase() === letter ? `<b>${esc(ch)}</b>` : esc(ch)))
    .join('');

/* Общая рамка листа А4. Без qrUrl подвал с QR не выводится. */
export const sheetFrame = (tag, body, qrUrl, qrNote, { header = true } = {}) => `<div class="sheet-wrap">
  <div class="sheet" data-sheet>${header ? `
    <div class="sheet__head">
      <img src="/img/logo-360.webp" width="52" height="52" alt="">
      <span class="sheet__brand">Буквоша</span>
      <span class="sheet__tag">${tag}</span>
    </div>` : ''}
    <div class="sheet__body">
${body}
    </div>${qrUrl ? `
    <div class="sheet__foot">
      ${qrSvg(qrUrl)}
      <span class="sheet__qr-note">${qrNote}</span>
    </div>` : ''}
  </div>
</div>`;

export const printActions = (gameLink, gameLabel) => `<div class="pechat-actions">
  <button class="btn js-only" type="button" data-print><!--ICON:print-->Печать или PDF</button>
  <button class="btn btn--outline js-only" type="button" data-share><!--ICON:share-->Поделиться</button>
  <a class="btn btn-cta" href="${gameLink}" target="_blank" rel="noopener">${gameLabel}</a>
</div>
<p class="subscribe__note">В окне печати выберите «Сохранить как PDF», чтобы скачать лист файлом.</p>`;

/* ── Хаб /pechat/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION];
  const title = 'Распечатать А4: прописи, лабиринты, раскраски | Буквоша';
  const description = 'Бесплатные печатные материалы для детей 3–7 лет: прописи всех букв А–Я, слоговые таблицы и карточки, бумажные лабиринты и раскраски. Лист А4 в один клик.';
  const hubItems = [];
  /* Обложки плиток - готовые og-иллюстрации 1200x630, ужатые до 480x252
     (/img/og-thumbs/, 6-15 КБ). Для новых страниц без обложки — крупная
     эмодзи-плитка в цвете категории. */
  const TILE_THUMBS = new Set([
    'propisi', 'slogi', 'labirinty', 'raskraski', 'teksty', 'english',
    'cifry', 'golovolomki', 'diktanty', 'logopediya', 'mir', 'vnimanie',
    'hodilki', 'pazly-slova', 'knizhki', 'poetapno', 'propisi-po-imeni',
    'labirint-svoe-slovo', 'novogodnie', 'trafarety', '23-fevralya',
    '8-marta', 'trenazher-chteniya', 'trenazher-scheta', 'treker-bukv',
    'kvest-naydi-klad', 'moya-azbuka', 'paket-po-bukvam', 'diplomy',
    'krossvord-svoi-slova', 'podbor', 'piramidki-slov',
    'parol-iz-slogov', 'volshebnaya-bukva', 'parol-iz-pervyh-bukv', 'kruzhochki',
    'volshebnaya-mozaika', 'glasnye-i-soglasnye', 'pervyj-zvuk', 'tverdye-i-myagkie',
    'avtomatizatsiya-zvukov', 'bukvy', 'bukvy-zadaniya',
  ]);
  /* Алиас обложки для плитки: маршрут /pechat/logopediya/bukvy/ -> своя
     обложка bukvy-zadaniya, чтобы не дублировать обложку статьи «Буквы». */
  const TILE_THUMB_ALIAS = { bukvy: 'bukvy-zadaniya' };
  const TILE_META = {
    propisi: '73 листа',
    slogi: '10 таблиц',
    'piramidki-slov': 'генератор',
    labirinty: '120 лабиринтов',
    raskraski: '33 буквы',
    teksty: 'мини-истории',
    english: 'A-Z и первые слова',
    cifry: 'прописи и примеры',
    golovolomki: '9 листов',
    diktanty: 'генератор узоров',
    logopediya: 'карточки и чистоговорки',
    mir: 'неделя, часы, животные',
    vnimanie: 'Шульте, тени, мемори',
    hodilki: '2 листа',
    'pazly-slova': '6 пазлов',
    knizhki: '3 книжки',
    poetapno: '13 схем',
    'kvest-naydi-klad': '1 лист',
    'propisi-po-imeni': 'за минуту',
    'moya-azbuka': 'свои фото',
    'paket-po-bukvam': '3 пары букв',
    diplomy: 'A4 или PNG',
    'labirint-svoe-slovo': '1 лист',
    'krossvord-svoi-slova': 'свои слова',
    'parol-iz-slogov': '9 листов',
    'volshebnaya-bukva': '9 листов',
    'parol-iz-pervyh-bukv': '9 листов',
    kruzhochki: '4 листа',
    'volshebnaya-mozaika': '4 картинки',
    'glasnye-i-soglasnye': '5 листов',
    'pervyj-zvuk': '6 листов',
    'tverdye-i-myagkie': '6 листов',
    'avtomatizatsiya-zvukov': '9 звуков · 21 блок',
    'bukvy': '124 листа · онлайн',
    'bukvy-zadaniya': '124 листа · онлайн',
    novogodnie: '12+ листов',
    trafarety: '11 тем',
    '23-fevralya': '4 листа',
    '8-marta': '4 листа',
    podbor: '3 вопроса',
    'trenazher-chteniya': 'онлайн',
    'trenazher-scheta': 'онлайн',
    'treker-bukv': 'онлайн',
  };
  const tileSlug = (href) => href.replace(/\/$/, '').split('/').pop();
  const cat = (id, edge, name, href, text, btn) => {
    hubItems.push({ name, href });
    const slug = tileSlug(href);
    const coverSlug = TILE_THUMB_ALIAS[slug] || slug;
    const cover = TILE_THUMBS.has(coverSlug)
      ? `<img class="pechat-tile__cover" src="/img/og-thumbs/${coverSlug}.webp" width="480" height="252" loading="lazy" decoding="async" alt="">`
      : `<span class="pechat-tile__cover pechat-tile__cover--emoji" aria-hidden="true">✂️</span>`;
    return `
          <li class="pechat-tile">
            <a class="pechat-tile__link" href="${href}">
              ${cover}
              <span class="pechat-tile__body">
                <h3 class="pechat-tile__title">${name}</h3>
                <span class="pechat-tile__desc">${text}</span>
                <span class="pechat-tile__meta">${TILE_META[slug] || TILE_META[coverSlug] || 'A4'}</span>
              </span>
            </a>
          </li>`;
  };
  const category = (id, color, name, description, cards) => {
    const count = (cards.match(/pechat-tile__link/g) || []).length;
    return `
      <details class="pechat-cat pechat-cat--${color}" id="${id}" name="pechat-cats"${id === 'pechat-reading' ? ' open' : ''}>
        <summary class="pechat-cat__summary">
          <span class="pechat-cat__head">
            <h2 class="pechat-cat__title" id="${id}-heading">${name}</h2>
            <span class="pechat-cat__intro">${description}</span>
          </span>
          <span class="pechat-cat__toggle">
            <span class="pechat-cat__when-closed">Показать материалы</span>
            <span class="pechat-cat__when-open">Свернуть</span>
            <span class="pechat-cat__count" aria-hidden="true">${count}</span>
            <span class="pechat-cat__chev" aria-hidden="true">▾</span>
          </span>
        </summary>
        <ul class="pechat-tiles">${cards}
        </ul>
      </details>`;
  };
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel pechat-hero" aria-labelledby="pechat-title">
        <div class="pechat-hero__text">
          <h1 id="pechat-title">Распечатай и играй</h1>
          <p class="lead">Прописи, карточки, игры и задания для занятий без экрана. Выберите тему или найдите материал в каталоге с фильтрами. Буквы и слоги можно продолжить в озвученной игре.</p>
          <p class="pechat-hero__chips" aria-label="Коротко о разделе">
            <span>{{COUNT_SHEETS}} листов для печати</span>
            <span>Без регистрации</span>
            <span>Печать А4</span>
          </p>
          <p class="pechat-hero__actions">
            <a class="btn" href="/pechat/katalog/">Открыть каталог</a>
            <a class="btn btn--outline" href="#pechat-start">С чего начать</a>
          </p>
        </div>
        <img class="pechat-hero__art" src="/img/og/og-pechat.webp" width="1200" height="630" alt="Котёнок Буквоша держит распечатанные листы: прописи, лабиринт и клетчатый лист" loading="eager" fetchpriority="high" decoding="async">
      </div>

      <a class="pechat-katalog" href="/pechat/katalog/">
        <span class="pechat-katalog__num">{{COUNT_SHEETS}}</span>
        <span class="pechat-katalog__text"><b>листов для печати</b><span>Прописи, раскраски, лабиринты и слоги - фильтры по букве, типу задания и возрасту.</span></span>
        <span class="pechat-katalog__btn">Открыть каталог</span>
      </a>

      <section class="pechat-start" id="pechat-start" aria-labelledby="pechat-start-heading">
        <h2 id="pechat-start-heading">С чего начать?</h2>
        <p>Выберите возраст ребёнка - или ответьте на три вопроса, и мы соберём набор листов и игр под его уровень.</p>
        <div class="pechat-start__btns">
          <a class="btn btn--outline" href="/vozrast/3-4-goda/">3–4 года</a>
          <a class="btn btn--outline" href="/vozrast/5-6-let/">5–6 лет</a>
          <a class="btn btn--outline" href="/vozrast/6-7-let/">6–7 лет</a>
          <a class="btn" href="/podbor/">Подобрать по уровню</a>
        </div>
      </section>

${category('pechat-reading', 'blue', 'Буквы и чтение', 'Прописи, слоги и первые тексты - выбирайте то, что сейчас интересно ребёнку.', `
${cat('cat-propisi', 'blue', 'Прописи для малышей и дошкольников', '/pechat/propisi/', 'По два листа на каждую букву и семь зимних прописей. Обведите буквы, слова и узоры, попробуйте рисовать по клеткам.', 'Прописи букв А–Я')}
${cat('cat-slogi', 'green', 'Карточки слогов и кубики для вырезания', '/pechat/slogi/', 'Слоговые таблицы с гласными А, О, У, Ы, Э, Я, Ё, Ю, И, Е, складовая таблица по методике Зайцева и карточки слов для разрезания.', 'Таблицы и карточки')}
${cat('cat-piramidki', 'gold', 'Слоговые пирамидки', '/pechat/piramidki-slov/', 'Слово растёт по одной букве: К, КО, КОТ, КОТИК. Выберите слова из списка или впишите свои - и получите лист А4 для плавного чтения.', 'Собрать пирамидки')}
${cat('cat-parol', 'purple', 'Секретный пароль из слогов', '/pechat/parol-iz-slogov/', 'Соберите слово из последних слогов: Лиса + Халат = САЛАТ. Девять листов по четыре задания - решайте на сайте с проверкой или печатайте А4 с ответами.', 'Пароли из слогов')}
${cat('cat-vb', 'purple', 'Волшебная буква', '/pechat/volshebnaya-bukva/', 'Добавьте одну букву в начале — и «рот» превратится в «крота», а «ель» в «мель». Девять листов по четыре задания: решайте на сайте с проверкой или печатайте А4 с ответами.', 'Волшебная буква')}
${cat('cat-mz', 'purple', 'Волшебная мозаика: раскрась буквы', '/pechat/volshebnaya-mozaika/', 'Раскрасьте квадратики с нужными буквами — и появится картинка: ёлка, домик, грибок или ракета. Четыре листа 15×12 онлайн и А4: тренируем внимание, моторику и знание букв.', 'Волшебная мозаика')}
${cat('cat-pb', 'purple', 'Секретный пароль из первых букв', '/pechat/parol-iz-pervyh-bukv/', 'Возьмите первые буквы картинок и соберите слово: Санки, Нос, Ель, Гриб → СНЕГ. Девять листов по шесть заданий — решайте на сайте с проверкой или печатайте А4 с ответами.', 'Пароли из первых букв')}
${cat('cat-labirinty', 'gold', 'Бумажные лабиринты с буквами', '/pechat/labirinty/', 'Для каждой из 30 букв есть три маршрута в цвете и для раскрашивания, а ещё задание «Собери слово».', 'Лабиринты по буквам')}
${cat('cat-raskraski', 'purple', 'Раскраски-азбука', '/raskraski/', 'Игры для всех 33 букв. Найдите картинки в букве, раскрасьте по подсказкам или рисуйте кисточкой. Каждый вариант можно распечатать на А4.', 'Смотреть раскраски')}
${cat('cat-teksty', 'gold', 'Тексты для чтения по слогам', '/pechat/teksty/', 'Первые тексты, которые ребёнок читает сам: слова по слогам, гласные выделены цветом. Мини-истории и сказка «Репка» на листах А4.', 'Тексты по слогам')}
${cat('cat-english', 'blue', 'Английский для печати', '/pechat/english/', 'Алфавит A-Z для обводки, карточки первых слов с переводом, цвета и числа - первый английский в играх на листах А4.', 'Английский для печати')}
`)}

${category('pechat-school', 'green', 'Подготовка к школе', 'Счёт, речь, внимание и первые задания на бумаге - небольшими занятиями.', `
${cat('cat-cifry', 'purple', 'Цифры и счёт: прописи, примеры, домики', '/pechat/cifry/', 'Математика на бумаге: прописи цифр 1-10, примеры до 10 и 20 с генератором и «домики» состава числа. Занятия по 10 минут перед школой.', 'Цифры и счёт')}
${cat('cat-golovolomki', 'blue', 'Головоломки: ребусы, кроссворды, судоку', '/pechat/golovolomki/', 'Девять листов для будущих первоклассников: ребусы с числами, кроссворды-лесенки и судоку 4×4 и 6×6. Ответы для проверки на каждом листе.', 'Головоломки для печати')}
${cat('cat-diktanty', 'purple', 'Графические диктанты по клеточкам', '/pechat/diktanty/', 'Взрослый диктует - ребёнок рисует: ёлочка, домик, ракета и генератор узоров. Рука к письму, внимание и счёт клеток - перед школой.', 'Диктанты для печати')}
${cat('cat-logopediya', 'gold', 'Логопедия: гимнастика и звуки', '/pechat/logopediya/', 'Карточки артикуляционной гимнастики, чистоговорки на Р, Л, Ш, Ж и С, слова для автоматизации и пары дифференциации. Пять минут перед зеркалом.', 'Материалы по логопедии')}
${cat('cat-bukvy', 'purple', 'Рабочие листы по буквам: задания на каждую букву', '/pechat/logopediya/bukvy/', '124 листа по грамоте: 4 листа на каждую букву — характеристика звука, найди букву, место звука, обводка, прописи, слоги, слова, звукобуквенный анализ, письмо, лабиринт и предложение. Онлайн с проверкой и печать А4.', 'Задания по буквам')}
${cat('cat-kruzhochki', 'green', 'Логопедические кружочки: слоги и картинки', '/pechat/kruzhochki/', 'Закрашивайте кружочки и называйте слоги: 4 листа на звуки Р, Л, С и Ш с картинками. Цветной и чёрно-белый вариант — онлайн с озвучкой или печать А4.', 'Кружочки по звукам')}
${cat('cat-glasnye-soglasnye', 'blue', 'Гласные и согласные: распредели буквы по домикам', '/pechat/glasnye-i-soglasnye/', 'Пять листов с домиками «Гласные» и «Согласные»: ребёнок расселяет буквы по характеру звука. Онлайн с проверкой и подсказкой или печать А4.', 'Гласные и согласные')}
${cat('cat-pervyj-zvuk', 'gold', 'Определи первый звук по картинке', '/pechat/pervyj-zvuk/', 'Шесть листов по шесть картинок: назови слово, выдели первый звук и запиши букву. Онлайн с озвучкой и проверкой или печать А4.', 'Первый звук')}
${cat('cat-tverdye-myagkie', 'purple', 'Твёрдый или мягкий? Согласные звуки', '/pechat/tverdye-i-myagkie/', 'Пять листов со словами и лист «Слоги-близнецы»: определи, твёрдый согласный или мягкий, и отметь Т или М. Онлайн с озвучкой или печать А4.', 'Твёрдый или мягкий')}
${cat('cat-avto', 'purple', 'Автоматизация звуков: игры и листы А4', '/pechat/avtomatizatsiya-zvukov/', 'Девять целевых звуков — Ф, К, В, З, Т, Л, Ш, Р, С: 21 блок игр с озвучкой на сайте и печатный лист А4 к каждому. Слоги, слова, предложения, лабиринт, предлоги и схемы.', 'Автоматизация звуков')}
${cat('cat-mir', 'green', 'Мир вокруг: дни недели, часы, животные', '/pechat/mir/', 'Карточки «лесенки недели», циферблат со стрелками для вырезания и животные по слогам - первые знания о мире на листах А4.', 'Мир вокруг')}
${cat('cat-vnimanie', 'gold', 'Игры на внимание: Шульте, тени, мемори', '/pechat/vnimanie/', 'Таблицы Шульте 3×3 и 4×4 с личными рекордами, «Найди тень» и мемори-карточки - нейроигры на 5 минут в день, на листах А4.', 'Игры на внимание')}
`)}

${category('pechat-games', 'gold', 'Игры и творчество', 'Распечатайте, вырежьте или нарисуйте вместе - и играйте всей семьёй.', `
${cat('cat-hodilki', 'purple', 'Настольные игры-ходилки', '/pechat/hodilki/', 'Домашняя настольная игра из двух листов: дорожка со слогами, буквами или словами плюс кубик и фишки. Кидайте кубик и читайте вслух.', 'Ходилки для печати')}
${cat('cat-pazly', 'gold', 'Пазлы «Картинка + слово»', '/pechat/pazly-slova/', 'Картинка режется на полоски, под каждой - буква слова. Соберите картинку и прочитайте ФЛАГ, ТОРТ, ГРИБ, СОВУ, ЛУНУ или РЫБКУ.', 'Пазлы для печати')}
${cat('cat-knizhki', 'blue', 'Книжки-малышки из одного листа', '/pechat/knizhki/', 'Мини-книжка на 8 страниц: раскрасьте, разрежьте на полоски, сложите и сшейте. Осень, Космос и Зима - «прочитай свою первую книжку».', 'Книжки для печати')}
${cat('cat-poetapno', 'purple', 'Рисуем поэтапно', '/pechat/poetapno/', '13 рисунков из пяти шагов на листах А4: ёлочка, домик, кошка, лягушка, зайчик, ёжик и другие. Шаги слева направо и рамка для своего рисунка.', 'Схемы для печати')}
`)}

${category('pechat-family', 'purple', 'Свои и семейные материалы', 'Персонализируйте задания и придумайте домашнее приключение под интересы ребёнка.', `
${cat('cat-kvest', 'purple', 'Домашний квест «Найди клад»', '/pechat/kvest-naydi-klad/', 'Выберите 4–5 мест дома и подсказки по первой букве, слогам или загадкам. Распечатайте карточки на одном листе А4 и играйте без экрана.', 'Собрать квест')}
${cat('cat-imya', 'green', 'Пропись с именем ребёнка', '/pechat/propisi-po-imeni/', 'Введите имя - и получите лист А4: имя по контуру, строчки для письма и место для рисунка. Первые буквы своего имени - с первого занятия.', 'Сделать пропись')}
${cat('cat-moya-azbuka', 'gold', 'Моя азбука с фото', '/pechat/moya-azbuka/', 'Фото семьи или любимых игрушек на каждой букве: лист А4 с картинкой, словом и строчками. Фото не покидают ваш браузер.', 'Собрать азбуку')}
${cat('cat-paket-bukv', 'blue', 'Пакет по путаемым буквам', '/pechat/paket-po-bukvam/', 'Выберите Б и Д, Ш и Ж, Р и Л: лист на каждую букву с обводкой, письмом и заданием «найди букву» в ряду похожих.', 'Собрать пакет')}
${cat('cat-diplomy', 'purple', 'Именные дипломы', '/pechat/diplomy/', 'Диплом с именем ребёнка за первое слово, слог, сказку или неделю занятий. Печать A4 или PNG.', 'Сделать диплом')}
${cat('cat-maze-slovo', 'gold', 'Лабиринт из своего слова', '/pechat/labirint-svoe-slovo/', 'Впишите любое слово - и соберите лабиринт: котёнок собирает буквы слова по пути. Новая версия на каждое нажатие, лист А4 за минуту.', 'Собрать лабиринт')}
${cat('cat-kross-svoi', 'blue', 'Кроссворд из своих слов', '/pechat/krossvord-svoi-slova/', 'Свои слова запоминаются лучше готовых: слово по вертикали и слова-строки - кроссворд-лесенка собирается сам. Ответы на листе.', 'Собрать кроссворд')}
`)}

${category('pechat-seasonal', 'pink', 'Праздники и сезоны', 'Идеи для зимних вечеров и семейных праздников.', `
${cat('cat-ny', 'gold', 'Новогодние листы и адвент', '/pechat/novogodnie/', 'Зимние прописи, лабиринт «Дорога к Деду Морозу», карточки слов, адвент на 24 дня и письмо Деду Морозу - к празднику и после него.', 'Новогодние листы')}
${cat('cat-trafarety', 'green', 'Трафареты для вырезания', '/pechat/trafarety/', '239 фигур для поделок из бумаги. Выберите животное, снежинку или ракету и распечатайте контур, узорную подвеску или флажки для гирлянды.', 'Смотреть трафареты')}
${cat('cat-f23', 'purple', '23 февраля: открытка папе и листы', '/pechat/23-fevralya/', 'Открытка папе (заполните три поля), прописи слов ПАПА и ДЕД, карточки слов к празднику. Печать А4 без регистрации.', 'Листы к 23 февраля')}
${cat('cat-m8', 'blue', '8 марта: открытка маме и листы', '/pechat/8-marta/', 'Открытка маме, прописи слов МАМА и БАБУШКА, карточки слов к празднику. Печать А4 без регистрации.', 'Листы к 8 марта')}
`)}

${category('pechat-parents', 'cyan', 'Инструменты для родителей', 'Не печатные листы, но помогают выбрать занятие и продолжить его без лишнего поиска.', `
${cat('cat-podbor', 'purple', 'Не знаете, с чего начать?', '/podbor/', 'Три вопроса о ребёнке - сколько лет, знает ли буквы, читает ли слоги - и готовый набор листов и игр под его возраст и уровень.', 'Собрать подборку')}
${cat('cat-trenazher', 'blue', 'Тренажёр чтения по слогам', '/trenazher-chteniya/', 'Онлайн без бумаги: 24 слова трёх уровней, слоги подсвечены и озвучиваются по нажатию. Три-пять минут в день - «гимнастика чтения» в дороге.', 'Открыть тренажёр')}
${cat('cat-trenazher-scheta', 'gold', 'Тренажёр счёта и умножения', '/poleznoe/trenazher-scheta/', 'Примеры до 10, 20 и 100 и таблица умножения по одной цифре: 10 заданий за раунд, пропуск может быть в любом месте. Ответы не сохраняются.', 'Открыть тренажёр')}
${cat('cat-treker', 'green', 'Трекер букв: что уже выучено', '/treker-bukv/', 'Отмечайте буквы, которые ребёнок знает наверняка: сайт посчитает прогресс и подскажет следующую - вместе с прописью к ней.', 'Открыть трекер')}
`)}

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="how">
        <h2 id="how">Как распечатать</h2>
        <p>Откройте лист и нажмите «Распечатать / сохранить PDF»: в диалоге печати можно сразу отправить на принтер или сохранить файл - удобно, если нужен запас для детского сада. Всё бесплатно и без регистрации.</p>
        <p>На каждом листе есть QR-код: наведите камеру - и «Буквоша» откроется с той же буквой. Занятие продолжится на экране, со звуком.</p>
        <p><a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a></p>
      </section>
        <span class="mascot-sticker mascot-top pechat-how-mascot"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>`;
  return {
    url: BASE,
    dist: 'pechat/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'прописи распечатать, слоги распечатать, карточки слогов, лабиринты для детей распечатать, раскраски распечатать А4, задания для детей',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru' },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: hubItems.map(({ name, href }, index) => ({
            '@type': 'ListItem', position: index + 1, name, url: site + href,
          })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat-hub.js" defer></script>\n  <script src="/js/mascots.js" defer></script>\n'),
  };
};

/* ── Прописи ── */
const PROPISI_BASE = '/pechat/propisi/';
const propisiUrl = (p) => `${PROPISI_BASE}bukva-${p.slug}/`;

function writingFrame(content, qrUrl) {
  return sheetFrame('Прописи', content, qrUrl, '<b>Буквоша</b> · Прописи для печати · bukwosha.ru', {header:false});
}

function writingSheets(p, gameLink) {
  const captions = ['Буква и строчки', 'Слова и дорожки'];
  const tabs = captions.map((caption,i) =>
    `<button type="button" class="btn btn--outline${i?'':' is-active'}" role="tab" data-lab-tab="${i+1}" aria-selected="${!i}" id="lab-tab-${i+1}" aria-controls="lab-pane-${i+1}">${caption}</button>`);
  return `<div class="lab-sheet-tabs js-only" role="tablist" data-writing-tabs aria-label="Прописи буквы ${p.letter}">${tabs.join('')}</div>
        ${captions.map((_,i) => labPane(writingFrame(letterArt(p,i+1), gameLink), i+1, !!i)).join('')}`;
}

function winterPage(site, w, i) {
  const {url, title, task} = w;
  const items = [HOME, SECTION, {name:'Прописи',url:PROPISI_BASE}, {name:title,url}];
  const description = `${title}. ${task} Зимние прописи для дошкольников с картинками. Скачайте PDF или распечатайте лист А4.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${title}</h1><p class="lead">${task}</p>
      </div>
      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 class="visually-hidden" id="sheet">Зимние прописи</h2>
        ${writingFrame(winterArt(w),site+PROPISI_BASE)}
        ${printActions(PROPISI_BASE, 'Все прописи')}
      </section>
      <nav class="tale-nav" aria-label="Зимние прописи">
        <a class="btn btn--outline" href="${WINTER.at(i-1).url}">← Назад</a>
        <a class="btn btn--outline" href="${PROPISI_BASE}#winter">Зимняя серия</a>
        <a class="btn btn--outline" href="${WINTER[(i+1)%WINTER.length].url}" data-next>Дальше →</a>
      </nav>`;
  return {
    url, dist: url.slice(1)+'index.html',
    html: head({site,url,title:title+' — зимние прописи А4 | Буквоша',description,
      keywords:'зимние прописи, обводка по пунктиру, тренировка руки, распечатать А4',
      ogType:'article',jsonld:[creativeLd(site,url,title,description),breadcrumbLd(site,items)]})
      +'\n'+bodyHtml(inner,'  <script src="/js/pechat.js" defer></script>\n'),
  };
}

const propisiCatalog = (site) => {
  const items = [HOME, SECTION, { name: 'Прописи', url: PROPISI_BASE }];
  const title = 'Прописи букв для детей 3–7 лет: А–Я, лист А4 | Буквоша';
  const description = '73 листа А4 для печати. По две прописи для каждой из 33 букв русского алфавита и семь зимних заданий с узорами и рисунками по клеткам.';
  const cards = PROPISI.map((p) => `        <li class="pechat-card">
          <a href="${propisiUrl(p)}">
            <span class="writing-tile"><span class="pechat-card__letter" style="color: var(--letter-deep-${p.letter.toLowerCase()})">${p.letter}</span><img src="/img/propisi/${p.slug}-0.webp" width="68" height="68" alt=""></span>
            <span class="pechat-card__title">${esc(p.word)}</span>
          </a>
        </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Прописи букв А–Я</h1>
        <p class="lead">Выберите букву, чтобы обвести её по пунктиру, написать на строчках и потренироваться со словами. В <a href="#winter">зимней серии</a> есть весь алфавит на одном листе и шесть заданий для подготовки руки.</p>
      </div>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="list">
        <h2 id="list" class="visually-hidden">Все буквы</h2>
        <ul class="pechat-grid pechat-grid--letters">
${cards}
        </ul>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-top-letter-a-14.webp" width="150" height="180" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" id="winter" aria-labelledby="winter-title">
        <h2 id="winter-title">Зимние прописи</h2>
        <ul class="writing-collection">${WINTER.map(w => `<li><a href="${w.url}"><img src="/img/pechat/preview/propisi-zima-${w.slug}.webp" width="480" height="680" alt=""><span>${w.title}</span></a></li>`).join('')}</ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься</h2>
        <p>Начните с крупной буквы. Проведите карандашом по пунктиру и допишите строчки. На втором листе предложите ребёнку назвать три картинки, обвести слова и найти знакомую букву.</p>
        <p>После листа откройте игру «Буквоша» по QR-коду внизу: буква и слово произносятся вслух, а на экране «Нарисуй букву» её можно обвести пальцем.</p>
        <p class="subscribe__note">Хотите пропись с именем ребёнка? Введите имя на странице <a href="/pechat/propisi-po-imeni/">«Пропись с именем»</a>.</p>
      </section>`;
  return {
    url: PROPISI_BASE,
    dist: 'pechat/propisi/index.html',
    html: head({
      site, url: PROPISI_BASE, title, description,
      keywords: 'прописи распечатать, прописи для дошкольников, прописи буква а распечатать, обучающие прописи бесплатно, пропись буквы',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + PROPISI_BASE, inLanguage: 'ru', audience: audienceLd },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

const propisiLetterPage = (site, p, idx, poems) => {
  const url = propisiUrl(p);
  const items = [HOME, SECTION, { name: 'Прописи', url: PROPISI_BASE }, { name: `Буква ${p.letter}`, url }];
  const prev = PROPISI[idx - 1];
  const next = PROPISI[idx + 1];
  const canDraw = DRAW_LETTERS.includes(p.letter);
  const gameLink = canDraw ? `${GAME_ROOT}/draw-letter?letter=${encodeURIComponent(p.letter)}` : `${GAME_ROOT}/game?letter=${encodeURIComponent(p.letter)}`;
  const gameLabel = canDraw ? 'Обвести букву в игре' : 'Найти букву в игре';
  const showSteps = p.letter === 'Н';
  const title = showSteps ? 'Прописи буквы Н — три штриха и два листа А4 | Буквоша' : `Прописи буква ${p.letter} (${p.word}) — распечатать А4 | Буквоша`;
  const description = showSteps
    ? 'Как написать печатную букву Н в три штриха и отличить её от П и И. Две прописи для детей 3–7 лет с пунктиром, словами и дорожками. Распечатайте на А4.'
    : `Две прописи буквы ${p.letter} для детей 3–7 лет. Обводка по пунктиру, письмо на строчках, слова с картинками и дорожки. Бесплатная печать на А4.`;
  const poem = poems?.poems?.[0];
  const note = LETTER_NOTES[p.letter];
  if (!note) throw new Error(`letterNotes: нет текста для буквы ${p.letter}`);
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${propisiUrl(prev)}">← ${prev.letter}, ${esc(prev.word)}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${PROPISI_BASE}">Все прописи</a>`,
    next ? `<a class="btn btn--outline" href="${propisiUrl(next)}" data-next>${next.letter}, ${esc(next.word)} →</a>` : '<span></span>',
  ].join('\n        ');
  const raskraskiLink = `<p class="subscribe__note">Раскраска с этой буквой - <a href="/raskraski/bukva-${p.slug}/">буква ${p.letter}, ${esc(p.word)}</a>.</p>`;
  /* «С этим листом смотрят» (2026-12-08): 4-6 ссылок - раскраска и лабиринт этой
     буквы, слоговая таблица (для гласных), именная пропись, стихи; знакам - статья
     о твёрдых/мягких согласных, Ы - карточки слов, где она встречается. */
  const rel = [];
  rel.push([`/bukva/${p.slug}/`, `Всё о букве ${p.letter}`, 'стих, загадка, слова, листы и игра на одной странице']);
  rel.push([`/raskraski/bukva-${p.slug}/`, `Раскраска: буква ${p.letter} - ${esc(p.word)}`, 'найдите картинки, раскрасьте по буквам или распечатайте А4']);
  const lab = LABIRINTY.find((l) => l.slug === p.slug);
  if (lab) rel.push([labUrl(lab), `Лабиринт: собери слово ${esc(lab.word)}`, 'проведите котёнка к звёздочке и прочитайте буквы по порядку']);
  const syl = SYL_TABLES.find((t) => t.vowel === p.letter);
  if (syl) rel.push([`${SLOGI_BASE}${syl.slug}/`, `Слоги с буквой ${p.letter}`, 'таблица складов: читайте по строчкам и столбикам']);
  rel.push(['/pechat/propisi-po-imeni/', 'Пропись с именем ребёнка', 'свой лист с буквами имени - собирается за минуту']);
  rel.push(['/poleznoe/stihi-dlya-bukv/', 'Стихи и загадки для букв', `стих на букву ${p.letter} - запоминается быстрее обводки`]);
  if (['Ъ', 'Ы', 'Ь'].includes(p.letter)) rel.push(['/poleznoe/tverdye-i-myagkie-soglasnye/', 'Твёрдые и мягкие согласные', 'знаки и Ы в системе гласных - простыми словами']);
  if (p.letter === 'Ы') rel.push([`${SLOGI_BASE}kartochki-3-4-bukvy/`, 'Карточки слов из 3-4 букв', 'СЫР и ещё 15 слов для вырезания']);
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Прописи: буква ${p.letter} — ${esc(p.word)}</h1>
        <p class="lead">На первом листе обведите букву и продолжите строчки. На втором потренируйтесь писать слова и проводить линии. <a href="/pechat/propisi/#winter">Зимние прописи</a> подойдут для разминки.</p>
        ${showSteps ? '<a class="btn btn--outline" href="#how">Н в три штриха</a>' : ''}
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${writingSheets(p, gameLink)}
        ${printActions(gameLink, gameLabel)}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">${showSteps ? 'Как написать печатную букву Н' : 'Как заниматься с листом'}</h2>
${showSteps ? `        <div class="letter-strokes" aria-hidden="true">
          ${['M14 9V55', 'M50 9V55', 'M14 32H50'].map((stroke, i, paths) => `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">
            <path opacity=".2" d="${paths.join(' ')}"/>
            <path d="${paths.slice(0, i + 1).join(' ')}"/>
          </svg>`).join('<span>→</span>')}
        </div>` : `        <p>Назовите букву ${p.letter}. Покажите ребёнку, как провести пальцем по крупному образцу. Предложите повторить движение карандашом, а затем написать букву без подсказки.</p>`}
        <p>${note.focus}</p>
        <p>Слова с буквой ${p.letter} для устного разбора: ${note.words.map((w) => highlightLetter(w, p.letter)).join(', ')}.</p>
        <p><strong>Типичная ошибка.</strong> ${note.mistake}</p>
        <p><strong>Как проверить.</strong> ${note.check}</p>
        <details class="disclosure">
          <summary>Если ребёнок пишет левой рукой <span class="disclosure__chevron" aria-hidden="true">▾</span></summary>
          <div class="disclosure__body"><p>${note.lefty} Наклоните лист так, чтобы ведущая рука не закрывала строку.</p></div>
        </details>
        <p class="subscribe__note">На последней строчке первого листа попробуйте написать строчную букву. Найдите букву ${p.letter} в слове «${esc(p.word)}». По QR-коду внизу можно открыть игру.</p>
${raskraskiLink}
      </section>

${relatedList(rel.slice(0, 7))}
${poem ? `
      <section class="section-card accent-edge--gold" aria-labelledby="poem">
        <h2 id="poem">Стих на букву ${p.letter}</h2>
        <p class="raskraska-poem">${poem}</p>
      </section>` : ''}

      <nav class="tale-nav" aria-label="Соседние прописи">
        ${navLinks}
      </nav>`;
  return {
    url,
    dist: `pechat/propisi/bukva-${p.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `прописи буква ${p.letter.toLowerCase()}, прописи ${p.letter.toLowerCase()} распечатать, буква ${p.letter.toLowerCase()} для детей, пропись ${p.word.toLowerCase()}`,
      ogType: 'article',
      links: prevNextLinks(site, prev ? propisiUrl(prev) : null, next ? propisiUrl(next) : null),
      jsonld: [
        creativeLd(site, url, `Прописи: буква ${p.letter} - ${p.word}`, description, `${p.letter} (${p.word})`),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Слоги ── */
const SLOGI_BASE = '/pechat/slogi/';

const sylTableSheet = (t, qrUrl) => {
  const consonants = SYL_CONSONANTS.filter(c => forPractice(c, t.vowel));
  const cells = consonants.map((c) => `<span class="syl">${c}${t.vowel}</span>`).join('');
  const body = `      <p class="sheet__title">Слоги с буквой ${t.vowel}</p>
      <p class="sheet__sub">Найди ${exercise(t.vowel).start} и обведи. Прочитай ещё две пары.</p>
      <div class="sheet__syl" aria-label="Слоги с буквой ${t.vowel}">
${cells}
      </div>`;
  return sheetFrame(`Слоги · буква ${t.vowel}`, body, qrUrl, `Играть со слогами бесплатно: <b>bukwosha.ru</b>`);
};

const sylTablePage = (site, t, idx, poemsNote) => {
  const url = `${SLOGI_BASE}${t.slug}/`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: `Буква ${t.vowel}`, url }];
  const prev = SYL_TABLES[idx - 1];
  const next = SYL_TABLES[idx + 1];
  const gameLink = `${GAME_ROOT}/letter-piano`;
  const title = `Слоги с буквой ${t.vowel}: таблица слогов, А4 | Буквоша`;
  const task = exercise(t.vowel);
  const description = `Слоги с буквой ${t.vowel} на листе А4. Найдите ${task.start}, отгадайте слово «${task.word.toLowerCase()}» и проверьте себя. Сравните пары букв, прочитайте слова вместе и распечатайте таблицу.`;
  const vnote = VOWEL_NOTES[t.vowel];
  if (!vnote) throw new Error(`letterNotes: нет текста для гласной ${t.vowel}`);
  /* «С этим листом смотрят»: следующий шаг после таблицы - карточки слов. */
  const rel = [
    [`${SLOGI_BASE}sklady-zayceva/`, 'Склады по Зайцеву', 'вся таблица на одном листе: 20 согласных × 10 гласных'],
    ['/uchimsya-chitat-po-slogam/', 'Учимся читать по слогам', 'пошаговая статья: от складов к первым словам'],
    ['/poleznoe/chtenie-po-slogam-ne-poluchaetsya/', 'Чтение по слогам не получается', 'что делать, если склады «не идут»'],
    ...(t.soft
      ? [[`${SLOGI_BASE}kartochki-2-sloga/`, 'Карточки слов из 2 слогов', 'АР-БУЗ, РЫ-БА, ЛУ-НА - следующий шаг']]
      : [[`${SLOGI_BASE}kartochki-3-4-bukvy/`, 'Карточки слов из 3-4 букв', 'ДОМ, КОТ, КИТ - первые слова целиком']]),
  ];
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${SLOGI_BASE}${prev.slug}/">← Слоги с ${prev.vowel}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${SLOGI_BASE}">Все слоги</a>`,
    next ? `<a class="btn btn--outline" href="${SLOGI_BASE}${next.slug}/" data-next>Слоги с ${next.vowel} →</a>` : '<span></span>',
  ].join('\n        ');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Слоги с буквой ${t.vowel}</h1>
        <p class="lead">Найдите пару <b>${task.start}</b> на листе и отгадайте слово. Под таблицей есть <a href="#guess">загадка с ответом</a> и подсказки для чтения вдвоём.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sylTableSheet(t, gameLink)}
        ${printActions(gameLink, 'Играть со слогами')}
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="guess">
${task.html}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как читать таблицу</h2>
        <p>${vnote.focus}</p>
        <p><strong>Сравните.</strong> ${vnote.mistake}</p>
        <p><strong>Как проверить.</strong> ${vnote.check}</p>
        <p>Слова для чтения с этой гласной: ${vnote.words.map((w) => highlightLetter(w, t.vowel)).join(', ')}.</p>
        <p>Игра «Слоговое пианино» в «Буквоша» звучит так же: нажмите слог - и он произнесётся вслух. Ссылка и QR-код - на листе.</p>
        ${poemsNote}
      </section>

${relatedList(rel)}

      <nav class="tale-nav" aria-label="Соседние таблицы">
        ${navLinks}
      </nav>`;
  return {
    url,
    dist: `pechat/slogi/${t.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `слоги с буквой ${t.vowel.toLowerCase()}, таблица слогов, слоговые таблицы распечатать, учимся читать по слогам, склады`,
      ogType: 'article',
      links: prevNextLinks(site, prev ? `${SLOGI_BASE}${prev.slug}/` : null, next ? `${SLOGI_BASE}${next.slug}/` : null),
      jsonld: [
        creativeLd(site, url, `Слоги с буквой ${t.vowel}`, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const zaycevSheet = (qrUrl) => {
  const header = ZAYCEV_VOWELS.map((v) => `<span class="zcell zcell--head">${v}</span>`).join('');
  const rows = SYL_CONSONANTS.map((c) => `<span class="zcell zcell--head">${c}</span>` + ZAYCEV_VOWELS.map((v) => `<span class="zcell">${forPractice(c, v) ? c + v : '·'}</span>`).join('')).join('\n');
  const body = `      <p class="sheet__title">Склады по Зайцеву</p>
      <p class="sheet__sub">Веди пальцем по строке. Клетки с точкой пропускай.</p>
      <div class="sheet__zaycev" aria-label="Таблица складов по методике Зайцева">
        <span class="zcell zcell--corner"></span>
${header}
${rows}
      </div>`;
  return sheetFrame('Склады · Зайцев', body, qrUrl, `Кубики Зайцева онлайн: <b>bukwosha.ru</b>`);
};

const zaycevPage = (site) => {
  const url = `${SLOGI_BASE}sklady-zayceva/`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: 'Склады по Зайцеву', url }];
  const gameLink = `${GAME_ROOT}/zaitsev-cubes`;
  const title = 'Таблица складов по Зайцеву — распечатать А4 | Буквоша';
  const description = 'Таблица складов по Зайцеву на А4 для домашних занятий. Найдите согласную в начале строки, выберите гласную и прочитайте пару букв вместе.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Склады по методике Зайцева</h1>
        <p class="lead">Не «буква + буква», а готовый склад: БА, БЯ, ВО, ВЁ… Повесьте лист на стену - и читайте склады, как по кубикам Зайцева.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${zaycevSheet(gameLink)}
        ${printActions(gameLink, 'Играть в кубики')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как пользоваться таблицей</h2>
        <p>Найдите букву М слева, а букву А сверху. На пересечении получится МА. Прочитайте МА дважды. Какое знакомое слово вышло?</p>
        <p>В той же строке найдите МЯ. Сравните начало слов МАК и МЯЧ. Точками отмечены сочетания, которые мы пропустили в этой подборке для первого чтения.</p>
        <p class="subscribe__note">Подробно о занятиях - в статье <a href="/poleznoe/kubiki-zayceva-doma/">«Кубики Зайцева дома: с чего начать»</a>; в игре «Буквоша» есть экран <a href="/kubiki-zayceva/">«Кубики Зайцева»</a> с озвучкой каждого склада.</p>
      </section>`;
  return {
    url,
    dist: 'pechat/slogi/sklady-zayceva/index.html',
    html: head({
      site, url, title, description,
      keywords: 'склады по зайцеву, таблица складов, кубики зайцева распечатать, слоговые таблицы, обучение чтению',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Склады по методике Зайцева', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const cardsShortSheet = (qrUrl) => {
  const wordArt = (c, cls) => (c.img
    ? `<img class="${cls}" src="/img/${c.img}.webp" width="256" height="256" alt="" aria-hidden="true">`
    : `<span class="${cls}" aria-hidden="true">${c.emoji}</span>`);
  const cards = WORDS_SHORT.map((c) => `<span class="pcard">${wordArt(c, 'pcard__pic')}<span class="pcard__w">${esc(c.word)}</span></span>`).join('\n');
  const body = `      <p class="sheet__title">Слова из 3–4 букв</p>
      <p class="sheet__sub">✂ Разрежьте по пунктиру - 16 карточек</p>
      <div class="sheet__pcards">
${cards}
      </div>`;
  return sheetFrame('Карточки слов', body, null, '');
};

const cardsShortPage = (site) => {
  const url = `${SLOGI_BASE}kartochki-3-4-bukvy/`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: 'Слова из 3–4 букв', url }];
  const gameLink = `${GAME_ROOT}/build-word`;
  const title = 'Карточки слов из 3–4 букв — распечатать А4 | Буквоша';
  const description = 'Карточки слов из 3–4 букв для вырезания: ДОМ, КОТ, КИТ, СОВА, ЛИСА и ещё 11 слов с картинками. Разрежьте лист А4 по пунктиру - 16 карточек для чтения.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Карточки слов из 3–4 букв</h1>
        <p class="lead">Первые слова для чтения целиком: ДОМ, КОТ, КИТ, РАК. Разрежьте по пунктиру и раскладывайте на столе.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${cardsShortSheet()}
        ${printActions(gameLink, 'Собрать слово в игре')}
      </section>

${relatedList([
  [`${SLOGI_BASE}kartochki-2-sloga/`, 'Карточки слов из 2 слогов', 'АР-БУЗ, РЫ-БА, ЛУ-НА - следующий шаг'],
  [`${SLOGI_BASE}kartochki-3-sloga/`, 'Карточки слов из 3 слогов', 'МА-ШИ-НА, КО-РО-ВА - длинные слова'],
  [`${SLOGI_BASE}`, 'Слоговые таблицы', 'склады для чтения по строчкам и столбикам'],
  ['/uchimsya-chitat-po-slogam/', 'Учимся читать по слогам', 'пошаговая статья: от складов к первым словам'],
])}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с карточками</h2>
        <p>Покажите карточку, прочитайте слово сами и попросите повторить. Переворачивайте карточку картинкой вниз - пусть вспомнит слово по памяти.</p>
        <p>Сложите два слова рядом и спросите, какое длиннее. В игре «Собери слово» те же слова собираются из слогов по буквам - ссылка на кнопке под листом.</p>
      </section>`;
  return {
    url,
    dist: 'pechat/slogi/kartochki-3-4-bukvy/index.html',
    html: head({
      site, url, title, description,
      keywords: 'карточки со словами распечатать, слова из 3 букв, слова из 4 букв, карточки для чтения, слова для детей',
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, 'Карточки слов из 3–4 букв', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const sylCardsSheet = (words, qrUrl) => {
  const rows = words.map((c) => `<span class="sylrow">${c.img ? `<img class="sylrow__pic" src="/img/${c.img}.webp" width="128" height="128" alt="" aria-hidden="true">` : `<span class="sylrow__e" aria-hidden="true">${c.emoji}</span>`}${c.syl.map((s) => `<span class="sylcell">${esc(s)}</span>`).join('')}<span class="sylrow__word">${esc(c.word)}</span></span>`).join('\n');
  const body = `      <p class="sheet__title">Слова по слогам</p>
      <p class="sheet__sub">✂ Разрежьте слоги, перемешайте и соберите слова</p>
      <div class="sheet__sylcards">
${rows}
      </div>`;
  return sheetFrame('Карточки слогов', body, qrUrl, `Собери слово в игре бесплатно: <b>bukwosha.ru</b>`);
};

const sylCardsPage = (site, which) => {
  const words = which === 2 ? WORDS_SYL2 : WORDS_SYL3;
  const label = which === 2 ? '2 слога' : '3 слога';
  const url = `${SLOGI_BASE}kartochki-${which}-sloga/`;
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }, { name: `Слова: ${label}`, url }];
  const gameLink = `${GAME_ROOT}/build-word`;
  const title = `Карточки слов по слогам (${label}) — распечатать А4 | Буквоша`;
  const description = `Карточки слов из ${label} для вырезания: ${words.slice(0, 4).map((w) => w.word).join(', ')} и ещё ${words.length - 4}. Разрежьте по слогам, перемешайте - и соберите слово, как в игре «Собери слово».`;
  const other = which === 2
    ? `<p class="subscribe__note">Слова посложнее - в наборе <a href="${SLOGI_BASE}kartochki-3-sloga/">«Слова из 3 слогов»</a>.</p>`
    : `<p class="subscribe__note">Начните с попроще - <a href="${SLOGI_BASE}kartochki-2-sloga/">«Слова из 2 слогов»</a>.</p>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Карточки слов по слогам: ${label}</h1>
        <p class="lead">Каждое слово напечатано по слогам в отдельных ячейках. Разрежьте - и собирайте слово на столе, как в игре «Собери слово».</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sylCardsSheet(words, gameLink)}
        ${printActions(gameLink, 'Собрать слово в игре')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Разрежьте строки на слоги и перемешайте. Ребёнок раскладывает слоги по порядку и читает слово целиком. Образец собранного слова - справа в каждой строке.</p>
        <p>${which === 2 ? 'Слова из двух слогов - первый шаг после слоговых таблиц: АР-БУЗ, РЫ-БА, ЛУ-НА.' : 'Трёхсложные слова учат выдерживать длинную цепочку: МА-ШИ-НА, КО-РО-ВА.'}</p>
        ${other}
      </section>`;
  return {
    url,
    dist: `pechat/slogi/kartochki-${which}-sloga/index.html`,
    html: head({
      site, url, title, description,
      keywords: `карточки по слогам, слова из ${label} распечатать, деление слов на слоги, карточки слов, чтение по слогам`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, `Карточки слов по слогам: ${label}`, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

const slogiCatalog = (site) => {
  const items = [HOME, SECTION, { name: 'Слоги', url: SLOGI_BASE }];  const title = 'Слоги: таблицы и карточки для печати А4 | Буквоша';
  const description = 'Слоговые таблицы с гласными А, О, У, Ы, Э, Я, Ё, Ю, И, Е, склады по Зайцеву и карточки слов по слогам. Распечатайте лист А4 и учитесь читать без экрана.';
  const link = (href, name, note) => `        <li class="pechat-link"><a href="${href}"><b>${name}</b><span>${note}</span></a></li>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Слоги: таблицы и карточки</h1>
        <p class="lead">Слоговые таблицы по гласным, складовая таблица по методике Зайцева и карточки слов для вырезания. Один лист = одно занятие.</p>
      </div>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--green has-mascot" aria-labelledby="list">
        <h2 id="list">Таблицы слогов</h2>
        <ul class="pechat-links">
${SYL_TABLES.map((t) => link(`${SLOGI_BASE}${t.slug}/`, `Слоги с буквой ${t.vowel}`, `Найдите ${exercise(t.vowel).start} и отгадайте слово`)).join('\n')}
${link(`${SLOGI_BASE}sklady-zayceva/`, 'Склады по Зайцеву', '20 согласных × 10 гласных на одном листе')}
        </ul>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-top-book-glasses-8.webp" width="150" height="180" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card accent-edge--gold" aria-labelledby="consonants">
        <h2 id="consonants">Слоги с согласными и знаками</h2>
        <p>Выберите согласную, прочитайте пары букв и отгадайте слово. На отдельных листах можно потренироваться читать слова с Ь и Ъ.</p>
        <p class="slogi-chips">${SLOGI_CONSONANT_ORDER.map((c) => `<a href="${SLOGI_BASE}slogi-${SLOGI_CONSONANT_WORDS[c].slug}/" title="Слоги с буквой ${c}">${c}</a>`).join('')}</p>
        <p><a href="${SLOGI_BASE}slogi-myagkij-znak/"><b>Слова с мягким знаком</b></a> и <a href="${SLOGI_BASE}slogi-tvyordyj-znak/"><b>с твёрдым</b></a> - для чтения по слогам.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="cards">
        <h2 id="cards">Карточки для вырезания</h2>
        <ul class="pechat-links">
${link(`${SLOGI_BASE}kartochki-3-4-bukvy/`, 'Слова из 3–4 букв', '16 карточек: ДОМ, КОТ, КИТ…')}
${link(`${SLOGI_BASE}kartochki-2-sloga/`, 'Слова из 2 слогов', 'АР-БУЗ, РЫ-БА, ЛУ-НА…')}
${link(`${SLOGI_BASE}kartochki-3-sloga/`, 'Слова из 3 слогов', 'МА-ШИ-НА, КО-РО-ВА…')}
        </ul>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">С чего начать</h2>
        <p>Сначала - таблицы с твёрдыми складами (А, О, У, Ы, Э), затем мягкие (Я, Ё, Ю, И, Е). Когда склады читаются уверенно - переходите к карточкам слов.</p>
        <p class="subscribe__note">Листы дополняет <a href="/trenazher-chteniya/">онлайн-тренажёр чтения</a> - те же слова на экране телефона, с озвучкой каждого слога. Подробные советы - в статьях <a href="/uchimsya-chitat-po-slogam/">«Учимся читать по слогам»</a> и <a href="/poleznoe/chtenie-po-slogam-ne-poluchaetsya/">«Чтение по слогам не получается»</a>. Дальше по пути чтения: <a href="/pechat/teksty/">тексты по слогам</a> и <a href="/skazki/po-slogam/">сказки по слогам</a>.</p>
      </section>`;
  return {
    url: SLOGI_BASE,
    dist: 'pechat/slogi/index.html',
    html: head({
      site, url: SLOGI_BASE, title, description,
      keywords: 'слоговые таблицы распечатать, слоги распечатать, карточки слогов, кубики зайцева таблица, слоги для детей',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + SLOGI_BASE, inLanguage: 'ru', audience: audienceLd },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

/* ── Лабиринты ── */
const LAB_BASE = '/pechat/labirinty/';
const labUrl = (l) => `${LAB_BASE}bukva-${l.slug}/`;

const labSheet = (l, site) => {
  const slots = l.word.split('').map(() => '_').join(' ');
  const body = `      <p class="sheet__title">Лабиринт: собери слово</p>
      <p class="sheet__sub">Помоги котёнку дойти до звёздочки и собери буквы по порядку</p>
      <div class="sheet__maze">
        ${mazeSvg(l.word, l.letter)}
      </div>
      <p class="sheet__task">Слово: <b>${slots}</b></p>`;
  return sheetFrame(`Лабиринт · ${esc(l.word)}`, body, `${site}/laberint/`, `Игра «Лабиринты» и другие игры: <b>bukwosha.ru</b>`);
};

/* Два оформления используют один и тот же маршрут из scripts/letter_mazes. */
const LAB_ART_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'labirinty');
const labMazeSheet = (l, v, n, site) => {
  const base = `bukva-${l.slug}-${n}`;
  for (const ext of ['webp', 'svg']) {
    if (!fs.existsSync(path.join(LAB_ART_DIR, `${base}.${ext}`))) throw new Error(`Нет лабиринта ${base}.${ext}`);
  }
  const alt = esc(`Буква ${l.letter}. Старт — ${v.start}, финиш — ${v.goal}`);
  const label = word => `<span><b>${l.letter}</b>${esc(word.slice(1).toUpperCase())}</span>`;
  const body = `      <p class="sheet__title">Лабиринт в букве «${l.letter}»</p>
      <p class="sheet__sub">Соедини картинки по стрелкам внутри буквы.</p>
      <div class="sheet__maze sheet__maze--letter">
        <img class="sheet__maze-img" data-lab-art="color" src="/img/labirinty/${base}.webp?v=2" width="1280" height="1280" loading="eager" alt="${alt}">
        <img class="sheet__maze-img" data-lab-art="outline" src="/img/labirinty/${base}.svg" width="1280" height="1280" loading="eager" alt="${alt}. Раскраска" hidden>
      </div>
      <p class="lab-words">${label(v.start)} <span aria-hidden="true">→</span> ${label(v.goal)}</p>`;
  return sheetFrame(`Буква ${l.letter} · вариант ${n}`, body, `${site}/laberint/`, 'Игра «Лабиринты» и другие игры на <b>bukwosha.ru</b>');
};

const labTabs = maze => {
  const labels = maze.variants.map(({ start, goal }, i) => `${i+1}. ${start[0].toUpperCase()}${start.slice(1)} → ${goal}`);
  labels.push('Собери слово');
  const tabs = labels.map((label, i) => `<button class="btn btn--outline${i ? '' : ' is-active'}" type="button" role="tab" id="lab-tab-${i+1}" aria-selected="${i===0}" aria-controls="lab-pane-${i+1}" data-lab-tab="${i+1}">${esc(label)}</button>`);
  return `<div class="lab-sheet-tabs js-only" role="tablist" aria-label="Задание">${tabs.join('')}</div>
    <div class="lab-sheet-tabs lab-styles js-only" role="group" aria-label="Оформление лабиринта" data-lab-styles>
      <button type="button" class="btn btn--outline is-active" data-lab-style="color" aria-pressed="true">Цветной</button>
      <button type="button" class="btn btn--outline" data-lab-style="outline" aria-pressed="false">Раскраска</button>
    </div>`;
};

export const labPane = (frame, n, hidden = false) => frame.replace(
  '<div class="sheet-wrap">',
  `<div class="sheet-wrap lab-pane" data-lab-pane="${n}" id="lab-pane-${n}" role="tabpanel" aria-labelledby="lab-tab-${n}"${hidden ? ' hidden' : ''}>`,
);

const labCatalog = (site) => {
  const items = [HOME, SECTION, { name: 'Лабиринты', url: LAB_BASE }];
  const title = 'Лабиринты для детей 4–7 лет с буквами — А4 | Буквоша';
  const description = 'Лабиринты для печати на А4. У каждой из 30 букв три маршрута с разными картинками, в цвете и для раскрашивания, и задание «Собери слово».';
  const cards = LABIRINTY.map((l) => `        <li class="pechat-card">
          <a href="${labUrl(l)}">
            <img class="lab-preview" src="/img/labirinty/bukva-${l.slug}-1.webp?v=2" width="1280" height="1280" loading="lazy" alt="">
            <span class="pechat-card__title">Буква ${l.letter}</span>
          </a>
        </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Лабиринты с буквами</h1>
        <p class="lead">Выберите букву и один из трёх маршрутов. Каждый можно распечатать в цвете или как раскраску. Для каждой буквы есть и задание «Собери слово».</p>
      </div>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--gold has-mascot" aria-labelledby="list">
        <h2 id="list" class="visually-hidden">Все лабиринты</h2>
        <ul class="pechat-grid pechat-grid--letters">
${cards}
        </ul>
      </section>
        <span class="mascot-sticker mascot-corner"><img src="/img/mascot/cat-peek-right-hero-s1.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как проходить лабиринт</h2>
        <p>На листе «Собери слово» начните от котёнка в левом верхнем углу: ведите линию карандашом, не пересекая стен. Буквы на верной дорожке читайте вслух - из них сложится слово, оно записано на листе черточками.</p>
        <p>Начните у стрелки, которая ведёт внутрь буквы. Дойдите до второй картинки, не пересекая стенки. Назовите оба рисунка и послушайте, как начинаются слова.</p>
        <p>Заодно проговорите, какая буква первая, какая последняя. Потом распечатайте прописи с этой буквой или пройдите уровень в игре - QR-код внизу листа.</p>
      </section>`;
  return {
    url: LAB_BASE,
    dist: 'pechat/labirinty/index.html',
    html: head({
      site, url: LAB_BASE, title, description,
      keywords: 'лабиринты для детей распечатать, лабиринты для детей 4-5 лет, лабиринты с буквами, лабиринт а4, задания для дошкольников',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + LAB_BASE, inLanguage: 'ru', audience: audienceLd },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/mascots.js" defer></script>\n'),
  };
};

const labLetterPage = (site, l, idx, poems) => {
  const url = labUrl(l);
  const maze = LETTER_MAZES.find((m) => m.slug === l.slug);
  if (!maze || maze.variants.length < 3) throw new Error(`letterMazes: нет 3 вариантов для буквы ${l.letter} (${l.slug})`);
  const items = [HOME, SECTION, { name: 'Лабиринты', url: LAB_BASE }, { name: `Буква ${l.letter}`, url }];
  const prev = LABIRINTY[idx - 1];
  const next = LABIRINTY[idx + 1];
  const title = `Лабиринты с буквой ${l.letter}: 4 листа А4, слово ${l.word} | Буквоша`;
  const description = `Три лабиринта в букве ${l.letter} с картинками в цвете и для раскрашивания. Ещё одно задание — собери слово «${l.word}». Печать на А4 для детей 4–7 лет.`;
  const gameLink = `${site}/laberint/`;
  const navLinks = [
    prev ? `<a class="btn btn--outline" href="${labUrl(prev)}">← ${prev.letter}, ${esc(prev.word)}</a>` : '<span></span>',
    `<a class="btn btn--outline" href="${LAB_BASE}">Все лабиринты</a>`,
    next ? `<a class="btn btn--outline" href="${labUrl(next)}" data-next>${next.letter}, ${esc(next.word)} →</a>` : '<span></span>',
  ].join('\n        ');
  const riddle = poems?.riddle;
  /* Уникальный текст по букве (2026-12-08) + «С этим листом смотрят». */
  const note = LETTER_NOTES[l.letter];
  if (!note) throw new Error(`letterNotes: нет текста для буквы ${l.letter}`);
  const cardsHit = WORDS_SYL2.concat(WORDS_SYL3).find((w) => w.word === l.word);
  const rel = [
    [`/bukva/${l.slug}/`, `Всё о букве ${l.letter}`, 'стих, загадка, слова, листы и игра на одной странице'],
    [`${PROPISI_BASE}bukva-${l.slug}/`, `Прописи: буква ${l.letter}`, 'обведите ту же букву на строчках'],
    [`/raskraski/bukva-${l.slug}/`, `Раскраска: ${esc(l.word)}`, 'раскрасьте слово лабиринта онлайн или в А4'],
    ...(cardsHit ? [[`${SLOGI_BASE}kartochki-${cardsHit.syl.length}-sloga/`, `Карточки «${esc(l.word)}» по слогам`, 'разрежьте и соберите слово на столе']] : []),
    ...(SYL_TABLES.find((t) => t.vowel === l.letter) ? [[`${SLOGI_BASE}${SYL_TABLES.find((t) => t.vowel === l.letter).slug}/`, `Слоги с буквой ${l.letter}`, 'таблица складов с этой гласной']] : []),
    ['/poleznoe/stihi-dlya-bukv/', 'Стихи и загадки для букв', `стих и загадка на букву ${l.letter}`],
    ['/pechat/hodilki/', 'Настольные ходилки', 'дорожка со словами для игры вдвоём'],
  ];
  const riddleBlock = riddle ? `
      <section class="section-card accent-edge--gold" aria-labelledby="riddle">
        <h2 id="riddle">Сначала загадка</h2>
        <p class="raskraska-poem">${riddle}</p>
        <details class="raskraska-answer">
          <summary>Показать отгадку</summary>
          <p>Отгадка: <strong>${esc(poems.answer)}</strong> - это и есть слово лабиринта.</p>
        </details>
      </section>` : '';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Лабиринты с буквой ${l.letter}</h1>
        <p class="lead">Выберите маршрут от короткого к длинному и распечатайте его в цвете или как раскраску. В четвёртом задании соберите слово «${esc(l.word)}».</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Листы для печати</h2>
        ${labTabs(maze)}
        ${maze.variants.map((v, i) => labPane(labMazeSheet(l, v, i+1, site), i+1, i !== 0)).join('\n        ')}
        ${labPane(labSheet(l, site), 4, true)}
        ${printActions(gameLink, 'Играть в «Лабиринты»')}
        <noscript><p class="subscribe__note">Переключатель листов работает с JavaScript. Первый лист доступен для печати и без него.</p></noscript>
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <p>Назовите картинки. Оба слова начинаются с буквы ${l.letter}. От стрелки на входе проведите дорожку внутри буквы до второй картинки, не пересекая стенки.</p>
        <p>В задании «Собери слово» ведите котёнка к звёздочке, называя буквы по пути. В конце прочитайте слово «${esc(l.word)}» целиком.</p>
        <p><strong>Типичная ошибка с буквой ${l.letter}.</strong> ${note.mistake}</p>
        <p>Слова, где буква ${l.letter} слышится так же отчётливо: ${note.words.map((w) => highlightLetter(w, l.letter)).join(', ')}.</p>
        <p><strong>Как проверить.</strong> ${note.check}</p>
      </section>

${relatedList(rel.slice(0, 7))}
${riddleBlock}

      <nav class="tale-nav" aria-label="Соседние лабиринты">
        ${navLinks}
      </nav>`;
  return {
    url,
    dist: `pechat/labirinty/bukva-${l.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `лабиринт для детей, лабиринт буква ${l.letter.toLowerCase()}, лабиринт внутри буквы, лабиринты распечатать, слово ${l.word.toLowerCase()}, задания 4-7 лет`,
      ogType: 'article',
      links: prevNextLinks(site, prev ? labUrl(prev) : null, next ? labUrl(next) : null),
      jsonld: [
        creativeLd(site, url, `Лабиринты: буква ${l.letter}, слово ${l.word}`, description, `${l.letter} (${l.word})`),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Именная пропись (MVP, 2026-12-07): лист по введённому имени ── */
const IMYA_URL = '/pechat/propisi-po-imeni/';
const IMYA_EXAMPLE = 'МИША';

const imyaPage = (site) => {
  const url = IMYA_URL;
  const items = [HOME, SECTION, { name: 'Прописи', url: PROPISI_BASE }, { name: 'Пропись с именем', url }];
  const title = 'Пропись с именем ребёнка — распечатать А4 бесплатно | Буквоша';
  const description = 'Введите имя ребёнка - и получите лист А4: имя по контуру, строчки для письма и место для рисунка. Для первых букв своего имени. Без регистрации.';
  const gameLink = GAME_ROOT;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Пропись с именем ребёнка</h1>
        <p class="lead">Напишите имя русскими буквами - лист соберётся сразу. Ребёнок обводит имя по контуру и пишет его сам: так учатся узнавать свои буквы.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Имя для листа</h2>
        <form class="sheet-form" data-imya-form novalidate>
          <label for="imya-name">Имя ребёнка (до 10 букв)</label>
          <div class="sheet-form__row">
            <input id="imya-name" name="name" type="text" value="Миша" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false">
            <button class="btn btn--outline" type="submit">Обновить лист</button>
          </div>
          <p class="sheet-form__error" data-imya-error role="alert"></p>
        </form>
        <p class="subscribe__note">Имя никуда не отправляется: лист собирается прямо в браузере.</p>
      </section>

      <section class="section-card" data-sheet-holder data-imya-sheet aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame(`Пропись · ${IMYA_EXAMPLE}`, imyaBody(IMYA_EXAMPLE), gameLink, `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`, { header: false })}
        ${printActions(gameLink, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься с именем</h2>
        <p>Сначала ребёнок обводит каждую букву имени пальцем, потом карандашом. Строчки под именем - сначала по серым подсказкам, затем самостоятельно. Последняя строчка - письменные буквы, как в тетради.</p>
        <p>Имя - самое важное слово для малыша. Назовите каждую букву вслух, как в игре «Буквоша», и попросите найти в имени первую букву. Дальше - <a href="${PROPISI_BASE}">прописи всех букв</a>.</p>
      </section>`;
  return {
    url,
    dist: 'pechat/propisi-po-imeni/index.html',
    html: head({
      site, url, title, description,
      keywords: 'пропись с именем, имя ребёнка прописи, прописи с именем распечатать, учимся писать имя, именная пропись',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Пропись с именем ребёнка', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script type="module" src="/js/imya-page.js"></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Точка входа ── */
/* ── Каталог буквенных листов с фильтрами (2026-12-08): /pechat/katalog/ ──
   Каталог прописей, раскрасок, лабиринтов и слоговых таблиц
   с фильтрами по типу, букве и возрасту. Фильтрация - на клиенте
   (js/katalog.js), без фильтров страница остаётся полным списком. */
const KATALOG_BASE = '/pechat/katalog/';

const katalogPage = (site) => {
  const items = [HOME, SECTION, { name: 'Все листы', url: KATALOG_BASE }];
  const title = 'Все листы для печати с фильтрами: буква, тип, возраст | Буквоша';
  const description = 'Каталог печатных материалов по буквам: прописи, раскраски, лабиринты и слоговые таблицы. Фильтры по букве, типу задания и возрасту ребёнка 2-7 лет.';
  const typeOf = { propisi: 'Прописи', raskraski: 'Раскраски', labirinty: 'Лабиринты', slogi: 'Слоги' };
  const card = (type, letter, word, url, ages, cover, coverW = 480, coverH = 679) => `        <li class="pechat-card${cover ? ' pechat-card--cover' : ''}" data-type="${type}" data-letter="${letter}" data-age="${ages}">
          <a href="${url}">
            ${cover ? `<img class="pechat-card__cover" src="${cover}" width="${coverW}" height="${coverH}" loading="lazy" decoding="async" alt="">` : ''}
            <span class="pechat-card__letter" style="color: var(--letter-deep-${letter.toLowerCase()})">${letter}</span>
            <span class="pechat-card__title">${esc(word)}</span>
            <span class="katalog-card__type">${typeOf[type]}</span>
          </a>
        </li>`;
  const cards = [
    ...PROPISI.map((p) => {
      const url = `${PROPISI_BASE}bukva-${p.slug}/`;
      return card('propisi', p.letter, p.word, url, '4-5 6-7', sheetPreview('propisi', url));
    }),
    ...RASKRASKI.map((r) => card('raskraski', r.letter, r.word, `/raskraski/bukva-${r.slug}/`, '2-3 4-5 6-7', `/img/raskraski/preview/${r.id}.webp`, 320, 320)),
    ...LABIRINTY.map((l) => {
      const url = `${LAB_BASE}bukva-${l.slug}/`;
      return card('labirinty', l.letter, l.word, url, '4-5 6-7', sheetPreview('labirinty', url));
    }),
    ...SYL_TABLES.map((t) => {
      const url = `${SLOGI_BASE}${t.slug}/`;
      return card('slogi', t.vowel, `Слоги с ${t.vowel}`, url, '6-7', sheetPreview('slogi', url));
    }),
  ];
  const link = (href, name, note) => `          <li class="pechat-link"><a href="${href}"><b>${name}</b><span>${note}</span></a></li>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Все листы: каталог с фильтрами</h1>
        <p class="lead">Прописи, раскраски, лабиринты и слоговые таблицы по каждой букве - в одном списке. Выберите букву, тип задания или возраст ребёнка.</p>
      </div>

      <section class="section-card" aria-labelledby="katalog-list">
        <h2 id="katalog-list">Буквенные листы</h2>
        <div class="katalog-filters" role="group" aria-label="Фильтры каталога">
          <label>Тип задания
            <select data-katalog-type>
              <option value="">все типы</option>
              <option value="propisi">Прописи</option>
              <option value="raskraski">Раскраски</option>
              <option value="labirinty">Лабиринты</option>
              <option value="slogi">Слоги</option>
            </select>
          </label>
          <label>Буква
            <select data-katalog-letter>
              <option value="">все буквы</option>
${PROPISI.map((p) => `              <option value="${p.letter}">${p.letter} - ${esc(p.word)}</option>`).join('\n')}
            </select>
          </label>
          <label>Возраст
            <select data-katalog-age>
              <option value="">любой</option>
              <option value="2-3">2-3 года</option>
              <option value="4-5">4-5 лет</option>
              <option value="6-7">6-7 лет</option>
            </select>
          </label>
          <p class="search-status" role="status" aria-live="polite" data-katalog-count></p>
        </div>
        <ul class="pechat-grid pechat-grid--letters" data-katalog-grid>
${cards.join('\n')}
        </ul>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="katalog-more">
        <h2 id="katalog-more">Листы без буквы</h2>
        <ul class="pechat-links">
${link(`${SLOGI_BASE}sklady-zayceva/`, 'Склады по Зайцеву', '20 согласных × 10 гласных на одном листе')}
${link(`${SLOGI_BASE}kartochki-3-4-bukvy/`, 'Карточки слов из 3-4 букв', '16 карточек для вырезания')}
${link(`${SLOGI_BASE}kartochki-2-sloga/`, 'Карточки слов из 2 слогов', 'АР-БУЗ, РЫ-БА, ЛУ-НА')}
${link(`${SLOGI_BASE}kartochki-3-sloga/`, 'Карточки слов из 3 слогов', 'МА-ШИ-НА, КО-РО-ВА')}
${link('/pechat/propisi-po-imeni/', 'Пропись с именем ребёнка', 'лист с буквами своего имени')}
${link('/pechat/novogodnie/', 'Новогодние листы', 'прописи, лабиринт и адвент')}
${link('/pechat/trafarety/', 'Трафареты', 'фигуры для вырезания')}
${link('/pechat/cifry/', 'Цифры и счёт', 'прописи цифр, примеры, домики')}
${link('/pechat/teksty/', 'Тексты по слогам', 'первые тексты для самостоятельного чтения')}
${link('/pechat/golovolomki/', 'Головоломки', 'ребусы, кроссворды, судоку')}
${link('/pechat/parol-iz-slogov/', 'Секретный пароль из слогов', 'последние слоги: Лиса + Халат = САЛАТ')}
${link('/pechat/volshebnaya-bukva/', 'Волшебная буква', 'добавь букву в начале: рот → крот')}
${link('/pechat/volshebnaya-mozaika/', 'Волшебная мозаика', 'раскрась буквы — увидишь картинку: ёлка, домик, грибок, ракета')}
${link('/pechat/parol-iz-pervyh-bukv/', 'Секретный пароль из первых букв', 'первые буквы картинок: санки, нос, ель, гриб → СНЕГ')}
${link('/pechat/diktanty/', 'Графические диктанты', 'ёлочка, домик, ракета и генератор')}
${link('/pechat/logopediya/', 'Логопедия', 'гимнастика и звук Р')}
${link('/pechat/logopediya/bukvy/', 'Рабочие листы по буквам', '31 буква: онлайн-задания и 4 листа А4 на каждую букву')}
${link('/pechat/kruzhochki/', 'Логопедические кружочки', 'слоги и картинки на звуки Р, Л, С, Ш')}
${link('/pechat/glasnye-i-soglasnye/', 'Гласные и согласные', 'распредели буквы по двум домикам')}
${link('/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву')}
${link('/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные звуки в словах и слогах')}
${link('/pechat/avtomatizatsiya-zvukov/', 'Автоматизация звуков', '9 звуков — Ф, К, В, З, Т, Л, Ш, Р, С: игры и листы А4')}
${link('/pechat/poetapno/', 'Рисуем поэтапно', '13 рисунков из пяти шагов')}
${link('/pechat/mir/', 'Мир вокруг', 'дни недели, часы, животные')}
${link('/pechat/english/', 'Английский для печати', 'алфавит, карточки слов, цвета и числа')}
${link('/pechat/vnimanie/', 'Игры на внимание', 'таблицы Шульте, тени, мемори')}
${link('/pechat/hodilki/', 'Настольные ходилки', 'дорожка + кубик и фишки')}
${link('/pechat/pazly-slova/', 'Пазлы «Картинка + слово»', 'соберите картинку и прочитайте слово')}
${link('/pechat/knizhki/', 'Книжки-малышки', 'мини-книжка из одного листа')}
        </ul>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="katalog-how">
        <h2 id="katalog-how">Как пользоваться каталогом</h2>
        <p>Выберите букву, которую проходите сейчас, - каталог покажет все листы с ней: пропись, раскраску, лабиринт и слоговую таблицу. Одной буквы хватает на неделю коротких занятий.</p>
        <p>Не уверены в уровне? Ответьте на три вопроса в <a href="/podbor/">подборке занятий</a> - она предложит готовый набор.</p>
      </section>`;
  return {
    url: KATALOG_BASE,
    dist: 'pechat/katalog/index.html',
    html: head({
      site, url: KATALOG_BASE, title, description,
      keywords: 'листы для печати каталог, задания для детей по буквам, прописи раскраски лабиринты, печатные материалы для дошкольников',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + KATALOG_BASE, inLanguage: 'ru', audience: audienceLd },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/katalog.js" defer></script>\n  <script src="/js/mascots.js" defer></script>\n'),
  };
};

export function pechatPages(site) {
  const poems = readPoems();
  return [
    hubPage(site),
    katalogPage(site),
    propisiCatalog(site),
    ...WINTER.map((w,i) => winterPage(site,w,i)),
    ...PROPISI.map((p, idx) => propisiLetterPage(site, p, idx, poems.get(p.letter))),
    slogiCatalog(site),
    ...SYL_TABLES.map((t, idx) => sylTablePage(site, t, idx)),
    zaycevPage(site),
    cardsShortPage(site),
    sylCardsPage(site, 2),
    sylCardsPage(site, 3),
    labCatalog(site),
    ...LABIRINTY.map((l, idx) => labLetterPage(site, l, idx, poems.get(l.letter))),
    imyaPage(site),
  ];
}
