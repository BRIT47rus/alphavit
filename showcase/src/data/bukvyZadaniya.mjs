/**
 * «Рабочие листы по буквам» (/pechat/logopediya/bukvy/): данные 31 буквы
 * (все буквы со звуком; Ъ и Ь без звука — пропущены). Листы 3–4 («Звук и буква»,
 * «Слоги и рассказ») собираются в scripts/bukvy-zadaniya-pages.mjs из этих же слов.
 *
 * На каждый лист:
 *   • характеристика звука (гласный/согласный, звонкий/глухой, твёрдый/мягкий);
 *   • «В каком слове есть звук/буква?» — 6 слов, 4 с целью и 2 без;
 *   • «Обведи и раскрась» — контурная картинка из /raskraski/ (у Ы — свой SVG);
 *   • «Найди и обведи все буквы» — сетка 4×5 (детерминированная от буквы);
 *   • «Где слышится звук?» — 5 слов, позиция в начале/середине/конце;
 *   • «Твёрдый или мягкий?» — для парных по твёрдости согласных (4 слова);
 *   • «Обведи букву» — строки-прописи;
 *   • самооценка;
 *   • лист 2 «Читаем и пишем»: звукобуквенный анализ, слоги, слова,
 *     «Составь и запиши слова».
 *
 * Все слова — из детского словаря, строчными буквами. Поля слова в WORDS:
 *   emoji  — картинка-заглушка (есть всегда);
 *   img    — необязательная цветная картинка: папка/slug в showcase/src/assets;
 *   audio  — имя файла в showcase/src/assets/audio/words/<audio>.mp3.
 * Сборка проверяет, что каждая картинка и каждая запись существуют, а все
 * задания согласованы с буквой (validateBukvyZadaniya).
 */
import { RASKRASKI } from './raskraski.mjs';

