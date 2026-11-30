/**
 * «Семьи слов» - группировка словарных слов по общим орфограммам
 * (методика: группируйте слова с одинаковыми непроверяемыми буквами).
 *
 * Группы определяются по тексту слова (чистая функция):
 *  - «-оро-»: воробей, ворона, корова, сорока, горох, огород, хорошо;
 *  - «-оло-»: молоко, болото, около, колокол;
 *  - «Непроизносимые»: сочетания стн/стл/здн/вств/лнц/рдц
 *    (лестница, праздник, чувство, солнце, здравствуйте, известный);
 *  - «Двойные согласные»: класс, суббота, хоккей, коллекция, металл…
 *
 * Слово попадает максимум в одну семью (приоритет: -оро- → -оло- →
 * непроизносимые → двойные) - раунды групп не пересекаются.
 * Чистая логика - покрывается jest-тестами.
 */
import type { VocabWord } from '../data/vocabWords';

export type VocabGroupId = 'oro' | 'olo' | 'silent' | 'double';

export type VocabGroup = {
  id: VocabGroupId;
  /** Название семьи для карточки. */
  title: string;
  /** Подсказка: какие буквы «опасные» и почему семья дружная. */
  hint: string;
  emoji: string;
  words: VocabWord[];
};

const ORO = 'оро';
const OLO = 'оло';

/** Сочетания с непроизносимой согласной (проверяем в середине слова). */
const SILENT_CLUSTERS = ['стн', 'стл', 'здн', 'вств', 'лнц', 'рдц'] as const;

/** Типы букв для детекта удвоения. */
const CONSONANTS = new Set('бвгджзйклмнпрстфхцчшщ'.split(''));

function hasOro(word: string): boolean {
  return word.includes(ORO);
}

function hasOlo(word: string): boolean {
  return word.includes(OLO);
}

function hasSilentCluster(word: string): boolean {
  return SILENT_CLUSTERS.some((cluster) => word.includes(cluster));
}

function hasDoubledConsonant(word: string): boolean {
  for (let i = 1; i < word.length; i += 1) {
    const prev = word[i - 1];
    const curr = word[i];
    if (prev === curr && CONSONANTS.has(curr)) return true;
  }
  return false;
}

function classify(word: string): VocabGroupId | null {
  if (hasOro(word)) return 'oro';
  if (hasOlo(word)) return 'olo';
  if (hasSilentCluster(word)) return 'silent';
  if (hasDoubledConsonant(word)) return 'double';
  return null;
}

const GROUP_META: Record<
  VocabGroupId,
  { title: string; hint: string; emoji: string }
> = {
  oro: {
    title: 'Семья -оро-',
    hint: 'Воробей, ворона, корова, сорока - во всех словах слышится -оро-.',
    emoji: '🧡',
  },
  olo: {
    title: 'Семья -оло-',
    hint: 'Молоко, болото, около, колокол - О, Л и снова О.',
    emoji: '💛',
  },
  silent: {
    title: 'Непроизносимые',
    hint: 'Лестница, праздник, чувство - буква есть в письме, но её не слышно.',
    emoji: '🤫',
  },
  double: {
    title: 'Двойные согласные',
    hint: 'Класс, суббота, хоккей, металл - две одинаковые буквы подряд.',
    emoji: '👯',
  },
};

/** Семьи по списку слов; группы с одним словом не показываем. */
export function buildVocabGroups(words: VocabWord[]): VocabGroup[] {
  const buckets = new Map<VocabGroupId, VocabWord[]>();
  for (const word of words) {
    const id = classify(word.word);
    if (!id) continue;
    const bucket = buckets.get(id) ?? [];
    bucket.push(word);
    buckets.set(id, bucket);
  }
  const groups: VocabGroup[] = [];
  for (const id of Object.keys(GROUP_META) as VocabGroupId[]) {
    const bucket = buckets.get(id);
    if (!bucket || bucket.length < 2) continue;
    groups.push({ id, ...GROUP_META[id], words: bucket });
  }
  // Самые большие семьи первыми.
  return groups.sort((a, b) => b.words.length - a.words.length);
}

/** Семья по id (для быстрого старта раунда). */
export function vocabGroupById(
  groups: VocabGroup[],
  id: VocabGroupId,
): VocabGroup | undefined {
  return groups.find((g) => g.id === id);
}
