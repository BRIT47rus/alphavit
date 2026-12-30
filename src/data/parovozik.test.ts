/// <reference types="jest" />
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import { LETTER_AUDIO, WORD_AUDIO } from '../utils/letterAudio';
import { getActionAudio, getActionAudioDuration } from '../utils/actionAudio';
import { getBuildWordImage } from './buildWordImages';
import {
  PAROVOZIK_PER_POS,
  PAROVOZIK_ROUNDS,
  PAROVOZIK_RUN_SIZE,
  PAROVOZIK_WARM_SOUNDS,
  PAROVOZIK_WARM_WORDS,
  PAROVOZIK_WEB_ROUNDS,
  parovozikSessionOrder,
} from './parovozik';

// letterAudio тянет i18n/language → AsyncStorage (нативный модуль в jest отсутствует)
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

describe.each([
  { label: 'текущая платформа', rounds: PAROVOZIK_ROUNDS },
  { label: 'веб', rounds: PAROVOZIK_WEB_ROUNDS },
])('паровозик: пул грузов ($label)', ({ rounds }) => {
  it('целевой звук встречается в слове ровно один раз', () => {
    for (const r of rounds) {
      const count = r.word.split(r.sound).length - 1;
      expect({ word: r.word, count }).toEqual({ word: r.word, count: 1 });
    }
  });

  it('позиция звука совпадает с вагоном: начало / середина / конец', () => {
    for (const r of rounds) {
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
    for (const r of rounds) {
      expect(WORD_AUDIO[r.word.toLowerCase()]).toBeDefined();
      expect(LETTER_AUDIO[r.sound]).toBeDefined();
    }
  });

  it('слова не повторяются', () => {
    const words = rounds.map((r) => r.word);
    expect(new Set(words).size).toBe(words.length);
  });

  it('в каждом положении достаточно грузов для прохода (с запасом)', () => {
    for (const pos of [1, 2, 3] as const) {
      const n = rounds.filter((r) => r.pos === pos).length;
      expect(n).toBeGreaterThan(PAROVOZIK_PER_POS);
    }
  });

  it('сохраняет 41 слово и все 16 звуков', () => {
    expect(rounds).toHaveLength(41);
    expect(new Set(rounds.map((r) => r.sound))).toEqual(new Set('БВДЗКЛМНПРСТФХЧШ'));
  });
});

it('прогрев соответствует активному набору без повторов', () => {
  expect(PAROVOZIK_WARM_WORDS).toEqual(PAROVOZIK_ROUNDS.map((r) => r.word));
  expect(PAROVOZIK_WARM_SOUNDS).toEqual([...new Set(PAROVOZIK_ROUNDS.map((r) => r.sound))]);
});

describe('паровозик: согласные в веб-версии', () => {
  it('для вступления и каждого звука есть отдельная запись и длительность', () => {
    const sounds = new Set(PAROVOZIK_WEB_ROUNDS.map(({ sound }) => sound));
    for (const key of ['parovozik-start', ...Array.from(sounds, (sound) => `parovozik-${sound}`)]) {
      expect(getActionAudio(key)).not.toBeNull();
      expect(getActionAudioDuration(key)).toBeGreaterThan(0);
    }
  });

  it('не просит услышать оглушённый звонкий или мягкий вариант парного согласного', () => {
    for (const { word, sound, pos } of PAROVOZIK_WEB_ROUNDS) {
      if (pos === 3) expect(sound).not.toMatch(/[бвгджз]/i);
      if (sound !== 'Ч' && sound !== 'Ш') {
        expect(word[word.indexOf(sound) + 1] ?? '').not.toMatch(/[еёиюяь]/i);
      }
    }
  });

  it.each([
    ['ПАРОВОЗ', 'П', 1], ['ЛОЖКА', 'Л', 1], ['ЗОНТИК', 'З', 1],
    ['ПОДАРОК', 'Д', 2], ['ПАНДА', 'Н', 2], ['МЯЧ', 'Ч', 3], ['НОС', 'С', 3],
  ] as const)('есть картинка и однозначная позиция для слова %s', (word, sound, pos) => {
    expect(PAROVOZIK_WEB_ROUNDS).toContainEqual(expect.objectContaining({ word, sound, pos }));
    expect(getBuildWordImage(word)).not.toBeNull();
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