/* ── Словарь слов для заданий ── */
const W = (emoji, opts = {}) => ({ emoji, ...opts });
export const BZ_WORDS = {
  'аист': W('🦢', { img: 'bukvy-slova/aist' }),
  'ананас': W('🍍', { img: 'pervye-bukvy/ananas', audio: 'ananas' }),
  'апельсин': W('🍊', { img: 'pervye-bukvy/apelsin', audio: 'apelsin' }),
  'арбуз': W('🍉', { img: 'pervye-bukvy/arbuz', audio: 'arbuz' }),
  'автобус': W('🚌', { img: 'zadaniya/avtobus' }),
  'мак': W('🌺', { img: 'bukvy-slova/mak' }),
  'кран': W('🚰', { img: 'volshebnaya-bukva/kran', audio: 'kran' }),
  'рука': W('✋', { img: 'paroli/ruka', audio: 'ruka' }),
  'рак': W('🦀', { img: 'volshebnaya-bukva/rak', audio: 'rak' }),

  'банан': W('🍌', { img: 'bukvy-slova/b1', audio: 'banan' }),
  'бабочка': W('🦋', { img: 'bukvy-slova/b2', audio: 'babochka' }),
  'собака': W('🐶', { img: 'paroli/sobaka', audio: 'sobaka' }),
  'дом': W('🏠', { img: 'pervye-bukvy/dom', audio: 'dom' }),
  'кот': W('🐱', { img: 'volshebnaya-bukva/kot', audio: 'kot' }),
  'барабан': W('🥁', { img: 'paroli/baraban', audio: 'baraban' }),
  'бант': W('🎀', { img: 'bukvy-slova/bant' }),
  'сапоги': W('👢', { img: 'kruzhochki/sapogi', audio: 'sapogi' }),
  'гриб': W('🍄', { img: 'pervye-bukvy/grib', audio: 'grib' }),
  'хлеб': W('🍞', { img: 'bukvy-slova/h1' }),
  'белка': W('🐿️', { img: 'zadaniya/belka', audio: 'belka' }),
  'бизон': W('🦬', { img: 'paroli/bizon', audio: 'bizon' }),

  'вода': W('💧', { img: 'zadaniya/voda', audio: 'voda' }),
  'волк': W('🐺', { img: 'bukvy-slova/v2' }),
  'ваза': W('🏺', { img: 'bukvy-slova/vaza', audio: 'vaza' }),
  'воробей': W('🐦', { img: 'bukvy-slova/vorobey', audio: 'vorobey' }),
  'ива': W('🌳', { img: 'volshebnaya-bukva/iva', audio: 'iva' }),
  'сова': W('🦉', { img: 'bukvy-slova/c2' }),
  'лев': W('🦁', { img: 'volshebnaya-bukva/lev', audio: 'lev' }),
  'ведро': W('🪣', { img: 'bukvy-slova/vedro' }),
  'ветер': W('💨', { img: 'bukvy-slova/veter' }),

  'гора': W('⛰️', { img: 'paroli/gora', audio: 'gora' }),
  'корова': W('🐄', { img: 'paroli/korova', audio: 'korova' }),
  'груша': W('🍐', { img: 'paroli/grusha', audio: 'grusha' }),
  'гитара': W('🎸', { img: 'bukvy-slova/gitara' }),
  'игрушка': W('🧸', { img: 'bukvy-slova/i2', audio: 'igrushka' }),
  'огород': W('🥕', { img: 'paroli/ogorod', audio: 'ogorod' }),
  'луг': W('🌼', { img: 'volshebnaya-bukva/lug', audio: 'lug' }),
  'ноги': W('🦵', { img: 'bukvy-slova/nogi' }),

  'дыня': W('🍈', { img: 'paroli/dynya', audio: 'dynya' }),
  'домик': W('🏠', { img: 'bukvy-slova/d1', audio: 'domik' }),
  'дерево': W('🌳', { img: 'bukvy-slova/d3' }),
  'подарок': W('🎁', { img: 'pervye-bukvy/podarok', audio: 'podarok' }),
  'звезда': W('⭐', { img: 'zadaniya/zvezda', audio: 'zvezda' }),
  'лёд': W('🧊', { img: 'bukvy-slova/lyod' }),
  'дельфин': W('🐬', { img: 'bukvy-slova/d2', audio: 'delfin' }),
  'диван': W('🛋️', { img: 'bukvy-slova/divan' }),

  'лес': W('🌲', { img: 'zadaniya/les' }),
  'енот': W('🦝', { img: 'bukvy-slova/e2', audio: 'enot' }),
  'река': W('🏞️', { img: 'tverdye-myagkie/reka', audio: 'reka' }),
  'ель': W('🌲', { img: 'volshebnaya-bukva/el', audio: 'el' }),
  'море': W('🌊', { img: 'paroli/more', audio: 'more' }),

  'ёжик': W('🦔', { img: 'bukvy-slova/ye1', audio: 'ejik' }),
  'ёлка': W('🎄', { img: 'pervye-bukvy/yolka', audio: 'elka' }),
  'мёд': W('🍯', { img: 'bukvy-slova/myod' }),

  'жук': W('🪲', { img: 'bukvy-slova/j1' }),
  'жаба': W('🐸', { img: 'bukvy-slova/j2' }),
  'жираф': W('🦒', { img: 'bukvy-slova/je1' }),
  'ёж': W('🦔', { img: 'bukvy-slova/ezh', audio: 'ezh' }),
  'лужа': W('💦', { img: 'bukvy-slova/luzha' }),

  'заяц': W('🐇', { img: 'pervye-bukvy/zayats', audio: 'zayaz' }),
  'зима': W('❄️', { img: 'paroli/zima', audio: 'zima' }),
  'зебра': W('🦓', { img: 'bukvy-slova/z1', audio: 'zebra' }),
  'роза': W('🌹', { img: 'kruzhochki/roza', audio: 'roza' }),
  'глаз': W('👁️', { img: 'bukvy-slova/glaz' }),
  'забор': W('🚧', { img: 'paroli/zabor', audio: 'zabor' }),

  'индюк': W('🦃', { img: 'bukvy-slova/i1', audio: 'induk' }),
  'игра': W('🎲', { img: 'paroli/igra', audio: 'igra' }),
  'лиса': W('🦊', { img: 'paroli/lisa', audio: 'lisa' }),
  'пони': W('🐴', { img: 'paroli/poni', audio: 'poni' }),
  'очки': W('👓', { img: 'volshebnaya-bukva/ochki', audio: 'ochki' }),

  'йогурт': W('🥛', { img: 'bukvy-slova/yo1', audio: 'yogurt' }),
  'чай': W('🍵', { img: 'bukvy-slova/chay' }),
  'майка': W('👕', { img: 'bukvy-slova/mayka' }),
  'муравей': W('🐜', { img: 'bukvy-slova/muravey' }),
  'йод': W('🧪', { img: 'bukvy-slova/yod', audio: 'yod' }),
  'зайка': W('🐰', { img: 'bukvy-slova/z2' }),

  'кит': W('🐋', { img: 'tverdye-myagkie/kit', audio: 'kit' }),
  'книга': W('📖', { img: 'paroli/kniga', audio: 'kniga' }),
  'окно': W('🪟', { img: 'paroli/okno', audio: 'okno' }),
  'сок': W('🧃', { img: 'kruzhochki/sok', audio: 'sok' }),
  'кеды': W('👟', { img: 'bukvy-slova/kedy' }),

  'луна': W('🌙', { img: 'paroli/luna', audio: 'luna' }),
  'лампа': W('💡', { img: 'paroli/lampa', audio: 'lampa' }),
  'облако': W('☁️', { img: 'pervye-bukvy/oblako', audio: 'oblako' }),
  'стул': W('🪑', { img: 'zadaniya/stul', audio: 'stul' }),

  'мышка': W('🐭', { img: 'bukvy-slova/m1' }),
  'мяч': W('⚽', { img: 'zadaniya/myach', audio: 'myach' }),
  'мама': W('👩', { img: 'bukvy-slova/mama' }),
  'муха': W('🪰', { img: 'bukvy-slova/muha' }),
  'лимон': W('🍋', { img: 'bukvy-slova/l2', audio: 'limon' }),
  'самолёт': W('✈️', { img: 'paroli/samolyot', audio: 'samolet' }),
  'мех': W('🧥', { img: 'volshebnaya-bukva/meh', audio: 'meh' }),

  'нос': W('👃', { img: 'pervye-bukvy/nos', audio: 'nos' }),
  'носорог': W('🦏', { img: 'bukvy-slova/n2' }),
  'слон': W('🐘', { img: 'bukvy-slova/c1', audio: 'slon' }),
  'нить': W('🧵', { img: 'bukvy-slova/nit' }),
  'конь': W('🐴', { img: 'pervye-bukvy/kon', audio: 'kon' }),

  'оса': W('🐝', { img: 'volshebnaya-bukva/osa' }),
  'орёл': W('🦅', { img: 'bukvy-slova/oryol' }),
  'пальто': W('🧥', { img: 'paroli/palto', audio: 'palto' }),

  'пингвин': W('🐧', { img: 'bukvy-slova/p1', audio: 'pingvin' }),
  'пирог': W('🥧', { img: 'paroli/pirog', audio: 'pirog' }),
  'шапка': W('🧢', { img: 'kruzhochki/shapka', audio: 'shapka' }),
  'суп': W('🍲', { img: 'bukvy-slova/sup', audio: 'sup' }),
  'петух': W('🐓', { img: 'bukvy-slova/p2', audio: 'petuh' }),

  'рыба': W('🐟', { img: 'paroli/ryba', audio: 'ryba' }),
  'топор': W('🪓', { img: 'paroli/topor', audio: 'topor' }),
  'рис': W('🍚', { img: 'volshebnaya-bukva/ris', audio: 'ris' }),

  'сыр': W('🧀', { img: 'zadaniya/syr', audio: 'syr' }),
  'санки': W('🛷', { img: 'pervye-bukvy/sanki', audio: 'sanki' }),
  'солнце': W('☀️', { img: 'bukvy-slova/solnce' }),
  'туча': W('⛈️', { img: 'bukvy-slova/tucha', audio: 'tucha' }),
  'сено': W('🌾', { img: 'bukvy-slova/seno' }),
  'село': W('🏡', { img: 'bukvy-slova/selo' }),
  'миска': W('🥣', { img: 'bukvy-slova/miska' }),

  'тигр': W('🐯', { img: 'bukvy-slova/t1', audio: 'tigr' }),
  'торт': W('🎂', { img: 'pervye-bukvy/tort', audio: 'tort' }),
  'трава': W('🌿', { img: 'paroli/trava', audio: 'trava' }),
  'утка': W('🦆', { img: 'volshebnaya-bukva/utka', audio: 'utka' }),
  'телефон': W('☎️', { img: 'zadaniya/telefon', audio: 'telefon' }),

  'улитка': W('🐌', { img: 'bukvy-slova/u2' }),
  'усы': W('🥸', { img: 'volshebnaya-bukva/usy' }),
  'ухо': W('👂', { img: 'bukvy-slova/uho', audio: 'uho' }),
  'какаду': W('🦜', { img: 'bukvy-slova/kakadu' }),

  'флаг': W('🚩', { img: 'bukvy-slova/flag' }),
  'филин': W('🦉', { img: 'bukvy-slova/filin' }),
  'фонарь': W('🏮', { img: 'bukvy-slova/f3' }),
  'шарф': W('🧣', { img: 'pervye-bukvy/sharf', audio: 'sharf' }),
  'кофта': W('👚', { img: 'bukvy-slova/kofta' }),
  'шкаф': W('🗄️', { img: 'bukvy-slova/shkaf', audio: 'shkaf' }),
  'фиалка': W('🪻', { img: 'bukvy-slova/fialka' }),

  'хомяк': W('🐹', { img: 'bukvy-slova/homyak' }),
  'халат': W('🥋', { img: 'paroli/halat', audio: 'halat' }),
  'мухи': W('🪰', { img: 'bukvy-slova/muha' }),
  'орехи': W('🥜', { img: 'bukvy-slova/orehi' }),

  'цыплёнок': W('🐤', { img: 'bukvy-slova/ce2' }),
  'цветок': W('🌸', { img: 'paroli/tsvetok', audio: 'cvetok' }),
  'курица': W('🐔', { img: 'bukvy-slova/kurica' }),
  'палец': W('👆', { img: 'bukvy-slova/palets' }),
  'улица': W('🛣️', { img: 'bukvy-slova/ulitsa' }),
  'огурец': W('🥒', { img: 'bukvy-slova/ogurets' }),
  'овца': W('🐑', { img: 'bukvy-slova/ovtsa' }),

  'черепаха': W('🐢', { img: 'bukvy-slova/ch2' }),
  'ключ': W('🔑', { img: 'bukvy-slova/klyuch' }),
  'роща': W('🌳', { img: 'bukvy-slova/roshcha' }),

  'шарики': W('🎈', { img: 'bukvy-slova/shariki', audio: 'shariki' }),
  'мишка': W('🐻', { img: 'bukvy-slova/m2' }),
  'карандаш': W('✏️', { img: 'bukvy-slova/karandash' }),
  'шар': W('🎈', { img: 'bukvy-slova/sh2', audio: 'shar' }),

  'щенок': W('🐶', { img: 'bukvy-slova/shchenok', audio: 'shenok' }),
  'щука': W('🐠', { img: 'bukvy-slova/sha1', audio: 'shuka' }),
  'щётка': W('🪥', { img: 'bukvy-slova/sha2', audio: 'shetka' }),
  'плащ': W('🧥', { img: 'bukvy-slova/plashch' }),
  'лещ': W('🐟', { img: 'volshebnaya-bukva/lesh', audio: 'lesh' }),
  'ящик': W('📦', { img: 'bukvy-slova/yashchik' }),

  'часы': W('⏰', { img: 'bukvy-slova/ch1' }),
  'тыква': W('🎃', { img: 'bukvy-slova/tykva' }),
  'изюм': W('🍇', { img: 'bukvy-slova/izyum' }),
  'брюки': W('👖', { img: 'bukvy-slova/bryuki' }),
  'люстра': W('💡', { img: 'bukvy-slova/lyustra' }),
  'юбка': W('👗', { img: 'bukvy-slova/yu1' }),
  'юла': W('🪀', { img: 'bukvy-slova/yu2' }),

  'эхо': W('🔊', { img: 'bukvy-slova/ekho' }),
  'эскимо': W('🍦', { img: 'bukvy-slova/ee1' }),
  'этаж': W('🏢', { img: 'bukvy-slova/etazh' }),
  'поэт': W('✍️', { img: 'bukvy-slova/poet' }),
  'дуэт': W('🎭', { img: 'bukvy-slova/duet' }),

  'яблоко': W('🍎', { img: 'paroli/yabloko', audio: 'yabloko' }),
  'яма': W('🕳️', { img: 'bukvy-slova/yama' }),
  'змея': W('🐍', { img: 'bukvy-slova/z3' }),
  'моряк': W('⚓', { img: 'bukvy-slova/moryak' }),
  'ягода': W('🍓', { img: 'zadaniya/yagoda' }),
};

