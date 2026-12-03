// ─────────────────────────────────────────────────────────
import { LETTER_AUDIO_EN, WORD_AUDIO_EN, EN_LETTER_DURATIONS_MS, EN_WORD_DURATIONS_MS } from './letterAudioEn';
// Аудиофайлы: имена букв (assets/audio/bukvi/) и слова
// (assets/audio/bukvi/words/) - как их произносит TTS в
// `LETTER_VARIANTS[letter].sound` / `[...].word` (data/alphabet.ts).
// Если буквы/слова нет в картах - экраны используют TTS fallback.
//
// Схема имён букв (транслит названия буквы): a=А, b=Б, v=В… ka=К, pe=П,
// ze=З, je=Ж, sha=Ш, sh=Щ, tvznak=Ъ, iu=Ы, eu=Э, yu=Ю, ya=Я, yo=Ё,
// iii=Й, kh=Х, ts=Ц, soft=Ь, u=У. Формат: mp3, 44.1 кГц моно,
// 200–227 кбит/с, 0.40–1.28 с (ffprobe 2026-10-29).
// Сироты h.mp3/c.mp3 удалены владельцем 2026-10-29 (коммит ab9395b).
//
// Покрытие: 33/33 имени буквы; 186 слов (`bukvi/words/`) = 84 уникальных
// из `LETTER_VARIANTS` («Медведь» у М и Ь - один файл medved.mp3) + 102 из
// пулов bubbles / пазлов missing-letter / build-sentence / BASE_SENTENCE_WORDS
// (набор 2026-10-30, ffprobe 2026-10-30; Audio2.md § «Нужно записать: слова»).
// Слова вне этих пулов - TTS fallback.
// Чтобы добавить запись: положить mp3 в нужную папку и добавить строку
// в LETTER_AUDIO / WORD_AUDIO ниже.
//
// require() возвращает номер bundled-модуля (как в audioEngine.SOUND_SOURCES);
// на web Metro отдаёт ассет по URL, на native - по модулю expo-asset.
// ─────────────────────────────────────────────────────────

export const LETTER_AUDIO: Record<string, number> = {
  А: require('../../assets/audio/bukvi/A.mp3'),
  Б: require('../../assets/audio/bukvi/b.mp3'),
  В: require('../../assets/audio/bukvi/v.mp3'),
  Г: require('../../assets/audio/bukvi/g.mp3'),
  Д: require('../../assets/audio/bukvi/d.mp3'),
  Е: require('../../assets/audio/bukvi/e.mp3'),
  Ё: require('../../assets/audio/bukvi/yo.mp3'),
  Ж: require('../../assets/audio/bukvi/je.mp3'),
  З: require('../../assets/audio/bukvi/ze.mp3'),
  И: require('../../assets/audio/bukvi/i.mp3'),
  Й: require('../../assets/audio/bukvi/iii.mp3'),
  К: require('../../assets/audio/bukvi/ka.mp3'),
  Л: require('../../assets/audio/bukvi/l.mp3'),
  М: require('../../assets/audio/bukvi/m.mp3'),
  Н: require('../../assets/audio/bukvi/n.mp3'),
  О: require('../../assets/audio/bukvi/o.mp3'),
  П: require('../../assets/audio/bukvi/pe.mp3'),
  Р: require('../../assets/audio/bukvi/r.mp3'),
  С: require('../../assets/audio/bukvi/s.mp3'),
  Т: require('../../assets/audio/bukvi/t.mp3'),
  У: require('../../assets/audio/bukvi/u.mp3'),
  Ф: require('../../assets/audio/bukvi/f.mp3'),
  Х: require('../../assets/audio/bukvi/kh.mp3'),
  Ц: require('../../assets/audio/bukvi/ts.mp3'),
  Ч: require('../../assets/audio/bukvi/ch.mp3'),
  Ш: require('../../assets/audio/bukvi/sha.mp3'),
  Щ: require('../../assets/audio/bukvi/sh.mp3'),
  Ъ: require('../../assets/audio/bukvi/tvznak.mp3'),
  Ы: require('../../assets/audio/bukvi/iu.mp3'),
  Ь: require('../../assets/audio/bukvi/soft.mp3'),
  Э: require('../../assets/audio/bukvi/eu.mp3'),
  Ю: require('../../assets/audio/bukvi/yu.mp3'),
  Я: require('../../assets/audio/bukvi/ya.mp3'),
};

/**
 * Записи СЛОВ (assets/audio/bukvi/words/), ключ - слово в нижнем регистре
 * ровно так, как оно записано в данных:
 *   • `LETTER_VARIANTS[letter][i].word` (84 чт. на 85 вариантов, «Медведь»
 *     у М и Ь - один медведь-файл на оба);
 *   • пулы bubbles / пазлов missing-letter / build-sentence / словарь
 *     BASE_SENTENCE_WORDS (102 записи, набор 2026-10-30).
 * Нет слова в карте - TTS (как раньше).
 */
