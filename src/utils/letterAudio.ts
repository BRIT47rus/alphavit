// ─────────────────────────────────────────────────────────
// Аудиофайлы экрана study: имена букв и слова.
//
// Источник: assets/audio/bukvi/ — записи ИМЁН букв («а», «бэ», «вэ»…),
// как их произносит TTS в `LETTER_VARIANTS[letter].sound` (data/alphabet.ts);
// assets/audio/bukvi/words/ — записи СЛОВ (первый вариант и соседние).
// Если буквы нет в карте — study.tsx использует TTS fallback
// (старое поведение: Speech.speak(`${data.sound}, ${data.word}`)).
//
// Схема имён букв: латинская транслитерация названия буквы
// (a=А, b=Б, v=В… ka=К, pe=П, ze=З, je=Ж, sha=Ш, sh=Щ, tvznak=Ъ,
// iu=Ы, eu=Э, yu=Ю, ya=Я, yo=Ё, iii=Й, kh=Х, ts=Ц). Формат: mp3,
// 44.1 кГц моно, 200–227 кбит/с, 0.40–1.28 с (ffprobe 2026-10-29).
// В папке остались ДВА неиспользуемых файла старого набора (48 кГц,
// 74–81 кбит/с) — h.mp3 и c.mp3; Х и Ц теперь играют kh.mp3/ts.mp3.
// Их не удаляем и не подключаем: удаление — решение владельца.
//
// Покрытие: 33/33 имени буквы (включая У и Ь — раньше шли через TTS)
// и 17 слов для букв А, Б, В, Г, Д, Е, Ё (все варианты этих букв).
// Остальные слова — TTS fallback.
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
 * 17 слов: все варианты букв А, Б, В, Г, Д, Е, Ё. Нет слова в карте —
 * study.tsx говорит его TTS (как раньше).
 */
export const WORD_AUDIO: Record<string, number> = {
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
 * Длительности записей букв в мс (источник — ffprobe 2026-10-29 по новым
 * файлам, округление вверх до 50 мс; при перегенерации mp3 — обновить).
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
 * «вертолёт» 1.12 с) обрезало бы первой же фразой.
 */
export const WORD_DURATIONS_MS: Record<string, number> = {
  арбуз: 1050, // arbuz.mp3 1.040
  ананас: 750, // ananas.mp3 0.720
  банан: 650, // banan.mp3 0.640
  бабочка: 1000, // babochka.mp3 0.960
  виноград: 750, // vinograd.mp3 0.720
  волк: 1000, // volk.mp3 0.960
  вертолёт: 1150, // vertolet.mp3 1.120
  гриб: 650, // grib.mp3 0.640
  горилла: 750, // gorrila.mp3 0.720
  голубь: 1400, // golub.mp3 1.360 — самая длинная
  дом: 750, // dom.mp3 0.720
  дельфин: 650, // delfin.mp3 0.640
  дерево: 750, // derevo.mp3 0.720
  енот: 650, // enot.mp3 0.640
  единорог: 1050, // edinorog.mp3 1.040
  ёжик: 750, // ejik.mp3 0.720
  ёлка: 650, // elka.mp3 0.640
};

/** Длительность записи слова в мс или null — записи нет, caller говорит TTS. */
export function getWordDuration(word: string): number | null {
  const ms = WORD_DURATIONS_MS[normalizeWordKey(word)];
  return typeof ms === 'number' ? ms : null;
}
