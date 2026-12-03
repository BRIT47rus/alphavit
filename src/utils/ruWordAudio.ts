// ─────────────────────────────────────────────────────────
// Русские переводы английских слов (EN-режим общей сборки; задача
// владельца 2026-11-24, экраны missing-letter, game, draw-letter,
// snake, spot-it): после английского слова звучит его перевод на
// русском - ЗАПИСЬЮ из русской азбуки. Файлы - копия 1:1 записей
// русской азбуки (assets/audio/bukvi/words/, «не переименовывать»),
// для трёх слов, которых в азбуке нет (basketbol/kraski/policiya),
// файлы взяты из en-game/assets/audio/ru/words/ и лежат в
// assets/audio/ru/words/. Карта покрывает весь пул LETTER_WORDS
// (игра «Найди букву»), пазлы missing-letter, слова змейки и сцены
// spot-it: у 28 слов записи перевода нет - asset null, играет TTS
// ru-RU, слова перечислены в en-game/docs/TRANSLATIONS.md
// («Нужно записать»).
//
// Ключ карты - английское слово в нижнем регистре (нормализация
// в getRuTranslation: trim + lowercase, пробелы → дефис). Значение -
// asset-модуль mp3 и русский текст (для TTS-фолбэка ru-RU, если
// файла вдруг пропадёт).
//
// Если у нового английского слова записи перевода нет - добавить
// слово в en-game/docs/TRANSLATIONS.md (раздел «Нужно записать»)
// и завести mp3-файл владельца в assets/audio/ru/words/;
// до записи играет TTS ru-RU по полю `ru` - но у слов без записи
// в карте поля нет, поэтому в карте НУЖНО завести строку с текстом
// и asset: null, а файл подключить позже (см. TRANSLATIONS.md).
//
// Длительности - ffprobe русской азбуки (src/utils/letterAudio.ts,
// замеры 2026-10-29…2026-11-03, округление вверх до 50 мс);
// файлы скопированы без изменений, значения переносим как есть.
// ─────────────────────────────────────────────────────────

export type RuTranslation = {
  /** Русское слово (текст TTS-фолбэка и данных). */
  ru: string;
  /** Asset-модуль mp3 (require) или null - записи ещё нет. */
  asset: number | null;
};

