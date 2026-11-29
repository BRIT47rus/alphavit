/**
 * Чистая логика «Словарных слов»: режимы раунда, варианты ответов, сборка
 * слова и прогресс. Никакого React/AsyncStorage - поэтому всё покрывается
 * jest-тестами без рендера.
 */
import type { VocabWord } from '../data/vocabWords';
import { shuffle } from './randomize';

export type VocabMode = 'insert' | 'corrector' | 'assemble' | 'dictation';

export const VOCAB_MODES: VocabMode[] = ['insert', 'corrector', 'assemble', 'dictation'];

export const VOCAB_MODE_LABELS: Record<VocabMode, string> = {
  insert: 'Вставь букву',
  corrector: 'Корректор',
  assemble: 'Собери слово',
  dictation: 'Словарный диктант',
};

export const VOCAB_MODE_HINTS: Record<VocabMode, string> = {
  insert: 'Какая буква пропала?',
  corrector: 'Найди правильное написание',
  assemble: 'Поставь буквы по порядку',
  dictation: 'Послушай и напиши слово',
};

/** Слово считается выученным после двух разных мини-игр без ошибок. */
export const MASTERED_MODES = 2;

/** id слова → список режимов, пройденных без ошибок. */
export type VocabProgress = Record<string, VocabMode[]>;

export function cleanModesFor(progress: VocabProgress, wordId: string): VocabMode[] {
  return progress[wordId] ?? [];
}

export function isWordMastered(progress: VocabProgress, wordId: string): boolean {
  return cleanModesFor(progress, wordId).length >= MASTERED_MODES;
}

export function addCleanMode(
  progress: VocabProgress,
  wordId: string,
  mode: VocabMode,
): VocabProgress {
  const current = progress[wordId] ?? [];
  if (current.includes(mode)) return progress;
  return { ...progress, [wordId]: [...current, mode] };
}

export function countMastered(words: VocabWord[], progress: VocabProgress): number {
  return words.reduce((sum, w) => sum + (isWordMastered(progress, w.id) ? 1 : 0), 0);
}

/** Раунд: сначала невыученные, затем выученные (для повторения), до `size` слов. */
export function pickRoundWords(
  pool: VocabWord[],
  progress: VocabProgress,
  size = 6,
): VocabWord[] {
  const fresh = shuffle(pool.filter((w) => !isWordMastered(progress, w.id)));
  const repeat = shuffle(pool.filter((w) => isWordMastered(progress, w.id)));
  return [...fresh, ...repeat].slice(0, Math.max(1, size));
}

export function supportsMode(word: VocabWord, mode: VocabMode): boolean {
  switch (mode) {
    case 'insert':
    case 'corrector':
      return word.tricky.length > 0;
    case 'assemble':
      // Многословные фразы («до свидания») собирать из букв неудобно -
      // для них остаются вставка буквы, корректор и диктант.
      return !word.word.includes(' ') && word.word.length >= 3;
    case 'dictation':
      return true;
    default:
      return false;
  }
}

/**
 * Режим для слова: сначала те, что ещё не пройдены без ошибок, затем любые.
 * `previousMode` не повторяем, если есть альтернатива, - раунд не выглядит
 * одинаковым.
 */
export function pickTaskMode(
  progress: VocabProgress,
  word: VocabWord,
  previousMode?: VocabMode,
): VocabMode {
  const clean = cleanModesFor(progress, word.id);
  const supported = VOCAB_MODES.filter((m) => supportsMode(word, m));
  const fresh = supported.filter((m) => !clean.includes(m));
  const base = fresh.length > 0 ? fresh : supported;
  const withoutPrevious = base.filter((m) => m !== previousMode);
  const from = withoutPrevious.length > 0 ? withoutPrevious : base;
  return from[Math.floor(Math.random() * from.length)] ?? 'insert';
}

// ─── Варианты букв ──────────────────────────────────────

