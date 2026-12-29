/// <reference types="jest" />
import { VOCAB_WORDS } from '../data/vocabWords';
import { isAudioPaused, playWordAsset, warmVoiceAssets } from './audioEngine';
import { hasUserGesture } from './firstGesture';
import { getWordAudio } from './letterAudio';
import { isSoundEnabled } from './sounds';
import { Speech } from './speech';
import { VOCAB_AUDIO, VOCAB_DURATIONS_MS } from './vocabAudio';
import { VOCAB_MODES } from './vocabGame';
import { speakVocabWord, stopVocabVoice } from './vocabVoice';

jest.mock('./audioEngine', () => ({
  isAudioPaused: jest.fn(() => false),
  playWordAsset: jest.fn(async () => true),
  warmVoiceAssets: jest.fn(async (_channel, _assets, done) => done(true)),
}));
jest.mock('./firstGesture', () => ({ hasUserGesture: jest.fn(() => true) }));
jest.mock('./sounds', () => ({ isSoundEnabled: jest.fn(() => true), stopWordSound: jest.fn() }));
jest.mock('./speech', () => ({ Speech: { stop: jest.fn(), speak: jest.fn() } }));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => {
  stopVocabVoice();
  jest.useRealTimers();
});

it('связывает записи и длительности со словарём', () => {
  const words = VOCAB_WORDS.map(w => w.word);
  expect(Object.keys(VOCAB_AUDIO)).toHaveLength(317);
  expect(Object.keys(VOCAB_AUDIO).sort()).toEqual(Object.keys(VOCAB_DURATIONS_MS).sort());
  for (const [word, ms] of Object.entries(VOCAB_DURATIONS_MS)) {
    expect(words).toContain(word);
    expect(ms).toBeGreaterThan(300);
    expect(ms % 50).toBe(0);
  }
  expect(words.filter(w => VOCAB_AUDIO[w] == null && getWordAudio(w) == null).sort()).toEqual([
    'здравствуйте', 'километр', 'ноябрь', 'октябрь', 'сентябрь', 'снегирь', 'театр',
    'февраль', 'четыре', 'январь',
  ]);
});

it.each(VOCAB_MODES)('%s: произносит слово только после инструкции', async mode => {
  speakVocabWord('собака', { mode });
  expect(playWordAsset).not.toHaveBeenCalled();
  jest.mocked(Speech.speak).mock.calls[0][1]?.onDone?.();
  await jest.advanceTimersByTimeAsync(0);
  expect(playWordAsset).toHaveBeenCalledWith(VOCAB_AUDIO.собака);
});

it('повтор снимает автозапуск, уход отменяет ассоциацию', async () => {
  speakVocabWord('собака', { delay: 350 });
  speakVocabWord('собака', { hint: 'Подсказка' });
  await jest.advanceTimersByTimeAsync(400);
  expect(playWordAsset).toHaveBeenCalledTimes(1);
  stopVocabVoice();
  await jest.runAllTimersAsync();
  expect(Speech.speak).not.toHaveBeenCalled();
});

it('прерывает загрузку при выходе и не читает старое задание', async () => {
  speakVocabWord('собака', { mode: 'dictation' });
  const done = jest.mocked(Speech.speak).mock.calls[0][1]?.onDone;
  speakVocabWord('воробей');
  stopVocabVoice();
  done?.();
  await jest.runAllTimersAsync();
  expect(playWordAsset).not.toHaveBeenCalled();
});

it('переходит к подсказке после слова, если звук доступен', async () => {
  speakVocabWord('воробей', { hint: 'Подсказка' });
  await jest.advanceTimersByTimeAsync(VOCAB_DURATIONS_MS.воробей);
  expect(Speech.speak).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(150);
  expect(Speech.speak).toHaveBeenCalledWith('Подсказка', expect.anything());
});

it('поддерживает общие записи, свои слова и ошибку декодирования', async () => {
  speakVocabWord('арбуз');
  await jest.advanceTimersByTimeAsync(0);
  expect(playWordAsset).toHaveBeenCalledWith(getWordAudio('арбуз'));
  speakVocabWord('одуванчики');
  expect(Speech.speak).toHaveBeenCalledWith('одуванчики.', expect.anything());
  speakVocabWord('одуванчики', { mode: 'dictation' });
  expect(Speech.speak).toHaveBeenCalledWith('Слушай и напиши слово. одуванчики.', expect.anything());
  jest.mocked(warmVoiceAssets).mockImplementationOnce(async (_channel, _assets, done) => done?.(false));
  speakVocabWord('собака');
  await jest.advanceTimersByTimeAsync(0);
  expect(Speech.speak).toHaveBeenCalledWith('собака', expect.anything());
});

it('молчит без жеста, при отключении и во время рекламной паузы', async () => {
  jest.mocked(hasUserGesture).mockReturnValueOnce(false);
  speakVocabWord('собака');
  jest.mocked(isSoundEnabled).mockReturnValueOnce(false);
  speakVocabWord('собака');
  jest.mocked(isAudioPaused).mockReturnValueOnce(true);
  speakVocabWord('собака');
  await jest.runAllTimersAsync();
  expect(Speech.speak).not.toHaveBeenCalled();
  expect(playWordAsset).not.toHaveBeenCalled();
});
