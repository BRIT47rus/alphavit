import { ALPHABET } from '../../data/alphabet';
import { getWordAudio, getWordDuration } from '../../utils/letterAudio';
import { bubbleExamples, bubbleLayout, bubbleRound, isWordStep, surpriseWords } from './bubbleRounds';

describe('Найди букву — мыльные пузыри', () => {
  it('для каждой буквы есть рисунок и запись того же слова', () => {
    expect(Object.keys(bubbleExamples)).toHaveLength(33);
    for (const letter of ALPHABET) {
      const entries = bubbleExamples[letter];
      expect(entries.length).toBeGreaterThan(0);
      for (const { word, image } of entries) {
        expect(word.toUpperCase()).toContain(letter);
        expect(image).toBeDefined();
        expect(image).not.toBeNull();
        expect(getWordAudio(word)).not.toBeNull();
        expect(getWordDuration(word)).toBeGreaterThan(0);
      }
    }
  });

  it('соблюдает диапазон, не повторяет цель и не дублирует варианты', () => {
    const range = ['А', 'Е', 'Ё', 'И', 'О'];
    const previous = bubbleRound(range);
    const next = bubbleRound(range, previous);
    expect(next.target).not.toBe(previous.target);
    expect(next.options).toContain(next.target);
    expect(new Set(next.options).size).toBe(4);
    expect(next.options.every(letter => range.includes(letter))).toBe(true);
    expect(surpriseWords(range)).toEqual([]);
    expect(bubbleRound(range, undefined, 'word').bubble.mode).toBe('classic');
  });

  it('в тренажёре сохраняет заданную букву и меняет пример', () => {
    const first = bubbleRound(['Д']);
    const next = bubbleRound(['Д'], first, undefined, 0, { Д: first.bubble.example.word });
    expect(next.target).toBe('Д');
    expect(next.bubble.example.word).not.toBe(first.bubble.example.word);
    expect(next.options).toContain('Д');
    expect(new Set(next.options).size).toBe(4);
  });

  it('для малышей добавляет по пузырю только после ответа без ошибок', () => {
    let turn = bubbleRound(ALPHABET, undefined, 'little');
    expect(turn.options).toHaveLength(2);
    turn = bubbleRound(ALPHABET, turn, undefined, 1);
    expect(turn.options).toHaveLength(2);
    for (const count of [3, 4, 4]) {
      turn = bubbleRound(ALPHABET, turn);
      expect(turn.options).toHaveLength(count);
      expect(turn.options).toContain(turn.target);
    }
  });

  it('собирает КОТ, открывает картинку после Т, затем выбирает другое слово', () => {
    const all = surpriseWords(ALPHABET);
    expect(all).toHaveLength(11);
    expect(all.every(e => e.word.length === 3 && e.image != null)).toBe(true);
    const first = bubbleRound(ALPHABET, undefined, 'word');
    const second = bubbleRound(ALPHABET, first);
    const third = bubbleRound(ALPHABET, second);
    expect(first.target + second.target + third.target).toBe('КОТ');
    expect([first, second, third].map(t => isWordStep(t.bubble))).toEqual([true, true, false]);
    expect(third.bubble.example).toBe(first.bubble.example);
    const next = bubbleRound(ALPHABET, third);
    expect(next.bubble.step).toBe(0);
    expect(next.bubble.example.word).not.toBe('Кот');
    expect(surpriseWords(['М', 'Ё', 'Д', 'Л']).map(e => e.word)).toEqual(['Мёд', 'Лёд']);
  });

  it.each([[320, 346], [568, 128], [375, 445], [667, 183], [1280, 548]])(
    'вмещает все варианты в поле %i × %i', (width, height) => {
      for (const count of [2, 3, 4]) {
        const { columns, size, gap, lift } = bubbleLayout(width, height, count);
        const rows = Math.ceil(count / columns);
        expect(size).toBeGreaterThanOrEqual(44);
        expect(columns * size + (columns - 1) * gap).toBeLessThanOrEqual(width);
        expect(rows * size + (rows - 1) * gap + lift * 2).toBeLessThanOrEqual(height);
      }
    },
  );
});
