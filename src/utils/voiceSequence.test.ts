import { ACTION_AUDIO, ACTION_DURATIONS_MS } from './actionAudio';
import { LETTER_AUDIO, WORD_AUDIO } from './letterAudio';
import { stepDuration } from './voiceSequence';

// voiceSequence тянет sounds.ts → storage.ts (AsyncStorage) и audioEngine.
// Нативные модули в Jest не поднимаются: подменяем хранилище моком из пакета
// (как в storage.test.ts), а облако не нужно - yandex.ts тоже трогает audioEngine.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

/**
 * Склейка фраз (`utils/voiceSequence.ts`): длительности шагов берутся из карт
 * ассетов, а ключи, которые передают экраны, обязаны в этих картах быть -
 * иначе шаг молча уйдёт в TTS-фолбэк (или промолчит для action).
 */
describe('voiceSequence - длительности шагов', () => {
  it('action: длительность из ACTION_DURATIONS_MS', () => {
    expect(stepDuration({ kind: 'action', key: 'naidybukvu' })).toBe(1200);
    expect(stepDuration({ kind: 'action', key: 'molodec' })).toBe(1000);
  });

  it('action: неизвестный ключ - запасной 1000 мс, а не NaN', () => {
    expect(stepDuration({ kind: 'action', key: 'net-takogo-klyucha' })).toBe(1000);
  });

  it('letter: длительность из LETTER_DURATIONS_MS', () => {
    expect(stepDuration({ kind: 'letter', letter: 'А' })).toBe(650);
    expect(stepDuration({ kind: 'letter', letter: 'И' })).toBe(400);
    expect(stepDuration({ kind: 'letter', letter: 'Ы' })).toBe(1150);
  });

  it('word: регистр нормализуется, слово без записи - запасной 1000 мс', () => {
    expect(stepDuration({ kind: 'word', word: 'Слон' })).toBe(800);
    expect(stepDuration({ kind: 'word', word: ' ЗАЯЦ ' })).toBe(650);
    expect(stepDuration({ kind: 'word', word: 'маша' })).toBe(1000); // записи нет
  });

  it('tts: не короче 800 мс и растёт с длиной фразы', () => {
    expect(stepDuration({ kind: 'tts', text: 'Молния!' })).toBe(800);
    expect(stepDuration({ kind: 'tts', text: 'Какая буква потерялась?' })).toBe(
      'Какая буква потерялась?'.length * 80,
    );
  });
});

describe('voiceSequence - ключи, которые передают экраны', () => {
  it('фразы-действия есть в ACTION_AUDIO вместе с длительностью', () => {
    const used = [
      'naidybukvu', // game, bubbles - задание раунда
      'kakayabukvapoteralas', // missing-letter - старт пузла
      'poteryalasbukva', // missing-letter - подсказка 💡
      'poprobuiesherazpoteryalasbikva', // missing-letter - подсказка после 2 ошибок
      'narisui', // trace-letter - задание
      'narisuibukvu', // draw-letter - вход в игру (задание + буква)
      'molnii', // bubbles - молния и грозовая погода
      'magnit', // bubbles - магнит
      'solnce', 'dojd', 'sneg', 'zima', 'osen', 'noch', 'tuman', 'raduga', // погода
    ];
    for (const key of used) {
      expect(ACTION_AUDIO).toHaveProperty(key);
      expect(ACTION_DURATIONS_MS[key]).toBeGreaterThan(0);
    }
  });

  it('буквы и слова для склеек записаны', () => {
    for (const letter of ['А', 'О', 'С', 'З', 'У']) {
      expect(LETTER_AUDIO).toHaveProperty(letter);
    }
    for (const word of ['слон', 'заяц', 'кот', 'медведь', 'ёжик']) {
      expect(WORD_AUDIO).toHaveProperty(word);
    }
  });
});
