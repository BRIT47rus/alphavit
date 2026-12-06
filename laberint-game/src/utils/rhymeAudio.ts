import { playAsset } from './audioEngine';

// ─────────────────────────────────────────────────────────
// Стихи букв - записи из основного Буквоша (assets/audio/styhi/,
// скопированы без изменений; источник правды - корневой
// src/utils/rhymeAudio.ts). Ключ - буква, как в азбуке.
//
// Конвенция имён ОТЛИЧАЕТСЯ от bukvi/: Х = h, Ц = c, Ш = sha, Щ = sh,
// Э = eee. Слепая замена папки в путях сломала бы Х и Ц - это записано
// и в корне.
//
// Играют на общем AudioContext через playAsset (громкость 1, не SFX -
// в SOUND_PARAMS не вносить).
// ─────────────────────────────────────────────────────────

const RHYME_AUDIO: Record<string, number> = {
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
  'Э': require('../../assets/audio/styhi/eee.mp3'),
  'Ю': require('../../assets/audio/styhi/yu.mp3'),
  'Я': require('../../assets/audio/styhi/ya.mp3'),
};

// Стихи СЛОВ уровня (assets/audio/styhi_words/, ключ - slug уровня):
// остальные слова звучат стихом буквы. Копии из основного Буквоша, где
// запись есть только для части слов, - остальное молчит.
const WORD_RHYME_AUDIO: Record<string, number> = {
  a: require('../../assets/audio/styhi_words/a.mp3'),
  b: require('../../assets/audio/styhi_words/b.mp3'),
  d: require('../../assets/audio/styhi_words/d.mp3'),
  e: require('../../assets/audio/styhi_words/e.mp3'),
  yo: require('../../assets/audio/styhi_words/yo.mp3'),
  z: require('../../assets/audio/styhi_words/z.mp3'),
  i: require('../../assets/audio/styhi_words/i.mp3'),
  j: require('../../assets/audio/styhi_words/j.mp3'),
  l: require('../../assets/audio/styhi_words/l.mp3'),
  m: require('../../assets/audio/styhi_words/m.mp3'),
  n: require('../../assets/audio/styhi_words/n.mp3'),
  o: require('../../assets/audio/styhi_words/o.mp3'),
  p: require('../../assets/audio/styhi_words/p.mp3'),
  r: require('../../assets/audio/styhi_words/r.mp3'),
  u: require('../../assets/audio/styhi_words/u.mp3'),
  ts: require('../../assets/audio/styhi_words/ts.mp3'),
  ch: require('../../assets/audio/styhi_words/ch.mp3'),
  eh: require('../../assets/audio/styhi_words/eh.mp3'),
  yu: require('../../assets/audio/styhi_words/yu.mp3'),
  ya: require('../../assets/audio/styhi_words/ya.mp3'),
};

/** Есть ли запись стиха для буквы. */
export function hasRhymeVoice(letter: string): boolean {
  return RHYME_AUDIO[letter] !== undefined;
}

/** Есть ли запись стиха именно слова уровня (иначе - стих буквы). */
export function hasWordRhymeVoice(slug: string): boolean {
  return WORD_RHYME_AUDIO[slug] !== undefined;
}

/** Прочитать стих буквы; нет записи - тишина. */
export function playRhymeVoice(letter: string): void {
  const source = RHYME_AUDIO[letter];
  if (source !== undefined) playAsset(source, { volume: 1, rate: 1 });
}

/** Прочитать стих слова уровня, если он записан. */
export function playWordRhymeVoice(slug: string): void {
  const source = WORD_RHYME_AUDIO[slug];
  if (source !== undefined) playAsset(source, { volume: 1, rate: 1 });
}