export const WORD_AUDIO: Record<string, number> = {
  // А–Ё (17 записей из прежнего набора, пути и файлы не менялись)
  арбуз: require('../../assets/audio/bukvi/words/arbuz.mp3'),
  ананас: require('../../assets/audio/bukvi/words/ananas.mp3'),
  банан: require('../../assets/audio/bukvi/words/banan.mp3'),
  бабочка: require('../../assets/audio/bukvi/words/babochka.mp3'),
  виноград: require('../../assets/audio/bukvi/words/vinograd.mp3'),
  волк: require('../../assets/audio/bukvi/words/volk.mp3'),
  вертолёт: require('../../assets/audio/bukvi/words/vertolet.mp3'),
  воробей: require('../../assets/audio/bukvi/words/vorobey.mp3'),
  гриб: require('../../assets/audio/bukvi/words/grib.mp3'),
  горилла: require('../../assets/audio/bukvi/words/gorrila.mp3'),
  голубь: require('../../assets/audio/bukvi/words/golub.mp3'),
  дом: require('../../assets/audio/bukvi/words/dom.mp3'),
  дельфин: require('../../assets/audio/bukvi/words/delfin.mp3'),
  дерево: require('../../assets/audio/bukvi/words/derevo.mp3'),
  енот: require('../../assets/audio/bukvi/words/enot.mp3'),
  единорог: require('../../assets/audio/bukvi/words/edinorog.mp3'),
  ёжик: require('../../assets/audio/bukvi/words/ejik.mp3'),
  ёлка: require('../../assets/audio/bukvi/words/elka.mp3'),
  // Ж–Ъ (набор 2026-10-29, коммит ab9395b)
  жираф: require('../../assets/audio/bukvi/words/jiraf.mp3'),
  жук: require('../../assets/audio/bukvi/words/juk.mp3'),
  жаба: require('../../assets/audio/bukvi/words/jaba.mp3'),
  зебра: require('../../assets/audio/bukvi/words/zebra.mp3'),
  заяц: require('../../assets/audio/bukvi/words/zayaz.mp3'),
  змея: require('../../assets/audio/bukvi/words/zmeya.mp3'),
  индюк: require('../../assets/audio/bukvi/words/induk.mp3'),
  игрушка: require('../../assets/audio/bukvi/words/igrushka.mp3'),
  йогурт: require('../../assets/audio/bukvi/words/yogurt.mp3'),
  йога: require('../../assets/audio/bukvi/words/yoga.mp3'),
  корова: require('../../assets/audio/bukvi/words/korova.mp3'),
  кот: require('../../assets/audio/bukvi/words/kot.mp3'),
  коала: require('../../assets/audio/bukvi/words/koala.mp3'),
  лев: require('../../assets/audio/bukvi/words/lev.mp3'),
  лимон: require('../../assets/audio/bukvi/words/limon.mp3'),
  леопард: require('../../assets/audio/bukvi/words/leopard.mp3'),
  мышка: require('../../assets/audio/bukvi/words/mishka.mp3'),
  медведь: require('../../assets/audio/bukvi/words/medved.mp3'),
  мороженое: require('../../assets/audio/bukvi/words/morojenoe.mp3'),
  носорог: require('../../assets/audio/bukvi/words/nosorog.mp3'),
  носки: require('../../assets/audio/bukvi/words/noski.mp3'),
  ножницы: require('../../assets/audio/bukvi/words/nojnizi.mp3'),
  облако: require('../../assets/audio/bukvi/words/oblako.mp3'),
  осьминог: require('../../assets/audio/bukvi/words/osminog.mp3'),
  олень: require('../../assets/audio/bukvi/words/olen.mp3'),
  пингвин: require('../../assets/audio/bukvi/words/pingvin.mp3'),
  петух: require('../../assets/audio/bukvi/words/petuh.mp3'),
  помидор: require('../../assets/audio/bukvi/words/pomidor.mp3'),
  рыба: require('../../assets/audio/bukvi/words/ryba.mp3'),
  ромашка: require('../../assets/audio/bukvi/words/romashka.mp3'),
  ракета: require('../../assets/audio/bukvi/words/raketa.mp3'),
  слон: require('../../assets/audio/bukvi/words/slon.mp3'),
  сова: require('../../assets/audio/bukvi/words/sova.mp3'),
  собака: require('../../assets/audio/bukvi/words/sobaka.mp3'),
  самолёт: require('../../assets/audio/bukvi/words/samolet.mp3'),
  тигр: require('../../assets/audio/bukvi/words/tiger.mp3'),
  торт: require('../../assets/audio/bukvi/words/tort.mp3'),
  трактор: require('../../assets/audio/bukvi/words/traktor.mp3'),
  улитка: require('../../assets/audio/bukvi/words/ulitka.mp3'),
  утёнок: require('../../assets/audio/bukvi/words/utenok.mp3'),
  фламинго: require('../../assets/audio/bukvi/words/flamingo.mp3'),
  фотоаппарат: require('../../assets/audio/bukvi/words/fotoapparat.mp3'),
  фонарь: require('../../assets/audio/bukvi/words/fonar.mp3'),
  хлеб: require('../../assets/audio/bukvi/words/hleb.mp3'),
  халат: require('../../assets/audio/bukvi/words/halat.mp3'),
  холодильник: require('../../assets/audio/bukvi/words/holodilnik.mp3'),
  цветок: require('../../assets/audio/bukvi/words/cvetok.mp3'),
  цыплёнок: require('../../assets/audio/bukvi/words/cyplenok.mp3'),
  цирк: require('../../assets/audio/bukvi/words/cyrk.mp3'),
  часы: require('../../assets/audio/bukvi/words/chasy.mp3'),
  черепаха: require('../../assets/audio/bukvi/words/cherepaha.mp3'),
  чайник: require('../../assets/audio/bukvi/words/chainik.mp3'),
  шапка: require('../../assets/audio/bukvi/words/shapka.mp3'),
  шар: require('../../assets/audio/bukvi/words/shar.mp3'),
  щука: require('../../assets/audio/bukvi/words/shuka.mp3'),
  щётка: require('../../assets/audio/bukvi/words/shetka.mp3'),
  подъезд: require('../../assets/audio/bukvi/words/podezd.mp3'),
  въезд: require('../../assets/audio/bukvi/words/vezd.mp3'),
  сыр: require('../../assets/audio/bukvi/words/syr.mp3'),
  мышь: require('../../assets/audio/bukvi/words/mysh.mp3'),
  лось: require('../../assets/audio/bukvi/words/los.mp3'),
  эскимо: require('../../assets/audio/bukvi/words/eskomo.mp3'),
  экскаватор: require('../../assets/audio/bukvi/words/ekskavator.mp3'),
  юбка: require('../../assets/audio/bukvi/words/ybka.mp3'),
  юла: require('../../assets/audio/bukvi/words/yula.mp3'),
  яблоко: require('../../assets/audio/bukvi/words/yabloko.mp3'),
  ящерица: require('../../assets/audio/bukvi/words/yasherica.mp3'),

  // Набор 2026-10-30 (коммит «add audio», перечень - Audio2.md § «Нужно
  // записать: слова»): 102 записи пулов bubbles / пазлов missing-letter /
  // build-sentence / словаря BASE_SENTENCE_WORDS. Ключ = слово в нижнем
  // регистре ровно как в данных (словоформы: «книгу», «рыбу», «раму»…).
  // aist.mp3 - файл, записанный владельцем под GUID-именем
  // (d33bac5cba2a367adc085ad4a7c7a895_9a…fdf.mp3), переименован `git mv`
  // по подтверждению владельца 2026-10-30, что это «аист».
  аист: require('../../assets/audio/bukvi/words/aist.mp3'),
  астра: require('../../assets/audio/bukvi/words/astra.mp3'),
  бабушка: require('../../assets/audio/bukvi/words/babushka.mp3'),
  барабан: require('../../assets/audio/bukvi/words/baraban.mp3'),
  бежит: require('../../assets/audio/bukvi/words/bejit.mp3'),
  белка: require('../../assets/audio/bukvi/words/belka.mp3'),
  брат: require('../../assets/audio/bukvi/words/brat.mp3'),
  цапля: require('../../assets/audio/bukvi/words/caplya.mp3'),
  чай: require('../../assets/audio/bukvi/words/chay.mp3'),
  чинит: require('../../assets/audio/bukvi/words/chinit.mp3'),
  читает: require('../../assets/audio/bukvi/words/chitaet.mp3'),
  дети: require('../../assets/audio/bukvi/words/deti.mp3'),
  девочка: require('../../assets/audio/bukvi/words/devochka.mp3'),
  дождь: require('../../assets/audio/bukvi/words/dojd.mp3'),
  дома: require('../../assets/audio/bukvi/words/doma.mp3'),
  дверь: require('../../assets/audio/bukvi/words/dver.mp3'),
  дятел: require('../../assets/audio/bukvi/words/dyatel.mp3'),
  ежевика: require('../../assets/audio/bukvi/words/ejevika.mp3'),
  ель: require('../../assets/audio/bukvi/words/el.mp3'),
  ест: require('../../assets/audio/bukvi/words/est.mp3'),
  этаж: require('../../assets/audio/bukvi/words/etaj.mp3'),
  флаг: require('../../assets/audio/bukvi/words/flag.mp3'),
  футбол: require('../../assets/audio/bukvi/words/futbol.mp3'),
  гном: require('../../assets/audio/bukvi/words/gnom.mp3'),
  гора: require('../../assets/audio/bukvi/words/gora.mp3'),
  груша: require('../../assets/audio/bukvi/words/grusha.mp3'),
  хомяк: require('../../assets/audio/bukvi/words/homyak.mp3'),
  хвост: require('../../assets/audio/bukvi/words/hvost.mp3'),
  идёт: require('../../assets/audio/bukvi/words/idet.mp3'),
  играет: require('../../assets/audio/bukvi/words/igraet.mp3'),
  играют: require('../../assets/audio/bukvi/words/igrayut.mp3'),
  ива: require('../../assets/audio/bukvi/words/iva.mp3'),
  картина: require('../../assets/audio/bukvi/words/kartina.mp3'),
  кит: require('../../assets/audio/bukvi/words/kit.mp3'),
  книгу: require('../../assets/audio/bukvi/words/knigu.mp3'),
  коньки: require('../../assets/audio/bukvi/words/konki.mp3'),
  кошка: require('../../assets/audio/bukvi/words/koshka.mp3'),
  кость: require('../../assets/audio/bukvi/words/kost.mp3'),
  кота: require('../../assets/audio/bukvi/words/kota.mp3'),
  коза: require('../../assets/audio/bukvi/words/koza.mp3'),
  кровать: require('../../assets/audio/bukvi/words/krovat.mp3'),
  курица: require('../../assets/audio/bukvi/words/kurica.mp3'),
  лает: require('../../assets/audio/bukvi/words/laet.mp3'),
  лес: require('../../assets/audio/bukvi/words/les.mp3'),
  летит: require('../../assets/audio/bukvi/words/letit.mp3'),
  лиса: require('../../assets/audio/bukvi/words/lisa.mp3'),
  ловит: require('../../assets/audio/bukvi/words/lovit.mp3'),
  луна: require('../../assets/audio/bukvi/words/luna.mp3'),
  мальчик: require('../../assets/audio/bukvi/words/malchik.mp3'),
  мама: require('../../assets/audio/bukvi/words/mama.mp3'),
  машина: require('../../assets/audio/bukvi/words/mashina.mp3'),
  моет: require('../../assets/audio/bukvi/words/moet.mp3'),
  молоко: require('../../assets/audio/bukvi/words/moloko.mp3'),
  море: require('../../assets/audio/bukvi/words/more.mp3'),
  морковь: require('../../assets/audio/bukvi/words/morkov.mp3'),
  мяч: require('../../assets/audio/bukvi/words/myach.mp3'),
  мышку: require('../../assets/audio/bukvi/words/myshku.mp3'),
  нос: require('../../assets/audio/bukvi/words/nos.mp3'),
  обезьяна: require('../../assets/audio/bukvi/words/obezyana.mp3'),
  окно: require('../../assets/audio/bukvi/words/okno.mp3'),
  оля: require('../../assets/audio/bukvi/words/olya.mp3'),
  орех: require('../../assets/audio/bukvi/words/oreh.mp3'),
  панда: require('../../assets/audio/bukvi/words/panda.mp3'),
  папа: require('../../assets/audio/bukvi/words/papa.mp3'),
  пёс: require('../../assets/audio/bukvi/words/pes.mp3'),
  пьёт: require('../../assets/audio/bukvi/words/pet.mp3'),
  пицца: require('../../assets/audio/bukvi/words/picca.mp3'),
  поёт: require('../../assets/audio/bukvi/words/poet.mp3'),
  поезд: require('../../assets/audio/bukvi/words/poezd.mp3'),
  птица: require('../../assets/audio/bukvi/words/ptica.mp3'),
  рак: require('../../assets/audio/bukvi/words/rak.mp3'),
  раму: require('../../assets/audio/bukvi/words/ramu.mp3'),
  река: require('../../assets/audio/bukvi/words/reka.mp3'),
  рисует: require('../../assets/audio/bukvi/words/risuet.mp3'),
  робот: require('../../assets/audio/bukvi/words/robot.mp3'),
  роза: require('../../assets/audio/bukvi/words/roza.mp3'),
  рыбу: require('../../assets/audio/bukvi/words/rybu.mp3'),
  шарф: require('../../assets/audio/bukvi/words/sharf.mp3'),
  шарик: require('../../assets/audio/bukvi/words/sharik.mp3'),
  щенок: require('../../assets/audio/bukvi/words/shenok.mp3'),
  шоколад: require('../../assets/audio/bukvi/words/shokolad.mp3'),
  снег: require('../../assets/audio/bukvi/words/sneg.mp3'),
  солнце: require('../../assets/audio/bukvi/words/solnce.mp3'),
  спит: require('../../assets/audio/bukvi/words/spit.mp3'),
  стул: require('../../assets/audio/bukvi/words/stul.mp3'),
  суп: require('../../assets/audio/bukvi/words/sup.mp3'),
  светит: require('../../assets/audio/bukvi/words/svetit.mp3'),
  телефон: require('../../assets/audio/bukvi/words/telefon.mp3'),
  трава: require('../../assets/audio/bukvi/words/trava.mp3'),
  тучи: require('../../assets/audio/bukvi/words/tuchi.mp3'),
  ухо: require('../../assets/audio/bukvi/words/uho.mp3'),
  утка: require('../../assets/audio/bukvi/words/utka.mp3'),
  варит: require('../../assets/audio/bukvi/words/varit.mp3'),
  вместе: require('../../assets/audio/bukvi/words/vmeste.mp3'),
  вода: require('../../assets/audio/bukvi/words/voda.mp3'),
  ворона: require('../../assets/audio/bukvi/words/vorona.mp3'),
  вяжет: require('../../assets/audio/bukvi/words/vyajet.mp3'),
  ягода: require('../../assets/audio/bukvi/words/yagoda.mp3'),
  'йо-йо': require('../../assets/audio/bukvi/words/yoyo.mp3'),
  зима: require('../../assets/audio/bukvi/words/zima.mp3'),
  зонтик: require('../../assets/audio/bukvi/words/zontik.mp3'),
  звезда: require('../../assets/audio/bukvi/words/zvezda.mp3'),

  // Набор 2026-11-03 (волна 2 «Мемори», 15 слов пула EMOJI_POOL, перечень -
  // чат-отчёт «НУЖНО ЗАПИСАТЬ»): файлы владельца пришли в корень bukvi/,
  // перемещены в words/; mishka2.mp3 - «мишка» (медвежонок 🐻), т.к.
  // mishka.mp3 уже занят словом «мышка» 🐭 (разовое решение владельца в чате).
  мишка: require('../../assets/audio/bukvi/words/mishka2.mp3'),
  свинка: require('../../assets/audio/bukvi/words/svinka.mp3'),
  мартышка: require('../../assets/audio/bukvi/words/martyshka.mp3'),
  клубника: require('../../assets/audio/bukvi/words/klubnika.mp3'),
  апельсин: require('../../assets/audio/bukvi/words/apelsin.mp3'),
  вишня: require('../../assets/audio/bukvi/words/vishnya.mp3'),
  персик: require('../../assets/audio/bukvi/words/persik.mp3'),
  киви: require('../../assets/audio/bukvi/words/kivi.mp3'),
  тюльпан: require('../../assets/audio/bukvi/words/tyulpan.mp3'),
  радуга: require('../../assets/audio/bukvi/words/raduga.mp3'),
  автобус: require('../../assets/audio/bukvi/words/avtobus.mp3'),
  такси: require('../../assets/audio/bukvi/words/taksi.mp3'),
  паровоз: require('../../assets/audio/bukvi/words/paravoz.mp3'),
  парусник: require('../../assets/audio/bukvi/words/parusnik.mp3'),
  мотоцикл: require('../../assets/audio/bukvi/words/motocikl.mp3'),

  // Набор 2026-11-03 (волна build-word): 6 слов пула «Собери слово», которых
  // не было в карте (перечень - docs/build-word-audit-2026-11-03.md §2.2 -
  // теперь покрытие пулов build-word полное: 89/89). Файлы владельца пришли
  // в корень bukvi/, перемещены в words/ (как набор «Мемори» выше).
  ложка: require('../../assets/audio/bukvi/words/lozhka.mp3'),
  чашка: require('../../assets/audio/bukvi/words/chashka.mp3'),
  пчела: require('../../assets/audio/bukvi/words/pchela.mp3'),
  кролик: require('../../assets/audio/bukvi/words/krolik.mp3'),
  лягушка: require('../../assets/audio/bukvi/words/lyagushka.mp3'),
  подарок: require('../../assets/audio/bukvi/words/podarok.mp3'),
};

