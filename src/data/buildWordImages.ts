/**
 * Карта «слово → картинка» для игры «Собери слово» (build-word, волна
 * 2026-11-16): слова пула, у которых нет картинки в LETTER_VARIANTS, но есть
 * выделенный webp в assets/images/words (79 старых + 35 новых, волны
 * 2026-11-09/13). Полный резолвер - getBuildWordImage: сначала эта карта,
 * затем общий findWordImage (LETTER_VARIANTS), иначе null → эмодзи-фолбэк.
 *
 * ТОЛЬКО статические require(): Metro не умеет динамических путей с шаблонной
 * строкой ни на web, ни на native. Имена файлов - нижний регистр, латиница
 * (транслит), сверены с диском 2026-11-16.
 */
import type { WordImage } from '../utils/wordImages';
import { findWordImage } from '../utils/wordImages';

/** Ключи - ТОЧНЫЕ text из BUILD_WORDS (data/buildWords.ts) или слова-картинки
 *  «Ребусов» (data/rebuses.ts), верхний регистр. */
export const BUILD_WORD_IMAGES: Record<string, WordImage> = {
  МЯЧ: require('../../assets/images/words/myach.webp'),
  СЫР: require('../../assets/images/words/syr.webp'),
  ЛУНА: require('../../assets/images/words/luna.webp'),
  ЛИСА: require('../../assets/images/words/lisa.webp'),
  МОРКОВЬ: require('../../assets/images/words/morkov.webp'),
  ПОЕЗД: require('../../assets/images/words/poezd.webp'),
  КРОЛИК: require('../../assets/images/words/krolik.webp'),
  МАШИНА: require('../../assets/images/words/mashina.webp'),
  КУРИЦА: require('../../assets/images/words/kurica.webp'),
  КАРТИНА: require('../../assets/images/words/kartina.webp'),
  // «Ребусы» (2026-12-15): элементы без картинки в алфавите (KIT/ЁЖ от
  // владельца, webp 1024×1024, ~22/32 КБ); до этого были эмодзи 🐳/🦔
  КИТ: require('../../assets/images/words/kit.webp'),
  ЁЖ: require('../../assets/images/words/ezh.webp'),
  // «Ребусы» (2026-12-23): сгенерированные webp вместо эмодзи ☕/🐂/👃
  ЧАЙ: require('../../assets/images/words/chay.webp'),
  ВОЛ: require('../../assets/images/words/vol.webp'),
  НОС: require('../../assets/images/words/nos.webp'),
  // «Собери слово» / «Паровозик звуков» (2026-12-23): закрываем оставшиеся
  // эмодзи-фолбэки волны 2 (MOЛОКО уже было сгенерировано в волне 1).
  КОШКА: require('../../assets/images/words/koshka.webp'),
  РОЗА: require('../../assets/images/words/roza.webp'),
  ВИШНЯ: require('../../assets/images/words/vishnya.webp'),
  ЛОЖКА: require('../../assets/images/words/lozhka.webp'),
  ЧАШКА: require('../../assets/images/words/chashka.webp'),
  ЗИМА: require('../../assets/images/words/zima.webp'),
  ГРУША: require('../../assets/images/words/grusha.webp'),
  ПЧЕЛА: require('../../assets/images/words/pchela.webp'),
  ЛЯГУШКА: require('../../assets/images/words/lyagushka.webp'),
  ПОДАРОК: require('../../assets/images/words/podarok.webp'),
  ЕЛЬ: require('../../assets/images/words/el.webp'),
  МОЛОКО: require('../../assets/images/words/moloko.webp'),
  // «Паровозик звуков»: готовые webp из assets/images/words, которых не было
  // в LETTER_VARIANTS (плюс сгенерированные УХО/СУП/ПЕРСИК/ШАРФ/ПЁС).
  ВОДА: require('../../assets/images/words/voda.webp'),
  УТКА: require('../../assets/images/words/utka.webp'),
  УХО: require('../../assets/images/words/uho.webp'),
  СНЕГ: require('../../assets/images/words/sneg.webp'),
  ГОРА: require('../../assets/images/words/gora.webp'),
  СТУЛ: require('../../assets/images/words/stul.webp'),
  СУП: require('../../assets/images/words/sup.webp'),
  ПАРОВОЗ: require('../../assets/images/words/poezd.webp'),
  ЛЕС: require('../../assets/images/words/les.webp'),
  ПЁС: require('../../assets/images/words/pes.webp'),
  ПЕРСИК: require('../../assets/images/words/persik.webp'),
  ШАРФ: require('../../assets/images/words/sharf.webp'),
  // Общие картинки для «Пузырей», «3 в ряд» и «Мемори» (2026-12-23, волна 3).
  // Готовые webp из assets/images/words и логопедических папок:
  АВТОБУС: require('../../assets/images/words/avtobus.webp'),
  БЕЛКА: require('../../assets/images/words/belka.webp'),
  ДВЕРЬ: require('../../assets/images/words/dver.webp'),
  ЗВЕЗДА: require('../../assets/images/words/zvezda.webp'),
  КОЗА: require('../../assets/images/words/koza.webp'),
  КРОВАТЬ: require('../../assets/images/words/krovat.webp'),
  ОКНО: require('../../assets/images/words/okno.webp'),
  ПАНДА: require('../../assets/images/words/panda.webp'),
  ПАРУСНИК: require('../../assets/images/words/parusnik.webp'),
  ПИЦЦА: require('../../assets/images/words/picca.webp'),
  ПТИЦА: require('../../assets/images/words/ptica.webp'),
  РАДУГА: require('../../assets/images/words/raduga.webp'),
  СВИНКА: require('../../assets/images/words/svinka.webp'),
  СОЛНЦЕ: require('../../assets/images/words/solnce.webp'),
  ФЛАГ: require('../../assets/images/words/flag.webp'),
  ШАРИК: require('../../assets/images/words/sh2.webp'),
  МИШКА: require('../../assets/images/words/m2.webp'),
  МАРТЫШКА: require('../../assets/images/words/obezyana.webp'),
  КЛУБНИКА: require('../../assets/images/words/yagoda.webp'),
  ЗЕМЛЯНИКА: require('../../assets/images/words/yagoda.webp'),
  ЧЕРЕШНЯ: require('../../assets/images/words/vishnya.webp'),
  ЯГОДА: require('../../assets/images/words/yagoda.webp'),
  БАРАБАН: require('../../assets/images/logopediya/paroli/baraban.webp'),
  ИВА: require('../../assets/images/logopediya/volshebnaya-bukva/iva.webp'),
  РАК: require('../../assets/images/logopediya/volshebnaya-bukva/rak.webp'),
  ТРАВА: require('../../assets/images/logopediya/paroli/trava.webp'),
  // Сгенерированные webp волны 3:
  АИСТ: require('../../assets/images/words/aist.webp'),
  ОРЕХ: require('../../assets/images/words/orehi.webp'),
  ТУЧИ: require('../../assets/images/words/tucha.webp'),
  ХОМЯК: require('../../assets/images/words/homyak.webp'),
  ЩЕНОК: require('../../assets/images/words/shchenok.webp'),
  ЭТАЖ: require('../../assets/images/words/etazh.webp'),
  АСТРА: require('../../assets/images/words/astra.webp'),
  ВОРОНА: require('../../assets/images/words/vorona.webp'),
  ГНОМ: require('../../assets/images/words/gnom.webp'),
  ДЯТЕЛ: require('../../assets/images/words/dyatel.webp'),
  ЕЖЕВИКА: require('../../assets/images/words/ezhevika.webp'),
  ЗОНТИК: require('../../assets/images/words/zontik.webp'),
  'ЙО-ЙО': require('../../assets/images/words/yoyo.webp'),
  ФУТБОЛ: require('../../assets/images/words/futbol.webp'),
  ХВОСТ: require('../../assets/images/words/hvost.webp'),
  ЦАПЛЯ: require('../../assets/images/words/tsaplya.webp'),
  ШОКОЛАД: require('../../assets/images/words/shokolad.webp'),
  КОНЬКИ: require('../../assets/images/words/konki.webp'),
  АПЕЛЬСИН: require('../../assets/images/words/apelsin.webp'),
  КИВИ: require('../../assets/images/words/kivi.webp'),
  ТАКСИ: require('../../assets/images/words/taksi.webp'),
  ПОЛИЦИЯ: require('../../assets/images/words/politsiya.webp'),
  КОРАБЛЬ: require('../../assets/images/words/korabl.webp'),
  БАСКЕТБОЛ: require('../../assets/images/words/basketbol.webp'),
  КРАСКИ: require('../../assets/images/words/kraski.webp'),
  ТЮЛЬПАН: require('../../assets/images/words/tyulpan.webp'),
  МОТОЦИКЛ: require('../../assets/images/words/mototsikl.webp'),
};

/**
 * Картинка слова для карточки «Собери слово» (native asset id / web URI) или
 * null - рисуем эмодзи (поле `emoji` у слова). Дедуп-кэш findWordImage уже
 * внутри; отдельный кэш не нужен - вызовов на кадр единицы.
 */
export function getBuildWordImage(word: string): WordImage | null {
  const direct = BUILD_WORD_IMAGES[word] ?? BUILD_WORD_IMAGES[word.toUpperCase()];
  if (direct !== undefined) return direct;
  return findWordImage(word);
}
