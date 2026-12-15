/// <reference types="jest" />
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import {
  PAROVOZIK_PER_POS,
  PAROVOZIK_ROUNDS,
  PAROVOZIK_RUN_SIZE,
  PAROVOZIK_WARM_SOUNDS,
  PAROVOZIK_WARM_WORDS,
  parovozikSessionOrder,
} from './parovozik';

// letterAudio тянет i18n/language → AsyncStorage (нативный модуль в jest отсутствует)
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

describe('паровозик: пул грузов', () => {
  it('целевой звук встречается в слове ровно один раз', () => {
    for (const r of PAROVOZIK_ROUNDS) {
      const count = r.word.split(r.sound).length - 1;
      expect({ word: r.word, count }).toEqual({ word: r.word, count: 1 });
    }
  });

  it('позиция звука совпадает с вагоном: начало / середина / конец', () => {
    for (const r of PAROVOZIK_ROUNDS) {
      const idx = r.word.indexOf(r.sound);
      const last = r.word.length - 1;
      if (r.pos === 1) expect({ word: r.word, idx }).toEqual({ word: r.word, idx: 0 });
      if (r.pos === 3) expect({ word: r.word, idx }).toEqual({ word: r.word, idx: last });
      if (r.pos === 2) {
        expect(idx).toBeGreaterThan(0);
        expect(idx).toBeLessThan(last);
      }
    }
  });

  it('каждое слово и каждый звук озвучены записями', () => {
    for (const r of PAROVOZIK_ROUNDS) {
      expect(WORD_AUDIO[r.word.toLowerCase()]).toBeDefined();
      expect(LETTER_AUDIO[r.sound]).toBeDefined();
    }
  });

  it('слова не повторяются', () => {
    const words = PAROVOZIK_ROUNDS.map((r) => r.word);
    expect(new Set(words).size).toBe(words.length);
  });

  it('в каждом положении достаточно грузов для прохода (с запасом)', () => {
    for (const pos of [1, 2, 3] as const) {
      const n = PAROVOZIK_ROUNDS.filter((r) => r.pos === pos).length;
      expect(n).toBeGreaterThan(PAROVOZIK_PER_POS);
    }
  });

  it('прогрев: слова и звуки пула без повторов', () => {
    expect(new Set(PAROVOZIK_WARM_WORDS).size).toBe(PAROVOZIK_WARM_WORDS.length);
    expect(PAROVOZIK_WARM_SOUNDS.sort()).toEqual([...new Set(PAROVOZIK_ROUNDS.map((r) => r.sound))].sort());
  });
});

describe('паровозик: проход', () => {
  it('проход = 12 заданий, по 4 на каждое положение (больше, чем 8 на сайте)', () => {
    expect(PAROVOZIK_RUN_SIZE).toBe(12);
    const order = parovozikSessionOrder((arr) => [...arr]);
    expect(order).toHaveLength(PAROVOZIK_RUN_SIZE);
    for (const pos of [1, 2, 3] as const) {
      expect(order.filter((r) => r.pos === pos)).toHaveLength(PAROVOZIK_PER_POS);
    }
  });

  it('в проходе нет повторов слов', () => {
    const order = parovozikSessionOrder((arr) => [...arr]);
    expect(new Set(order.map((r) => r.word)).size).toBe(order.length);
  });
});
