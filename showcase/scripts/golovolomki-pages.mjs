/* Головоломки для распечатки (2026-12-08): /pechat/golovolomki/ - хаб + 9 листов
   (ребусы-числитеры 2, «переставь слоги» 1, кроссворды-лесенки 3, судоку 3)
   и статья /poleznoe/rebusy-dlya-detey/ с 20 ребусами. Судоку генерируются
   детерминированно (mulberry32) с проверкой единственности решения.
   Кроссворды-лесенки заданы руками и валидируются при сборке (пересечения букв). */
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, relatedList,
} from './pechat-pages.mjs';
import { GAME_URL } from '../src/config.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/golovolomki/';
const HUB_CRUMB = { name: 'Головоломки', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ARTICLE_DATE = '2026-12-08';

/* mulberry32 - тот же сид-генератор, что в cifry.mjs и лабиринтах */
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

/* ── Судоку ────────────────────────────────────────────────────────
 * size: 4 или 6. Блоки: 4×4 - 2×2; 6×6 - 2 ряда × 3 колонки.
 * Генерация: бэктрекинг со случайным порядком цифр. Затем клетки убираются
 * по одной; удаление принимается, только если решение остаётся единственным
 * (счётчик решений, cap 2). */
const buildSolved = (size, rnd) => {
  const boxR = size === 4 ? 2 : 2;
  const boxC = size === 4 ? 2 : 3;
  const grid = Array.from({ length: size }, () => Array(size).fill(0));
  const ok = (r, c, v) => {
    for (let i = 0; i < size; i++) {
      if (grid[r][i] === v || grid[i][c] === v) return false;
    }
    const r0 = Math.floor(r / boxR) * boxR;
    const c0 = Math.floor(c / boxC) * boxC;
    for (let i = r0; i < r0 + boxR; i++) {
      for (let j = c0; j < c0 + boxC; j++) if (grid[i][j] === v) return false;
    }
    return true;
  };
  const fill = (pos) => {
    if (pos === size * size) return true;
    const r = Math.floor(pos / size);
    const c = pos % size;
    for (const v of shuffle(rnd, Array.from({ length: size }, (_, i) => i + 1))) {
      if (ok(r, c, v)) {
        grid[r][c] = v;
        if (fill(pos + 1)) return true;
        grid[r][c] = 0;
      }
    }
    return false;
  };
  fill(0);
  return { grid, boxR, boxC };
};

const countSolutions = (size, boxR, boxC, cells, cap) => {
  const grid = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => cells[r * size + c]));
  const firstEmpty = () => {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) return [r, c];
    return null;
  };
  const ok = (r, c, v) => {
    for (let i = 0; i < size; i++) {
      if (grid[r][i] === v || grid[i][c] === v) return false;
    }
    const r0 = Math.floor(r / boxR) * boxR;
    const c0 = Math.floor(c / boxC) * boxC;
    for (let i = r0; i < r0 + boxR; i++) {
      for (let j = c0; j < c0 + boxC; j++) if (grid[i][j] === v) return false;
    }
    return true;
  };
  let count = 0;
  const walk = () => {
    if (count >= cap) return;
    const spot = firstEmpty();
    if (!spot) { count++; return; }
    const [r, c] = spot;
    for (let v = 1; v <= size; v++) {
      if (ok(r, c, v)) {
        grid[r][c] = v;
        walk();
        grid[r][c] = 0;
        if (count >= cap) return;
      }
    }
  };
  walk();
  return count;
};

const makeSudoku = (size, holes, seed) => {
  const rnd = mulberry32(hashCode(`sudoku-${size}-${holes}-${seed}`));
  const { grid, boxR, boxC } = buildSolved(size, rnd);
  const solution = grid.flat();
  const cells = [...solution];
  const order = shuffle(rnd, Array.from({ length: size * size }, (_, i) => i));
  let removed = 0;
  for (const idx of order) {
    if (removed >= holes) break;
    const keep = cells[idx];
    cells[idx] = 0;
    if (countSolutions(size, boxR, boxC, cells, 2) === 1) removed++;
    else cells[idx] = keep;
  }
  return { size, boxR, boxC, cells, solution, givens: cells.filter(Boolean).length };
};

