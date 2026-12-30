import { ALPHABET } from '../../data/alphabet';
import { PUZZLES } from '../../data/missingLetterPuzzles';
import { getLetterAudio, getWordAudio, getWordDuration } from '../../utils/letterAudio';
import { ALBUM_SIZE, puzzleDeck, starLayout, starReward, starRound, trainerPuzzles, trainerStarRound } from './starRounds';

describe('Буква потерялась — звёздочки', () => {
  it.each(ALPHABET)('тренажёр скрывает именно %s и предлагает её среди четырёх букв', letter => {
    const pool = trainerPuzzles(letter);
    expect(pool.length).toBeGreaterThan(0);
    for (const { word, emoji } of pool) {
      expect([...word].filter(ch => ch === letter)).toHaveLength(1);
      expect(emoji).toBeDefined();
      expect(getWordAudio(word)).not.toBeNull();
      expect(getWordDuration(word)).toBeGreaterThan(0);
    }
    const { puzzle, holes, choices } = trainerStarRound(letter);
    expect(holes).toEqual([puzzle.word.indexOf(letter)]);
    expect(choices).toHaveLength(1);
    expect(new Set(choices[0]).size).toBe(4);
    expect(choices[0]).toContain(letter);
  });

  it('картинки и записи есть у каждого слова и каждой возможной буквы', () => {
    expect(PUZZLES).toHaveLength(47);
    for (const { emoji, word } of PUZZLES) {
      expect(emoji).not.toBeNull();
      expect(emoji).toBeDefined();
      expect(getWordAudio(word)).not.toBeNull();
      expect(getWordDuration(word)).toBeGreaterThan(0);
      for (const letter of word) expect(getLetterAudio(letter)).not.toBeNull();
    }
  });

  it.each(['classic', 'little', 'pair', 'mystery'] as const)('режим %s собирает альбом без повторов', mode => {
    const deck = puzzleDeck(mode, []);
    expect(new Set(deck.map(p => p.word)).size).toBeGreaterThanOrEqual(ALBUM_SIZE);
    for (const p of deck) {
      const { holes, choices } = starRound(p, mode);
      if (mode === 'little') expect(p.word.length).toBeLessThanOrEqual(4);
      expect(holes.length).toBe(mode === 'pair' ? 2 : 1);
      expect(holes).toEqual([...holes].sort((a,b) => a - b));
      expect(new Set(holes.map(i => p.word[i])).size).toBe(holes.length);
      choices.forEach((letters, i) => {
        expect(letters).toHaveLength(mode === 'little' ? 2 : 4);
        expect(new Set(letters).size).toBe(letters.length);
        expect(letters).toContain(p.word[holes[i]]);
        if (mode === 'pair') expect(letters).not.toContain(p.word[holes[1 - i]]);
      });
    }
    const partial = deck.slice(0, ALBUM_SIZE - 1);
    const later = puzzleDeck(mode, partial, deck[ALBUM_SIZE - 1].word);
    expect(later.length).toBeGreaterThan(0);
    expect(later.every(p => !partial.includes(p))).toBe(true);
    if (later.length > 1) expect(later[0]).not.toBe(deck[ALBUM_SIZE - 1]);
  });

  it('наклейки не добавляют звёзд вне наград за серию и десятое слово', () => {
    expect(starReward(1, 1)).toEqual({ praise: 'molodec', stars: 0 });
    expect(starReward(3, 5)).toEqual({ praise: 'tripodryad', stars: 0 });
    expect(starReward(5, 6)).toEqual({ praise: 'pyatpodryad', stars: 1 });
    expect(starReward(2, 10).stars).toBe(1);
    expect(starReward(10, 10)).toEqual({ praise: 'desyattigenii', stars: 2 });
  });

  it.each([[320, 346], [375, 445], [568, 210], [667, 265], [844, 280], [768, 754], [1220,470]])(
    'слово и варианты помещаются в поле %i × %i даже с двумя пропусками', (width, height) => {
      for (const word of ['ОБЕЗЬЯНА', 'МОЛОКО', 'ТОРТ']) {
        for (const mode of ['classic', 'pair', 'little'] as const) {
          const round = starRound(PUZZLES.find(p => p.word === word)!, mode);
          const l = starLayout(width, height, round);
          const count = round.choices[0].length;
          expect(l.slot).toBeGreaterThanOrEqual(44);
          expect(l.key).toBeGreaterThanOrEqual(44);
          expect(l.key * count + l.spacing * (count - 1)).toBeLessThanOrEqual(l.column);
          const slots = round.holes.length;
          expect(l.letter * (word.length - slots) + slots * l.slot + 26).toBeLessThanOrEqual(l.column);
          const stack = l.key + l.rowGap + l.line;
          expect(l.split ? Math.max(stack, l.picture) : stack + l.rowGap + l.picture).toBeLessThanOrEqual(height);
          expect(l.split ? l.column + l.gap + l.picture : l.column).toBeLessThanOrEqual(width);
        }
      }
    },
  );
});