/* ── Алфавит: 33 буквы, у Ъ и Ь листа нет (нет звука) ── */
const RASKRASKI_BY_LETTER = Object.fromEntries(RASKRASKI.map((r) => [r.letter, r]));
export const BZ_LETTERS = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ'.split('');

const slugOfLetter = (ch) => (RASKRASKI_BY_LETTER[ch] || {}).slug || ({ 'Ы': 'y' }[ch] ?? '');

export const BZ_ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('').map((ch) => {
  const r = RASKRASKI_BY_LETTER[ch];
  if (ch === 'Ъ') return { letter: ch, slug: 'tvyordyj-znak', word: 'Подъезд', active: false, skip: 'нет звука' };
  if (ch === 'Ь') return { letter: ch, slug: 'myagkij-znak', word: 'Медведь', active: false, skip: 'нет звука' };
  return {
    letter: ch,
    slug: r ? r.slug : 'y',
    word: r ? r.word : 'Сыр',
    active: true,
  };
});

/* ── Характеристики звуков ── */
export const BZ_VOWELS = 'АЕЁИОУЫЭЮЯ';
export const BZ_IOTATED = 'ЕЁЮЯ';
export const BZ_VOICED = 'БВГДЖЗЙЛМНР';
export const BZ_VOICELESS = 'КПСТФХЦЧШЩ';
export const BZ_ALWAYS_HARD = 'ЖШЦ';
export const BZ_ALWAYS_SOFT = 'ЙЧЩ';
export const BZ_PAIRED = 'БВГДЗКЛМНПРСТФХ';
export const BZ_VOICE_PAIR = {
  'Б': 'П', 'П': 'Б', 'В': 'Ф', 'Ф': 'В', 'Г': 'К', 'К': 'Г',
  'Д': 'Т', 'Т': 'Д', 'Ж': 'Ш', 'Ш': 'Ж', 'З': 'С', 'С': 'З',
};

