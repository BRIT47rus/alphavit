/**
 * Данные раздела «Распечатай и играй» (/pechat/): прописи, слоги, лабиринты.
 *
 * Слова и ассоциации скопированы из игровых данных (не импортируются - у витрины нет
 * TS-тулчейна): src/data/raskraski.mjs (30 букв с картинками), src/data/alphabet.ts
 * (Ъ/Ы/Ь - эмодзи-ассоциации), src/data/buildWords.ts (слова для карточек и слогов).
 * При изменении игровых слов - обновить здесь вручную.
 *
 * Стихи и загадки НЕ хранятся здесь: читаются при сборке из poleznoe/stihi-dlya-bukv.html
 * (один источник правды, как у раскрасок - scripts/stihi.mjs).
 */

import { RASKRASKI } from './raskraski.mjs';

/* ── Прописи: 33 буквы ───────────────────────────────────────────
 * 30 букв с картинками раскрасок берутся из RASKRASKI (bukva-a … bukva-ya:
 * то же слово и тот же файл картинки - разделы ссылаются друг на друга).
 * Ъ, Ы, Ь картинок не имеют - только эмодзи-ассоциация (как в игре, alphabet.ts).
 * image - имя файла src/assets/raskraski/{image}.webp или null. */
export const PROPISI = [
  ...RASKRASKI.map((r) => ({ letter: r.letter, slug: r.slug, word: r.word, image: r.id, art: r.id, emoji: null })),
  { letter: 'Ъ', slug: 'tvyordyj-znak', word: 'Подъезд', image: null, art: 'podezd', emoji: null },
  { letter: 'Ы', slug: 'y', word: 'Сыр', image: null, art: 'syr', emoji: null },
  { letter: 'Ь', slug: 'myagkij-znak', word: 'Медведь', image: null, art: 'medved', emoji: null },
];

/* Буквы, у которых в игре есть экран «Нарисуй букву» (обвести пальцем) -
 * src/data/drawLetterData.ts (18 кураторских букв). Остальные ведут на «Найди букву». */
export const DRAW_LETTERS = 'АГЕЖЗКЛМНОПРСТХЧШЮ'.split('');

/* ── Слоги ─────────────────────────────────────────────────────────
 * Согласные для слоговых таблиц (20, без Й - с ним открытых складов нет;
 * Е - гласная, в список согласных не входит). Гласные: 5 «твёрдых» + 5 «мягких» -
 * классика букварных таблиц и кубиков Зайцева (жёлтые/синие/зелёные склады). */
export const SYL_CONSONANTS = 'БВГДЖЗКЛМНПРСТФХЦЧШЩ'.split('');
export const SYL_HARD_VOWELS = 'АОУЫЭ'.split('');
export const SYL_SOFT_VOWELS = 'ЯЁЮИЕ'.split('');
export const ZAYCEV_VOWELS = [...SYL_HARD_VOWELS, ...SYL_SOFT_VOWELS];

/* Слоговые таблицы (10 страниц, по одной на гласную).
 * kind: hard - согласная читается твёрдо (БА), soft - мягко (БЯ).
 * Слаги ВСЕГДА латиницей (URL не должны быть кириллическими). */
export const SYL_TABLES = [...SYL_HARD_VOWELS, ...SYL_SOFT_VOWELS].map((v) => ({
  vowel: v,
  soft: SYL_SOFT_VOWELS.includes(v),
  slug: 'tablitsa-' + ({
    А: 'a', О: 'o', У: 'u', И: 'i', Ы: 'y',
    Э: 'eh', Е: 'e', Я: 'ya', Ё: 'yo', Ю: 'yu',
  }[v]),
}));

/* Карточки слов из 3-4 букв для вырезания (слова и эмодзи - buildWords.ts +
 * классические; на листе сетка 4×4 с пунктиром под ножницы). */
