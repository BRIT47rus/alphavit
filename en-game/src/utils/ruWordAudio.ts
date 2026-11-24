// ─────────────────────────────────────────────────────────
// Русские переводы английских слов (задача владельца 2026-11-24,
// экран missing-letter EN): после английского слова звучит его
// перевод на русском — ЗАПИСЬЮ из русской азбуки
// (assets/audio/bukvi/words/, файлы скопированы 1:1 в
// en-game/assets/audio/ru/words/, 48 штук — покрытие пазлов полное).
//
// Ключ карты — английское слово в нижнем регистре (нормализация
// в getRuTranslation: trim + lowercase). Значение — asset-модуль
// mp3 и русский текст (для TTS-фолбэка ru-RU, если файл вдруг
// пропадёт).
//
// Если у нового английского слова записи перевода нет — добавить
// слово в en-game/docs/TRANSLATIONS.md (раздел «Нужно записать»)
// и завести mp3-файл владельца в assets/audio/ru/words/;
// до записи играет TTS ru-RU по полю `ru` — но у слов без записи
// в карте поля нет, поэтому в карте НУЖНО завести строку с текстом
// и asset: null, а файл подключить позже (см. TRANSLATIONS.md).
//
// Длительности — ffprobe русской азбуки (src/utils/letterAudio.ts,
// замеры 2026-10-29…2026-11-03, округление вверх до 50 мс);
// файлы скопированы без изменений, значения переносим как есть.
// ─────────────────────────────────────────────────────────

export type RuTranslation = {
  /** Русское слово (текст TTS-фолбэка и данных). */
  ru: string;
  /** Asset-модуль mp3 (require) или null — записи ещё нет. */
  asset: number | null;
};

export const RU_TRANSLATION_AUDIO: Record<string, RuTranslation> = {
  airplane: { ru: 'самолёт', asset: require('../../assets/audio/ru/words/samolet.mp3') },
  apple: { ru: 'яблоко', asset: require('../../assets/audio/ru/words/yabloko.mp3') },
  banana: { ru: 'банан', asset: require('../../assets/audio/ru/words/banan.mp3') },
  bear: { ru: 'медведь', asset: require('../../assets/audio/ru/words/medved.mp3') },
  bed: { ru: 'кровать', asset: require('../../assets/audio/ru/words/krovat.mp3') },
  bird: { ru: 'птица', asset: require('../../assets/audio/ru/words/ptica.mp3') },
  bread: { ru: 'хлеб', asset: require('../../assets/audio/ru/words/hleb.mp3') },
  cake: { ru: 'торт', asset: require('../../assets/audio/ru/words/tort.mp3') },
  carrot: { ru: 'морковь', asset: require('../../assets/audio/ru/words/morkov.mp3') },
  car: { ru: 'машина', asset: require('../../assets/audio/ru/words/mashina.mp3') },
  cat: { ru: 'кот', asset: require('../../assets/audio/ru/words/kot.mp3') },
  chair: { ru: 'стул', asset: require('../../assets/audio/ru/words/stul.mp3') },
  cheese: { ru: 'сыр', asset: require('../../assets/audio/ru/words/syr.mp3') },
  cloud: { ru: 'облако', asset: require('../../assets/audio/ru/words/oblako.mp3') },
  dog: { ru: 'собака', asset: require('../../assets/audio/ru/words/sobaka.mp3') },
  door: { ru: 'дверь', asset: require('../../assets/audio/ru/words/dver.mp3') },
  duck: { ru: 'утка', asset: require('../../assets/audio/ru/words/utka.mp3') },
  elephant: { ru: 'слон', asset: require('../../assets/audio/ru/words/slon.mp3') },
  forest: { ru: 'лес', asset: require('../../assets/audio/ru/words/les.mp3') },
  fox: { ru: 'лиса', asset: require('../../assets/audio/ru/words/lisa.mp3') },
  frog: { ru: 'лягушка', asset: require('../../assets/audio/ru/words/lyagushka.mp3') },
  giraffe: { ru: 'жираф', asset: require('../../assets/audio/ru/words/jiraf.mp3') },
  goat: { ru: 'коза', asset: require('../../assets/audio/ru/words/koza.mp3') },
  hen: { ru: 'курица', asset: require('../../assets/audio/ru/words/kurica.mp3') },
  house: { ru: 'дом', asset: require('../../assets/audio/ru/words/dom.mp3') },
  milk: { ru: 'молоко', asset: require('../../assets/audio/ru/words/moloko.mp3') },
  monkey: { ru: 'обезьяна', asset: require('../../assets/audio/ru/words/obezyana.mp3') },
  moon: { ru: 'луна', asset: require('../../assets/audio/ru/words/luna.mp3') },
  mouse: { ru: 'мышь', asset: require('../../assets/audio/ru/words/mysh.mp3') },
  owl: { ru: 'сова', asset: require('../../assets/audio/ru/words/sova.mp3') },
  panda: { ru: 'панда', asset: require('../../assets/audio/ru/words/panda.mp3') },
  phone: { ru: 'телефон', asset: require('../../assets/audio/ru/words/telefon.mp3') },
  pizza: { ru: 'пицца', asset: require('../../assets/audio/ru/words/picca.mp3') },
  rainbow: { ru: 'радуга', asset: require('../../assets/audio/ru/words/raduga.mp3') },
  rabbit: { ru: 'кролик', asset: require('../../assets/audio/ru/words/krolik.mp3') },
  river: { ru: 'река', asset: require('../../assets/audio/ru/words/reka.mp3') },
  robot: { ru: 'робот', asset: require('../../assets/audio/ru/words/robot.mp3') },
  rocket: { ru: 'ракета', asset: require('../../assets/audio/ru/words/raketa.mp3') },
  snake: { ru: 'змея', asset: require('../../assets/audio/ru/words/zmeya.mp3') },
  snow: { ru: 'снег', asset: require('../../assets/audio/ru/words/sneg.mp3') },
  star: { ru: 'звезда', asset: require('../../assets/audio/ru/words/zvezda.mp3') },
  sun: { ru: 'солнце', asset: require('../../assets/audio/ru/words/solnce.mp3') },
  tiger: { ru: 'тигр', asset: require('../../assets/audio/ru/words/tiger.mp3') },
  train: { ru: 'поезд', asset: require('../../assets/audio/ru/words/poezd.mp3') },
  watermelon: { ru: 'арбуз', asset: require('../../assets/audio/ru/words/arbuz.mp3') },
  window: { ru: 'окно', asset: require('../../assets/audio/ru/words/okno.mp3') },
  wolf: { ru: 'волк', asset: require('../../assets/audio/ru/words/volk.mp3') },
  zebra: { ru: 'зебра', asset: require('../../assets/audio/ru/words/zebra.mp3') },
};