export const bzKind = (letter) => (BZ_VOWELS.includes(letter) ? 'vowel' : 'consonant');
export const bzVoiced = (letter) => (bzKind(letter) === 'vowel' ? true : BZ_VOICED.includes(letter));
export const bzHardness = (letter) => {
  if (bzKind(letter) === 'vowel') return null;
  if (BZ_ALWAYS_HARD.includes(letter)) return 'hard';
  if (BZ_ALWAYS_SOFT.includes(letter)) return 'soft';
  return 'both';
};

/** Подпись звука в квадратных скобках (как на листах). */
export const bzSoundLabel = (letter) => {
  if (letter === 'Е') return '[Й’Э]';
  if (letter === 'Ё') return '[Й’О]';
  if (letter === 'Ю') return '[Й’У]';
  if (letter === 'Я') return '[Й’А]';
  if (BZ_ALWAYS_SOFT.includes(letter)) return `[${letter}’]`;
  return `[${letter}]`;
};

/** Для Е Ё Ю Я в заданиях говорим «буква», для остальных — «звук». */
export const bzUnit = (letter) => (BZ_IOTATED.includes(letter) ? 'letter' : 'sound');

export const bzCircleColor = (letter) => {
  if (bzKind(letter) === 'vowel') return 'red';
  const h = bzHardness(letter);
  if (h === 'hard') return 'blue';
  if (h === 'soft') return 'green';
  return 'both';
};

export const bzColorLabel = (color) => ({
  red: 'красным', blue: 'синим', green: 'зелёным', both: 'синим или зелёным',
}[color]);

export const bzPosLabel = (pos) => ({ begin: 'начало', mid: 'середина', end: 'конец' }[pos]);

/* ── Служебные проверки для слов ── */
const letterPosCache = new Map();
export const bzLetterIndexes = (word, letter) => {
  const key = word + '|' + letter;
  if (letterPosCache.has(key)) return letterPosCache.get(key);
  const w = String(word).toLowerCase();
  const l = String(letter).toLowerCase();
  const idx = [];
  for (let i = 0; i < w.length; i += 1) if (w[i] === l) idx.push(i);
  letterPosCache.set(key, idx);
  return idx;
};

/** Позиция буквы/звука в слове: begin | mid | end (слово должно содержать букву один раз). */
export const bzPosition = (word, letter) => {
  const idx = bzLetterIndexes(word, letter);
  if (idx.length !== 1) return null;
  const i = idx[0];
  if (i === 0) return 'begin';
  if (i === word.length - 1) return 'end';
  return 'mid';
};

/** Твёрдость парного согласного в слове: soft перед е ё и ю я ь, иначе hard. */
export const bzHardnessAt = (word, letter) => {
  const idx = bzLetterIndexes(word, letter);
  if (idx.length !== 1) return null;
  if (!BZ_PAIRED.includes(letter)) return null;
  const w = word.toLowerCase();
  const next = w[idx[0] + 1] || '';
  return next && 'еёиюяь'.includes(next) ? 'soft' : 'hard';
};

/** Звуковая схема слова для звукобуквенного анализа (без Ь/Ъ и йотированных после гласной). */
export const bzSoundScheme = (word) => {
  const w = word.toLowerCase();
  const VOWELS = 'аеёиоуыэюя';
  const cells = [];
  for (let i = 0; i < w.length; i += 1) {
    const ch = w[i];
    if (VOWELS.includes(ch)) { cells.push('vowel'); continue; }
    if (BZ_ALWAYS_HARD.includes(ch.toUpperCase())) { cells.push('hard'); continue; }
    if (BZ_ALWAYS_SOFT.includes(ch.toUpperCase())) { cells.push('soft'); continue; }
    const next = w[i + 1] || '';
    cells.push(next && 'еёиюяь'.includes(next) ? 'soft' : 'hard');
  }
  return cells;
};

