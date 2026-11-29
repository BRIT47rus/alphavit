/**
 * «Словарные слова» - база слов по классам начальной школы.
 *
 * Формат записи: `+` перед буквой помечает «опасную» букву (ту, которую
 * нельзя проверить правилом и которую ребёнок должен запомнить). Например:
 *   `к+ор+ова` → слово «корова», опасные буквы - обе «о».
 *   `здрав+ствуйте` → опасная непроизносимая «в».
 *
 * Разметка выбрана вместо индексов: список длинный, а `+` невозможно
 * «съехать» при правке слова. Парсер ниже один раз при загрузке модуля
 * превращает разметку в `word` + `tricky` (индексы букв).
 *
 * Слова разложены по классам по школьной программе («Школа России» /
 * Канакина): 1 класс - послебукварный словарь; 2 и 3 класс - сводные списки
 * УМК; 4 класс - списки «автобус/путешествие/металл...» (a-school, slonum) +
 * примеры из ТЗ владельца. Слово живёт в ОДНОМ классе (первое каноническое
 * появление); несколько источников повторяют слова в соседних классах - это
 * нормально для тренировки, но в базе дубли исключены. Сверено с открытими
 * списками 2026-11-29; точный учебник у каждой школы свой, поэтому список
 * тренировочный, а не «единственно верный».
 */

export type VocabGrade = 1 | 2 | 3 | 4;
/** 0 - слово добавлено самим пользователем в «Моей подборке». */
export type VocabGradeOrCustom = VocabGrade | 0;

export type VocabWord = {
  /** Стабильный id: `g1-корова` или `custom-...`. */
  id: string;
  /** Слово строчными буквами, «ё» сохраняется. */
  word: string;
  grade: VocabGradeOrCustom;
  /** Индексы «опасных» букв в `word` (0-based). */
  tricky: number[];
  /** true - слово добавлено пользователем (хранится в AsyncStorage). */
  custom?: boolean;
};

type RawWord = { grade: VocabGrade; marked: string };