/* SVG-сетка судоку (размеры в mm - так же, как у книжек-малышек: мм-размеры
   одинаковы на экране и в печати А4). thick - линии блоков, thin - обычные. */
const sudokuSvg = (s, { cell = 10, startX = 0, startY = 0 } = {}) => {
  const { size, boxR, boxC, cells } = s;
  const thick = cell * 0.075;
  const thin = Math.max(1, cell * 0.02);
  const fontPx = cell * 0.55;
  const lines = [];
  for (let i = 0; i <= size; i++) {
    const w = i % boxR === 0 || i === size ? thick : thin;
    if (w) lines.push(`<line x1="${startX}" y1="${startY + i * cell}" x2="${startX + size * cell}" y2="${startY + i * cell}" stroke="#2b2b2b" stroke-width="${w}"/>`);
  }
  for (let j = 0; j <= size; j++) {
    const w = j % boxC === 0 || j === size ? thick : thin;
    if (w) lines.push(`<line x1="${startX + j * cell}" y1="${startY}" x2="${startX + j * cell}" y2="${startY + size * cell}" stroke="#2b2b2b" stroke-width="${w}"/>`);
  }
  /* белая подложка под сетку */
  const bg = `<rect x="${startX}" y="${startY}" width="${size * cell}" height="${size * cell}" fill="#fff"/>`;
  const nums = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = cells[r * size + c];
      if (v) {
        const x = startX + c * cell + cell / 2;
        const y = startY + r * cell + cell * 0.72;
        nums.push(`<text x="${x}" y="${y}" class="sud__num" font-size="${fontPx}">${v}</text>`);
      }
    }
  }
  return `${bg}${lines.join('')}${nums.join('')}`;
};

const sudokuSvgWrap = (s, opts) => `<svg class="sud" viewBox="${opts.startX} ${opts.startY} ${s.size * opts.cell} ${s.size * opts.cell}" style="height:${s.size * opts.cell}mm;width:${s.size * opts.cell}mm" role="img" aria-label="Судоку">${sudokuSvg(s, opts)}</svg>`;

/* Мини-решение: цифры 4×4/6×6 текстом в одну строку-сетки */
const solutionKey = (s) => {
  const rows = [];
  for (let r = 0; r < s.size; r++) {
    rows.push(s.solution.slice(r * s.size, (r + 1) * s.size).join(' '));
  }
  return rows.join(' / ');
};

const SUDOKU_SETS = [
  { slug: 'sudoku-4-lyogkie', title: 'Судоку 4×4: лёгкие', size: 4, holes: 5, count: 4, tag: 'Судоку · 4×4' },
  { slug: 'sudoku-4-slozhnee', title: 'Судоку 4×4: посложнее', size: 4, holes: 8, count: 4, tag: 'Судоку · 4×4' },
  { slug: 'sudoku-6', title: 'Судоку 6×6: для чемпионов', size: 6, holes: 12, count: 3, tag: 'Судоку · 6×6' },
];

const sudokuSheetBody = (set) => {
  const puzzles = Array.from({ length: set.count }, (_, i) => makeSudoku(set.size, set.holes, `${set.slug}-${i}`));
  const cell = set.size === 4 ? 11 : 9;
  const items = puzzles.map((s, i) => {
    const label = `        <div class="sud__item">
        <p class="sud__label">Головоломка ${i + 1}</p>`;
    const svg = sudokuSvgWrap(s, { cell, startX: 0, startY: 0 });
    return `${label}
        ${svg}
        </div>`;
  });
  const keys = puzzles.map((s, i) => `${i + 1}: ${solutionKey(s)}`).join('   ');
  return `      <p class="sheet__title">${esc(set.title)}</p>
      <p class="sheet__sub">В каждом ряду, столбике и блоке - все цифры от 1 до ${set.size} по одному разу</p>
      <div class="sud__grid${set.size === 6 ? ' sud__grid--three' : ''}">
${items.join('\n')}
      </div>
      <p class="sud__key">Ответы: ${esc(keys)}</p>`;
};

/* ── Кроссворды-лесенки ────────────────────────────────────────────
 * Слова заданы с координатами; build проверяет пересечения и размер поля.
 * cells: { word, clue, x, y, dir: 'h' | 'v' } */