/* ── Данные по буквам ── */
const RAW = [
  {
    letter: 'А', keyword: 'арбуз',
    soundWords: ['аист', 'дом', 'автобус', 'кот', 'апельсин', 'ананас'],
    positionWords: ['аист', 'автобус', 'мак', 'кран', 'рука'],
    readWords: ['мак', 'рак', 'рука', 'аист', 'ананас', 'арбуз'],
    composeWords: ['рука', 'арбуз'],
    analysisWords: ['арбуз', 'рука'],
  },
  {
    letter: 'Б', keyword: 'бабочка',
    soundWords: ['банан', 'дом', 'собака', 'кот', 'арбуз', 'белка'],
    positionWords: ['банан', 'собака', 'арбуз', 'гриб', 'хлеб'],
    hardSoft: ['банан', 'арбуз', 'белка', 'бизон'],
    readWords: ['бант', 'банан', 'барабан', 'арбуз', 'хлеб', 'белка'],
    composeWords: ['гриб', 'бант'],
    analysisWords: ['бант', 'гриб'],
  },
  {
    letter: 'В', keyword: 'воробей',
    soundWords: ['вода', 'дом', 'волк', 'кот', 'ваза', 'воробей'],
    positionWords: ['ваза', 'волк', 'ива', 'сова', 'лев'],
    hardSoft: ['ваза', 'вода', 'ведро', 'ветер'],
    readWords: ['вода', 'ваза', 'волк', 'ива', 'сова', 'лев'],
    composeWords: ['волк', 'ваза'],
    analysisWords: ['ваза', 'волк'],
  },
  {
    letter: 'Г', keyword: 'гриб',
    soundWords: ['гора', 'дом', 'гриб', 'кот', 'груша', 'гитара'],
    positionWords: ['гора', 'гриб', 'игрушка', 'огород', 'луг'],
    hardSoft: ['гора', 'гриб', 'гитара', 'ноги'],
    readWords: ['гора', 'гриб', 'груша', 'ноги', 'луг', 'игрушка'],
    composeWords: ['гриб', 'гора'],
    analysisWords: ['гора', 'гриб'],
  },
  {
    letter: 'Д', keyword: 'дом',
    soundWords: ['дом', 'кот', 'дыня', 'мак', 'домик', 'дерево'],
    positionWords: ['дом', 'дыня', 'подарок', 'звезда', 'лёд'],
    hardSoft: ['дом', 'дыня', 'дельфин', 'диван'],
    readWords: ['дом', 'дыня', 'домик', 'дельфин', 'дерево', 'подарок'],
    composeWords: ['дом', 'дыня'],
    analysisWords: ['дом', 'дыня'],
  },
  {
    letter: 'Е', keyword: 'енот', charWord: 'ель',
    soundWords: ['лес', 'дом', 'енот', 'кот', 'река', 'хлеб'],
    positionWords: ['енот', 'ель', 'лес', 'река', 'море'],
    readWords: ['лес', 'ель', 'енот', 'река', 'море', 'хлеб'],
    composeWords: ['енот', 'лес'],
    analysisWords: ['лес', 'хлеб'],
  },
  {
    letter: 'Ё', keyword: 'ёжик',
    soundWords: ['ёжик', 'дом', 'ёлка', 'кот', 'мёд', 'лёд'],
    positionWords: ['ёжик', 'ёлка', 'мёд', 'лёд', 'самолёт'],
    readWords: ['ёжик', 'ёлка', 'мёд', 'лёд', 'самолёт'],
    composeWords: ['ёлка', 'мёд'],
    analysisWords: ['мёд', 'лёд'],
  },
  {
    letter: 'Ж', keyword: 'жук',
    soundWords: ['жук', 'дом', 'жаба', 'кот', 'жираф', 'ёжик'],
    positionWords: ['жук', 'жаба', 'ёжик', 'лужа', 'ёж'],
    readWords: ['жук', 'жаба', 'жираф', 'ёжик', 'ёж', 'лужа'],
    composeWords: ['жук', 'жаба'],
    analysisWords: ['жук', 'жаба'],
  },
  {
    letter: 'З', keyword: 'заяц',
    soundWords: ['заяц', 'дом', 'зима', 'кот', 'зебра', 'ваза'],
    positionWords: ['заяц', 'зима', 'роза', 'арбуз', 'глаз'],
    hardSoft: ['заяц', 'забор', 'зима', 'зебра'],
    readWords: ['заяц', 'зима', 'зебра', 'роза', 'ваза', 'арбуз'],
    composeWords: ['зима', 'заяц'],
    analysisWords: ['зима', 'забор'],
  },
  {
    letter: 'И', keyword: 'индюк',
    soundWords: ['индюк', 'дом', 'игра', 'кот', 'ива', 'лиса'],
    positionWords: ['индюк', 'игра', 'лиса', 'пони', 'очки'],
    readWords: ['индюк', 'игра', 'ива', 'лиса', 'пони', 'очки'],
    composeWords: ['лиса', 'пони'],
    analysisWords: ['ива', 'лиса'],
  },
  {
    letter: 'Й', keyword: 'йогурт',
    soundWords: ['йогурт', 'дом', 'чай', 'кот', 'майка', 'муравей'],
    positionWords: ['йогурт', 'йод', 'майка', 'чай', 'муравей'],
    readWords: ['йогурт', 'йод', 'майка', 'чай', 'муравей', 'зайка'],
    composeWords: ['чай', 'майка'],
    analysisWords: ['майка', 'чай'],
  },
  {
    letter: 'К', keyword: 'кот',
    soundWords: ['кот', 'дом', 'кит', 'лиса', 'книга', 'мак'],
    positionWords: ['кот', 'книга', 'окно', 'рука', 'сок'],
    hardSoft: ['кот', 'кран', 'кит', 'кеды'],
    readWords: ['кот', 'кит', 'книга', 'окно', 'рука', 'сок'],
    composeWords: ['кот', 'кит'],
    analysisWords: ['кот', 'кит'],
  },
  {
    letter: 'Л', keyword: 'лев',
    soundWords: ['лев', 'дом', 'лиса', 'кот', 'луна', 'лампа'],
    positionWords: ['лев', 'лиса', 'волк', 'облако', 'стул'],
    hardSoft: ['лампа', 'луна', 'лев', 'лиса'],
    readWords: ['лев', 'лиса', 'луна', 'лампа', 'облако', 'стул'],
    composeWords: ['лев', 'луна'],
    analysisWords: ['луна', 'лиса'],
  },
  {
    letter: 'М', keyword: 'мышка',
    soundWords: ['мышка', 'кот', 'мяч', 'лиса', 'море', 'муха'],
    positionWords: ['мышка', 'мяч', 'лимон', 'самолёт', 'дом'],
    hardSoft: ['мышка', 'море', 'мяч', 'мех'],
    readWords: ['мышка', 'мяч', 'лимон', 'дом', 'море', 'мама'],
    composeWords: ['мяч', 'лимон'],
    analysisWords: ['дом', 'мяч'],
  },
  {
    letter: 'Н', keyword: 'носорог',
    soundWords: ['нос', 'кот', 'носорог', 'дом', 'ноги', 'окно'],
    positionWords: ['нос', 'ноги', 'окно', 'книга', 'слон'],
    hardSoft: ['нос', 'ноги', 'нить', 'конь'],
    readWords: ['нос', 'носорог', 'ноги', 'окно', 'книга', 'слон'],
    composeWords: ['нос', 'слон'],
    analysisWords: ['нос', 'слон'],
  },
  {
    letter: 'О', keyword: 'облако',
    soundWords: ['оса', 'мак', 'дом', 'лиса', 'окно', 'кот'],
    positionWords: ['оса', 'орёл', 'дом', 'кот', 'пальто'],
    readWords: ['оса', 'орёл', 'дом', 'кот', 'окно', 'пальто'],
    composeWords: ['кот', 'окно'],
    analysisWords: ['кот', 'дом'],
  },
  {
    letter: 'П', keyword: 'пингвин',
    soundWords: ['пингвин', 'дом', 'пирог', 'кот', 'пальто', 'шапка'],
    positionWords: ['пингвин', 'пирог', 'шапка', 'сапоги', 'суп'],
    hardSoft: ['пальто', 'шапка', 'пирог', 'петух'],
    readWords: ['пингвин', 'пирог', 'пальто', 'шапка', 'сапоги', 'суп'],
    composeWords: ['суп', 'пирог'],
    analysisWords: ['суп', 'пирог'],
  },
  {
    letter: 'Р', keyword: 'рыба',
    soundWords: ['рыба', 'дом', 'роза', 'кот', 'рука', 'рак'],
    positionWords: ['рыба', 'роза', 'гора', 'корова', 'топор'],
    hardSoft: ['рыба', 'рука', 'река', 'рис'],
    readWords: ['рыба', 'роза', 'рука', 'гора', 'река', 'топор'],
    composeWords: ['рак', 'рыба'],
    analysisWords: ['рак', 'река'],
  },
  {
    letter: 'С', keyword: 'солнце',
    soundWords: ['сова', 'дом', 'сыр', 'кот', 'санки', 'лиса'],
    positionWords: ['сова', 'сыр', 'лиса', 'миска', 'нос'],
    hardSoft: ['санки', 'сок', 'сено', 'село'],
    readWords: ['сова', 'сыр', 'санки', 'лиса', 'нос', 'сок'],
    composeWords: ['сыр', 'сова'],
    analysisWords: ['сыр', 'лиса'],
  },
  {
    letter: 'Т', keyword: 'тигр',
    soundWords: ['тигр', 'дом', 'туча', 'лиса', 'трава', 'кот'],
    positionWords: ['тигр', 'туча', 'утка', 'петух', 'кот'],
    hardSoft: ['туча', 'топор', 'тигр', 'телефон'],
    readWords: ['тигр', 'торт', 'туча', 'утка', 'петух', 'кот'],
    composeWords: ['кот', 'торт'],
    analysisWords: ['кот', 'тигр'],
  },
  {
    letter: 'У', keyword: 'улитка',
    soundWords: ['очки', 'автобус', 'улитка', 'кит', 'утка', 'усы'],
    positionWords: ['улитка', 'утка', 'рука', 'суп', 'какаду'],
    readWords: ['улитка', 'утка', 'усы', 'ухо', 'рука', 'суп'],
    composeWords: ['суп', 'утка'],
    analysisWords: ['суп', 'рука'],
  },
  {
    letter: 'Ф', keyword: 'флаг',
    soundWords: ['флаг', 'дом', 'филин', 'кот', 'фонарь', 'шарф'],
    positionWords: ['флаг', 'филин', 'кофта', 'шарф', 'шкаф'],
    hardSoft: ['флаг', 'фонарь', 'филин', 'фиалка'],
    readWords: ['флаг', 'филин', 'фонарь', 'шарф', 'шкаф', 'кофта'],
    composeWords: ['шарф', 'флаг'],
    analysisWords: ['шарф', 'флаг'],
  },
  {
    letter: 'Х', keyword: 'хомяк',
    soundWords: ['хомяк', 'дом', 'хлеб', 'кот', 'муха', 'халат'],
    positionWords: ['хомяк', 'хлеб', 'ухо', 'муха', 'петух'],
    hardSoft: ['хомяк', 'хлеб', 'мухи', 'орехи'],
    readWords: ['хомяк', 'хлеб', 'муха', 'халат', 'петух', 'ухо'],
    composeWords: ['муха', 'хлеб'],
    analysisWords: ['хлеб', 'муха'],
  },
  {
    letter: 'Ц', keyword: 'цыплёнок',
    soundWords: ['цыплёнок', 'дом', 'цветок', 'кот', 'курица', 'палец'],
    positionWords: ['цыплёнок', 'цветок', 'курица', 'улица', 'палец'],
    readWords: ['цыплёнок', 'цветок', 'курица', 'палец', 'улица', 'огурец'],
    composeWords: ['овца', 'палец'],
    analysisWords: ['овца', 'улица'],
  },
  {
    letter: 'Ч', keyword: 'черепаха',
    soundWords: ['черепаха', 'дом', 'чай', 'кот', 'мяч', 'туча'],
    positionWords: ['чай', 'черепаха', 'туча', 'очки', 'мяч'],
    readWords: ['чай', 'черепаха', 'туча', 'очки', 'мяч', 'ключ'],
    composeWords: ['очки', 'мяч'],
    analysisWords: ['чай', 'мяч'],
  },
  {
    letter: 'Ш', keyword: 'шарики',
    soundWords: ['шарики', 'дом', 'шапка', 'кот', 'шарф', 'мышка'],
    positionWords: ['шарики', 'шапка', 'мышка', 'мишка', 'карандаш'],
    readWords: ['шарики', 'шапка', 'шарф', 'мышка', 'мишка', 'карандаш'],
    composeWords: ['шар', 'шарф'],
    analysisWords: ['шар', 'шапка'],
  },
  {
    letter: 'Щ', keyword: 'щенок',
    soundWords: ['щенок', 'дом', 'щука', 'кот', 'щётка', 'плащ'],
    positionWords: ['щенок', 'щука', 'ящик', 'роща', 'лещ'],
    readWords: ['щенок', 'щука', 'щётка', 'плащ', 'лещ', 'ящик'],
    composeWords: ['щука', 'ящик'],
    analysisWords: ['щука', 'лещ'],
  },
  {
    letter: 'Ы', keyword: 'сыр',
    soundWords: ['сыр', 'дом', 'усы', 'кот', 'мышка', 'дыня'],
    positionWords: ['сыр', 'мышка', 'дыня', 'усы', 'часы'],
    readWords: ['сыр', 'усы', 'мышка', 'дыня', 'тыква', 'часы'],
    composeWords: ['сыр', 'усы'],
    analysisWords: ['сыр', 'дыня'],
  },
  {
    letter: 'Э', keyword: 'эскимо',
    soundWords: ['эхо', 'дом', 'эскимо', 'кот', 'этаж', 'поэт'],
    positionWords: ['эхо', 'эскимо', 'этаж', 'поэт', 'дуэт'],
    readWords: ['эхо', 'эскимо', 'этаж', 'поэт', 'дуэт'],
    composeWords: ['эскимо', 'этаж'],
    analysisWords: ['эхо', 'этаж'],
  },
  {
    letter: 'Ю', keyword: 'юла',
    soundWords: ['юла', 'дом', 'юбка', 'кот', 'ключ', 'люстра'],
    positionWords: ['юла', 'юбка', 'ключ', 'брюки', 'люстра'],
    readWords: ['юла', 'юбка', 'ключ', 'брюки', 'люстра', 'изюм'],
    composeWords: ['ключ', 'брюки'],
    analysisWords: ['ключ', 'изюм'],
  },
  {
    letter: 'Я', keyword: 'яблоко',
    soundWords: ['яблоко', 'дом', 'яма', 'кот', 'мяч', 'змея'],
    positionWords: ['яблоко', 'яма', 'мяч', 'моряк', 'змея'],
    readWords: ['яблоко', 'яма', 'мяч', 'змея', 'моряк', 'ягода'],
    composeWords: ['мяч', 'змея'],
    analysisWords: ['мяч', 'моряк'],
  },
];

