// ─────────────────────────────────────────────────────────
// Аудиофайлы: имена букв (assets/audio/bukvi/) и слова
// (assets/audio/bukvi/words/) — как их произносит TTS в
// `LETTER_VARIANTS[letter].sound` / `[...].word` (data/alphabet.ts).
// Если буквы/слова нет в картах — экраны используют TTS fallback.
//
// Схема имён букв (транслит названия буквы): a=А, b=Б, v=В… ka=К, pe=П,
// ze=З, je=Ж, sha=Ш, sh=Щ, tvznak=Ъ, iu=Ы, eu=Э, yu=Ю, ya=Я, yo=Ё,
// iii=Й, kh=Х, ts=Ц, soft=Ь, u=У. Формат: mp3, 44.1 кГц моно,
// 200–227 кбит/с, 0.40–1.28 с (ffprobe 2026-10-29).
// Сироты h.mp3/c.mp3 удалены владельцем 2026-10-29 (коммит ab9395b).
//
// Покрытие: 33/33 имени буквы и все 85 вариантов слов `LETTER_VARIANTS`
// (84 уникальных слова; «Медведь» у М и Ь — один файл medved.mp3).
// Слова вне `LETTER_VARIANTS` (bubbles, пазлы missing-letter: аист, панда,
// машина и др.) записей не имеют — остаются TTS fallback.
// Чтобы добавить запись: положить mp3 в нужную папку и добавить строку
// в LETTER_AUDIO / WORD_AUDIO ниже.
//
// require() возвращает номер bundled-модуля (как в audioEngine.SOUND_SOURCES);
// на web Metro отдаёт ассет по URL, на native — по модулю expo-asset.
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
 * Записи СЛОВ (assets/audio/bukvi/words/), ключ — слово в нижнем регистре
 * ровно так, как оно записано в `LETTER_VARIANTS[letter][i].word`.
 * 84 слов — все варианты всех 33 букв (85 вариантов; «Медведь» у М и Ь —
 * один медведь-файл на оба). Нет слова в карте — TTS (как раньше).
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
};

/** Есть ли для буквы записанный аудиофайл (иначе — TTS fallback). */
export function hasLetterAudio(letter: string): boolean {
  return letter in LETTER_AUDIO;
}

/** Asset-модуль аудио буквы или null, если файла нет. */
export function getLetterAudio(letter: string): number | null {
  return LETTER_AUDIO[letter] ?? null;
}

/** Asset-модуль аудио слова или null, если файла нет. */
export function getWordAudio(word: string): number | null {
  return WORD_AUDIO[normalizeWordKey(word)] ?? null;
}

/**
 * Ключ карты слов: нижний регистр, без случайных пробелов по краям.
 * `WORD_AUDIO` заполнен ключами из `LETTER_VARIANTS[...].word` — там слова
 * с заглавной буквы («Арбуз»), поэтому нормализация обязательна.
 */
function normalizeWordKey(word: string): string {
  return word.trim().toLowerCase();
}

/**
 * Длительности записей букв в мс (источник — ffprobe 2026-10-29, округление
 * вверх до 50 мс; при перегенерации mp3 — обновить).
 * study.tsx ждёт конец записи и только потом говорит/играет слово — раньше
 * бралась константа 700 мс, и на длинных файлах слово накладывалось
 * на имя буквы (старый s.mp3 был 1.61 с, новый — 0.64 с).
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
  И: 400, // i.mp3 0.400 — самый короткий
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
  Ъ: 1300, // tvznak.mp3 1.280 — самый длинный
  Ы: 1150, // iu.mp3 1.120
  Ь: 900, // soft.mp3 0.880
  Э: 700, // eu.mp3 0.650
  Ю: 750, // yu.mp3 0.743
  Я: 650, // ya.mp3 0.604
};

/**
 * Длительности записей СЛОВ в мс (источник — ffprobe 2026-10-29 по
 * `bukvi/words/`, округление вверх до 50 мс; при перегенерации mp3 — обновить).
 * Ключи — ровно как в `WORD_AUDIO` (слово в нижнем регистре), поэтому можно
 * проверить инвариант `Object.keys(WORD_DURATIONS_MS) === Object.keys(WORD_AUDIO)`.
 * Кто читает: `game.tsx` (запас, пока задание следующего раунда не заговорит)
 * и `missing-letter.tsx` (задержка фразы «Какая буква потерялась?» после слова-награды)
 * — раньше оба считали «на глаз» (1000 мс), и записи длиннее секунды («голубь» 1.36 с,
 * «лев» 1.68 с) обрезало бы первой же фразой.
 */
export const WORD_DURATIONS_MS: Record<string, number> = {
  // 17 записей прежнего набора — значения не менялись (файлы не менялись)
  арбуз: 1050, // arbuz.mp3 1.040
  ананас: 750, // ananas.mp3 0.720
  банан: 650, // banan.mp3 0.640
  бабочка: 1000, // babochka.mp3 0.960
  виноград: 750, // vinograd.mp3 0.720
  волк: 1000, // volk.mp3 0.960
  вертолёт: 1150, // vertolet.mp3 1.120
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
  лев: 1700, // lev.mp3 1.680 — самая длинная
  лимон: 650, // limon.mp3 0.640
  леопард: 900, // leopard.mp3 0.880
  мышка: 750, // mishka.mp3 0.720
  медведь: 600, // medved.mp3 0.560 — самая короткая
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
};

/** Длительность записи слова в мс или null — записи нет, caller говорит TTS. */
export function getWordDuration(word: string): number | null {
  const ms = WORD_DURATIONS_MS[normalizeWordKey(word)];
  return typeof ms === 'number' ? ms : null;
}