const KROSSVORDY = [
  {
    slug: 'krossvord-eda',
    title: 'Кроссворд: еда и покупки',
    theme: 'Еда',
    width: 8, height: 5,
    words: [
      { word: 'СУП', clue: 'Горячее блюдо с ложкой в руках', x: 2, y: 0, dir: 'v' },
      { word: 'СЫР', clue: 'Мышкино лакомство с дырочками', x: 2, y: 0, dir: 'h' },
      { word: 'УХА', clue: 'Рыбный суп', x: 2, y: 1, dir: 'h' },
      { word: 'ПЛОВ', clue: 'Восточное блюдо с рисом', x: 2, y: 2, dir: 'h' },
      { word: 'ХЛЕБ', clue: 'Румяный кирпичик из печи', x: 0, y: 3, dir: 'h' },
      { word: 'ИЗЮМ', clue: 'Сушёная виноградинка', x: 4, y: 4, dir: 'h' },
    ],
  },
  {
    slug: 'krossvord-zhivotnye',
    title: 'Кроссворд: животные',
    theme: 'Животные',
    width: 8, height: 6,
    words: [
      { word: 'КОШКА', clue: 'Мурлычет и ловит мышку', x: 3, y: 0, dir: 'v' },
      { word: 'ВОЛК', clue: 'Серый, зубами щёлк', x: 0, y: 0, dir: 'h' },
      { word: 'ШАКАЛ', clue: 'Степной родственник волка', x: 3, y: 2, dir: 'h' },
      { word: 'АИСТ', clue: 'Белая птица на одной ноге', x: 3, y: 4, dir: 'h' },
    ],
  },
  {
    slug: 'krossvord-dom',
    title: 'Кроссворд: дом и сад',
    theme: 'Дом и сад',
    width: 8, height: 6,
    words: [
      { word: 'ДОМ', clue: 'В нём живут окна и двери', x: 2, y: 0, dir: 'v' },
      { word: 'ДЫНЯ', clue: 'Жёлтая сладкая сестра арбуза', x: 2, y: 0, dir: 'h' },
      { word: 'ОГУРЕЦ', clue: 'Зелёный хрустящий грядочный житель', x: 2, y: 1, dir: 'h' },
      { word: 'МЯТА', clue: 'Прохладная травка в чаю', x: 2, y: 2, dir: 'h' },
      { word: 'ГРЯДКА', clue: 'Полоса земли с морковкой', x: 0, y: 4, dir: 'h' },
      { word: 'ЛЕЙКА', clue: 'Поливает грядку дождиком', x: 6, y: 0, dir: 'v' },
    ],
  },
];

/* Валидация: клетки не конфликтуют; пересечения совпадают. */
const validateCross = (k) => {
  const grid = new Map();
  for (const w of k.words) {
    const len = w.word.length;
    for (let i = 0; i < len; i++) {
      const r = w.dir === 'v' ? w.y + i : w.y;
      const c = w.dir === 'v' ? w.x : w.x + i;
      const ch = w.word[i];
      const key = `${r}:${c}`;
      if (grid.has(key) && grid.get(key) !== ch) {
        throw new Error(`Кроссворд ${k.slug}: конфликт в ${key}: ${grid.get(key)} vs ${ch}`);
      }
      grid.set(key, ch);
      if (r < 0 || c < 0 || r >= k.height || c >= k.width) {
        throw new Error(`Кроссворд ${k.slug}: ${w.word} выходит за поле (${r}:${c})`);
      }
    }
  }
  return grid;
};

/* Номера: по порядку чтения (строки сверху вниз). */
const crossNumbers = (k) => {
  const starts = k.words.map((w) => ({ y: w.y, x: w.x, i: k.words.indexOf(w) }));
  starts.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  const num = new Map();
  starts.forEach((s, i) => num.set(s.i, i + 1));
  return num;
};

const crossSvg = (k) => {
  const grid = validateCross(k);
  const num = crossNumbers(k);
  const cell = 7;
  const w = k.width * cell;
  const h = k.height * cell;
  const parts = [];
  /* фон поля */
  for (let r = 0; r < k.height; r++) {
    for (let c = 0; c < k.width; c++) {
      if (grid.has(`${r}:${c}`)) {
        parts.push(`<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#fff" stroke="#2b2b2b" stroke-width="0.35"/>`);
      }
    }
  }
  /* номера у начал слов */
  k.words.forEach((wd, i) => {
    const n = num.get(i);
    parts.push(`<text x="${wd.x * cell + 1}" y="${wd.y * cell + 2.8}" class="kross__num" font-size="2.6">${n}</text>`);
  });
  return `<svg class="kross" viewBox="0 0 ${w} ${h}" style="height:${h}mm;width:${w}mm" role="img" aria-label="Кроссворд ${esc(k.theme)}">
${parts.join('\n')}
</svg>`;
};