/* ── Генераторы заданий ── */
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

/** Сетка 4×5 для задания «Найди и обведи все буквы»: 5 целевых, 15 других. */
export const bzLetterGrid = (letter) => {
  const cols = 5;
  const rows = 4;
  const rnd = mulberry32(hashCode(letter + '-find-grid'));
  const cells = new Array(cols * rows).fill(null);
  const targetPos = new Set();
  for (let row = 0; row < rows; row += 1) targetPos.add(row * cols + Math.floor(rnd() * cols));
  while (targetPos.size < 5) targetPos.add(Math.floor(rnd() * cols * rows));
  const pool = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ'.split('').filter((ch) => ch !== letter);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let p = 0;
  for (let i = 0; i < cells.length; i += 1) {
    cells[i] = targetPos.has(i) ? letter : pool[p++ % pool.length];
  }
  return cells;
};

/** Слоги для чтения: 10–12 слогов на лист (прямые и обратные). */
export const bzSyllables = (letter) => {
  if (BZ_VOWELS.includes(letter)) {
    if ('АОУЫЭ'.includes(letter)) {
      return 'ПВГСДШБФКЗТЖ'.split('').map((c) => {
        const v = letter === 'Ы' && (c === 'Ж' || c === 'Ш') ? 'И' : letter;
        return c + v;
      });
    }
    return 'ПВГСДБФКЗТМН'.split('').map((c) => c + letter);
  }
  if (letter === 'Й') return ['АЙ', 'ОЙ', 'УЙ', 'ЫЙ', 'ИЙ', 'ЭЙ'];
  if (BZ_PAIRED.includes(letter)) {
    const v = 'АОУЫИЭ'.split('');
    return [...v.map((x) => letter + x), ...v.map((x) => x + letter)];
  }
  if (BZ_ALWAYS_HARD.includes(letter)) {
    const v = (letter === 'Ц' ? 'АОУЫИЕ' : 'АОУИЕЁ').split('');
    return [...v.map((x) => letter + x), ...v.map((x) => x + letter)];
  }
  const dir = 'АУИЕЁ'.split('');
  const rev = 'АОУИЕЯ'.split('');
  return [...dir.map((x) => letter + x), ...rev.map((x) => x + letter)];
};

