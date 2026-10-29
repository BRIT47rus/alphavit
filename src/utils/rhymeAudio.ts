// ─────────────────────────────────────────────────────────
// Аудио СТИХОВ (assets/audio/styhi/, набор 2026-10-29, коммит ab9395b) —
// рифма на каждую букву алфавита. Раньше стихи-RHYMES читал TTS
// (study.tsx, RhymeModal, зажим rate 0.85 / pitck 1.05).
//
// Ключ — буква ('А', 'Б', …), как в LETTER_AUDIO. Значение — require файла.
//
// ⚠️ Конвенция имён в styhi/ ОТЛИЧАЕТСЯ от bukvi/ для пяти букв:
//   Х = h (в bukvi — kh), Ц = c (ts), Ы = ui (iu), Ь = myagznak (soft),
//   Э = eee (eu). НО неожиданная: h/c вместо kh/ts — прежнее имя; слепая
//   замена папки в путях ЛОМАЛА бы Х и Ц.
//
// Формат: mp3 44.1 кГц моно, 193–194 кбит/с, 7.04–10.72 с (ffprobe
// 2026-10-29). Играют через playRhymeAsset (свой канал: фразы-действия
// задания не обрывают стих) на громкости 1, rate 1 — в SOUND_PARAMS
// НЕ вносятся. Длительности RhymeModal не использует — подсветка строк
// остаётся приблизительной (по длине строки — RHYME_MS_PER_CHAR).
// ─────────────────────────────────────────────────────────

export const RHYME_AUDIO: Record<string, number> = {
  'А': require('../../assets/audio/styhi/a.mp3'),
  'Б': require('../../assets/audio/styhi/b.mp3'),
  'В': require('../../assets/audio/styhi/v.mp3'),
  'Г': require('../../assets/audio/styhi/g.mp3'),
  'Д': require('../../assets/audio/styhi/d.mp3'),
  'Е': require('../../assets/audio/styhi/e.mp3'),
  'Ё': require('../../assets/audio/styhi/yo.mp3'),
  'Ж': require('../../assets/audio/styhi/j.mp3'),
  'З': require('../../assets/audio/styhi/z.mp3'),
  'И': require('../../assets/audio/styhi/i.mp3'),
  'Й': require('../../assets/audio/styhi/iii.mp3'),
  'К': require('../../assets/audio/styhi/k.mp3'),
  'Л': require('../../assets/audio/styhi/l.mp3'),
  'М': require('../../assets/audio/styhi/m.mp3'),
  'Н': require('../../assets/audio/styhi/n.mp3'),
  'О': require('../../assets/audio/styhi/o.mp3'),
  'П': require('../../assets/audio/styhi/p.mp3'),
  'Р': require('../../assets/audio/styhi/r.mp3'),
  'С': require('../../assets/audio/styhi/s.mp3'),
  'Т': require('../../assets/audio/styhi/t.mp3'),
  'У': require('../../assets/audio/styhi/u.mp3'),
  'Ф': require('../../assets/audio/styhi/f.mp3'),
  'Х': require('../../assets/audio/styhi/h.mp3'),
  'Ц': require('../../assets/audio/styhi/c.mp3'),
  'Ч': require('../../assets/audio/styhi/ch.mp3'),
  'Ш': require('../../assets/audio/styhi/sha.mp3'),
  'Щ': require('../../assets/audio/styhi/sh.mp3'),
  'Ъ': require('../../assets/audio/styhi/tvznak.mp3'),
  'Ы': require('../../assets/audio/styhi/ui.mp3'),
  'Ь': require('../../assets/audio/styhi/myagznak.mp3'),
  'Э': require('../../assets/audio/styhi/eee.mp3'),
  'Ю': require('../../assets/audio/styhi/yu.mp3'),
  'Я': require('../../assets/audio/styhi/ya.mp3'),
};

/** Длительности стихов в мс (ffprobe 2026-10-29, округление вверх до 50). */
export const RHYME_DURATIONS_MS: Record<string, number> = {
  'А': 10000, // a.mp3 10.000
  'Б': 7550, // b.mp3 7.520
  'В': 7300, // v.mp3 7.280
  'Г': 8000, // g.mp3 8.000
  'Д': 9550, // d.mp3 9.520
  'Е': 7850, // e.mp3 7.840
  'Ё': 7700, // yo.mp3 7.680
  'Ж': 8400, // j.mp3 8.400
  'З': 8350, // z.mp3 8.320
  'И': 8100, // i.mp3 8.080
  'Й': 7950, // iii.mp3 7.920
  'К': 8600, // k.mp3 8.560
  'Л': 9850, // l.mp3 9.840
  'М': 8000, // m.mp3 8.000
  'Н': 8200, // n.mp3 8.160
  'О': 9300, // o.mp3 9.280
  'П': 8500, // p.mp3 8.480
  'Р': 7550, // r.mp3 7.520
  'С': 8750, // s.mp3 8.720
  'Т': 9000, // t.mp3 8.960
  'У': 8000, // u.mp3 8.000
  'Ф': 8800, // f.mp3 8.800
  'Х': 7400, // h.mp3 7.360
  'Ц': 7850, // c.mp3 7.840
  'Ч': 7450, // ch.mp3 7.440
  'Ш': 8350, // sha.mp3 8.320
  'Щ': 8900, // sh.mp3 8.880
  'Ъ': 9550, // tvznak.mp3 9.520
  'Ы': 10750, // ui.mp3 10.720 — самая длинная
  'Ь': 9450, // myagznak.mp3 9.440
  'Э': 9150, // eee.mp3 9.120
  'Ю': 7050, // yu.mp3 7.040 — самая короткая
  'Я': 9050, // ya.mp3 9.040
};

/** Asset-модуль стиха буквы или null — записи нет, caller говорит TTS. */
export function getRhymeAudio(letter: string): number | null {
  return RHYME_AUDIO[letter] ?? null;
}