const crossClues = (k) => {
  const num = crossNumbers(k);
  return k.words
    .map((wd, i) => ({ n: num.get(i), clue: wd.clue, answer: wd.word, len: wd.word.length }))
    .sort((a, b) => a.n - b.n);
};

const krossSheetBody = (k) => {
  const clues = crossClues(k);
  const clueLines = clues.map((c) => `        <p class="kross__clue"><b>${c.n}.</b> ${esc(c.clue)} <span class="kross__len">(${c.len} букв)</span></p>`).join('\n');
  const key = clues.map((c) => `${c.n} ${c.answer}`).join(', ');
  return `      <p class="sheet__title">${esc(k.title)}</p>
      <p class="sheet__sub">Впишите слова - читайте подсказки вслух вместе со взрослым</p>
      <div class="kross__wrap">
        ${crossSvg(k)}
      </div>
      <div class="kross__clues">
${clueLines}
      </div>
      <p class="kross__key">Ответы: ${esc(key)}</p>`;
};

/* ── Ребусы ────────────────────────────────────────────────────────
 * Числитеры: цифра в слове читается как числительное (100 = СТО, 3 = ТРИ).
 * render: цифры - в кружках, буквы - крупно. */
const REBUS_1 = [
  { text: '100Л', answer: 'СТОЛ' },
  { text: '7Я', answer: 'СЕМЬЯ' },
  { text: '40А', answer: 'СОРОКА' },
  { text: 'О5', answer: 'ОПЯТЬ' },
  { text: 'ПО2Л', answer: 'ПОДВАЛ' },
  { text: 'ВИ3НА', answer: 'ВИТРИНА' },
  { text: 'С3Ж', answer: 'СТРИЖ' },
  { text: 'ПРО100', answer: 'ПРОСТО' },
  { text: 'МЕ100', answer: 'МЕСТО' },
  { text: 'ЛИ100К', answer: 'ЛИСТОК' },
];
const REBUS_2 = [
  { text: '5НИЦА', answer: 'ПЯТНИЦА' },
  { text: 'АК3СА', answer: 'АКТРИСА' },
  { text: 'ТЕ100', answer: 'ТЕСТО' },
  { text: 'ВО100К', answer: 'ВОСТОК' },
  { text: '100ЛИЦА', answer: 'СТОЛИЦА' },
  { text: 'И100РИЯ', answer: 'ИСТОРИЯ' },
  { text: '100Г', answer: 'СТОГ' },
  { text: 'С3ЖИ', answer: 'СТРИЖИ' },
  { text: '100ЛБ', answer: 'СТОЛБ' },
  { text: 'Р1А', answer: 'РОДИНА' },
];

const rebusHtml = (r) => `<span class="reb">${[...r.text].map((ch) => (/[0-9]/.test(ch) ? `<b class="reb__num">${ch}</b>` : ch)).join('')}</span>`;

const rebusSheetBody = (list, note) => {
  const items = list.map((r) => `        <div class="reb__row">${rebusHtml(r)}</div>`).join('\n');
  const key = list.map((r) => r.answer).join(', ');
  return `      <p class="sheet__title">Ребусы: разгадай слово</p>
      <p class="sheet__sub">${esc(note)}</p>
      <div class="reb__list">
${items}
      </div>
      <p class="reb__key">Ответы: ${esc(key)}</p>`;
};

/* «Переставь слоги»: из 4 слогов собираются два слова. */
const SYLL_PAIRS = [
  { syls: ['КА', 'БАН', 'БАН', 'КА'], a: 'КАБАН', b: 'БАНКА' },
  { syls: ['НА', 'СОС', 'СОС', 'НА'], a: 'НАСОС', b: 'СОСНА' },
  { syls: ['РА', 'НО', 'НО', 'РА'], a: 'РАНО', b: 'НОРА' },
  { syls: ['РО', 'ГА', 'ГО', 'РА'], a: 'РОГА', b: 'ГОРА' },
  { syls: ['АК', 'ТЁР', 'ТЁР', 'КА'], a: 'АКТЁР', b: 'ТЁРКА' },
];