export const WORDS_SHORT = [
  { word: 'ДОМ', emoji: '🏠', img: 'words/dom' },
  { word: 'КОТ', emoji: '🐈', img: 'words/kot' },
  { word: 'КИТ', emoji: '🐳', img: 'words/kit' },
  { word: 'ЖУК', emoji: '🪲', img: 'words/zhuk' },
  { word: 'РАК', emoji: '🦞', img: 'words/rak' },
  { word: 'ЛУК', emoji: '🧅', img: 'words/luk' },
  { word: 'СЫР', emoji: '🧀', img: 'words/syr' },
  { word: 'МЯЧ', emoji: '🏀', img: 'words/myach' },
  { word: 'ЛЕВ', emoji: '🦁', img: 'words/lev' },
  { word: 'ЕЛЬ', emoji: '🌲', img: 'words/el' },
  { word: 'СЛОН', emoji: '🐘', img: 'words/slon' },
  { word: 'ТОРТ', emoji: '🎂', img: 'words/tort' },
  { word: 'СОВА', emoji: '🦉', img: 'words/sova' },
  { word: 'ЛИСА', emoji: '🦊', img: 'words/lisa' },
  { word: 'РЫБА', emoji: '🐟', img: 'words/ryba' },
  { word: 'ЛУНА', emoji: '🌙', img: 'words/luna' },
];

/* Карточки слов по слогам: разрезать по слогам и собрать слово (механика игры
 * «Собери слово»; деление на слоги - как в buildWords.ts). */
export const WORDS_SYL2 = [
  { word: 'АРБУЗ', syl: ['АР', 'БУЗ'], emoji: '🍉', img: 'words/arbuz' },
  { word: 'РЫБА', syl: ['РЫ', 'БА'], emoji: '🐟', img: 'words/ryba' },
  { word: 'ЛУНА', syl: ['ЛУ', 'НА'], emoji: '🌙', img: 'words/luna' },
  { word: 'КОШКА', syl: ['КОШ', 'КА'], emoji: '🐱', img: 'words/koshka' },
  { word: 'РОЗА', syl: ['РО', 'ЗА'], emoji: '🌹', img: 'words/roza' },
  { word: 'ВИШНЯ', syl: ['ВИШ', 'НЯ'], emoji: '🍒', img: 'words/vishnya' },
  { word: 'ЁЖИК', syl: ['Ё', 'ЖИК'], emoji: '🦔', img: 'words/ezhik' },
  { word: 'ЛИСА', syl: ['ЛИ', 'СА'], emoji: '🦊', img: 'words/lisa' },
  { word: 'ЛОЖКА', syl: ['ЛОЖ', 'КА'], emoji: '🥄', img: 'words/lozhka' },
  { word: 'ЧАШКА', syl: ['ЧАШ', 'КА'], emoji: '☕', img: 'words/chashka' },
  { word: 'ЗИМА', syl: ['ЗИ', 'МА'], emoji: '❄️', img: 'words/zima' },
  { word: 'ГРУША', syl: ['ГРУ', 'ША'], emoji: '🍐', img: 'words/grusha' },
];

export const WORDS_SYL3 = [
  { word: 'МАШИНА', syl: ['МА', 'ШИ', 'НА'], emoji: '🚗', img: 'words/mashina' },
  { word: 'МОЛОКО', syl: ['МО', 'ЛО', 'КО'], emoji: '🥛', img: 'words/moloko' },
  { word: 'КОРОВА', syl: ['КО', 'РО', 'ВА'], emoji: '🐄', img: 'words/korova' },
  { word: 'СОБАКА', syl: ['СО', 'БА', 'КА'], emoji: '🐶', img: 'words/sobaka' },
  { word: 'КУРИЦА', syl: ['КУ', 'РИ', 'ЦА'], emoji: '🐔', img: 'words/kurica' },
  { word: 'РАКЕТА', syl: ['РА', 'КЕ', 'ТА'], emoji: '🚀', img: 'words/raketa' },
  { word: 'ЯБЛОКО', syl: ['ЯБ', 'ЛО', 'КО'], emoji: '🍎', img: 'words/yabloko' },
  { word: 'САМОЛЁТ', syl: ['СА', 'МО', 'ЛЁТ'], emoji: '✈️', img: 'words/samolyot' },
  { word: 'БАБОЧКА', syl: ['БА', 'БОЧ', 'КА'], emoji: '🦋', img: 'words/babochka' },
];

