// ─────────────────────────────────────────────────────────
// Секретные слова: за каждые 3 найденных секретика в тупиках
// открывается одно спрятанное слово на полке альбома.
//
// Это мета-коллекция: сами секретики по-прежнему дают сердечко/щит на
// поле, а их общий счёт превращается в понятную ребёнку награду -
// «я нашёл ещё одно секретное слово».
// ─────────────────────────────────────────────────────────

export type SecretWord = { word: string; emoji: string };

/** Сколько секретиков открывает одно слово. */
export const SECRETS_PER_WORD = 3;

export const SECRET_WORDS: readonly SecretWord[] = [
  { word: 'КОТ', emoji: '🐱' },
  { word: 'СОК', emoji: '🧃' },
  { word: 'МАК', emoji: '🌺' },
  { word: 'ДОМ', emoji: '🏠' },
  { word: 'ЛУК', emoji: '🧅' },
  { word: 'РАК', emoji: '🦀' },
  { word: 'МЁД', emoji: '🍯' },
  { word: 'ЖУК', emoji: '🐞' },
] as const;

/** Сколько слов уже открыто при `total` секретиках. */
export function secretWordsUnlocked(total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.min(SECRET_WORDS.length, Math.floor(total / SECRETS_PER_WORD));
}
