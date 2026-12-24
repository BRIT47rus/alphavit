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
// spot-it: запись есть у всех слов, кроме одного - `x-ray` («рентген»)
// остаётся asset: null и играет TTS ru-RU (запись владельцем не добавлена).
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
  ant: { ru: 'муравей', asset: require('../../assets/audio/ru/words/muravej.mp3') },
  apple: { ru: 'яблоко', asset: require('../../assets/audio/ru/words/yabloko.mp3') },
  apron: { ru: 'фартук', asset: require('../../assets/audio/ru/words/fartuk.mp3') },
  balloon: { ru: 'шарик', asset: require('../../assets/audio/ru/words/sharik.mp3') },
  ball: { ru: 'мяч', asset: require('../../assets/audio/ru/words/myach.mp3') },
  banana: { ru: 'банан', asset: require('../../assets/audio/ru/words/banan.mp3') },
  bear: { ru: 'медведь', asset: require('../../assets/audio/ru/words/medved.mp3') },
  bed: { ru: 'кровать', asset: require('../../assets/audio/ru/words/krovat.mp3') },
  berry: { ru: 'ягода', asset: require('../../assets/audio/ru/words/yagoda.mp3') },
  bird: { ru: 'птица', asset: require('../../assets/audio/ru/words/ptica.mp3') },
  boat: { ru: 'парусник', asset: require('../../assets/audio/ru/words/parusnik.mp3') },
  box: { ru: 'коробка', asset: require('../../assets/audio/ru/words/korobka.mp3') },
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
  earth: { ru: 'земля', asset: require('../../assets/audio/ru/words/zemlya.mp3') },
  egg: { ru: 'яйцо', asset: require('../../assets/audio/ru/words/yajtso.mp3') },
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
  heart: { ru: 'сердце', asset: require('../../assets/audio/ru/words/serdtse.mp3') },
  hedgehog: { ru: 'ёжик', asset: require('../../assets/audio/ru/words/ejik.mp3') },
  hen: { ru: 'курица', asset: require('../../assets/audio/ru/words/kurica.mp3') },
  house: { ru: 'дом', asset: require('../../assets/audio/ru/words/dom.mp3') },
  'ice-cream': { ru: 'мороженое', asset: require('../../assets/audio/ru/words/morojenoe.mp3') },
  igloo: { ru: 'иглу', asset: require('../../assets/audio/ru/words/iglu.mp3') },
  island: { ru: 'остров', asset: require('../../assets/audio/ru/words/ostrov.mp3') },
  jacket: { ru: 'куртка', asset: require('../../assets/audio/ru/words/kurtka.mp3') },
  jellyfish: { ru: 'медуза', asset: require('../../assets/audio/ru/words/meduza.mp3') },
  juice: { ru: 'сок', asset: require('../../assets/audio/ru/words/sok.mp3') },
  key: { ru: 'ключ', asset: require('../../assets/audio/ru/words/klyuch.mp3') },
  kite: { ru: 'воздушный змей', asset: require('../../assets/audio/ru/words/vozdushnyjzmey.mp3') },
  koala: { ru: 'коала', asset: require('../../assets/audio/ru/words/koala.mp3') },
  lantern: { ru: 'фонарь', asset: require('../../assets/audio/ru/words/fonar.mp3') },
  leaf: { ru: 'лист', asset: require('../../assets/audio/ru/words/list.mp3') },
  lemon: { ru: 'лимон', asset: require('../../assets/audio/ru/words/limon.mp3') },
  lion: { ru: 'лев', asset: require('../../assets/audio/ru/words/lev.mp3') },
  milk: { ru: 'молоко', asset: require('../../assets/audio/ru/words/moloko.mp3') },
  monkey: { ru: 'обезьяна', asset: require('../../assets/audio/ru/words/obezyana.mp3') },
  moon: { ru: 'луна', asset: require('../../assets/audio/ru/words/luna.mp3') },
  mouse: { ru: 'мышь', asset: require('../../assets/audio/ru/words/mysh.mp3') },
  mushroom: { ru: 'гриб', asset: require('../../assets/audio/ru/words/grib.mp3') },
  nest: { ru: 'гнездо', asset: require('../../assets/audio/ru/words/gnezdo.mp3') },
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
  question: { ru: 'вопрос', asset: require('../../assets/audio/ru/words/vopros.mp3') },
  queen: { ru: 'королева', asset: require('../../assets/audio/ru/words/koroleva.mp3') },
  quilt: { ru: 'одеяло', asset: require('../../assets/audio/ru/words/odeyalo.mp3') },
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
  snowman: { ru: 'снеговик', asset: require('../../assets/audio/ru/words/snegovik.mp3') },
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
  up: { ru: 'вверх', asset: require('../../assets/audio/ru/words/vverh.mp3') },
  umbrella: { ru: 'зонтик', asset: require('../../assets/audio/ru/words/zontik.mp3') },
  van: { ru: 'фургон', asset: require('../../assets/audio/ru/words/furgon.mp3') },
  violin: { ru: 'скрипка', asset: require('../../assets/audio/ru/words/skripka.mp3') },
  volcano: { ru: 'вулкан', asset: require('../../assets/audio/ru/words/vulkan.mp3') },
  whale: { ru: 'кит', asset: require('../../assets/audio/ru/words/kit.mp3') },
  water: { ru: 'вода', asset: require('../../assets/audio/ru/words/voda.mp3') },
  watermelon: { ru: 'арбуз', asset: require('../../assets/audio/ru/words/arbuz.mp3') },
  window: { ru: 'окно', asset: require('../../assets/audio/ru/words/okno.mp3') },
  wolf: { ru: 'волк', asset: require('../../assets/audio/ru/words/volk.mp3') },
  xylophone: { ru: 'ксилофон', asset: require('../../assets/audio/ru/words/ksilofon.mp3') },
  yak: { ru: 'як', asset: require('../../assets/audio/ru/words/yak.mp3') },
  'yo-yo': { ru: 'йо-йо', asset: require('../../assets/audio/ru/words/yoyo.mp3') },
  yogurt: { ru: 'йогурт', asset: require('../../assets/audio/ru/words/yogurt.mp3') },
  zebra: { ru: 'зебра', asset: require('../../assets/audio/ru/words/zebra.mp3') },
  zoo: { ru: 'зоопарк', asset: require('../../assets/audio/ru/words/zoopark.mp3') },
  zucchini: { ru: 'кабачок', asset: require('../../assets/audio/ru/words/kabachok.mp3') },
};

