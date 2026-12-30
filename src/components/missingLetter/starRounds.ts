import { ALPHABET, LETTER_VARIANTS } from '../../data/alphabet';
import { PUZZLES, type Puzzle } from '../../data/missingLetterPuzzles';
import { shuffle } from '../../utils/randomize';

export type Mode = 'classic' | 'little' | 'pair' | 'mystery';
export const ALBUM_SIZE = 10;

export function puzzleDeck(mode: Mode, album: Puzzle[], lastWord?: string) {
  const pool = PUZZLES.filter(({ word }) =>
    (mode !== 'little' || word.length <= 4) &&
    (mode !== 'pair' || word.length >= 4) &&
    !album.some(entry => entry.word === word));
  const deck = shuffle(pool);
  if (deck[0]?.word === lastWord && deck.length > 1) deck.push(deck.shift()!);
  return deck;
}

// В обычной колоде нет, например, Ъ и Щ. Добираем слова с картинками
// из алфавита, не меняя набор свободной игры. Не оставляем ответ на виду.
export function trainerPuzzles(letter: string): Puzzle[] {
  const extra = LETTER_VARIANTS[letter].map(({ word, emoji }) =>
    ({ word: word.toUpperCase(), emoji, distractors: [] }));
  return [...PUZZLES, ...extra.filter(p => !PUZZLES.some(q => q.word === p.word))]
    .filter(({ word }) => word.length <= 7 && word.includes(letter) && word.indexOf(letter) === word.lastIndexOf(letter));
}

export function trainerStarRound(letter: string) {
  const [puzzle] = shuffle(trainerPuzzles(letter));
  return starRound(puzzle, 'classic', puzzle.word.indexOf(letter));
}

export function starRound(puzzle: Puzzle, mode: Mode, first = Math.floor(Math.random() * puzzle.word.length)) {
  const letters = [...puzzle.word];
  const holes = [first];
  if (mode === 'pair') {
    // У соседних звёздочек должны быть разные ответы. Идём слева направо.
    const other = shuffle(letters.map((_, i) => i).filter(i => letters[i] !== letters[first]));
    holes.push(other[0]);
    holes.sort((a, b) => a - b);
  }
  const choices = holes.map(index => {
    const letter = letters[index];
    const wrong = [...new Set([...shuffle(puzzle.distractors), ...shuffle(ALPHABET)])]
      .filter(ch => !holes.some(i => letters[i] === ch));
    return shuffle([letter, ...wrong.slice(0, mode === 'little' ? 1 : 3)]);
  });
  return { puzzle, holes, choices, mode };
}
export type StarRound = ReturnType<typeof starRound>;

export function starReward(streak: number, count: number) {
  const praise = streak === 3 ? 'tripodryad' : streak === 5 ? 'pyatpodryad'
    : streak === 10 ? 'desyattigenii' : 'molodec';
  return {
    praise,
    stars: Number(streak === 5 || streak === 10) + Number(count === ALBUM_SIZE),
  };
}

// Размеры поля уже не включают шапку, альбом и рекламную полосу.
export function starLayout(width: number, height: number, round: StarRound) {
  const split = width >= 490 && width > height * 1.28;
  const gap = Math.min(42, Math.max(12, Math.round(width * .038)));
  const pictureWidth = Math.floor(Math.min(390, width * .345, height - 24));
  const column = Math.min(730, width - 24 - (split ? pictureWidth + gap : 0));
  const spacing = Math.max(8, Math.min(20, Math.floor(column * .03)));
  const count = round.choices[0].length;
  const key = Math.floor(Math.min((column - (count - 1) * spacing) / count,
    height * (split ? .38 : .21), count === 2 ? 152 : 130));
  const holeCount = round.holes.length;
  const visible = round.puzzle.word.length - holeCount;
  const budget = column - 26;
  const font = Math.floor(Math.min(92, height * (split ? .27 : .156),
    budget / (visible * .83 + holeCount * 1.18), (budget - holeCount * 44) / (visible * .83)));
  const slot = Math.max(44, Math.floor(font * 1.18));
  const letter = Math.floor(font * .83);
  const line = slot + 14;
  const rowGap = Math.min(split ? 38 : 24, Math.max(12, Math.floor(height * (split ? .095 : .043))));
  const picture = split ? pictureWidth
    : Math.floor(Math.min(350, width * .69, height - line - key - rowGap * 2 - 20));
  return { split, gap, column, spacing, key, slot, font, letter, line, rowGap, picture };
}
