import { WEB_STUDY_VARIANTS } from '../../data/studyVariants';
import { LETTER_WORDS } from '../../data/bubbles';
import { getBuildWordImage } from '../../data/buildWordImages';
import { ALPHABET, type LetterVariant } from '../../data/alphabet';
import { shuffle } from '../../utils/randomize';

export type BubbleMode = 'classic' | 'little' | 'listen' | 'word';
type Example = { word: string; image: LetterVariant['emoji'] };
export type BubbleTurn = {
  mode: BubbleMode;
  example: Example;
  /** Только для слова-сюрприза. Первые две буквы не раскрывают картинку. */
  step: number;
  choices: number;
};

// Сохраняем примеры самой игры и дополняем их иллюстрациями из «Алфавита».
export const bubbleExamples: Record<string, Example[]> = {};
for (const letter of ALPHABET) {
  const pictures = new Map<string, Example>();
  for (const { word } of LETTER_WORDS[letter]) {
    const image = getBuildWordImage(word);
    if (image != null) pictures.set(word, { word, image });
  }
  for (const { word, emoji } of WEB_STUDY_VARIANTS[letter]) {
    pictures.set(word, { word, image: emoji });
  }
  bubbleExamples[letter] = [...pictures.values()];
}

const words = ['Кот', 'Дом', 'Кит', 'Лев', 'Нос', 'Мяч', 'Сыр', 'Мёд', 'Лёд', 'Чай', 'Рак'];
const examples = Object.values(bubbleExamples).flat();
const secrets = words.map(word => examples.find(entry => entry.word === word)).filter(entry => entry != null);

export function surpriseWords(alphabet: string[]) {
  return secrets.filter(example => [...example.word.toUpperCase()].every(ch => alphabet.includes(ch)));
}

export function isWordStep(turn: BubbleTurn) {
  return turn.mode === 'word' && turn.step < turn.example.word.length - 1;
}

type Previous = { target: string; bubble?: BubbleTurn };

export function bubbleRound(
  alphabet: string[],
  previous?: Previous,
  mode: BubbleMode = previous?.bubble?.mode ?? 'classic',
  misses = 0,
  lastWords: Record<string, string> = {},
) {
  const before = previous?.bubble;
  const pool = mode === 'word' ? surpriseWords(alphabet) : [];
  if (mode === 'word' && !pool.length) mode = 'classic';
  const choices = mode === 'little'
    ? before ? Math.min(4, before.choices + (misses ? 0 : 1)) : 2
    : 4;
  let step = 0;
  let target: string;
  let example: Example;
  if (mode === 'word') {
    if (before && isWordStep(before)) {
      example = before.example;
      step = before.step + 1;
    } else {
      example = before
        ? shuffle(pool.filter(e => e.word !== before.example.word))[0] ?? pool[0]
        : pool[0];
    }
    target = example.word.toUpperCase()[step];
  } else {
    target = shuffle(alphabet.filter(ch => ch !== previous?.target))[0] ?? alphabet[0];
    const list = bubbleExamples[target];
    example = shuffle(list.filter(e => e.word !== lastWords[target]))[0] ?? list[0];
  }
  // Тренажёр задаёт одну фиксированную букву. Ей нужны три разных соседа.
  const distractors = alphabet.length < choices ? ALPHABET : alphabet;
  const wrong = shuffle(distractors.filter(ch => ch !== target)).slice(0, choices - 1);
  return { target, options: shuffle([target, ...wrong]), bubble: { mode, example, step, choices } };
}

/** Место под подсказку, кнопки и баннер уже вычтено из высоты. */
export function bubbleLayout(width: number, height: number, count: number) {
  const stacked = count > 2 && height > width * 0.79;
  const gap = Math.min(34, Math.max(14, Math.round(width * 0.031)));
  const columns = stacked ? 2 : count;
  const rows = stacked ? 2 : 1;
  const size = Math.floor(Math.min(
    (width - 28 - (columns - 1) * gap) / columns,
    (height - 20 - (rows - 1) * gap) / rows,
    count === 2 ? 300 : 256,
  ));
  const lift = stacked ? 0 : Math.max(0, Math.min(size * 0.14, (height - size - 20) / 2));
  return { size: Math.max(44, size), gap, columns, stacked, lift };
}