const RAW_WORDS: RawWord[] = [
  // ─── 1 класс (послебукварный словарь) ──────────────────
  { grade: 1, marked: 'в+ор+обей' },
  { grade: 1, marked: 'в+ор+она' },
  { grade: 1, marked: 'с+об+ака' },
  { grade: 1, marked: 'к+ор+ова' },
  { grade: 1, marked: 'м+ол+око' },
  { grade: 1, marked: 'п+енал' },
  { grade: 1, marked: 'к+ар+андаш' },
  { grade: 1, marked: '+ученик' },
  { grade: 1, marked: 'учен+ица' },
  { grade: 1, marked: 'клас+с' },
  { grade: 1, marked: 'т+етрадь' },
  { grade: 1, marked: 'с+ор+ока' },
  { grade: 1, marked: 'за+яц' },
  { grade: 1, marked: 'м+едведь' },
  { grade: 1, marked: 'л+ис+ица' },
  { grade: 1, marked: 'п+етух' },
  { grade: 1, marked: 'р+ебята' },
  { grade: 1, marked: 'рус+ский' },
  { grade: 1, marked: '+язык' },
  { grade: 1, marked: 'здрав+ствуйте' },
  { grade: 1, marked: 'сп+асибо' },
  { grade: 1, marked: 'п+ож+алуйста' },
  { grade: 1, marked: '+учитель' },
  { grade: 1, marked: 'д+еревня' },
  { grade: 1, marked: 'п+альто' },
  { grade: 1, marked: 'вес+ело' },
  { grade: 1, marked: 'х+ор+ошо' },

  // ─── 2 класс ───────────────────────────────────────────
  { grade: 2, marked: '+алфавит' },
  { grade: 2, marked: '+апрель' },
  { grade: 2, marked: 'б+ерёза' },
  { grade: 2, marked: 'быстр+о' },
  { grade: 2, marked: 'вдру+г' },
  { grade: 2, marked: 'вет+ер' },
  { grade: 2, marked: 'д+орога' },
  { grade: 2, marked: 'к+апуста' },
  { grade: 2, marked: 'к+оньки' },
  { grade: 2, marked: 'л+опата' },
  { grade: 2, marked: 'л+ягушка' },
  { grade: 2, marked: 'м+орковь' },
  { grade: 2, marked: '+одежда' },
  { grade: 2, marked: 'п+осуда' },
  { grade: 2, marked: 'ябл+око' },
  { grade: 2, marked: 'в+округ' },
  { grade: 2, marked: 'в+оскресенье' },
  { grade: 2, marked: 'гор+од' },
  { grade: 2, marked: 'дев+очка' },
  { grade: 2, marked: 'д+екабрь' },
  { grade: 2, marked: 'д+орогой' },
  { grade: 2, marked: 'з+авод' },
  { grade: 2, marked: 'з+емляника' },
  { grade: 2, marked: '+извините' },
  { grade: 2, marked: 'кв+артира' },
  { grade: 2, marked: 'к+ино' },
  { grade: 2, marked: 'л+егко' },
  { grade: 2, marked: 'м+агазин' },
  { grade: 2, marked: 'м+алина' },
  { grade: 2, marked: 'м+етро' },
  { grade: 2, marked: 'м+олоток' },
  { grade: 2, marked: 'н+оябрь' },
  { grade: 2, marked: '+обед' },
  { grade: 2, marked: 'облак+о' },
  { grade: 2, marked: '+октябрь' },
  { grade: 2, marked: 'п+есок' },
  { grade: 2, marked: 'п+омидор' },
  { grade: 2, marked: 'п+онедельник' },
  { grade: 2, marked: 'пр+ощай' },
  { grade: 2, marked: 'р+абочий' },
  { grade: 2, marked: 'с+ентябрь' },
  { grade: 2, marked: 'ст+акан' },
  { grade: 2, marked: 'ст+олица' },
  { grade: 2, marked: 'суб+бота' },
  { grade: 2, marked: 'ср+еда' },
  { grade: 2, marked: 'т+оварищ' },
  { grade: 2, marked: 'т+опор' },
  { grade: 2, marked: 'ул+ица' },
  { grade: 2, marked: 'ур+ожай' },
  { grade: 2, marked: 'ф+евраль' },
  { grade: 2, marked: 'х+оккей' },
  { grade: 2, marked: 'ч+етверг' },
  { grade: 2, marked: 'щ+авель' },
  { grade: 2, marked: '+экскурсия' },
  { grade: 2, marked: '+январь' },
  { grade: 2, marked: 'с+евер' },
  { grade: 2, marked: 'мес+яц' },
  { grade: 2, marked: 'уж+ин' },
  { grade: 2, marked: 'д+о свидания' },
  // Канонические 2 класс, добавлены при сверке (2026-11-29)
  { grade: 2, marked: 'к+артина' },
  { grade: 2, marked: 'м+ашина' },
  { grade: 2, marked: 'м+ороз' },
  { grade: 2, marked: 'н+арод' },
  { grade: 2, marked: 'р+абота' },
  { grade: 2, marked: 'с+егодня' },
  { grade: 2, marked: '+отец' },
  { grade: 2, marked: 'д+ежурный' },
  { grade: 2, marked: '+иней' },
  { grade: 2, marked: 'м+ебель' },
  { grade: 2, marked: 'м+етель' },
  { grade: 2, marked: 'м+осква' },
  { grade: 2, marked: 'об+езьяна' },
  { grade: 2, marked: 'пл+аток' },
  { grade: 2, marked: 'р+одина' },
  { grade: 2, marked: 'с+апоги' },
  { grade: 2, marked: 'с+ахар' },
  { grade: 2, marked: 'с+коро' },
  { grade: 2, marked: 'с+негирь' },
  { grade: 2, marked: 'учи+тельница' },
  { grade: 2, marked: 'ф+амилия' },
  { grade: 2, marked: 'ябл+оня' },
  { grade: 2, marked: 'яг+ода' },
  { grade: 2, marked: 'ж+ёлтый' },

  // ─── 3 класс ───────────────────────────────────────────
  { grade: 3, marked: '+автомобиль' },
  { grade: 3, marked: '+адрес' },
  { grade: 3, marked: '+аллея' },
  { grade: 3, marked: '+аппетит' },
  { grade: 3, marked: 'б+агаж' },
  { grade: 3, marked: 'б+еседа' },
  { grade: 3, marked: 'библи+отека' },
  { grade: 3, marked: 'б+олото' },
  { grade: 3, marked: 'в+агон' },
  { grade: 3, marked: 'в+окзал' },
  { grade: 3, marked: 'в+осток' },
  { grade: 3, marked: 'вч+ера' },
  { grade: 3, marked: 'г+ерой' },
  { grade: 3, marked: 'г+орох' },
  { grade: 3, marked: 'г+оризонт' },
  { grade: 3, marked: 'ж+ивотное' },
  { grade: 3, marked: '+инженер' },
  { grade: 3, marked: 'к+алендарь' },
  { grade: 3, marked: 'к+артофель' },
  { grade: 3, marked: 'к+илограмм' },
  { grade: 3, marked: 'к+оллектив' },
  { grade: 3, marked: 'к+омпот' },
  { grade: 3, marked: 'к+омпьютер' },
  { grade: 3, marked: 'к+онверт' },
  { grade: 3, marked: 'к+орабль' },
  { grade: 3, marked: 'к+орзина' },
  { grade: 3, marked: 'к+остёр' },
  { grade: 3, marked: 'лес+тница' },
  { grade: 3, marked: 'м+едленно' },
  { grade: 3, marked: '+огород' },
  { grade: 3, marked: '+огурец' },
  { grade: 3, marked: '+однажды' },
  { grade: 3, marked: '+орех' },
  { grade: 3, marked: '+осина' },
  { grade: 3, marked: 'п+обеда' },
  { grade: 3, marked: 'п+ортрет' },
  { grade: 3, marked: 'праз+дник' },
  { grade: 3, marked: 'пр+ивет' },
  { grade: 3, marked: 'пр+ирода' },
  { grade: 3, marked: 'пр+офессия' },
  { grade: 3, marked: 'р+акета' },
  { grade: 3, marked: 'р+асстояние' },
  { grade: 3, marked: 'р+исунок' },
  { grade: 3, marked: 'р+омашка' },
  { grade: 3, marked: 'с+алют' },
  { grade: 3, marked: 'с+амолёт' },
  { grade: 3, marked: 'св+обода' },
  { grade: 3, marked: 'с+ирень' },
  { grade: 3, marked: 'с+олдат' },
  { grade: 3, marked: 'с+олома' },
  { grade: 3, marked: 'с+очинение' },
  { grade: 3, marked: 'т+арелка' },
  { grade: 3, marked: 'тв+орог' },
  { grade: 3, marked: 'т+елефон' },
  { grade: 3, marked: 'тр+амвай' },
  { grade: 3, marked: 'ч+увство' },
  { grade: 3, marked: 'ш+оссе' },
  { grade: 3, marked: 'ш+офёр' },
  { grade: 3, marked: 'г+азета' },
  { grade: 3, marked: 'ж+елезо' },
  { grade: 3, marked: 'к+аникулы' },
  { grade: 3, marked: 'к+омбайн' },
  { grade: 3, marked: 'м+иллион' },
  { grade: 3, marked: 'н+азад' },
  { grade: 3, marked: 'пр+авительство' },
  { grade: 3, marked: 'пр+едседатель' },
  { grade: 3, marked: 'пр+екрасный' },
  { grade: 3, marked: 'р+ешение' },
  { grade: 3, marked: 'р+оссия' },
  { grade: 3, marked: '+издалека' },
  { grade: 3, marked: 'дв+енадцать' },
  { grade: 3, marked: 'ж+елать' },
  { grade: 3, marked: 'б+огатство' },
  { grade: 3, marked: 'б+отинки' },
  // Канонические 3 класс, добавлены при сверке (2026-11-29)
  { grade: 3, marked: '+аптека' },
  { grade: 3, marked: 'б+ерег' },
  { grade: 3, marked: 'в+ин+егрет' },
  { grade: 3, marked: 'вм+есте' },
  { grade: 3, marked: 'в+осемь' },
  { grade: 3, marked: 'вт+орник' },
  { grade: 3, marked: 'гв+оздика' },
  { grade: 3, marked: 'г+орячий' },
  { grade: 3, marked: 'завтр+ак' },
  { grade: 3, marked: 'з+апад' },
  { grade: 3, marked: 'з+аря' },
  { grade: 3, marked: 'к+омната' },
  { grade: 3, marked: 'к+осмос' },
  { grade: 3, marked: 'л+агерь' },
  { grade: 3, marked: '+овощи' },
  { grade: 3, marked: '+овёс' },
  { grade: 3, marked: '+од+уванчик' },
  { grade: 3, marked: 'п+етрушка' },
  { grade: 3, marked: 'п+ирог' },
  { grade: 3, marked: 'пл+атформа' },
  { grade: 3, marked: 'п+отом' },
  { grade: 3, marked: 'п+оэт' },
  { grade: 3, marked: 'пш+еница' },
  { grade: 3, marked: 'пятн+ица' },
  { grade: 3, marked: 'р+астение' },
  { grade: 3, marked: 'ря+бина' },
  { grade: 3, marked: 'с+оловей' },
  { grade: 3, marked: 'тр+актор' },
  { grade: 3, marked: 'тр+оллейбус' },
  { grade: 3, marked: 'ф+утбол' },
  { grade: 3, marked: 'ч+етыре' },
  { grade: 3, marked: 'к+осмонавт' },
  { grade: 3, marked: 'кр+овать' },
  { grade: 3, marked: 'ок+оло' },
  { grade: 3, marked: 'п+огода' },

  // ─── 4 класс ───────────────────────────────────────────
  { grade: 4, marked: '+аккуратно' },
  { grade: 4, marked: 'б+илет' },
  { grade: 4, marked: 'в+елосипед' },
  { grade: 4, marked: 'в+олшебник' },
  { grade: 4, marked: 'вп+ереди' },
  { grade: 4, marked: 'г+ореть' },
  { grade: 4, marked: 'д+иректор' },
  { grade: 4, marked: 'к+илометр' },
  { grade: 4, marked: 'к+оллекция' },
  { grade: 4, marked: 'к+омандир' },
  { grade: 4, marked: 'м+еталл' },
  { grade: 4, marked: 'п+ассажир' },
  { grade: 4, marked: 'пут+ешествие' },
  { grade: 4, marked: '+электричество' },
  { grade: 4, marked: '+автобус' },
  { grade: 4, marked: '+агроном' },
  { grade: 4, marked: 'вд+али' },
  { grade: 4, marked: 'в+езде' },
  { grade: 4, marked: 'в+ет+еран' },
  { grade: 4, marked: 'в+икторина' },
  { grade: 4, marked: 'вл+аделец' },
  { grade: 4, marked: 'вп+ервые' },
  { grade: 4, marked: 'г+осударство' },
  { grade: 4, marked: 'д+окумент' },
  { grade: 4, marked: 'ж+елание' },
  { grade: 4, marked: 'з+абота' },
  { grade: 4, marked: 'з+адача' },
  { grade: 4, marked: 'з+ащита' },
  { grade: 4, marked: '+извес+тный' },
  { grade: 4, marked: '+интересный' },
  { grade: 4, marked: 'к+абинет' },
  { grade: 4, marked: 'кв+артал' },
  { grade: 4, marked: 'кол+окол' },
  { grade: 4, marked: 'к+оманда' },
  { grade: 4, marked: 'кр+асота' },
  { grade: 4, marked: 'м+аршрут' },
  { grade: 4, marked: 'м+едаль' },
  { grade: 4, marked: 'м+ечта' },
  { grade: 4, marked: 'м+ол+одец' },
  { grade: 4, marked: 'м+узей' },
  { grade: 4, marked: 'н+аселение' },
  { grade: 4, marked: 'н+астроение' },
  { grade: 4, marked: '+обещание' },
  { grade: 4, marked: '+огромный' },
  { grade: 4, marked: '+опасный' },
  { grade: 4, marked: '+оружие' },
  { grade: 4, marked: '+основа' },
  { grade: 4, marked: 'п+ейзаж' },
  { grade: 4, marked: 'п+ериод' },
  { grade: 4, marked: 'п+ортфель' },
  { grade: 4, marked: 'п+оступок' },
  { grade: 4, marked: 'пр+едмет' },
  { grade: 4, marked: 'пр+ивычка' },
  { grade: 4, marked: 'пр+иключение' },
  { grade: 4, marked: 'пр+оцент' },
  { grade: 4, marked: 'р+азговор' },
  { grade: 4, marked: 'р+ассказ' },
  { grade: 4, marked: 'р+езультат' },
  { grade: 4, marked: 'р+екорд' },
  { grade: 4, marked: 'р+емонт' },
  { grade: 4, marked: 'р+еспублика' },
  { grade: 4, marked: 'с+екрет' },
  { grade: 4, marked: 'с+игнал' },
  { grade: 4, marked: 'с+обытие' },
  { grade: 4, marked: 'с+овет' },
  { grade: 4, marked: 'со+лнце' },
  { grade: 4, marked: 'с+оревн+ование' },
  { grade: 4, marked: 'спр+аведливость' },
  { grade: 4, marked: 'ст+адион' },
  { grade: 4, marked: 'ст+арание' },
  { grade: 4, marked: 'ст+екло' },
  { grade: 4, marked: 'стр+аница' },
  { grade: 4, marked: 'т+алант' },
  { grade: 4, marked: 'т+еатр' },
  { grade: 4, marked: 'т+емп+ература' },
  { grade: 4, marked: 'т+ерритория' },
  { grade: 4, marked: 'тр+адиция' },
  { grade: 4, marked: 'тр+енировка' },
  { grade: 4, marked: 'уб+еждение' },
  { grade: 4, marked: '+уверенность' },
  { grade: 4, marked: '+уд+овольствие' },
  { grade: 4, marked: '+ун+иверситет' },
  { grade: 4, marked: '+ур+авнение' },
  { grade: 4, marked: 'ф+антазия' },
  { grade: 4, marked: 'ф+игура' },
  { grade: 4, marked: 'х+арактер' },
  { grade: 4, marked: 'х+озяйство' },
  { grade: 4, marked: 'ч+ел+овек' },
  { grade: 4, marked: 'ч+емпион' },
  { grade: 4, marked: 'ч+удеса' },
  { grade: 4, marked: '+эксперимент' },
  { grade: 4, marked: '+энергия' },
  // Канонические 4 класс, добавлены при сверке (2026-11-29)
  { grade: 4, marked: 'к+остюм' },
  { grade: 4, marked: 'сл+ева' },
  { grade: 4, marked: 'спр+ава' },
  { grade: 4, marked: 'нал+ево' },
  { grade: 4, marked: 'напр+аво' },
  { grade: 4, marked: 'ф+иолетовый' },
  { grade: 4, marked: 'кап+итан' },
  { grade: 4, marked: 'д+ельфин' },
  { grade: 4, marked: 'к+онфеты' },
  { grade: 4, marked: 'к+онцерт' },
  { grade: 4, marked: 'кр+оссворд' },
  { grade: 4, marked: 'св+итер' },
  { grade: 4, marked: 'см+ородина' },
  { grade: 4, marked: 'сер+ебро' },
  { grade: 4, marked: 'к+оридор' },
  { grade: 4, marked: 'ис+тина' },
];

