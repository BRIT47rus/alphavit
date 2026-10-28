// ─────────────────────────────────────────────────────────
// Аудиофайлы букв для экрана study.
//
// Источник: assets/audio/bukvi/ — записи ИМЁН букв («а», «бэ», «вэ»…),
// как их произносит TTS в `LETTER_VARIANTS[letter].sound` (data/alphabet.ts).
// Если буквы нет в карте — study.tsx использует TTS fallback
// (старое поведение: Speech.speak(`${data.sound}, ${data.word}`)).
//
// Схема имён: латинская транслитерация названия буквы
// (a=А, b=Б, v=В… ka=К, pe=П, ze=З, je=Ж, sha=Ш, sh=Щ, tvznak=Ъ,
// iu=Ы, eu=Э, yu=Ю, ya=Я, yo=Ё, iii=Й). Формат: mp3, 62–104 kbps VBR,
// 48 кГц моно, 0.81–1.61 с, всего ~329 КБ (ffprobe, 2026-10-28).
// Согласовано с владельцем 2026-10-27 (исходный паспорт «128 kbps CBR,
// 0.48–1.08 с» был неточным — см. docs/review-5.md §6.6, R5-02).
//
// Покрытие: 31/33. Отсутствуют: 'У', 'Ь' (папку покидал файл `1.m4a` —
// AAC, не декодируется в Chrome/на вебе; владелец сказал пропустить).
// Чтобы добавить букву: положить mp3 в assets/audio/bukvi/ и добавить
// строку в LETTER_AUDIO ниже. Пока буквы нет — играет TTS.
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
  // TODO: 'У' — файла нет, используется TTS fallback
  Ф: require('../../assets/audio/bukvi/f.mp3'),
  Х: require('../../assets/audio/bukvi/h.mp3'),
  Ц: require('../../assets/audio/bukvi/c.mp3'),
  Ч: require('../../assets/audio/bukvi/ch.mp3'),
  Ш: require('../../assets/audio/bukvi/sha.mp3'),
  Щ: require('../../assets/audio/bukvi/sh.mp3'),
  Ъ: require('../../assets/audio/bukvi/tvznak.mp3'),
  // TODO: 'Ь' — файла нет (только неиграбельный 1.m4a), используется TTS fallback
  Ы: require('../../assets/audio/bukvi/iu.mp3'),
  Э: require('../../assets/audio/bukvi/eu.mp3'),
  Ю: require('../../assets/audio/bukvi/yu.mp3'),
  Я: require('../../assets/audio/bukvi/ya.mp3'),
};

/** Есть ли для буквы записанный аудиофайл (иначе — TTS fallback). */
export function hasLetterAudio(letter: string): boolean {
  return letter in LETTER_AUDIO;
}

/** Asset-модуль аудио буквы или null, если файла нет. */
export function getLetterAudio(letter: string): number | null {
  return LETTER_AUDIO[letter] ?? null;
}

/**
 * Длительности записей букв в мс (источник — ffprobe 2026-10-28, округление
 * вверх до 50 мс; при перегенерации mp3 — обновить, см. docs/review-5.md §6.6).
 * study.tsx ждёт конец записи и только потом говорит слово TTS — раньше
 * бралась константа 700 мс, и на длинных файлах (С — 1.61 с) слово
 * накладывалось на имя буквы.
 */
export const LETTER_DURATIONS_MS: Record<string, number> = {
  А: 950, // A.mp3 0.930 с
  Б: 1150, // b.mp3 1.149
  В: 1050, // v.mp3 1.010
  Г: 1050, // g.mp3 1.006
  Д: 1000, // d.mp3 0.978
  Е: 1000, // e.mp3 0.955
  Ё: 900, // yo.mp3 0.875
  Ж: 1300, // je.mp3 1.267
  З: 1000, // ze.mp3 0.974
  И: 1050, // i.mp3 1.023
  Й: 1450, // iii.mp3 1.446
  К: 1000, // ka.mp3 0.956
  Л: 1400, // l.mp3 1.396
  М: 950, // m.mp3 0.915
  Н: 1100, // n.mp3 1.081
  О: 1300, // o.mp3 1.268
  П: 1000, // pe.mp3 0.953
  Р: 1050, // r.mp3 1.006
  С: 1650, // s.mp3 1.607 — самый длинный
  Т: 1150, // t.mp3 1.117
  Ф: 1100, // f.mp3 1.083
  Х: 1000, // h.mp3 0.964
  Ц: 1150, // c.mp3 1.111
  Ч: 1000, // ch.mp3 0.961
  Ш: 900, // sha.mp3 0.892
  Щ: 1000, // sh.mp3 0.992
  Ъ: 1450, // tvznak.mp3 1.446
  Ы: 1150, // iu.mp3 1.101
  Э: 1050, // eu.mp3 1.024
  Ю: 850, // yu.mp3 0.814
  Я: 950, // ya.mp3 0.911
};
