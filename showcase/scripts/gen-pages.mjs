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
        <p>Бумажный лабиринт продолжается в игре: <a href="/pechat/labirinty/">120 лабиринтов по буквам</a> имеют QR-код - наведите камеру, и «Буквоша» откроется с той же буквой. Как собирать словами - в статье <a href="/poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/">«Ребёнок знает буквы, но не читает»</a>.</p>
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

/* ── 3. Карточки для чтения из своих слов ────────────────── */

const KARTOCHKI_SLUG = 'kartochki-svoi-slova';

/* Склады по Зайцеву для вшитого примера - тот же алгоритм, что у клиента
   (kartochki-svoi.js): склад = согласные + гласная, Ь/Ъ/Й прилипают. */
const VOWELS_RU = 'АОУЫЭЯЁЮИЕ';
const demoSplit = (word) => {
  const chars = [...word];
  const vowels = chars.filter((c) => VOWELS_RU.includes(c)).length;
  if (vowels <= 1) return [word];
  const parts = [];
  let cur = '';
  let closed = false;
  for (let i = 0; i < chars.length; i++) {
    cur += chars[i];
    if (VOWELS_RU.includes(chars[i])) closed = true;
    const next = chars[i + 1];
    if (!next) break;
    if (closed && (next === 'Ь' || next === 'Ъ' || next === 'Й')) {
      cur += next; i += 1; parts.push(cur); cur = ''; closed = false; continue;
    }
    if (closed && !VOWELS_RU.includes(next)) {
      if (chars[i + 2] === 'Ь') continue; /* ПАЛЬ-ТО: согласная + Ь вместе */
      parts.push(cur); cur = ''; closed = false;
    }
  }
  if (cur) {
    const last = parts.length - 1;
    if (last >= 0 && !VOWELS_RU.includes(cur[0]) && !/[АОУЫЭЯЁЮИЕ]/.test(cur)) parts[last] += cur;
    else parts.push(cur);
  }
  return parts;
};
/* Слова вшитого примера и их эмодзи (совпадают со словарём клиента). */
const KARTOCHKI_DEMO = [
  { word: 'МАМА', emoji: '👩' },
  { word: 'ПАПА', emoji: '👨' },
  { word: 'КОТ', emoji: '🐱' },
  { word: 'МЯЧ', emoji: '🏀' },
  { word: 'СОБАКА', emoji: '🐶' },
  { word: 'КУКЛА', emoji: '🪆' },
];

const kartochkiDemoBody = () => {
  const cards = KARTOCHKI_DEMO.map(({ word, emoji }) => {
    const parts = demoSplit(word);
    const html = parts.length === 1
      ? esc(word)
      : parts.map((p, i) => `<span class="kart__syl${i % 2 ? ' kart__syl--alt' : ''}">${esc(p)}</span>`).join('');
    return '        <div class="kart">' +
      `<span class="kart__emoji" aria-hidden="true">${emoji}</span>` +
      `<span class="kart__word">${html}</span>` +
    '</div>';
  }).join('\n');
  return `      <p class="sheet__title">Карточки для чтения</p>
      <p class="sheet__sub">Вырежьте по пунктирным линиям - и читайте слово целиком</p>
      <div class="kart__grid">
${cards}
      </div>`;
};