/* ── Лабиринты: 30 слов (по буквам раскрасок) ───────────────────────
 * Слова и буквы - из RASKRASKI (совпадают с раскрасками и прописями).
 * Буквы слова раскладываются вдоль верного пути лабиринта; сетка растёт
 * с длиной слова (генерация - в scripts/pechat-pages.mjs, сид от буквы). */
export const LABIRINTY = RASKRASKI.map((r) => ({ letter: r.letter, slug: r.slug, word: r.word }));

/* Мнемоника для подписи листа лабиринта: пропуски по числу букв слова. */
export const wordSlots = (word) => word.split('').map(() => '_').join(' ');

/* ── Украшения листа прописей ─────────────────────────────────────
 * Маленькие эмодзи-«картинки» слов на целевую букву, несколько на лист
 * (2026-12-04, идея владельца). У Ъ/Ы/Ь слов с них не бывает - берём слова,
 * где буква слышится. Печатаются чёрно-белыми (grayscale-фильтр в CSS),
 * стоят вертикальными столбиками по краям нижнего ряда - строчки прописей
 * не перекрывают. Список делится пополам: левый край / правый край.
 * Эмодзи берем из «старых» юникод-версий (≤ Emoji 12) - чтобы не превращались
 * в квадратики на системах со старыми шрифтовыми наборами. */
export const PROPISI_DECO = {
  'А': ['🚌', '🍍', '🦈', '🐜', '🍊', '🥑'],
  'Б': ['🍌', '🦛', '🥁', '🥾', '🚲', '🐞'],
  'В': ['🍇', '🐺', '🍒', '⚖️', '🩺', '🛁'],
  'Г': ['🎸', '🍐', '🕊️', '⛰️', '🤸', '🦸'],
  'Д': ['🌳', '🍈', '🐬', '🚪', '🌧️', '🛋️'],
  'Е': ['🍽️', '🌲', '🦝'],
  'Ё': ['🎄', '🎁'],
  'Ж': ['🦒', '🌰', '🐸', '💛', '🧥'],
  'З': ['🦓', '🔔', '🏰', '☂️', '🐍', '🌅'],
  'И': ['🧸', '❄️', '👷', '✨'],
  'Й': ['🧘', '🧪'],
  'К': ['🦘', '🐳', '🤡', '🐄', '🐔', '📖'],
  'Л': ['🦊', '⛵', '🍋', '🌙', '💡'],
  'М': ['🍄', '🐻', '🥕', '🏀', '🚗', '🍓'],
  'Н': ['✂️', '🎧', '👃'],
  'О': ['🦌', '🐵', '🔥', '🐑', '🐙'],
  'П': ['🕷️', '🥧', '🐓', '🚂', '🍅', '🥞'],
  'Р': ['🌈', '🦞', '🌼', '🎒', '🚀'],
  'С': ['🐘', '🦉', '✈️', '🎻', '🪑'],
  'Т': ['🎂', '📞', '🎃', '🚜', '🌿', '🦖'],
  'У': ['🦆', '👂', '🌾', '🪕'],
  'Ф': ['🤹', '📷', '⚽', '🧚'],
  'Х': ['🍞', '🧊', '🎨'],
  'Ц': ['🌷', '👑', '🎪'],
  'Ч': ['☕', '🧳', '🧄', '⏰'],
  'Ш': ['👒', '🍫', '🧢'],
  'Щ': ['🧹', '🐟'],
  'Ъ': ['🚪', '📢', '📮'],
  'Ы': ['🐭', '🧼', '🐟', '💨'],
  'Ь': ['🐴', '🧂', '🍂', '🐝'],
  'Э': ['🚆', '🚜'],
  'Ю': ['⛺', '🌴'],
  'Я': ['🐑', '🦎', '🐂', '🥚'],
};