const syllSheetBody = () => {
  const items = SYLL_PAIRS.map((p, i) => `        <div class="reb__row reb__row--syl">
          <b>${i + 1}.</b> <span class="reb__syls">${p.syls.map((s) => `<span class="reb__syl">${s}</span>`).join(' + ')}</span>
          <span class="reb__hint">два слова по ${p.a.length} букв</span>
        </div>`).join('\n');
  const key = SYLL_PAIRS.map((p) => `${p.a} и ${p.b}`).join(', ');
  return `      <p class="sheet__title">Переставь слоги: два слова</p>
      <p class="sheet__sub">В кучке перепутались слоги - соберите из них два слова</p>
      <div class="reb__list">
${items}
      </div>
      <p class="reb__key">Ответы: ${esc(key)}</p>`;
};

const SHEETS = [
  { slug: 'rebusy-1', title: 'Ребусы с числами: выпуск 1', body: () => rebusSheetBody(REBUS_1, 'Цифра прячется в слове: 100 = СТО, 7 = СЕМЬ, 40 = СОРОК') },
  { slug: 'rebusy-2', title: 'Ребусы с числами: выпуск 2', body: () => rebusSheetBody(REBUS_2, 'Продолжение: те же правила, слова посложнее') },
  { slug: 'rebusy-slogi', title: 'Переставь слоги: собери два слова', body: syllSheetBody },
  ...KROSSVORDY.map((k) => ({ slug: k.slug, title: k.title, body: () => krossSheetBody(k) })),
  ...SUDOKU_SETS.map((s) => ({ slug: s.slug, title: s.title, body: () => sudokuSheetBody(s) })),
];

