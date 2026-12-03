/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setLang } from '../i18n/language';
import {
  getTrainerSession,
  loadTrainerProgress,
  pickTrainerLetter,
  startTrainerSession,
  trainerLetterFromRoute,
} from './trainer';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

/**
 * Регресс 2026-12-05: буквы алфавита не должны протекать в чужую версию.
 * До фикса тренажёр был прибит к русскому набору: после перехода РУ→EN он
 * передавал английским играм русскую букву, и раунд «Найди букву» состоял
 * из неё одной. Прогресс теперь ведётся в каждом языке отдельно.
 */
describe('тренажёр - алфавит по версии', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    setLang('ru');
  });

  afterAll(() => {
    setLang('ru');
  });

  it('pickTrainerLetter выдаёт буквы текущего языка', () => {
    setLang('ru');
    for (let i = 0; i < 30; i += 1) {
      const letter = pickTrainerLetter([]);
      expect(letter).toMatch(/^[А-ЯЁ]$/);
    }
    setLang('en');
    for (let i = 0; i < 30; i += 1) {
      const letter = pickTrainerLetter([]);
      expect(letter).toMatch(/^[A-Z]$/);
    }
  });

  it('trainerLetterFromRoute: буква чужой версии не проходит', () => {
    setLang('en');
    expect(trainerLetterFromRoute({ trainer: '1', letter: 'А' })).toBeNull();
    expect(trainerLetterFromRoute({ trainer: '1', letter: 'A' })).toBe('A');
    setLang('ru');
    expect(trainerLetterFromRoute({ trainer: '1', letter: 'A' })).toBeNull();
    expect(trainerLetterFromRoute({ trainer: '1', letter: 'А' })).toBe('А');
    // без параметра тренажёра - обычный режим игры
    expect(trainerLetterFromRoute({ letter: 'А' })).toBeNull();
  });

  it('getTrainerSession: цепочка чужой буквы обрывается при смене версии', () => {
    setLang('ru');
    startTrainerSession('А');
    expect(getTrainerSession()?.letter).toBe('А');
    setLang('en');
    expect(getTrainerSession()).toBeNull();
    // и в обратную сторону
    startTrainerSession('B');
    expect(getTrainerSession()?.letter).toBe('B');
    setLang('ru');
    expect(getTrainerSession()).toBeNull();
  });

  it('прогресс каждого языка отдельный; плоская запись мигрирует в ru', async () => {
    // старый формат (до 2026-12-05) - плоская запись русского прогресса
    await AsyncStorage.setItem(
      '@alphabet_trainer',
      JSON.stringify({ mastered: ['А'], currentLetter: 'Б', gateOpen: true }),
    );

    setLang('ru');
    const ru = await loadTrainerProgress();
    expect(ru.mastered).toEqual(['А']);
    expect(ru.currentLetter).toBe('Б');

    // EN-прогресс чист: русские «выученные» буквы его не отравляют
    setLang('en');
    const en = await loadTrainerProgress();
    expect(en.mastered).toEqual([]);
    expect(en.currentLetter ?? '').toMatch(/^[A-Z]$/);

    // запись EN не затёрла русский прогресс
    setLang('ru');
    const ruAgain = await loadTrainerProgress();
    expect(ruAgain.currentLetter).toBe('Б');
  });
});