export const RU_TRANSLATION_AUDIO: Record<string, RuTranslation> = {
  basketball: { ru: 'баскетбол', asset: require('../../assets/audio/ru/words/basketbol.mp3') },
  cherry: { ru: 'вишня', asset: require('../../assets/audio/ru/words/vishnya.mp3') },
  helicopter: { ru: 'вертолёт', asset: require('../../assets/audio/ru/words/vertolet.mp3') },
  kiwi: { ru: 'киви', asset: require('../../assets/audio/ru/words/kivi.mp3') },
  motorbike: { ru: 'мотоцикл', asset: require('../../assets/audio/ru/words/motocikl.mp3') },
  paints: { ru: 'краски', asset: require('../../assets/audio/ru/words/kraski.mp3') },
  peach: { ru: 'персик', asset: require('../../assets/audio/ru/words/persik.mp3') },
  police: { ru: 'полиция', asset: require('../../assets/audio/ru/words/policiya.mp3') },
  strawberry: { ru: 'клубника', asset: require('../../assets/audio/ru/words/klubnika.mp3') },
  taxi: { ru: 'такси', asset: require('../../assets/audio/ru/words/taksi.mp3') },
  teddy: { ru: 'мишка', asset: require('../../assets/audio/ru/words/mishka.mp3') },
  tulip: { ru: 'тюльпан', asset: require('../../assets/audio/ru/words/tyulpan.mp3') },
  airplane: { ru: 'самолёт', asset: require('../../assets/audio/ru/words/samolet.mp3') },
  ant: { ru: 'муравей', asset: null },
  apple: { ru: 'яблоко', asset: require('../../assets/audio/ru/words/yabloko.mp3') },
  apron: { ru: 'фартук', asset: null },
  balloon: { ru: 'шарик', asset: require('../../assets/audio/ru/words/sharik.mp3') },
  ball: { ru: 'мяч', asset: require('../../assets/audio/ru/words/myach.mp3') },
  banana: { ru: 'банан', asset: require('../../assets/audio/ru/words/banan.mp3') },
  bear: { ru: 'медведь', asset: require('../../assets/audio/ru/words/medved.mp3') },
  bed: { ru: 'кровать', asset: require('../../assets/audio/ru/words/krovat.mp3') },
  berry: { ru: 'ягода', asset: require('../../assets/audio/ru/words/yagoda.mp3') },
  bird: { ru: 'птица', asset: require('../../assets/audio/ru/words/ptica.mp3') },
  boat: { ru: 'парусник', asset: require('../../assets/audio/ru/words/parusnik.mp3') },
  box: { ru: 'коробка', asset: null },
  bread: { ru: 'хлеб', asset: require('../../assets/audio/ru/words/hleb.mp3') },
  brush: { ru: 'щётка', asset: require('../../assets/audio/ru/words/shetka.mp3') },
  bus: { ru: 'автобус', asset: require('../../assets/audio/ru/words/avtobus.mp3') },
  butterfly: { ru: 'бабочка', asset: require('../../assets/audio/ru/words/babochka.mp3') },
  cake: { ru: 'торт', asset: require('../../assets/audio/ru/words/tort.mp3') },
  camera: { ru: 'фотоаппарат', asset: require('../../assets/audio/ru/words/fotoapparat.mp3') },
  car: { ru: 'машина', asset: require('../../assets/audio/ru/words/mashina.mp3') },
  carrot: { ru: 'морковь', asset: require('../../assets/audio/ru/words/morkov.mp3') },
  cat: { ru: 'кот', asset: require('../../assets/audio/ru/words/kot.mp3') },
  chair: { ru: 'стул', asset: require('../../assets/audio/ru/words/stul.mp3') },
  cheese: { ru: 'сыр', asset: require('../../assets/audio/ru/words/syr.mp3') },
  chick: { ru: 'цыплёнок', asset: require('../../assets/audio/ru/words/cyplenok.mp3') },
  clock: { ru: 'часы', asset: require('../../assets/audio/ru/words/chasy.mp3') },
  cloud: { ru: 'облако', asset: require('../../assets/audio/ru/words/oblako.mp3') },
  cow: { ru: 'корова', asset: require('../../assets/audio/ru/words/korova.mp3') },
  dog: { ru: 'собака', asset: require('../../assets/audio/ru/words/sobaka.mp3') },
  dolphin: { ru: 'дельфин', asset: require('../../assets/audio/ru/words/delfin.mp3') },
  door: { ru: 'дверь', asset: require('../../assets/audio/ru/words/dver.mp3') },
  daisy: { ru: 'ромашка', asset: require('../../assets/audio/ru/words/romashka.mp3') },
  duck: { ru: 'утка', asset: require('../../assets/audio/ru/words/utka.mp3') },
  earth: { ru: 'земля', asset: null },
  egg: { ru: 'яйцо', asset: null },
  elephant: { ru: 'слон', asset: require('../../assets/audio/ru/words/slon.mp3') },
  fish: { ru: 'рыба', asset: require('../../assets/audio/ru/words/ryba.mp3') },
  flag: { ru: 'флаг', asset: require('../../assets/audio/ru/words/flag.mp3') },
  flower: { ru: 'цветок', asset: require('../../assets/audio/ru/words/cvetok.mp3') },
  forest: { ru: 'лес', asset: require('../../assets/audio/ru/words/les.mp3') },
  fox: { ru: 'лиса', asset: require('../../assets/audio/ru/words/lisa.mp3') },
  frog: { ru: 'лягушка', asset: require('../../assets/audio/ru/words/lyagushka.mp3') },
  gift: { ru: 'подарок', asset: require('../../assets/audio/ru/words/podarok.mp3') },
  giraffe: { ru: 'жираф', asset: require('../../assets/audio/ru/words/jiraf.mp3') },
  goat: { ru: 'коза', asset: require('../../assets/audio/ru/words/koza.mp3') },
  grapes: { ru: 'виноград', asset: require('../../assets/audio/ru/words/vinograd.mp3') },
  hat: { ru: 'шапка', asset: require('../../assets/audio/ru/words/shapka.mp3') },
  heart: { ru: 'сердце', asset: null },
  hedgehog: { ru: 'ёжик', asset: require('../../assets/audio/ru/words/ejik.mp3') },
  hen: { ru: 'курица', asset: require('../../assets/audio/ru/words/kurica.mp3') },
  house: { ru: 'дом', asset: require('../../assets/audio/ru/words/dom.mp3') },
  'ice-cream': { ru: 'мороженое', asset: require('../../assets/audio/ru/words/morojenoe.mp3') },
  igloo: { ru: 'иглу', asset: null },
  island: { ru: 'остров', asset: null },
  jacket: { ru: 'куртка', asset: null },
  jellyfish: { ru: 'медуза', asset: null },
  juice: { ru: 'сок', asset: null },
  key: { ru: 'ключ', asset: null },
  kite: { ru: 'воздушный змей', asset: null },
  koala: { ru: 'коала', asset: require('../../assets/audio/ru/words/koala.mp3') },
  lantern: { ru: 'фонарь', asset: require('../../assets/audio/ru/words/fonar.mp3') },
  leaf: { ru: 'лист', asset: null },
  lemon: { ru: 'лимон', asset: require('../../assets/audio/ru/words/limon.mp3') },
  lion: { ru: 'лев', asset: require('../../assets/audio/ru/words/lev.mp3') },
  milk: { ru: 'молоко', asset: require('../../assets/audio/ru/words/moloko.mp3') },
  monkey: { ru: 'обезьяна', asset: require('../../assets/audio/ru/words/obezyana.mp3') },
  moon: { ru: 'луна', asset: require('../../assets/audio/ru/words/luna.mp3') },
  mouse: { ru: 'мышь', asset: require('../../assets/audio/ru/words/mysh.mp3') },
  mushroom: { ru: 'гриб', asset: require('../../assets/audio/ru/words/grib.mp3') },
  nest: { ru: 'гнездо', asset: null },
  nose: { ru: 'нос', asset: require('../../assets/audio/ru/words/nos.mp3') },
  nut: { ru: 'орех', asset: require('../../assets/audio/ru/words/oreh.mp3') },
  octopus: { ru: 'осьминог', asset: require('../../assets/audio/ru/words/osminog.mp3') },
  orange: { ru: 'апельсин', asset: require('../../assets/audio/ru/words/apelsin.mp3') },
  owl: { ru: 'сова', asset: require('../../assets/audio/ru/words/sova.mp3') },
  panda: { ru: 'панда', asset: require('../../assets/audio/ru/words/panda.mp3') },
  penguin: { ru: 'пингвин', asset: require('../../assets/audio/ru/words/pingvin.mp3') },
  phone: { ru: 'телефон', asset: require('../../assets/audio/ru/words/telefon.mp3') },
  pig: { ru: 'свинка', asset: require('../../assets/audio/ru/words/svinka.mp3') },
  pizza: { ru: 'пицца', asset: require('../../assets/audio/ru/words/picca.mp3') },
  question: { ru: 'вопрос', asset: null },
  queen: { ru: 'королева', asset: null },
  quilt: { ru: 'одеяло', asset: null },
  rainbow: { ru: 'радуга', asset: require('../../assets/audio/ru/words/raduga.mp3') },
  rain: { ru: 'дождь', asset: require('../../assets/audio/ru/words/dojd.mp3') },
  rabbit: { ru: 'кролик', asset: require('../../assets/audio/ru/words/krolik.mp3') },
  river: { ru: 'река', asset: require('../../assets/audio/ru/words/reka.mp3') },
  robot: { ru: 'робот', asset: require('../../assets/audio/ru/words/robot.mp3') },
  rocket: { ru: 'ракета', asset: require('../../assets/audio/ru/words/raketa.mp3') },
  'x-ray': { ru: 'рентген', asset: null },
  sea: { ru: 'море', asset: require('../../assets/audio/ru/words/more.mp3') },
  squirrel: { ru: 'белка', asset: require('../../assets/audio/ru/words/belka.mp3') },
  snake: { ru: 'змея', asset: require('../../assets/audio/ru/words/zmeya.mp3') },
  snow: { ru: 'снег', asset: require('../../assets/audio/ru/words/sneg.mp3') },
  snowman: { ru: 'снеговик', asset: null },
  snail: { ru: 'улитка', asset: require('../../assets/audio/ru/words/ulitka.mp3') },
  star: { ru: 'звезда', asset: require('../../assets/audio/ru/words/zvezda.mp3') },
  sun: { ru: 'солнце', asset: require('../../assets/audio/ru/words/solnce.mp3') },
  tiger: { ru: 'тигр', asset: require('../../assets/audio/ru/words/tiger.mp3') },
  train: { ru: 'поезд', asset: require('../../assets/audio/ru/words/poezd.mp3') },
  tractor: { ru: 'трактор', asset: require('../../assets/audio/ru/words/traktor.mp3') },
  turkey: { ru: 'индюк', asset: require('../../assets/audio/ru/words/induk.mp3') },
  tree: { ru: 'дерево', asset: require('../../assets/audio/ru/words/derevo.mp3') },
  turtle: { ru: 'черепаха', asset: require('../../assets/audio/ru/words/cherepaha.mp3') },
  unicorn: { ru: 'единорог', asset: require('../../assets/audio/ru/words/edinorog.mp3') },
  up: { ru: 'вверх', asset: null },
  umbrella: { ru: 'зонтик', asset: require('../../assets/audio/ru/words/zontik.mp3') },
  van: { ru: 'фургон', asset: null },
  violin: { ru: 'скрипка', asset: null },
  volcano: { ru: 'вулкан', asset: null },
  whale: { ru: 'кит', asset: require('../../assets/audio/ru/words/kit.mp3') },
  water: { ru: 'вода', asset: require('../../assets/audio/ru/words/voda.mp3') },
  watermelon: { ru: 'арбуз', asset: require('../../assets/audio/ru/words/arbuz.mp3') },
  window: { ru: 'окно', asset: require('../../assets/audio/ru/words/okno.mp3') },
  wolf: { ru: 'волк', asset: require('../../assets/audio/ru/words/volk.mp3') },
  xylophone: { ru: 'ксилофон', asset: null },
  yak: { ru: 'як', asset: null },
  'yo-yo': { ru: 'йо-йо', asset: require('../../assets/audio/ru/words/yoyo.mp3') },
  yogurt: { ru: 'йогурт', asset: require('../../assets/audio/ru/words/yogurt.mp3') },
  zebra: { ru: 'зебра', asset: require('../../assets/audio/ru/words/zebra.mp3') },
  zoo: { ru: 'зоопарк', asset: null },
  zucchini: { ru: 'кабачок', asset: null },
};