const kartochkiSvoiPage = (site) => {
  const url = `/pechat/${KARTOCHKI_SLUG}/`;
  const items = [HOME, PECHAT_HUB, { name: 'Карточки со своими словами', url }];
  const title = 'Карточки для чтения со своими словами — распечатать А4 | Буквоша';
  const description = 'Генератор карточек Домана: впишите 6-10 своих слов - имена, клички, игрушки - и распечатайте лист А4 с крупными карточками. Склады по Зайцеву. Бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Карточки для чтения со своими словами</h1>
        <p class="lead">Имена близких, кличка собаки, любимые игрушки - ребёнок читает свои слова охотнее любых карточек из магазина. Впишите 6-10 слов - сайт соберёт лист А4 с крупными карточками.</p>
      </div>

      <section class="section-card" aria-labelledby="kform">
        <h2 id="kform">Свои слова</h2>
        <form class="sheet-form" data-kartochki-form novalidate>
          <label for="kartochki-input">Слова - по одному в строке (2-12 русских букв, до 12 слов)</label>
          <textarea id="kartochki-input" name="words" data-kartochki-input rows="6" spellcheck="false" autocomplete="off">МАМА
ПАПА
КОТ
МЯЧ
СОБАКА
КУКЛА</textarea>
          <p class="subscribe__note subscribe__note--error" data-kartochki-error hidden></p>
          <div class="sheet-form__row sheet-form__row--wrap">
            <button class="btn btn--outline js-only" type="submit">Собрать карточки</button>
            <button class="btn btn--outline js-only" type="button" data-kartochki-example="МАМА
ПАПА
БАБУШКА
ДЕДУШКА
КОТ
ПЁС">Пример: семья</button>
            <button class="btn btn--outline js-only" type="button" data-kartochki-example="МЯЧ
КУКЛА
РОБОТ
КУБИКИ
КНИГА
КРАСКИ">Пример: игрушки</button>
          </div>
          <label class="sheet-form__check"><input type="checkbox" data-kartochki-split checked> Делить слова на склады по Зайцеву</label>
          <label class="sheet-form__check"><input type="checkbox" data-kartochki-emoji checked> Картинки у знакомых слов</label>
        </form>
        <p class="subscribe__note">Склады чередуют два цвета - дефисы не нужны. Картинки подставляются у слов из нашего словаря (ДОМ, СОБАКА, МАМА…); своё слово вроде клички выйдет без картинки - карточка всё равно рабочая. Список запоминается: вернётесь и напечатаете ещё раз. Без JS на странице остаётся готовый лист-пример.</p>
      </section>

      <section class="section-card" data-sheet-holder data-kartochki aria-labelledby="ksheet">
        <h2 id="ksheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Карточки · свои слова</span>
            </div>
            <div class="sheet__body" data-kartochki-body>
${kartochkiDemoBody()}
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="kwhy">
        <h2 id="kwhy">Как заниматься с карточками</h2>
        <p>Начните со «семьи»: МАМА и ПАПА - часто первые прочитанные слова, ребёнок узнаёт их целиком, как картинку. Покажите карточку и назовите слово, потом пусть ребёнок - через минуту. Карточки Домана - это узнавание целого слова, а не разбор по буквам.</p>
        <p>Когда слова читаются целиком, включите склады: половинки слова окрашиваются по очереди - «МА» тёмная, «МА» синяя. Так карточки подведут ребёнка к чтению по складам - как в <a href="/pechat/slogi/sklady-zayceva/">таблице Зайцева</a> и в игре «<a href="/uchimsya-chitat-po-slogam/">Слоги</a>».</p>
        <p class="subscribe__note">Дальше: <a href="/pechat/krossvord-svoi-slova/">кроссворд из своих слов</a>, <a href="/pechat/labirint-svoe-slovo/">лабиринт из своего слова</a> и карточки слов из 3-4 букв - <a href="/pechat/slogi/kartochki-3-4-bukvy/">готовый лист</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/${KARTOCHKI_SLUG}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'карточки для чтения своими словами, карточки домана распечатать, сделать карточки слов онлайн для детей, карточки для чтения а4 бесплатно, карточки со словами ребенка распечатать',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Карточки для чтения со своими словами: генератор', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/kartochki-emoji.js" defer></script>\n  <script src="/js/kartochki-svoi.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── 4. Слоговые пирамидки (2026-12-16) ──────────────────── */

const PIR_SLUG = 'piramidki-slov';
const PIR_MAX = 6;
const PIR_MIN = 3;
const PIR_MAXLEN = 8;
const VOWELS_RU_PIR = 'АОУЫЭЯЁЮИЕ';

/* Слоги (упрощённый склад) - та же схема, что у клиента piramidki-slov.js
   и у карточек своих слов: согласные + гласная, Ь/Ъ/Й прилипают. */
const pirSplit = (word) => {
  const chars = [...word];
  const vowels = chars.filter((c) => VOWELS_RU_PIR.includes(c)).length;
  if (vowels <= 1) return [word];
  const parts = [];
  let cur = '';
  let closed = false;
  for (let i = 0; i < chars.length; i++) {
    cur += chars[i];
    if (VOWELS_RU_PIR.includes(chars[i])) closed = true;
    const next = chars[i + 1];
    if (!next) break;
    if (closed && (next === 'Ь' || next === 'Ъ' || next === 'Й')) {
      cur += next; i += 1; parts.push(cur); cur = ''; closed = false; continue;
    }
    if (closed && !VOWELS_RU_PIR.includes(next)) {
      if (chars[i + 2] === 'Ь') continue;
      parts.push(cur); cur = ''; closed = false;
    }
  }
  if (cur) {
    const last = parts.length - 1;
    if (last >= 0 && !VOWELS_RU_PIR.includes(cur[0]) && !/[АОУЫЭЯЁЮИЕ]/.test(cur)) parts[last] += cur;
    else parts.push(cur);
  }
  return parts;
};

const pirSylHtml = (parts) => parts
  .map((p, i) => `<span class="pir__syl${i % 2 ? ' pir__syl--alt' : ''}">${esc(p)}</span>`)
  .join('');

const pirPyramidHtml = (word) => {
  const rows = Array.from({ length: word.length }, (_, i) => word.slice(0, i + 1));
  const rowsHtml = rows.map((row, i) => {
    const content = i === rows.length - 1 ? pirSylHtml(pirSplit(word)) : esc(row);
    const cls = i === rows.length - 1 ? ' pir__row--full' : '';
    return `<div class="pir__row${cls}">${content}</div>`;
  }).join('\n');
  return `<div class="pir">
          <p class="pir__word">${esc(word)}</p>
          <div class="pir__rows">
${rowsHtml}
          </div>
        </div>`;
};

/* Вшитый пример (без JS): КОТИК, РЫБА, ЛИСА, СЛОН. */
const PIR_DEMO = ['КОТИК', 'РЫБА', 'ЛИСА', 'СЛОН'];
const pirDemoBody = () => `      <p class="sheet__title">Слоговые пирамидки</p>
      <p class="sheet__sub">Читай рядки сверху вниз: слово растёт по одной букве</p>
      <div class="pir__grid">
${PIR_DEMO.map(pirPyramidHtml).join('\n')}
      </div>`;

const piramidkiSlovPage = (site) => {
  const url = `/pechat/${PIR_SLUG}/`;
  const items = [HOME, PECHAT_HUB, { name: 'Слоговые пирамидки', url }];
  const title = 'Слоговые пирамидки — распечатать лист А4 | Буквоша';
  const description = 'Генератор слоговых пирамидок: выберите слова или впишите свои - и получите лист А4. Слово растёт по одной букве: К, КО, КОТ, КОТИК. Для плавного чтения. Бесплатно.';
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Слоговые пирамидки для печати на А4</h1>
        <p class="lead">Пирамидка - слово, которое растёт по одной букве: К, КО, КОТ, КОТИК. Ребёнок читает рядки сверху вниз, и слово как бы само складывается. Впишите свои слова - и получите лист А4 для занятия без экрана.</p>
      </div>

      <section class="section-card" aria-labelledby="pirform">
        <h2 id="pirform">Слова для пирамидок</h2>
        <form class="sheet-form" data-pir-form novalidate>
          <label for="pir-input">Слова - по одному в строке (3-8 букв, до 6 слов). Подойдёт слово из книжки или имя питомца.</label>
          <textarea id="pir-input" name="words" data-pir-input rows="5" spellcheck="false">КОТИК
РЫБА
ЛИСА
СЛОН</textarea>
          <p class="subscribe__note subscribe__note--error" data-pir-error hidden></p>
          <div class="sheet-form__row">
            <button class="btn btn--outline js-only" type="submit">Собрать пирамидки</button>
          </div>
        </form>
        <p class="subscribe__note">Последний рядок пирамидки показан по слогам - КО-ТИК. Без JS на странице остаётся готовый лист с четырьмя пирамидками.</p>
      </section>

      <section class="section-card" data-sheet-holder data-pir-list aria-labelledby="pirsheet">
        <h2 id="pirsheet" class="visually-hidden">Лист для печати</h2>
        <div class="sheet-wrap">
          <div class="sheet" data-sheet>
            <div class="sheet__head">
              <img src="/img/logo-360.webp" width="52" height="52" alt="">
              <span class="sheet__brand">Буквоша</span>
              <span class="sheet__tag">Пирамидки · чтение</span>
            </div>
            <div class="sheet__body" data-pir-body>
${pirDemoBody()}
            </div>
          </div>
        </div>
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

      <section class="section-card" aria-labelledby="pirwhy">
        <h2 id="pirwhy">Как заниматься</h2>
        <p>Возьмите две-три пирамидки за раз. Ребёнок читает рядки вслух сверху вниз: каждый следующий на одну букву длиннее, поэтому страх «большого слова» не успевает включиться. Дочитал - назови слово целиком из головы.</p>
        <p>Онлайн-версия с озвучкой рядков - на странице <a href="/slogovye-piramidki/">«Слоговые пирамидки»</a>: нажми на рядок и услышишь его. Про слияние слогов подробнее - в статье <a href="/poleznoe/zvuki-ili-nazvaniya-bukv/">«Звуки или названия букв»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/${PIR_SLUG}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'слоговые пирамидки распечатать, пирамидки слов а4, тренажер плавного чтения распечатать, лесенки слов для чтения, пирамидки чтения для детей',
      ogType: 'website',
      jsonld: [
        creativeLd(site, url, 'Слоговые пирамидки: генератор', description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/piramidki-slov.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

export const genPages = (site) => [mazeWordPage(site), krossSvoiPage(site), kartochkiSvoiPage(site), piramidkiSlovPage(site)];
