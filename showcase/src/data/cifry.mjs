/**
 * Данные раздела «Цифры и счёт» (/pechat/cifry/, 2026-12-08): прописи цифр,
 * примеры до 10 и 20, состав числа.
 *
 * Примеры генерируются при сборке детерминированно (mulberry32 - тот же
 * приём, что у лабиринтов): сид = имя набора, поэтому при пересборке лист
 * не меняется. Живой вариант без фиксированного набора - генератор
 * /pechat/primery/generator/ (src/scripts/primery.js, Math.random).
 */

/* ── Цифры 1-10 ───────────────────────────────────────────────────
 * word - слово прописью (для строчки листа и заголовков), label - подпись
 * к ряду эмодзи («два котёнка»), emoji - картинка-ассоциация. */
export const CIFRY = [
  { n: 1, word: 'ОДИН', label: 'одно солнце', emoji: '🌞', img: 'words/solnce' },
  { n: 2, word: 'ДВА', label: 'два котёнка', emoji: '🐱', img: 'words/kot' },
  { n: 3, word: 'ТРИ', label: 'три медведя', emoji: '🐻', img: 'words/medved' },
  { n: 4, word: 'ЧЕТЫРЕ', label: 'четыре яблока', emoji: '🍎', img: 'words/yabloko' },
  { n: 5, word: 'ПЯТЬ', label: 'пять рыбок', emoji: '🐟', img: 'words/ryba' },
  { n: 6, word: 'ШЕСТЬ', label: 'шесть цветков', emoji: '🌸', img: 'words/tsvetok' },
  { n: 7, word: 'СЕМЬ', label: 'семь цыплят', emoji: '🐥', img: 'words/tsyplenok' },
  { n: 8, word: 'ВОСЕМЬ', label: 'восемь звёзд', emoji: '⭐', img: 'words/zvezda' },
  { n: 9, word: 'ДЕВЯТЬ', label: 'девять вишен', emoji: '🍒', img: 'words/vishnya' },
  { n: 10, word: 'ДЕСЯТЬ', label: 'десять шаров', emoji: '🎈', img: 'words/shariki' },
];

/* ── Детерминированный генератор примеров ─────────────────────────
 * mulberry32: числа [0..1), сид - хэш строки (как hashCode лабиринтов). */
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
const rndInt = (rnd, min, max) => min + Math.floor(rnd() * (max - min + 1));

/**
 * Набор примеров. mode: 'add' | 'sub' | 'mix' | 'miss'.
 * count: сколько примеров; max: предел суммы/уменьшаемого.
 * Возвращает массив { a, b, op, c, missing } - missing: 0 | 'a' | 'b'
 * (для 'miss' - какой компонент закрыт окошком).
 */
export function makeExamples({ mode, max, count, seed }) {
  const rnd = mulberry32(hashCode(`${mode}-${max}-${count}-${seed ?? ''}`));
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard < count * 200) {
    guard++;
    let op = mode === 'mix' ? (out.length % 2 === 0 ? 'add' : 'sub') : mode;
    if (mode === 'miss') op = out.length % 2 === 0 ? 'add' : 'sub';
    let a, b, c;
    if (op === 'add') {
      a = rndInt(rnd, 1, max - 1);
      b = rndInt(rnd, 1, max - a);
      c = a + b;
    } else {
      a = rndInt(rnd, 2, max);
      b = rndInt(rnd, 1, a - 1);
      c = a - b;
    }
    let missing = 0;
    if (mode === 'miss') {
      const r = rnd();
      if (op === 'add') missing = r < 0.5 ? 'a' : 'b';
      else missing = r < 0.5 ? 'a' : 'b';
    }
    const key = `${op}|${a}|${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ a, b, op, c, missing });
  }
  return out;
}

/* Строка примера для листа: a + b = ▢ или ▢ + b = c. */
export const exampleHtml = (e) => {
  const box = '<span class="prim__box" aria-hidden="true"></span>';
  const num = (v) => `<span class="prim__n">${v}</span>`;
  const sign = (s) => `<span class="prim__s">${s}</span>`;
  const eq = sign('=');
  const opSign = e.op === 'add' ? '+' : '−';
  if (e.missing === 'a') return `${box}${sign(opSign)}${num(e.b)}${eq}${num(e.c)}`;
  if (e.missing === 'b') return `${num(e.a)}${sign(opSign)}${box}${eq}${num(e.c)}`;
  if (e.op === 'add') return `${num(e.a)}${sign('+')}${num(e.b)}${eq}${box}`;
  return `${num(e.a)}${sign('−')}${num(e.b)}${eq}${box}`;
};

/* Ответы строкой «для проверки» (мелко, внизу листа). */
export const examplesAnswerLine = (list) =>
  list.map((e) => e.c).join(' · ');

/* ── Состав числа: домики ─────────────────────────────────────────
 * Пары: у каждого числа n - «этажи» [1, n-1], [2, n-2] … */
export const pairsFor = (n) => {
  const rows = [];
  for (let i = 1; i < n; i++) rows.push([i, n - i]);
  return rows;
};

/* Листы «домиков»: 2-5 и 6-10 + пустой шаблон. */
export const DOMIKI_SHEETS = [
  { slug: 'domiki-2-5', title: 'Домики состава: числа 2-5', from: 2, to: 5, compact: false },
  { slug: 'domiki-6-10', title: 'Домики состава: числа 6-10', from: 6, to: 10, compact: true },
];

/* ── Наборы листов примеров ─────────────────────────────────────── */
export const PRIMERY_SETS = [
  {
    slug: 'slogaem-do-10',
    title: 'Сложение до 10',
    mode: 'add', max: 10, cols: 4, count: 40,
    task: 'Посчитай и впиши ответ в окошко',
  },
  {
    slug: 'vychitaem-do-10',
    title: 'Вычитание до 10',
    mode: 'sub', max: 10, cols: 4, count: 40,
    task: 'Посчитай, сколько осталось, и впиши ответ',
  },
  {
    slug: 'do-20',
    title: 'Сложение и вычитание до 20',
    mode: 'mix', max: 20, cols: 4, count: 32,
    task: 'Примеры до 20: реши и впиши ответ',
  },
  {
    slug: 'propuski',
    title: 'Примеры с окошками',
    mode: 'miss', max: 10, cols: 3, count: 24,
    task: 'Какое число спряталось в окошке?',
  },
];

/* Варианты генератора (клиент, primery.js) держатся в разметке страницы
   /pechat/primery/generator/ - здесь их нет, чтобы не было двух источников
   правды. */