/**
 * Длительности записей переводов в мс (перенос ffprobe-замеров русской
 * азбуки; файлы те же). Нет слова - TTS-оценка на стороне вызывающего.
 */
export const RU_TRANSLATION_DURATIONS_MS: Record<string, number> = {
  basketball: 1000, // ru/words/basketbol.mp3 0.960
  cherry: 800, // vishnya.mp3 0.800
  helicopter: 1000, // vertolet.mp3 0.960
  kiwi: 750, // kivi.mp3 0.720
  motorbike: 1150, // motocikl.mp3 1.120
  paints: 1000, // kraski.mp3 0.960
  peach: 900, // persik.mp3 0.880
  police: 900, // policiya.mp3 0.880
  strawberry: 900, // klubnika.mp3 0.880
  taxi: 750, // taksi.mp3 0.720
  teddy: 800, // mishka.mp3 0.800
  tulip: 900, // tyulpan.mp3 0.880
  airplane: 900, // samolet.mp3 0.880
  apple: 900, // yabloko.mp3 0.880
  ball: 650, // myach.mp3 0.640
  balloon: 1000, // sharik.mp3 0.960
  banana: 650, // banan.mp3 0.640
  bear: 600, // medved.mp3 0.560
  bed: 1150, // krovat.mp3 1.120
  berry: 650, // yagoda.mp3 0.640
  bird: 650, // ptica.mp3 0.640
  boat: 1000, // parusnik.mp3 0.960
  bread: 750, // hleb.mp3 0.720
  brush: 800, // shetka.mp3 0.800
  bus: 1050, // avtobus.mp3 1.040
  butterfly: 1000, // babochka.mp3 0.960
  cake: 800, // tort.mp3 0.800
  camera: 1050, // fotoapparat.mp3 1.040
  car: 1050, // mashina.mp3 1.040
  carrot: 1000, // morkov.mp3 0.960
  cat: 600, // kot.mp3 0.560
  chair: 1150, // stul.mp3 1.120
  cheese: 750, // syr.mp3 0.720
  chick: 1000, // cyplenok.mp3 0.960
  clock: 800, // chasy.mp3 0.800
  cloud: 1000, // oblako.mp3 0.960
  cow: 1000, // korova.mp3 0.960
  dog: 900, // sobaka.mp3 0.880
  dolphin: 650, // delfin.mp3 0.640
  door: 500, // dver.mp3 0.480
  daisy: 1000, // romashka.mp3 0.960
  duck: 750, // utka.mp3 0.720
  elephant: 800, // slon.mp3 0.800
  fish: 650, // ryba.mp3 0.640
  flag: 1000, // flag.mp3 0.960
  flower: 1000, // cvetok.mp3 0.960
  forest: 650, // les.mp3 0.640
  fox: 750, // lisa.mp3 0.720
  frog: 1000, // lyagushka.mp3 0.960
  gift: 900, // podarok.mp3 0.880
  giraffe: 800, // jiraf.mp3 0.789
  goat: 900, // koza.mp3 0.880
  grapes: 750, // vinograd.mp3 0.720
  hat: 800, // shapka.mp3 0.800
  hedgehog: 750, // ejik.mp3 0.720
  hen: 900, // kurica.mp3 0.880
  house: 750, // dom.mp3 0.720
  'ice-cream': 1150, // morojenoe.mp3 1.120
  koala: 650, // koala.mp3 0.640
  lantern: 900, // fonar.mp3 0.880
  lemon: 650, // limon.mp3 0.640
  lion: 1700, // lev.mp3 1.680
  milk: 1000, // moloko.mp3 0.960
  monkey: 1050, // obezyana.mp3 1.040
  moon: 750, // luna.mp3 0.720
  mouse: 750, // mysh.mp3 0.720
  mushroom: 650, // grib.mp3 0.640
  nose: 650, // nos.mp3 0.640
  nut: 650, // oreh.mp3 0.640
  octopus: 900, // osminog.mp3 0.880
  orange: 1000, // apelsin.mp3 0.960
  owl: 1000, // sova.mp3 0.960
  panda: 650, // panda.mp3 0.640
  penguin: 900, // pingvin.mp3 0.880
  phone: 750, // telefon.mp3 0.720
  pig: 1000, // svinka.mp3 0.960
  pizza: 1000, // picca.mp3 0.960
  rainbow: 800, // raduga.mp3 0.800
  rain: 500, // dojd.mp3 0.480
  rabbit: 750, // krolik.mp3 0.720
  river: 1400, // reka.mp3 1.360
  robot: 600, // robot.mp3 0.560
  rocket: 650, // raketa.mp3 - значение карты русской азбуки (650)
  sea: 900, // more.mp3 0.880
  squirrel: 650, // belka.mp3 0.640
  snake: 900, // zmeya.mp3 0.880
  snow: 1200, // sneg.mp3 1.200
  snail: 800, // ulitka.mp3 0.800
  star: 1050, // zvezda.mp3 1.040
  sun: 900, // solnce.mp3 0.880
  tiger: 650, // tiger.mp3 0.640
  train: 1000, // poezd.mp3 0.960
  tractor: 900, // traktor.mp3 0.880
  tree: 750, // derevo.mp3 0.720
  turkey: 650, // induk.mp3 0.640
  turtle: 1000, // cherepaha.mp3 0.960
  unicorn: 1050, // edinorog.mp3 1.040
  umbrella: 600, // zontik.mp3 0.560
  water: 1000, // voda.mp3 0.960
  watermelon: 1050, // arbuz.mp3 1.040
  whale: 600, // kit.mp3 0.560
  window: 650, // okno.mp3 0.640
  wolf: 1000, // volk.mp3 0.960
  'yo-yo': 750, // yoyo.mp3 0.720
  yogurt: 650, // yogurt.mp3 0.640
  zebra: 750, // zebra.mp3 0.720
};

/** Ключ карты: EN-слово - нижний регистр, пробелы → дефис
 * (конвенция letterAudio: «Ice cream» → 'ice-cream', «X-ray» → 'x-ray'). */
function normalizeEnKey(enWord: string): string {
  return enWord.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Перевод EN-слова (запись + текст) или null - слова нет в карте. */
export function getRuTranslation(enWord: string): RuTranslation | null {
  return RU_TRANSLATION_AUDIO[normalizeEnKey(enWord)] ?? null;
}

/**
 * Длительность записи перевода в мс. Нет записи (asset null) - грубая
 * TTS-оценка (~130 мс/символ, минимум 700), нет слова в карте - 0
 * (перевода нет вовсе).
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