const VOWELS = new Set('аеёиоуыэюя'.split(''));
const CONSONANTS = new Set('бвгджзйклмнпрстфхцчшщ'.split(''));

const VOWEL_CONFUSIONS: Record<string, string[]> = {
  а: ['о', 'я', 'ы'],
  о: ['а', 'ы', 'у'],
  е: ['и', 'я', 'э'],
  ё: ['е', 'о', 'и'],
  и: ['е', 'ы', 'я'],
  я: ['е', 'и', 'а'],
  ы: ['и', 'е', 'а'],
  у: ['о', 'ю', 'ы'],
  ю: ['у', 'о', 'я'],
  э: ['е', 'и', 'а'],
};

const CONSONANT_CONFUSIONS: Record<string, string[]> = {
  б: ['п', 'в', 'д'],
  в: ['ф', 'б', 'п'],
  г: ['к', 'х', 'д'],
  д: ['т', 'г', 'ж'],
  ж: ['ш', 'з', 'д'],
  з: ['с', 'ж', 'ц'],
  й: ['и', 'е', 'ь'],
  к: ['г', 'т', 'х'],
  л: ['м', 'р', 'н'],
  м: ['н', 'л', 'б'],
  н: ['м', 'л', 'п'],
  п: ['б', 'т', 'ф'],
  р: ['л', 'п', 'н'],
  с: ['з', 'ш', 'ц'],
  т: ['д', 'с', 'п'],
  ф: ['в', 'п', 'х'],
  х: ['к', 'г', 'ф'],
  ц: ['с', 'ч', 'з'],
  ч: ['щ', 'ц', 'ш'],
  ш: ['ж', 'с', 'щ'],
  щ: ['ш', 'ч', 'с'],
};

function wrongLettersFor(ch: string): string[] {
  const lower = ch.toLowerCase();
  const map = VOWELS.has(lower) ? VOWEL_CONFUSIONS : CONSONANT_CONFUSIONS;
  const own = map[lower] ?? [];
  const fallback = VOWELS.has(lower)
    ? ['а', 'о', 'е', 'и', 'я', 'ы', 'у', 'ю', 'э']
    : ['б', 'в', 'г', 'д', 'ж', 'з', 'к', 'л', 'м', 'н', 'п', 'р', 'с', 'т', 'ф', 'х', 'ц', 'ч', 'ш', 'щ'];
  return [...own, ...fallback].filter((x) => x !== lower);
}

/** Буква на месте пропуска + 3 неверных варианта (все заглавные). */
export function buildLetterOptions(
  word: VocabWord,
  trickyIndex: number,
): { letter: string; options: string[] } {
  const letter = word.word[trickyIndex] ?? '';
  const wrong: string[] = [];
  for (const candidate of wrongLettersFor(letter)) {
    const upper = candidate.toUpperCase();
    if (upper !== letter.toUpperCase() && !wrong.includes(upper)) wrong.push(upper);
    if (wrong.length >= 3) break;
  }
  const correct = letter.toUpperCase();
  return { letter: correct, options: shuffle([correct, ...wrong]) };
}

/** Маска слова: `_` на месте выбранной опасной буквы. */
export function maskedWord(word: string, trickyIndex: number): string {
  if (trickyIndex < 0 || trickyIndex >= word.length) return word;
  return `${word.slice(0, trickyIndex)}_${word.slice(trickyIndex + 1)}`;
}

// ─── «Корректор» ────────────────────────────────────────

function replaceAt(text: string, index: number, replacement: string): string {
  return `${text.slice(0, index)}${replacement}${text.slice(index + 1)}`;
}

function removeAt(text: string, index: number): string {
  return `${text.slice(0, index)}${text.slice(index + 1)}`;
}

function isVowel(ch: string): boolean {
  return VOWELS.has(ch.toLowerCase());
}

