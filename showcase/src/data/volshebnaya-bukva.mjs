/**
 * «Волшебная буква» (/pechat/volshebnaya-bukva/): 9 листов × 4 задания.
 *
 * Задание: добавить одну букву в начале слова, чтобы получилось новое слово:
 * рот + К = крот, ель + М = мель. У некоторых слов есть другие настоящие
 * варианты (рот + Г = грот, ель + Ц = цель), поэтому в интерактиве они тоже
 * принимаются, а в печатном ключе показан основной ответ.
 *
 * Поля задания:
 *   w           — слово на карточке (основа), строчными;
 *   emoji       — эмодзи-заглушка, пока нет картинки;
 *   slug        — имя файла картинки (showcase/src/assets/volshebnaya-bukva/<slug>.webp);
 *   add         — основная добавляемая буква (заглавная);
 *   answer      — основное получившееся слово, строчными;
 *   resultEmoji — эмодзи результата для показа на сайте;
 *   alts        — другие допустимые варианты: { add, word, emoji }.
 */

const alt = (add, word, emoji) => ({ add, word, emoji });
const item = (w, emoji, slug, add, answer, resultEmoji, alts = []) => ({
  w, emoji, slug, add, answer, resultEmoji, alts,
});

export const VB_SHEETS = [
  {
    slug: 'vypusk-1',
    title: 'Волшебная буква: выпуск 1',
    short: 'Выпуск 1',
    note: 'Разминка: рот, ель, усы, роза.',
    items: [
      item('рот', '👄', 'rot', 'К', 'крот', '🐁', [alt('Г', 'грот', '🕳️')]),
      item('ель', '🌲', 'el', 'М', 'мель', '🌊', [alt('Ц', 'цель', '🎯'), alt('Щ', 'щель', '🕳️')]),
      item('усы', '🥸', 'usy', 'Б', 'бусы', '📿'),
      item('роза', '🌹', 'roza', 'Г', 'гроза', '⛈️'),
    ],
  },
  {
    slug: 'vypusk-2',
    title: 'Волшебная буква: выпуск 2',
    short: 'Выпуск 2',
    note: 'У воды и на полянке: рачок, оса, еда, луг.',
    items: [
      item('рачок', '🦐', 'rachok', 'З', 'зрачок', '👁️'),
      item('оса', '🐝', 'osa', 'К', 'коса', '🎀', [alt('Р', 'роса', '💧')]),
      item('еда', '🍲', 'eda', 'Б', 'беда', '😟'),
      item('луг', '🌼', 'lug', 'П', 'плуг', '🚜'),
    ],
  },
  {
    slug: 'vypusk-3',
    title: 'Волшебная буква: выпуск 3',
    short: 'Выпуск 3',
    note: 'Чудеса природы: лещ, лён, ива, лев.',
    items: [
      item('лещ', '🐟', 'lesh', 'К', 'клещ', '🕷️'),
      item('лён', '🪻', 'lyon', 'К', 'клён', '🍁'),
      item('ива', '🌳', 'iva', 'Н', 'нива', '🌾'),
      item('лев', '🦁', 'lev', 'Х', 'хлев', '🏚️'),
    ],
  },
  {
    slug: 'vypusk-4',
    title: 'Волшебная буква: выпуск 4',
    short: 'Выпуск 4',
    note: 'Первые превращения: уж, ось, том, рак.',
    items: [
      item('уж', '🐍', 'uzh', 'М', 'муж', '👨'),
      item('ось', '🛞', 'os', 'Л', 'лось', '🫎'),
      item('том', '📕', 'tom', 'А', 'атом', '⚛️'),
      item('рак', '🦀', 'rak', 'Ф', 'фрак', '🤵'),
    ],
  },
  {
    slug: 'vypusk-5',
    title: 'Волшебная буква: выпуск 5',
    short: 'Выпуск 5',
    note: 'Город и порт: город, кран, порт, цена.',
    items: [
      item('город', '🏘️', 'gorod', 'О', 'огород', '🥕'),
      item('кран', '🚰', 'kran', 'Э', 'экран', '📺'),
      item('порт', '⚓', 'port', 'С', 'спорт', '⚽'),
      item('цена', '🏷️', 'tsena', 'С', 'сцена', '🎭'),
    ],
  },
  {
    slug: 'vypusk-6',
    title: 'Волшебная буква: выпуск 6',
    short: 'Выпуск 6',
    note: 'Далёкое путешествие: путник, арка, ара, пион.',
    items: [
      item('путник', '🎒', 'putnik', 'С', 'спутник', '🛰️'),
      item('арка', '🏛️', 'arka', 'М', 'марка', '📮'),
      item('ара', '🦜', 'ara', 'Ж', 'жара', '☀️', [alt('Ф', 'фара', '🔦'), alt('П', 'пара', '🧦')]),
      item('пион', '🌺', 'pion', 'Ш', 'шпион', '🕵️'),
    ],
  },
  {
    slug: 'vypusk-7',
    title: 'Волшебная буква: выпуск 7',
    short: 'Выпуск 7',
    note: 'В гостях у сказки: уха, утка, очки, ролик.',
    items: [
      item('уха', '🐟', 'uha', 'М', 'муха', '🪰'),
      item('утка', '🦆', 'utka', 'Ш', 'шутка', '😄'),
      item('очки', '👓', 'ochki', 'Т', 'точки', '⚫', [
        alt('Б', 'бочки', '🛢️'),
        alt('Д', 'дочки', '👧'),
        alt('К', 'кочки', '🌱'),
        alt('П', 'почки', '🌿'),
      ]),
      item('ролик', '🛼', 'rolik', 'К', 'кролик', '🐰'),
    ],
  },
  {
    slug: 'vypusk-8',
    title: 'Волшебная буква: выпуск 8',
    short: 'Выпуск 8',
    note: 'Большие превращения: клад, омар, гол, мех.',
    items: [
      item('клад', '💰', 'klad', 'С', 'склад', '📦'),
      item('омар', '🦞', 'omar', 'К', 'комар', '🦟'),
      item('гол', '🥅', 'gol', 'У', 'угол', '📐'),
      item('мех', '🧥', 'meh', 'С', 'смех', '😂'),
    ],
  },
  {
    slug: 'vypusk-9',
    title: 'Волшебная буква: выпуск 9',
    short: 'Выпуск 9',
    note: 'Школа и игры: кот, урок, ямка, рис.',
    items: [
      item('кот', '🐱', 'kot', 'С', 'скот', '🐄'),
      item('урок', '🏫', 'urok', 'С', 'сурок', '🦫'),
      item('ямка', '🕳️', 'yamka', 'Л', 'лямка', '🎒'),
      item('рис', '🍚', 'ris', 'И', 'ирис', '🌸'),
    ],
  },
];