/**
 * Длительности записей переводов в мс (перенос ffprobe-замеров русской
 * азбуки; файлы те же). Нет слова - TTS-оценка на стороне вызывающего.
 */
export const RU_TRANSLATION_DURATIONS_MS: Record<string, number> = {
  basketball: 1000, // ru/words/basketbol.mp3 0.960
  cherry: 850, // vishnya.mp3 0.836
  helicopter: 1000, // vertolet.mp3 0.960
  kiwi: 800, // kivi.mp3 0.758
  motorbike: 1150, // motocikl.mp3 1.120
  paints: 1000, // kraski.mp3 0.960
  peach: 950, // persik.mp3 0.914
  police: 950, // policiya.mp3 0.914
  strawberry: 950, // klubnika.mp3 0.914
  taxi: 800, // taksi.mp3 0.758
  teddy: 850, // mishka.mp3 0.836
  tulip: 950, // tyulpan.mp3 0.914
  airplane: 950, // samolet.mp3 0.914
  apple: 950, // yabloko.mp3 0.914
  ball: 700, // myach.mp3 0.679
  balloon: 1000, // sharik.mp3 0.960
  banana: 700, // banan.mp3 0.679
  bear: 650, // medved.mp3 0.601
  bed: 1150, // krovat.mp3 1.120
  berry: 700, // yagoda.mp3 0.679
  bird: 700, // ptica.mp3 0.679
  boat: 1000, // parusnik.mp3 0.960
  bread: 800, // hleb.mp3 0.758
  brush: 850, // shetka.mp3 0.836
  bus: 1100, // avtobus.mp3 1.071
  butterfly: 1000, // babochka.mp3 0.960
  cake: 850, // tort.mp3 0.836
  camera: 1100, // fotoapparat.mp3 1.071
  car: 1100, // mashina.mp3 1.071
  carrot: 1000, // morkov.mp3 0.960
  cat: 650, // kot.mp3 0.601
  chair: 1150, // stul.mp3 1.120
  cheese: 800, // syr.mp3 0.758
  chick: 1000, // cyplenok.mp3 0.960
  clock: 850, // chasy.mp3 0.836
  cloud: 1000, // oblako.mp3 0.960
  cow: 1000, // korova.mp3 0.960
  dog: 950, // sobaka.mp3 0.914
  dolphin: 700, // delfin.mp3 0.679
  door: 550, // dver.mp3 0.522
  daisy: 1000, // romashka.mp3 0.960
  duck: 800, // utka.mp3 0.758
  elephant: 850, // slon.mp3 0.836
  fish: 700, // ryba.mp3 0.679
  flag: 1000, // flag.mp3 0.960
  flower: 1000, // cvetok.mp3 0.960
  forest: 700, // les.mp3 0.679
  fox: 800, // lisa.mp3 0.758
  frog: 1000, // lyagushka.mp3 0.960
  gift: 950, // podarok.mp3 0.914
  giraffe: 850, // jiraf.mp3 0.836
  goat: 950, // koza.mp3 0.914
  grapes: 800, // vinograd.mp3 0.758
  hat: 850, // shapka.mp3 0.836
  hedgehog: 800, // ejik.mp3 0.758
  hen: 950, // kurica.mp3 0.914
  house: 800, // dom.mp3 0.758
  'ice-cream': 1150, // morojenoe.mp3 1.120
  koala: 700, // koala.mp3 0.679
  lantern: 950, // fonar.mp3 0.914
  lemon: 700, // limon.mp3 0.679
  lion: 1750, // lev.mp3 1.724
  milk: 1000, // moloko.mp3 0.960
  monkey: 1100, // obezyana.mp3 1.071
  moon: 800, // luna.mp3 0.758
  mouse: 800, // mysh.mp3 0.758
  mushroom: 700, // grib.mp3 0.679
  nose: 700, // nos.mp3 0.679
  nut: 700, // oreh.mp3 0.679
  octopus: 950, // osminog.mp3 0.914
  orange: 1000, // apelsin.mp3 0.960
  owl: 1000, // sova.mp3 0.960
  panda: 700, // panda.mp3 0.679
  penguin: 950, // pingvin.mp3 0.914
  phone: 800, // telefon.mp3 0.758
  pig: 1000, // svinka.mp3 0.960
  pizza: 1000, // picca.mp3 0.960
  rainbow: 850, // raduga.mp3 0.836
  rain: 550, // dojd.mp3 0.522
  rabbit: 800, // krolik.mp3 0.758
  river: 1450, // reka.mp3 1.411
  robot: 650, // robot.mp3 0.601
  rocket: 700, // raketa.mp3 - значение карты русской азбуки (650)
  sea: 950, // more.mp3 0.914
  squirrel: 700, // belka.mp3 0.679
  snake: 950, // zmeya.mp3 0.914
  snow: 1250, // sneg.mp3 1.228
  snail: 850, // ulitka.mp3 0.836
  star: 1100, // zvezda.mp3 1.071
  sun: 950, // solnce.mp3 0.914
  tiger: 700, // tiger.mp3 0.679
  train: 1000, // poezd.mp3 0.960
  tractor: 950, // traktor.mp3 0.914
  tree: 800, // derevo.mp3 0.758
  turkey: 700, // induk.mp3 0.679
  turtle: 1000, // cherepaha.mp3 0.960
  unicorn: 1100, // edinorog.mp3 1.071
  umbrella: 650, // zontik.mp3 0.601
  water: 1000, // voda.mp3 0.960
  watermelon: 1100, // arbuz.mp3 1.071
  whale: 650, // kit.mp3 0.601
  window: 700, // okno.mp3 0.679
  wolf: 1000, // volk.mp3 0.960
  'yo-yo': 800, // yoyo.mp3 0.758
  yogurt: 700, // yogurt.mp3 0.679
  zebra: 800, // zebra.mp3 0.758
  // Волна 2026-12-24: 27 переводов подключены записями (24 новых + 3 из bukvi/words)
  ant: 900, // 0.880
  apron: 1000, // 0.960
  box: 800, // 0.800
  earth: 800, // 0.800
  egg: 800, // 0.800
  heart: 900, // 0.880
  igloo: 750, // 0.720
  island: 800, // 0.800
  jacket: 750, // 0.720
  jellyfish: 1000, // 0.960
  juice: 800, // 0.800
  key: 650, // 0.640
  kite: 1450, // 1.440
  leaf: 650, // 0.640
  nest: 900, // 0.880
  question: 900, // 0.880
  queen: 1000, // 0.960
  quilt: 1050, // 1.040
  snowman: 1000, // 0.960
  up: 1000, // 0.960
  van: 800, // 0.800
  violin: 1000, // 0.960
  volcano: 1050, // 1.040
  xylophone: 1050, // 1.040
  yak: 650, // 0.640
  zoo: 1000, // 0.960
  zucchini: 900, // 0.880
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