/**
 * Длительности записей переводов в мс (перенос ffprobe-замеров русской
 * азбуки; файлы те же). Нет слова — TTS-оценка на стороне вызывающего.
 */
export const RU_TRANSLATION_DURATIONS_MS: Record<string, number> = {
  airplane: 900, // samolet.mp3 0.880
  apple: 900, // yabloko.mp3 0.880
  banana: 650, // banan.mp3 0.640
  bear: 600, // medved.mp3 0.560
  bed: 1150, // krovat.mp3 1.120
  bird: 650, // ptica.mp3 0.640
  bread: 750, // hleb.mp3 0.720
  cake: 800, // tort.mp3 0.800
  carrot: 1000, // morkov.mp3 0.960
  car: 1050, // mashina.mp3 1.040
  cat: 600, // kot.mp3 0.560
  chair: 1150, // stul.mp3 1.120
  cheese: 750, // syr.mp3 0.720
  cloud: 1000, // oblako.mp3 0.960
  dog: 900, // sobaka.mp3 0.880
  door: 500, // dver.mp3 0.480
  duck: 750, // utka.mp3 0.720
  elephant: 800, // slon.mp3 0.800
  forest: 650, // les.mp3 0.640
  fox: 750, // lisa.mp3 0.720
  frog: 1000, // lyagushka.mp3 0.960
  giraffe: 800, // jiraf.mp3 0.789
  goat: 900, // koza.mp3 0.880
  hen: 900, // kurica.mp3 0.880
  house: 750, // dom.mp3 0.720
  milk: 1000, // moloko.mp3 0.960
  monkey: 1050, // obezyana.mp3 1.040
  moon: 750, // luna.mp3 0.720
  mouse: 750, // mysh.mp3 0.720
  owl: 1000, // sova.mp3 0.960
  panda: 650, // panda.mp3 0.640
  phone: 750, // telefon.mp3 0.720
  pizza: 1000, // picca.mp3 0.960
  rainbow: 800, // raduga.mp3 0.800
  rabbit: 750, // krolik.mp3 0.720
  river: 1400, // reka.mp3 1.360
  robot: 600, // robot.mp3 0.560
  rocket: 650, // raketa.mp3 — значение карты русской азбуки (650)
  snake: 900, // zmeya.mp3 0.880
  snow: 1200, // sneg.mp3 1.200
  star: 1050, // zvezda.mp3 1.040
  sun: 900, // solnce.mp3 0.880
  tiger: 650, // tiger.mp3 0.640
  train: 1000, // poezd.mp3 0.960
  watermelon: 1050, // arbuz.mp3 1.040
  window: 650, // okno.mp3 0.640
  wolf: 1000, // volk.mp3 0.960
  zebra: 750, // zebra.mp3 0.720
};

/** Ключ карты: английское слово — нижний регистр, без краевых пробелов. */
function normalizeEnKey(enWord: string): string {
  return enWord.trim().toLowerCase();
}

/** Перевод EN-слова (запись + текст) или null — слова нет в карте. */
export function getRuTranslation(enWord: string): RuTranslation | null {
  return RU_TRANSLATION_AUDIO[normalizeEnKey(enWord)] ?? null;
}

/**
 * Длительность записи перевода в мс. Нет записи в карте — грубая TTS-оценка
 * (~130 мс/символ, минимум 700), нет слова в карте — 0 (перевода нет вовсе).
 */
export function getRuTranslationDuration(enWord: string): number {
  const key = normalizeEnKey(enWord);
  const entry = RU_TRANSLATION_AUDIO[key];
  if (!entry) return 0;
  if (entry.asset === null) {
    return Math.max(700, entry.ru.length * 130);
  }
  return RU_TRANSLATION_DURATIONS_MS[key] ?? Math.max(700, entry.ru.length * 130);
}