/**
 * Три варианта написания: правильный + две типичные ошибки.
 * Ошибки берутся с «опасных» букв: замена на похожую и (для согласных)
 * выпадение буквы - так ловятся «клас», «здраствуйте», «сонце».
 */
export function buildCorrectorVariants(word: VocabWord): string[] {
  const correct = word.word;
  const wrong = new Set<string>();

  const add = (variant: string) => {
    if (variant !== correct && variant.length > 0) wrong.add(variant);
  };

  // 1. Выпадение опасной согласной (непроизносимой/удвоенной).
  for (const idx of word.tricky) {
    const ch = correct[idx] ?? '';
    if (CONSONANTS.has(ch.toLowerCase())) add(removeAt(correct, idx));
  }
  // 2. Замена опасной буквы на похожую.
  for (const idx of word.tricky) {
    const ch = correct[idx] ?? '';
    for (const candidate of wrongLettersFor(ch)) {
      add(replaceAt(correct, idx, candidate));
    }
  }
  // 3. Подстраховка: ошибка в другой гласной/согласной (например, «клосс»).
  for (let i = 0; i < correct.length && wrong.size < 2; i += 1) {
    const ch = correct[i];
    if (ch === ' ' || ch === '-' || word.tricky.includes(i)) continue;
    for (const candidate of wrongLettersFor(ch).slice(0, 2)) {
      add(replaceAt(correct, i, candidate));
    }
  }

  const picked = [...wrong].slice(0, 2);
  return shuffle([correct, ...picked]);
}

// ─── «Собери слово» ─────────────────────────────────────

export type AssembleTile = { id: string; text: string };

export type AssemblePuzzle = {
  target: string;
  tiles: AssembleTile[];
};

/**
 * Делит длинное слово на 2–4 куска, стараясь резать после гласной
 * (куски читаются как слоги). Короткие слова собираются по буквам.
 */
export function splitChunks(word: string, maxChunks = 4): string[] {
  if (word.length <= 5) return [word];
  const count = Math.min(maxChunks, Math.max(2, Math.ceil(word.length / 4)));
  const vowelEnds: number[] = [];
  for (let i = 0; i < word.length - 1; i += 1) {
    if (isVowel(word[i])) vowelEnds.push(i + 1);
  }

  const boundaries: number[] = [];
  let previous = 0;
  for (let k = 1; k < count; k += 1) {
    const target = Math.round((word.length * k) / count);
    let best = target;
    let bestDistance = Infinity;
    for (const end of vowelEnds) {
      if (end <= previous || end >= word.length) continue;
      const distance = Math.abs(end - target);
      if (distance < bestDistance) {
        best = end;
        bestDistance = distance;
      }
    }
    if (best <= previous) best = target;
    if (best <= previous || best >= word.length) continue;
    boundaries.push(best);
    previous = best;
  }

  if (boundaries.length === 0) return [word];
  const chunks: string[] = [];
  let start = 0;
  for (const end of boundaries) {
    chunks.push(word.slice(start, end));
    start = end;
  }
  chunks.push(word.slice(start));
  return chunks.filter((c) => c.length > 0);
}

/** Плитки для сборки: буквы для коротких слов, куски-«слоги» для длинных. */
export function buildAssemblePuzzle(word: VocabWord): AssemblePuzzle | null {
  if (!supportsMode(word, 'assemble')) return null;
  const target = word.word;
  const parts = target.length <= 7 ? Array.from(target) : splitChunks(target);
  const tiles: AssembleTile[] = parts.map((text, index) => ({
    id: `${index}-${text}`,
    text,
  }));
  return { target, tiles: shuffle(tiles) };
}

// ─── Диктант ────────────────────────────────────────────

/** Сравнение без регистра, лишних пробелов и с «ё = е». */
export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');
}

export function isAnswerCorrect(input: string, target: string): boolean {
  return normalizeAnswer(input) === normalizeAnswer(target);
}
