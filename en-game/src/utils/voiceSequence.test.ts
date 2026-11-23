import { ACTION_AUDIO, ACTION_DURATIONS_MS } from './actionAudio';
import { LETTER_AUDIO, WORD_AUDIO } from './letterAudio';
import { stepDuration } from './voiceSequence';

// voiceSequence тянет sounds.ts → storage.ts (AsyncStorage) и audioEngine.
// Нативные модули в Jest не поднимаются: подменяем хранилище моком из пакета
// (как в storage.test.ts), а облако не нужно — yandex.ts тоже трогает audioEngine.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

/**
 * Склейка фраз (`utils/voiceSequence.ts`): длительности шагов берутся из карт
 * ассетов, а ключи, которые передают экраны, обязаны в этих картах быть —
 * иначе шаг молча уйдёт в TTS-фолбэк (или промолчит для action).
 */
describe('voiceSequence — длительности шагов', () => {
  it('action: длительность из ACTION_DURATIONS_MS', () => {
    expect(stepDuration({ kind: 'action', key: 'naidybukvu' })).toBe(1200);
    expect(stepDuration({ kind: 'action', key: 'molodec' })).toBe(1000);
  });

  it('action: неизвестный ключ — запасной 1000 мс, а не NaN', () => {
    expect(stepDuration({ kind: 'action', key: 'net-takogo-klyucha' })).toBe(1000);
  });

  it('letter: записи EN нет — TTS-оценка по длине (макс. 700 мс)', () => {
    expect(stepDuration({ kind: 'letter', letter: 'I' })).toBe(700);
    expect(stepDuration({ kind: 'letter', letter: 'W' })).toBe(700);
  });

  it('word: записи EN нет — TTS-оценка ~90 мс/символ (макс. 1000 мс)', () => {
    expect(stepDuration({ kind: 'word', word: 'Sun' })).toBe(1000); // max(1000, 3*90)
    expect(stepDuration({ kind: 'word', word: ' BUTTERFLY ' })).toBe(1000);
  });

  it('tts: не короче 800 мс и растёт с длиной фразы', () => {
    expect(stepDuration({ kind: 'tts', text: 'Молния!' })).toBe(800);
    expect(stepDuration({ kind: 'tts', text: 'Какая буква потерялась?' })).toBe(
      'Какая буква потерялась?'.length * 80,
    );
  });
});

describe('voiceSequence — ключи, которые передают экраны', () => {
  it('фразы-действия есть в ACTION_AUDIO вместе с длительностью', () => {
    const used = [
      'naidybukvu', // game, bubbles — задание раунда
      'kakayabukvapoteralas', // missing-letter — старт пузла
      'poteryalasbukva', // missing-letter — подсказка 💡
      'poprobuiesherazpoteryalasbikva', // missing-letter — подсказка после 2 ошибок
      'narisui', // trace-letter — задание
      'narisuibukvu', // draw-letter — вход в игру (задание + буква)
      'molnii', // bubbles — молния и грозовая погода
      'magnit', // bubbles — магнит
      'solnce', 'dojd', 'sneg', 'zima', 'osen', 'noch', 'tuman', 'raduga', // погода
    ];
    for (const key of used) {
      expect(ACTION_AUDIO).toHaveProperty(key);
      expect(ACTION_DURATIONS_MS[key]).toBeGreaterThan(0);
    }
  });

  it('EN: буквы и слова склеек говорят TTS — карты записей пустые', () => {
    // EN-версия (2026-11-23): записей букв/слов нет, playLetterSound /
    // playWordSound уходят в TTS (sounds.ts). Карты пусты осознанно;
    // когда владелец запишет mp3 (docs/VOICING.md) — карты заполнятся,
    // и этот тест снова потребует покрытия склеек.
    expect(Object.keys(LETTER_AUDIO)).toHaveLength(0);
    expect(Object.keys(WORD_AUDIO)).toHaveLength(0);
  });
});