/** Перестановка букв для «Составь слово»: детерминированная и не равна слову. */
export const bzShuffledLetters = (word) => {
  const chars = word.toUpperCase().split('');
  if (chars.length < 2) return chars;
  const rnd = mulberry32(hashCode(word + '-shuffle'));
  let out = chars.slice();
  for (let attempt = 0; attempt < 12; attempt += 1) {
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.join('') !== chars.join('')) break;
  }
  if (out.join('') === chars.join('')) out = [...chars.slice(1), chars[0]];
  return out;
};

/** Позиционная раскладка: слово -> { pos, hardness } для заданий. */
const buildEntry = (raw) => {
  const letter = raw.letter;
  const kind = bzKind(letter);
  const hardness = bzHardness(letter);
  const r = RASKRASKI_BY_LETTER[letter];
  const soundWords = raw.soundWords.map((word) => {
    const has = bzLetterIndexes(word, letter).length > 0;
    let hard = null;
    if (has && hardness === 'both') hard = bzHardnessAt(word, letter);
    return { word, has, hard };
  });
  const positionWords = raw.positionWords.map((word) => ({
    word, pos: bzPosition(word, letter),
  }));
  let hardSoft = null;
  if (raw.hardSoft) {
    hardSoft = raw.hardSoft.map((word) => ({
      word, hard: bzHardnessAt(word, letter),
    }));
  }
  const readWords = raw.readWords.map((word) => ({ word }));
  const composeWords = raw.composeWords.map((word) => ({
    word, letters: bzShuffledLetters(word),
  }));
  const analysisWords = raw.analysisWords.map((word) => ({
    word, scheme: bzSoundScheme(word),
  }));
  return {
    letter,
    slug: raw.slug || slugOfLetter(letter),
    keyword: raw.keyword,
    charWord: raw.charWord || raw.keyword,
    kind,
    voiced: bzVoiced(letter),
    hardness,
    soundLabel: bzSoundLabel(letter),
    unit: bzUnit(letter),
    circleColor: bzCircleColor(letter),
    raskraskiId: letter === 'Ы' ? null : (r || {}).id || null,
    soundWords,
    positionWords,
    hardSoft,
    readWords,
    composeWords,
    analysisWords,
    syllables: bzSyllables(letter),
    grid: bzLetterGrid(letter),
  };
};

export const BUKVY_ZADANIYA = RAW.map(buildEntry);
export const BUKVY_BY_LETTER = Object.fromEntries(BUKVY_ZADANIYA.map((b) => [b.letter, b]));
export const BUKVY_BY_SLUG = Object.fromEntries(BUKVY_ZADANIYA.map((b) => [b.slug, b]));

