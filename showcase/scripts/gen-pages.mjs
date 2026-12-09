/* Генераторы «своих слов» (2026-12-09, волна генераторов): 2 страницы
   под запросы «лабиринт со своим словом распечатать» и «кроссворд из
   своих слов для детей»:
     - /pechat/labirint-svoe-slovo/  - клиент: scripts/maze-word.js
       (порт mazeSvg из pechat-pages.mjs, случайный сид на каждое нажатие);
     - /pechat/krossvord-svoi-slova/ - клиент: scripts/kross-svoi.js
       (схема лесенки кроссвордов golovolomki-pages.mjs).
   На сборке в data-*-body вшит готовый вариант (без JS лист остаётся).
   Печать - общий pechat.js (data-print), QR и CTA - как у всех листов. */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, mazeSvg,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const PECHAT_HUB = { name: 'Распечатай и играй', url: '/pechat/' };

/* ── 1. Лабиринт из своего слова ─────────────────────────── */

const MAZE_SLUG = 'labirint-svoe-slovo';

/* Вшитый вариант (без JS): слово КОТ, тот же алгоритм, что у клиента. */
const mazeDemoBody = (word) => `      <p class="sheet__title">Лабиринт: собери слово ${esc(word)}</p>
      <p class="sheet__sub">Котёнок идёт от старта к звёздочке и собирает буквы по порядку</p>
      <div class="lab__wrap">
        ${mazeSvg(word, word)}
      </div>
      <p class="lab__note">Впишите своё слово на форме выше - и нажмите «Собрать лабиринт»</p>`;