/** Есть ли для буквы записанный аудиофайл (иначе - TTS fallback). */
export function hasLetterAudio(letter: string): boolean {
  return letter in LETTER_AUDIO || letter in LETTER_AUDIO_EN;
}

/** Asset-модуль аудио буквы или null, если файла нет. Ключи RU и EN не пересекаются. */
export function getLetterAudio(letter: string): number | null {
  return LETTER_AUDIO[letter] ?? LETTER_AUDIO_EN[letter] ?? null;
}

/** Asset-модуль аудио слова или null, если файла нет. */
export function getWordAudio(word: string): number | null {
  const key = normalizeWordKey(word);
  return WORD_AUDIO[key] ?? WORD_AUDIO_EN[key] ?? null;
}

/**
 * Ключ карты слов: нижний регистр, без случайных пробелов по краям,
 * внутренние пробелы → дефис (имя файла `ice-cream.mp3` при слове
 * «Ice cream» в данных EN; конвенция en-game/letterAudio).
 * `WORD_AUDIO` заполнен ключами из `LETTER_VARIANTS[...].word` - там слова
 * с заглавной буквы («Арбуз»), поэтому нормализация обязательна.
 */
function normalizeWordKey(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Длительности записей букв в мс (источник - ffprobe 2026-10-29, округление
 * вверх до 50 мс; при перегенерации mp3 - обновить).
 * study.tsx ждёт конец записи и только потом говорит/играет слово - раньше
 * бралась константа 700 мс, и на длинных файлах слово накладывалось
 * на имя буквы (старый s.mp3 был 1.61 с, новый - 0.64 с).
 */
export const LETTER_DURATIONS_MS: Record<string, number> = {
  А: 650, // A.mp3 0.604 с
  Б: 750, // b.mp3 0.743
  В: 700, // v.mp3 0.697
  Г: 750, // g.mp3 0.743
  Д: 750, // d.mp3 0.743
  Е: 600, // e.mp3 0.560
  Ё: 650, // yo.mp3 0.640
  Ж: 750, // je.mp3 0.720
  З: 650, // ze.mp3 0.640
  И: 400, // i.mp3 0.400 - самый короткий
  Й: 900, // iii.mp3 0.880
  К: 600, // ka.mp3 0.560
  Л: 650, // l.mp3 0.640
  М: 900, // m.mp3 0.880
  Н: 650, // n.mp3 0.640
  О: 500, // o.mp3 0.480
  П: 650, // pe.mp3 0.640
  Р: 500, // r.mp3 0.480
  С: 650, // s.mp3 0.640
  Т: 500, // t.mp3 0.480
  У: 500, // u.mp3 0.480
  Ф: 500, // f.mp3 0.480
  Х: 650, // kh.mp3 0.640
  Ц: 750, // ts.mp3 0.720
  Ч: 500, // ch.mp3 0.480
  Ш: 650, // sha.mp3 0.640
  Щ: 650, // sh.mp3 0.640
  Ъ: 1300, // tvznak.mp3 1.280 - самый длинный
  Ы: 1150, // iu.mp3 1.120
  Ь: 900, // soft.mp3 0.880
  Э: 700, // eu.mp3 0.650
  Ю: 750, // yu.mp3 0.743
  Я: 650, // ya.mp3 0.604
};

/**
 * Длительности записей СЛОВ в мс (источник - ffprobe: набор 2026-10-29
 * по `bukvi/words/` для `LETTER_VARIANTS`, набор 2026-10-30 для 102 пулов;
 * округление вверх до 50 мс; при перегенерации mp3 - обновить).
 * Ключи - ровно как в `WORD_AUDIO` (слово в нижнем регистре), поэтому можно
 * проверить инвариант `Object.keys(WORD_DURATIONS_MS) === Object.keys(WORD_AUDIO)`.
 * Кто читает: `game.tsx` (запас, пока задание следующего раунда не заговорит)
 * и `missing-letter.tsx` (задержка фразы «Какая буква потерялась?» после слова-награды)
 * - раньше оба считали «на глаз» (1000 мс), и записи длиннее секунды («голубь» 1.36 с,
 * «лев» 1.68 с) обрезало бы первой же фразой.
 */
export const WORD_DURATIONS_MS: Record<string, number> = {
  // 17 записей прежнего набора - значения не менялись (файлы не менялись)
  арбуз: 1050, // arbuz.mp3 1.040
  ананас: 750, // ananas.mp3 0.720
  банан: 650, // banan.mp3 0.640
  бабочка: 1000, // babochka.mp3 0.960
  виноград: 750, // vinograd.mp3 0.720
  волк: 1000, // volk.mp3 0.960
  вертолёт: 1150, // vertolet.mp3 1.120
  воробей: 850, // vorobey.mp3 0.800 (ffprobe 2026-11-27, «Раскраски»)
  гриб: 650, // grib.mp3 0.640
  горилла: 750, // gorrila.mp3 0.720
  голубь: 1400, // golub.mp3 1.360
  дом: 750, // dom.mp3 0.720
  дельфин: 650, // delfin.mp3 0.640
  дерево: 750, // derevo.mp3 0.720
  енот: 650, // enot.mp3 0.640
  единорог: 1050, // edinorog.mp3 1.040
  ёжик: 750, // ejik.mp3 0.720
  ёлка: 650, // elka.mp3 0.640
  // 67 новых записей (набор 2026-10-29)
  жираф: 800, // jiraf.mp3 0.789
  жук: 850, // juk.mp3 0.836
  жаба: 900, // jaba.mp3 0.882
  зебра: 750, // zebra.mp3 0.720
  заяц: 650, // zayaz.mp3 0.640
  змея: 900, // zmeya.mp3 0.880
  индюк: 650, // induk.mp3 0.640
  игрушка: 650, // igrushka.mp3 0.640
  йогурт: 650, // yogurt.mp3 0.640
  йога: 650, // yoga.mp3 0.640
  корова: 1000, // korova.mp3 0.960
  кот: 600, // kot.mp3 0.560
  коала: 650, // koala.mp3 0.640
  лев: 1700, // lev.mp3 1.680 - самая длинная
  лимон: 650, // limon.mp3 0.640
  леопард: 900, // leopard.mp3 0.880
  мышка: 750, // mishka.mp3 0.720
  медведь: 600, // medved.mp3 0.560 - самая короткая
  мороженое: 1150, // morojenoe.mp3 1.120
  носорог: 1300, // nosorog.mp3 1.280
  носки: 650, // noski.mp3 0.640
  ножницы: 1000, // nojnizi.mp3 0.960
  облако: 1000, // oblako.mp3 0.960
  осьминог: 900, // osminog.mp3 0.880
  олень: 900, // olen.mp3 0.880
  пингвин: 900, // pingvin.mp3 0.880
  петух: 650, // petuh.mp3 0.640
  помидор: 1000, // pomidor.mp3 0.960
  рыба: 650, // ryba.mp3 0.640
  ромашка: 1000, // romashka.mp3 0.960
  ракета: 650, // raketa.mp3 0.640
  слон: 800, // slon.mp3 0.800
  сова: 1000, // sova.mp3 0.960
  собака: 900, // sobaka.mp3 0.880
  самолёт: 900, // samolet.mp3 0.880
  тигр: 650, // tiger.mp3 0.640
  торт: 800, // tort.mp3 0.800
  трактор: 900, // traktor.mp3 0.880
  улитка: 800, // ulitka.mp3 0.800
  утёнок: 900, // utenok.mp3 0.880
  фламинго: 1000, // flamingo.mp3 0.960
  фотоаппарат: 1050, // fotoapparat.mp3 1.040
  фонарь: 900, // fonar.mp3 0.880
  хлеб: 750, // hleb.mp3 0.720
  халат: 800, // halat.mp3 0.800
  холодильник: 1050, // holodilnik.mp3 1.040
  цветок: 1000, // cvetok.mp3 0.960
  цыплёнок: 1000, // cyplenok.mp3 0.960
  цирк: 800, // cyrk.mp3 0.800
  часы: 800, // chasy.mp3 0.800
  черепаха: 1000, // cherepaha.mp3 0.960
  чайник: 800, // chainik.mp3 0.800
  шапка: 800, // shapka.mp3 0.800
  шар: 650, // shar.mp3 0.640
  щука: 800, // shuka.mp3 0.800
  щётка: 800, // shetka.mp3 0.800
  подъезд: 800, // podezd.mp3 0.800
  въезд: 900, // vezd.mp3 0.880
  сыр: 750, // syr.mp3 0.720
  мышь: 750, // mysh.mp3 0.720
  лось: 750, // los.mp3 0.720
  эскимо: 900, // eskomo.mp3 0.880
  экскаватор: 1200, // ekskavator.mp3 1.200
  юбка: 750, // ybka.mp3 0.720
  юла: 750, // yula.mp3 0.720
  яблоко: 900, // yabloko.mp3 0.880
  ящерица: 1050, // yasherica.mp3 1.040

  // 102 новых записи (набор 2026-10-30, ffprobe 2026-10-30, ceil до 50 мс)
  аист: 900, // aist.mp3 0.880
  астра: 750, // astra.mp3 0.720
  бабушка: 1200, // babushka.mp3 1.200
  барабан: 900, // baraban.mp3 0.880
  бежит: 750, // bejit.mp3 0.720
  белка: 650, // belka.mp3 0.640
  брат: 900, // brat.mp3 0.880
  цапля: 1050, // caplya.mp3 1.040
  чай: 650, // chay.mp3 0.640
  чинит: 1000, // chinit.mp3 0.960
  читает: 650, // chitaet.mp3 0.640
  дети: 900, // deti.mp3 0.880
  девочка: 750, // devochka.mp3 0.720
  дождь: 500, // dojd.mp3 0.480
  дома: 650, // doma.mp3 0.640
  дверь: 500, // dver.mp3 0.480
  дятел: 650, // dyatel.mp3 0.640
  ежевика: 900, // ejevika.mp3 0.880
  ель: 650, // el.mp3 0.640
  ест: 750, // est.mp3 0.720
  этаж: 1050, // etaj.mp3 1.040
  флаг: 1000, // flag.mp3 0.960
  футбол: 1000, // futbol.mp3 0.960
  гном: 750, // gnom.mp3 0.720
  гора: 650, // gora.mp3 0.640
  груша: 900, // grusha.mp3 0.880
  хомяк: 900, // homyak.mp3 0.880
  хвост: 750, // hvost.mp3 0.720
  идёт: 600, // idet.mp3 0.560
  играет: 750, // igraet.mp3 0.720
  играют: 650, // igrayut.mp3 0.640
  ива: 750, // iva.mp3 0.720
  картина: 900, // kartina.mp3 0.880
  кит: 600, // kit.mp3 0.560
  книгу: 650, // knigu.mp3 0.640
  коньки: 1050, // konki.mp3 1.040
  кошка: 1000, // koshka.mp3 0.960
  кость: 750, // kost.mp3 0.720
  кота: 600, // kota.mp3 0.560
  коза: 900, // koza.mp3 0.880
  кровать: 1150, // krovat.mp3 1.120
  курица: 900, // kurica.mp3 0.880
  лает: 750, // laet.mp3 0.720
  лес: 650, // les.mp3 0.640
  летит: 900, // letit.mp3 0.880
  лиса: 750, // lisa.mp3 0.720
  ловит: 750, // lovit.mp3 0.720
  луна: 750, // luna.mp3 0.720
  мальчик: 600, // malchik.mp3 0.560
  мама: 650, // mama.mp3 0.640
  машина: 1050, // mashina.mp3 1.040
  моет: 650, // moet.mp3 0.640
  молоко: 1000, // moloko.mp3 0.960
  море: 900, // more.mp3 0.880
  морковь: 1000, // morkov.mp3 0.960
  мяч: 650, // myach.mp3 0.640
  мышку: 600, // myshku.mp3 0.560
  нос: 650, // nos.mp3 0.640
  обезьяна: 1050, // obezyana.mp3 1.040
  окно: 650, // okno.mp3 0.640
  оля: 750, // olya.mp3 0.720
  орех: 650, // oreh.mp3 0.640
  панда: 650, // panda.mp3 0.640
  папа: 900, // papa.mp3 0.880
  пёс: 750, // pes.mp3 0.720
  пьёт: 600, // pet.mp3 0.560
  пицца: 1000, // picca.mp3 0.960
  поёт: 1000, // poet.mp3 0.960
  поезд: 1000, // poezd.mp3 0.960
  птица: 650, // ptica.mp3 0.640
  рак: 650, // rak.mp3 0.640
  раму: 750, // ramu.mp3 0.720
  река: 1400, // reka.mp3 1.360
  рисует: 750, // risuet.mp3 0.720
  робот: 600, // robot.mp3 0.560
  роза: 900, // roza.mp3 0.880
  рыбу: 600, // rybu.mp3 0.560
  шарф: 650, // sharf.mp3 0.640
  шарик: 1000, // sharik.mp3 0.960
  щенок: 900, // shenok.mp3 0.880
  шоколад: 900, // shokolad.mp3 0.880
  снег: 1200, // sneg.mp3 1.200
  солнце: 900, // solnce.mp3 0.880
  спит: 1050, // spit.mp3 1.040
  стул: 1150, // stul.mp3 1.120
  суп: 650, // sup.mp3 0.640
  светит: 750, // svetit.mp3 0.720
  телефон: 750, // telefon.mp3 0.720
  трава: 650, // trava.mp3 0.640
  тучи: 1000, // tuchi.mp3 0.960
  ухо: 650, // uho.mp3 0.640
  утка: 750, // utka.mp3 0.720
  варит: 600, // varit.mp3 0.560
  вместе: 650, // vmeste.mp3 0.640
  вода: 1000, // voda.mp3 0.960
  ворона: 650, // vorona.mp3 0.640
  вяжет: 1050, // vyajet.mp3 1.040
  ягода: 650, // yagoda.mp3 0.640
  'йо-йо': 750, // yoyo.mp3 0.720
  зима: 650, // zima.mp3 0.640
  зонтик: 600, // zontik.mp3 0.560
  звезда: 1050, // zvezda.mp3 1.040

  // Набор 2026-11-03 (волна 2 «Мемори») - ffprobe, округление вверх до 50
  мишка: 850, // mishka2.mp3 0.800
  свинка: 1000, // svinka.mp3 0.960
  мартышка: 1000, // martyshka.mp3 0.960
  клубника: 900, // klubnika.mp3 0.880
  апельсин: 1000, // apelsin.mp3 0.960
  вишня: 800, // vishnya.mp3 0.800
  персик: 1000, // persik.mp3 0.960
  киви: 650, // kivi.mp3 0.640
  тюльпан: 900, // tyulpan.mp3 0.880
  радуга: 800, // raduga.mp3 0.800
  автобус: 1050, // avtobus.mp3 1.040
  такси: 900, // taksi.mp3 0.880
  паровоз: 1000, // paravoz.mp3 0.960
  парусник: 1000, // parusnik.mp3 0.960
  мотоцикл: 1150, // motocikl.mp3 1.120

  // Набор 2026-11-03 (волна build-word) - ffprobe, округление вверх до 50
  ложка: 1000, // lozhka.mp3 0.960
  чашка: 800, // chashka.mp3 0.800
  пчела: 800, // pchela.mp3 0.800
  кролик: 750, // krolik.mp3 0.720
  лягушка: 1000, // lyagushka.mp3 0.960
  подарок: 900, // podarok.mp3 0.880
};

/** Длительность записи слова в мс или null - записи нет, caller говорит TTS.
 *  RU и EN карты: ключи не пересекаются (кириллица против латиницы). */
export function getWordDuration(word: string): number | null {
  const key = normalizeWordKey(word);
  const ms = WORD_DURATIONS_MS[key] ?? EN_WORD_DURATIONS_MS[key];
  return typeof ms === 'number' ? ms : null;
}

/** Длительность записи буквы в мс или null - записи нет (RU и EN карты). */
export function getLetterDuration(letter: string): number | null {
  const ms = LETTER_DURATIONS_MS[letter] ?? EN_LETTER_DURATIONS_MS[letter];
  return typeof ms === 'number' ? ms : null;
}