/* ── Листы ── */
const sheetPage = (site, sheet) => {
  const url = `${BASE}${sheet.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.title, url }];
  const group = [SHEETS.filter((s) => s.slug.startsWith('rebusy')), KROSSVORDY, SUDOKU_SETS]
    .find((g) => g.some((s) => s.slug === sheet.slug)) || [];
  const related = [
    ...group.filter((s) => s.slug !== sheet.slug).map((s) => [`${BASE}${s.slug}/`, esc(s.title), 'лист А4 с ответами для проверки']),
    [BASE, 'Все головоломки раздела', 'ребусы, кроссворды и судоку'],
  ];
  const title = `${sheet.title} — распечатать А4 | Буквоша`;
  const description = `${sheet.title} для детей 5-8 лет: распечатайте лист А4 бесплатно. Ответы для проверки внизу листа, QR-код в игру «Буквоша».`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Головоломка на листе А4: печатайте и решайте вместе - ответы для проверки спрятаны мелким шрифтом внизу.</p>
      </div>

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Головоломки', sheet.body(), GAME_ROOT, GAME_NOTE)}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
      </section>

${relatedList(related)}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как решать</h2>
        <p>Разгадывайте в паре «ребёнок - взрослый»: взрослый читает задание вслух, ребёнок отвечает. Списывать не страшно - подглядели ответ, разобрались, почему так, и пошли дальше: так и работают головоломки.</p>
        <p class="subscribe__note">Все головоломки раздела - на хабе <a href="${BASE}">«Головоломки для распечатки»</a>. Правила ребусов и 20 головоломок прямо на странице - в статье <a href="/poleznoe/rebusy-dlya-detey/">«Ребусы для детей»</a>.</p>
      </section>`;
  return {
    url,
    dist: `pechat/golovolomki/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `${sheet.title.toLowerCase()} распечатать, головоломки для детей а4, ребусы кроссворды судоку для детей, задания для детей 5-8 лет`,
      ogType: 'article',
      jsonld: [
        creativeLd(site, url, sheet.title, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/golovolomki/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Головоломки для детей: распечатать | Буквоша';
  const description = 'Печатные головоломки для детей 5-8 лет: ребусы с числами, кроссворды-лесенки и судоку 4×4 и 6×6. Листы А4 бесплатно, ответы на листе.';
  const reb = SHEETS.filter((s) => s.slug.startsWith('rebusy'));
  const kross = KROSSVORDY.map((k) => ({ slug: k.slug, title: k.title }));
  const sud = SUDOKU_SETS.map((s) => ({ slug: s.slug, title: s.title }));
  const cardList = (label, list, edge) => `
      <section class="section-card accent-edge--${edge}" aria-labelledby="g-${edge}">
        <h2 id="g-${edge}">${label}</h2>
        <ul class="pechat-links">
${list.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>лист А4 с ответами для проверки</span></a></li>`).join('\n')}
        </ul>
      </section>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Головоломки: распечатай и реши</h1>
        <p class="lead">Девять листов для будущих первоклассников и младших школьников: ребусы, кроссворды и судоку. Занятие на 10-15 минут без экрана.</p>
      </div>

${cardList('Ребусы', reb, 'gold')}
${cardList('Кроссворды', kross, 'blue')}
${cardList('Судоку', sud, 'green')}

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Чем полезны головоломки</h2>
        <p>Ребусы учат слышать слово по частям - «100» это «сто», «7» это «семь» - и соединять части в слово. Кроссворды тренируют звуковой анализ: чтобы вписать слово, нужно вслух посчитать буквы. Судоку - про внимание и порядок: в каждом ряду и блоке все цифры разные.</p>
        <p>Правила ребусов и 20 головоломок прямо на странице - в статье <a href="/poleznoe/rebusy-dlya-detey/">«Ребусы для детей: как разгадывать»</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>
      </section>`;
  return {
    url: BASE,
    dist: 'pechat/golovolomki/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'головоломки для детей распечатать, ребусы для детей а4, кроссворды для детей 6-7 лет, судоку для детей распечатать',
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

/* ── Статья «Полезного»: /poleznoe/rebusy-dlya-detey/ ── */
const articlePage = (site) => {
  const url = '/poleznoe/rebusy-dlya-detey/';
  const items = [HOME, { name: 'Полезное', url: '/poleznoe/' }, { name: 'Ребусы для детей', url }];
  const title = 'Ребусы для детей: правила и 20 ребусов | Буквоша';
  const description = 'Как разгадывать ребусы: цифра читается словом (100 = СТО), буквы добавляются к слову. 20 ребусов с ответами на странице и листы А4 для печати.';
  const faq = [
    {
      q: 'С какого возраста можно ребусы?',
      a: 'С 5-6 лет, когда ребёнок знает числа до 100 хотя бы на слух («сто», «сорок») и читает слоги. До этого возраста ребусы решают вместе со взрослым: взрослый читает загадку вслух, ребёнок угадывает слово.',
    },
    {
      q: 'Как читать цифру в ребусе?',
      a: 'Как числительное: 100 - «сто», 3 - «три», 40 - «сорок», 7 - «семь», 5 - «пять», 2 - «два», 1 - «один». Цифра просто вставляется в слово на своём месте: 100Л - это СТО + Л, то есть СТОЛ.',
    },
    {
      q: 'Что делать, если ребёнок не угадывает?',
      a: 'Разберите первый ребус вместе и вслух проговорите ход: «С-три-Ж… СТРИЖ!» Дальше предложите лёгкие (О5, 100Л) и вернитесь к сложным. Подсмотреть ответ - нормально: главное, потом разобрать, почему так.',
    },
    {
      q: 'Чем полезны ребусы?',
      a: 'Это звуковой анализ в игровой форме: ребёнок слышит слово по частям, удерживает его в голове и собирает заново. Те же навыки нужны в чтении (слоги) и в письме (звук - буква).',
    },
  ];
  const rebusList = (list, extra = '') => `<div class="reb__list reb__list--article">
${list.map((r) => `          <div class="reb__row">${rebusHtml(r)}</div>`).join('\n')}
${extra}      </div>`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Ребусы для детей: как разгадывать</h1>
        <p><time datetime="${ARTICLE_DATE}">8 декабря 2026</time> · <a href="/poleznoe/">Все статьи раздела «Полезное»</a></p>
        <p class="lead"><strong>Коротко:</strong> ребус - это слово, спрятанное в картинках, буквах и числах. Главное правило: цифра читается как числительное. «100Л» - это СТО + Л = СТОЛ. Ниже 20 ребусов с ответами - можно разгадывать прямо со страницы. 🧩</p>
      </div>

    <!--AD_SLOT-->

      <section class="section-card accent-edge--gold" aria-labelledby="rules">
        <h2 id="rules">Три правила ребусов</h2>
        <ol>
          <li><strong>Цифры читаются словами.</strong> 100 = СТО, 3 = ТРИ, 40 = СОРОК, 7 = СЕМЬ, 5 = ПЯТЬ, 2 = ДВА, 1 = ОДИН. Цифра занимает место в слове: 7Я - это СЕМЬ + Я = СЕМЬЯ.</li>
          <li><strong>Буквы и картинки складываются подряд.</strong> Если бы ребус был из картинок, слово картинки вписывалось бы целиком, а буквы до и после добавлялись бы к нему.</li>
          <li><strong>Запятые убирают буквы.</strong> В наших ребусах запятых нет - но знайте: запятая перед картинкой убирает первую букву, после - последнюю. Это следующий уровень.</li>
        </ol>
      </section>

      <section class="section-card accent-edge--blue" aria-labelledby="easy">
        <h2 id="easy">Разминка: 10 лёгких ребусов</h2>
        <p>Начните с этих. Ответы - мелким шрифтом под списком: сначала угадайте, потом проверьте.</p>
${rebusList(REBUS_1)}
        <p class="reb__key">Ответы: ${esc(REBUS_1.map((r) => r.answer).join(', '))}</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="hard">
        <h2 id="hard">Продолжение: 10 посложнее</h2>
        <p>Здесь цифра стоит внутри слова, а не в начале - так интереснее.</p>
${rebusList(REBUS_2)}
        <p class="reb__key">Ответы: ${esc(REBUS_2.map((r) => r.answer).join(', '))}</p>
      </section>

      <section class="section-card accent-edge--green" aria-labelledby="howto">
        <h2 id="howto">Как заниматься</h2>
        <ul>
          <li>🖐 <strong>По очереди.</strong> Ребёнок загадывает ребус вам, вы - ему. Придумывание своего ребуса - задача даже посложнее отгадывания.</li>
          <li>⏱ <strong>Немного и часто.</strong> 3-4 ребуса за раз достаточно. Головоломка должна заканчиваться на «хочу ещё».</li>
          <li>🗣 <strong>Вслух.</strong> Проговаривание хода («сто-л… стол!») - это и есть тренировка звукового анализа.</li>
        </ul>
        <p>Печать: <a href="/pechat/golovolomki/rebusy-1/">лист «Ребусы: выпуск 1»</a> и <a href="/pechat/golovolomki/rebusy-2/">«выпуск 2»</a>, плюс <a href="/pechat/golovolomki/rebusy-slogi/">«Переставь слоги»</a>.</p>
      </section>

      <section class="section-card" aria-labelledby="next-level">
        <h2 id="next-level">Что после ребусов</h2>
        <p>Дальше по головоломкам: <a href="/pechat/golovolomki/">кроссворды-лесенки и судоку</a> - оба формата продолжают ту же линию: посчитать буквы, удержать правило, проверить себя. А для чтения по слогам - <a href="/skazki/po-slogam/">сказки по слогам</a>.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/pechat/golovolomki/">Все головоломки для печати</a>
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
          <li><a href="/poleznoe/teksty-dlya-chteniya-po-slogam/">Тексты для чтения по слогам: первые тексты</a></li>
          <li><a href="/poleznoe/slova-iz-3-i-4-bukv/">Слова из 3 и 4 букв для первого чтения</a></li>
          <li><a href="/poleznoe/chistogovorki-i-skorogovorki/">Чистоговорки и скороговорки на сложные звуки</a></li>
        </ul>
      </section>`;
  return {
    url,
    dist: 'poleznoe/rebusy-dlya-detey/index.html',
    html: head({
      site, url, title, description,
      keywords: 'ребусы для детей, ребусы 1 класс, ребусы с ответами, как разгадывать ребусы, ребусы распечатать',
      ogType: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: 'Ребусы для детей: правила, 20 ребусов с ответами',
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

export function golovolomkiPages(site) {
  return [hubPage(site), ...SHEETS.map((s) => sheetPage(site, s)), articlePage(site)];
}