const mazeWordPage = (site) => {
  const url = `/pechat/${MAZE_SLUG}/`;
  const items = [HOME, PECHAT_HUB, { name: 'Лабиринт из своего слова', url }];
  const title = 'Лабиринт из своего слова — распечатать | Буквоша';
  const description = 'Введите любое слово - и получите лабиринт А4: котёнок собирает буквы слова по порядку. Новый лабиринт на каждое нажатие. Бесплатно, без регистрации.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Лабиринт из своего слова</h1>
        <p class="lead">Впишите слово - имя ребёнка, МАМА или слово из книжки - и соберите лабиринт: буквы слова спрятались по верному пути от котёнка к звёздочке.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Своё слово</h2>
        <form class="sheet-form" data-maze-word-form novalidate>
          <label for="maze-word-input">Слово (2-9 русских букв)</label>
          <input id="maze-word-input" name="word" data-maze-word-input value="КОТ" maxlength="9" autocomplete="off" spellcheck="false">
          <p class="subscribe__note subscribe__note--error" data-maze-word-error hidden></p>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать лабиринт</button>
            <button class="btn btn--outline js-only" type="button" data-maze-word-again hidden>Другой вариант</button>
          </div>
        </form>
        <p class="subscribe__note">Каждое нажатие - новый лабиринт: слова не «выучить наизусть». Без JS на странице остаётся готовый лист «КОТ».</p>
      </section>

      <section class="section-card" data-sheet-holder data-maze-word aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Лабиринт · своё слово</span>
            </div>
            <div class="sheet__body" data-maze-word-body>
${mazeDemoBody('КОТ')}
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="why">
        <h2 id="why">Как заниматься</h2>
        <p>Начните со слов из 3-4 букв (КОТ, МЯЧ, ЛУНА): ребёнок ведёт пальчиком от котёнка, находит буквы по порядку и называет их вслух. Получилось - соберите слово из имени ребёнка: своя буква на своём листе запоминается лучше всех.</p>
        <p>Бумажный лабиринт продолжается в игре: <a href="/pechat/labirinty/">30 лабиринтов по буквам</a> имеют QR-код - наведите камеру, и «Буквоша» откроется с той же буквой. Как собирать словами - в статье <a href="/poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/">«Ребёнок знает буквы, но не читает»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/${MAZE_SLUG}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'лабиринт со своим словом распечатать, лабиринт с именем ребенка, лабиринт для детей а4, лабиринт собери слово, генератор лабиринтов для детей',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Лабиринт из своего слова: генератор', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/maze-word.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── 2. Кроссворд из своих слов ──────────────────────────── */

const KROSS_SLUG = 'krossvord-svoi-slova';
const AXIS_X = 0; /* ось у левого края поля (как в scripts/kross-svoi.js) */
const MAX_WORD = 6;
const SHEET_MM = 150;

/* Та же схема, что у клиента (scripts/kross-svoi.js) - для вшитого примера. */
const buildCross = (words) => {
  const clean = [];
  const seen = {};
  for (const raw of words) {
    const w = (raw || '').toUpperCase().replace(/[^А-ЯЁ]/g, '');
    if (w.length < 2 || w.length > MAX_WORD || seen[w]) continue;
    seen[w] = true;
    clean.push(w);
  }
  const axis = clean[0];
  let pool = clean.slice(1);
  let maxLen = 3;
  for (const w of pool) maxLen = Math.max(maxLen, w.length);
  const width = AXIS_X + maxLen;
  const rows = [];
  for (const ch of axis) {
    const i = pool.findIndex((w) => w[0] === ch);
    rows.push(i === -1 ? null : { letter: ch, word: pool[i] });
    if (i !== -1) pool = pool.filter((_, j) => j !== i);
  }
  if (rows.filter(Boolean).length < 2) return null;
  return { width, height: axis.length, axis, rows };
};

const crossGrid = (k) => {
  const grid = {};
  for (let r = 0; r < k.height; r++) grid[`${r}:${AXIS_X}`] = k.axis[r];
  k.rows.forEach((row, r) => {
    if (!row) return;
    for (let c = 0; c < row.word.length; c++) grid[`${r}:${AXIS_X + c}`] = row.word[c];
  });
  return grid;
};

const crossNumbers = (k) => {
  let n = 0;
  return k.rows.map((row) => (row ? ++n : null));
};

const crossSvg = (k) => {
  const grid = crossGrid(k);
  const num = crossNumbers(k);
  const cell = 10;
  const cellMm = Math.min(13, Math.floor(SHEET_MM / Math.max(k.width, k.height)));
  const w = k.width * cell;
  const h = k.height * cell;
  const parts = [];
  for (let r = 0; r < k.height; r++) {
    for (let c = 0; c < k.width; c++) {
      if (grid[`${r}:${c}`]) {
        const cls = c === AXIS_X ? ' class="kross__axis"' : '';
        parts.push(`<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#fff" stroke="#2b2b2b" stroke-width="0.4"${cls}/>`);
      }
    }
  }
  k.rows.forEach((row, i) => {
    if (!row) return;
    parts.push(`<text x="${AXIS_X * cell + 1.2}" y="${i * cell + 3.4}" class="kross__num" font-size="3.2">${num[i]}</text>`);
  });
  return `<svg class="kross" viewBox="0 0 ${w} ${h}" style="height:${k.height * cellMm}mm;width:${k.width * cellMm}mm" role="img" aria-label="Кроссворд из своих слов">
${parts.join('\n')}
</svg>`;
};

/* Вшитый пример: КОТ (ось) + КОМА, ОСЫ, ТОРТ. */
const krossDemo = buildCross(['КОТ', 'КОМА', 'ОСЫ', 'ТОРТ']);
const krossDemoBody = (k) => {
  const clues = [];
  const num = crossNumbers(k);
  k.rows.forEach((row, i) => {
    if (!row) return;
    clues.push(`<p class="kross__clue"><b>${num[i]}.</b> Слово из ${row.word.length} букв - начинается с буквы <b>${esc(row.word[0])}</b></p>`);
  });
  const answers = [];
  k.rows.forEach((row, i) => {
    if (!row) return;
    answers.push(`${num[i]} ${row.word}`);
  });
  return `      <p class="sheet__title">Кроссворд: впиши слова - соберётся «${esc(k.axis)}»</p>
      <p class="sheet__sub">Слова-строки вписывают горизонтально, слово ${esc(k.axis)} читается по вертикали</p>
      <div class="kross__wrap">
        ${crossSvg(k)}
      </div>
      <div class="kross__clues">
        ${clues.join('\n        ')}
      </div>
      <p class="kross__key">Ответы: ${esc(answers.join(', '))}</p>`;
};

const krossSvoiPage = (site) => {
  const url = `/pechat/${KROSS_SLUG}/`;
  const items = [HOME, PECHAT_HUB, { name: 'Кроссворд из своих слов', url }];
  const title = 'Кроссворд из своих слов — для детей распечатать | Буквоша';
  const description = 'Введите свои слова - и получите кроссворд-лесенку А4: слова-строки складывают главное слово по вертикали. Свои слова запоминаются лучше готовых. Бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Кроссворд из своих слов</h1>
        <p class="lead">Свои слова запоминаются лучше готовых: впишите слово по вертикали и слова-строки - сайт соберёт кроссворд-лесенку и подскажет, какие слова начинаются с букв главного.</p>
      </div>

      <section class="section-card" aria-labelledby="form">
        <h2 id="form">Свои слова</h2>
        <form class="sheet-form" data-kross-svoi-form novalidate>
          <label for="kross-svoi-input">Слова - по одному в строке (2-6 букв, до 8 слов). Первое слово - вертикальная ось.</label>
          <textarea id="kross-svoi-input" name="words" data-kross-svoi-input rows="4" spellcheck="false">КОТ
КОМА
ОСЫ
ТОРТ</textarea>
          <p class="subscribe__note subscribe__note--error" data-kross-svoi-error hidden></p>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать кроссворд</button>
          </div>
        </form>
        <p class="subscribe__note">Горизонтальные слова должны начинаться с букв оси - подсказка покажет, каких не хватает. Без JS на странице остаётся готовый лист «КОТ».</p>
      </section>

      <section class="section-card" data-sheet-holder data-kross-svoi aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Кроссворд · свои слова</span>
            </div>
            <div class="sheet__body" data-kross-svoi-body>
${krossDemoBody(krossDemo)}
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="why">
        <h2 id="why">Как заниматься</h2>
        <p>Возьмите слово-ось из 3 букв (КОТ, ДОМ, СЫР) и подберите к каждой букве слово-строку - подсказка на листе поможет взрослому. Ребёнок вписывает слова по буквам и читает главное слово сверху вниз.</p>
        <p>Готовые кроссворды-лесенки - в разделе <a href="/pechat/golovolomki/">«Головоломки»</a>: еда, животные, дом и сад. Ребусы и судоку - там же.</p>
      </section>`;
  return {
    url,
    dist: `pechat/${KROSS_SLUG}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'кроссворд из своих слов для детей, кроссворд лесенка распечатать, кроссворд своими словами, кроссворд для дошкольников а4',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Кроссворд из своих слов: генератор', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/kross-svoi.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

export const genPages = (site) => [mazeWordPage(site), krossSvoiPage(site)];