/** Разбирает `к+ор+ова` в `{ word: 'корова', tricky: [1, 3] }`. */
export function parseMarkedWord(marked: string): { word: string; tricky: number[] } {
  let word = '';
  const tricky: number[] = [];
  for (let i = 0; i < marked.length; i += 1) {
    const ch = marked[i];
    if (ch === '+') {
      const next = marked[i + 1];
      if (!next) throw new Error(`[vocabWords] «+» в конце слова: ${marked}`);
      tricky.push(word.length);
      word += next;
      i += 1;
    } else {
      word += ch;
    }
  }
  return { word, tricky };
}

function makeId(grade: VocabGrade, word: string): string {
  return `g${grade}-${word}`;
}

export const VOCAB_WORDS: VocabWord[] = RAW_WORDS.map(({ grade, marked }) => {
  const { word, tricky } = parseMarkedWord(marked);
  return {
    id: makeId(grade, word),
    word,
    grade,
    tricky,
  };
});

export const VOCAB_BY_GRADE: Record<VocabGrade, VocabWord[]> = {
  1: VOCAB_WORDS.filter((w) => w.grade === 1),
  2: VOCAB_WORDS.filter((w) => w.grade === 2),
  3: VOCAB_WORDS.filter((w) => w.grade === 3),
  4: VOCAB_WORDS.filter((w) => w.grade === 4),
};

export const VOCAB_BY_ID: Record<string, VocabWord> = Object.fromEntries(
  VOCAB_WORDS.map((w) => [w.id, w]),
);

export const VOCAB_GRADES: VocabGrade[] = [1, 2, 3, 4];

export const VOCAB_GRADE_LABELS: Record<VocabGradeOrCustom, string> = {
  0: 'Мои слова',
  1: '1 класс',
  2: '2 класс',
  3: '3 класс',
  4: '4 класс',
};

/** Заголовок класса для карточки и бейджа. */
export function vocabGradeLabel(grade: VocabGradeOrCustom): string {
  return VOCAB_GRADE_LABELS[grade];
}

/** Первая буква заглавная, остальные как есть (для показа слова ребёнку). */
export function capitalizeWord(word: string): string {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}