const norm = (s) => String(s || '').trim().toUpperCase();

/** Проверка данных при сборке: буква + основа = ответ, варианты тоже сходятся. */
export const validateVolshebnayaBukva = () => {
  const seen = new Set();
  for (const sheet of VB_SHEETS) {
    if (!sheet.items.length) throw new Error(`volshebnaya-bukva: пустой лист ${sheet.slug}`);
    for (const it of sheet.items) {
      if (!/^[А-ЯЁ]$/.test(it.add)) throw new Error(`volshebnaya-bukva: буква «${it.add}» не заглавная`);
      if (!/^[а-яё]+$/.test(it.w)) throw new Error(`volshebnaya-bukva: слово «${it.w}» не строчными`);
      if (!/^[а-яё]+$/.test(it.answer)) throw new Error(`volshebnaya-bukva: ответ «${it.answer}» не строчными`);
      if (norm(it.add + it.w) !== norm(it.answer)) {
        throw new Error(`volshebnaya-bukva: ${it.add} + ${it.w} даёт «${it.add}${it.w}», а не «${it.answer}»`);
      }
      if (seen.has(it.slug)) throw new Error(`volshebnaya-bukva: повтор slug «${it.slug}»`);
      seen.add(it.slug);
      for (const a of it.alts || []) {
        if (!/^[А-ЯЁ]$/.test(a.add)) throw new Error(`volshebnaya-bukva: буква «${a.add}» не заглавная`);
        if (norm(a.add + it.w) !== norm(a.word)) {
          throw new Error(`volshebnaya-bukva: ${a.add} + ${it.w} даёт «${a.add}${it.w}», а не «${a.word}»`);
        }
        if (norm(a.add) === norm(it.add) || norm(a.word) === norm(it.answer)) {
          throw new Error(`volshebnaya-bukva: вариант «${a.word}» дублирует основной ответ для «${it.w}»`);
        }
      }
    }
  }
  return seen;
};