/* ── Валидация данных при сборке ── */
export const validateBukvyZadaniya = () => {
  const seenLetters = new Set();
  const seenSlugs = new Set();
  const requireWord = (word, where) => {
    if (!BZ_WORDS[word]) throw new Error(`bukvy-zadaniya: нет слова «${word}» в словаре (${where})`);
    if (!/^[а-яё]+$/.test(word)) throw new Error(`bukvy-zadaniya: слово «${word}» не строчными буквами (${where})`);
  };
  for (const raw of RAW) {
    const letter = raw.letter;
    const where = `буква ${letter}`;
    if (!BZ_LETTERS.includes(letter)) throw new Error(`bukvy-zadaniya: буква «${letter}» не из списка 31`);
    if (seenLetters.has(letter)) throw new Error(`bukvy-zadaniya: буква «${letter}» повторяется`);
    seenLetters.add(letter);
    const ent = BUKVY_BY_LETTER[letter];
    if (seenSlugs.has(ent.slug)) throw new Error(`bukvy-zadaniya: slug «${ent.slug}» повторяется`);
    seenSlugs.add(ent.slug);
    if (!/^[a-z0-9-]+$/.test(ent.slug)) throw new Error(`bukvy-zadaniya: slug «${ent.slug}» не латиницей`);
    requireWord(raw.keyword, where + ' keyword');
    requireWord(ent.charWord, where + ' charWord');
    if (letter !== 'Ы' && !ent.raskraskiId) throw new Error(`bukvy-zadaniya: нет раскраски для ${letter}`);

    if (ent.soundWords.length !== 6) throw new Error(`bukvy-zadaniya: ${where}: в «есть звук» нужно 6 слов`);
    const present = ent.soundWords.filter((x) => x.has).length;
    if (present !== 4) throw new Error(`bukvy-zadaniya: ${where}: в «есть звук» должно быть 4 слова с буквой (сейчас ${present})`);
    for (const it of ent.soundWords) {
      requireWord(it.word, where + ' soundWords');
      if (ent.kind === 'consonant' && ent.hardness === 'both' && it.has && !it.hard) {
        throw new Error(`bukvy-zadaniya: ${where}: не определена твёрдость в «${it.word}»`);
      }
    }

    if (ent.positionWords.length !== 5) throw new Error(`bukvy-zadaniya: ${where}: в «место звука» нужно 5 слов`);
    for (const it of ent.positionWords) {
      requireWord(it.word, where + ' positionWords');
      if (!it.pos) throw new Error(`bukvy-zadaniya: ${where}: в «${it.word}» буква должна встречаться один раз`);
    }
    const posSet = new Set(ent.positionWords.map((x) => x.pos));
    if (posSet.size < 2) throw new Error(`bukvy-zadaniya: ${where}: в «место звука» только одна позиция`);

    if (ent.hardness === 'both') {
      if (!ent.hardSoft || ent.hardSoft.length !== 4) throw new Error(`bukvy-zadaniya: ${where}: для парного согласного нужно 4 слова «твёрдый/мягкий»`);
      const hardN = ent.hardSoft.filter((x) => x.hard === 'hard').length;
      if (hardN !== 2) throw new Error(`bukvy-zadaniya: ${where}: должно быть 2 твёрдых и 2 мягких слова`);
      for (const it of ent.hardSoft) {
        requireWord(it.word, where + ' hardSoft');
        if (!it.hard) throw new Error(`bukvy-zadaniya: ${where}: в «${it.word}» не определена твёрдость`);
      }
    } else if (ent.hardSoft) {
      throw new Error(`bukvy-zadaniya: ${where}: hardSoft только для парных согласных`);
    }

    if (ent.readWords.length < 5) throw new Error(`bukvy-zadaniya: ${where}: мало слов для чтения`);
    for (const it of ent.readWords) {
      requireWord(it.word, where + ' readWords');
      if (bzLetterIndexes(it.word, letter).length === 0) throw new Error(`bukvy-zadaniya: ${where}: слово «${it.word}» для чтения без буквы`);
    }

    if (ent.composeWords.length !== 2) throw new Error(`bukvy-zadaniya: ${where}: для «составь слово» нужно 2 слова`);
    for (const it of ent.composeWords) {
      requireWord(it.word, where + ' composeWords');
      if (it.word.length < 3 || it.word.length > 6) throw new Error(`bukvy-zadaniya: ${where}: слово «${it.word}» для составления не 3–6 букв`);
      if (bzLetterIndexes(it.word, letter).length === 0) throw new Error(`bukvy-zadaniya: ${where}: слово «${it.word}» для составления без буквы`);
      if (it.letters.join('') === it.word.toUpperCase()) throw new Error(`bukvy-zadaniya: ${where}: перестановка «${it.word}» совпала со словом`);
      if (it.letters.slice().sort().join('') !== it.word.toUpperCase().split('').sort().join('')) {
        throw new Error(`bukvy-zadaniya: ${where}: перестановка «${it.word}» не совпадает по буквам`);
      }
    }

    if (ent.analysisWords.length !== 2) throw new Error(`bukvy-zadaniya: ${where}: для звукобуквенного анализа нужно 2 слова`);
    for (const it of ent.analysisWords) {
      requireWord(it.word, where + ' analysisWords');
      if (!/^[а-яё]{3,5}$/.test(it.word)) throw new Error(`bukvy-zadaniya: ${where}: слово «${it.word}» для анализа не 3–5 букв`);
      if (/[ьъ]/.test(it.word)) throw new Error(`bukvy-zadaniya: ${where}: в слове «${it.word}» для анализа есть Ь/Ъ`);
      if (bzLetterIndexes(it.word, letter).length === 0) throw new Error(`bukvy-zadaniya: ${where}: слово «${it.word}» для анализа без буквы`);
      const w = it.word;
      for (let i = 0; i < w.length; i += 1) {
        if ('еёюя'.includes(w[i]) && (i === 0 || 'аеёиоуыэюя'.includes(w[i - 1]))) {
          throw new Error(`bukvy-zadaniya: ${where}: в слове «${it.word}» йотированная гласная в начале/после гласной — схема не совпадёт с числом букв`);
        }
      }
      if (it.scheme.length !== it.word.length) throw new Error(`bukvy-zadaniya: ${where}: схема «${it.word}» не по буквам`);
    }

    if (ent.syllables.length < 6) throw new Error(`bukvy-zadaniya: ${where}: мало слогов`);
    if (new Set(ent.syllables).size !== ent.syllables.length) throw new Error(`bukvy-zadaniya: ${where}: слоги повторяются`);
    for (const s of ent.syllables) {
      if (!/^[А-ЯЁ]{2}$/.test(s)) throw new Error(`bukvy-zadaniya: ${where}: слог «${s}» не из двух заглавных букв`);
    }

    if (ent.grid.length !== 20) throw new Error(`bukvy-zadaniya: ${where}: сетка не 4×5`);
    const targets = ent.grid.filter((c) => c === letter).length;
    if (targets !== 5) throw new Error(`bukvy-zadaniya: ${where}: в сетке ${targets} целевых букв вместо 5`);
  }
  if (BUKVY_ZADANIYA.length !== 31) throw new Error(`bukvy-zadaniya: листов ${BUKVY_ZADANIYA.length}, ожидалось 31`);
  return BUKVY_ZADANIYA;
};
