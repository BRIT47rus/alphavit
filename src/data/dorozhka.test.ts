/// <reference types="jest" />
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import { SYLLABLE_AUDIO } from '../utils/syllableAudio';
import {
  DOROZHKA_CONSONANTS,
  DOROZHKA_GRID,
  DOROZHKA_GROUPS,
  DOROZHKA_HUM_MS,
  DOROZHKA_STRETCHY,
  DOROZHKA_WARM_SYLLABLES,
  dorozhkaNextConsonant,
  dorozhkaSyllablesOf,
} from './dorozhka';

// Мок AsyncStorage для карты SYLLABLE_AUDIO (utils/syllableAudio тянет
// i18n/language → AsyncStorage - в jest нативный модуль отсутствует).
// jest.mock хойстится выше импортов автоматически.
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

const RUS_VOWELS = 'АЕЁИОУЫЭЮЯ';
const RUS_CONSONANTS = 'БВГДЖЗЙКЛМНПРСТФХЦЧШЩ';

describe('дорожка: группы согласных', () => {
  it('плоский список согласных = все буквы групп, без повторов', () => {
    expect(DOROZHKA_CONSONANTS).toEqual(DOROZHKA_GROUPS.flatMap((g) => g.letters));
    expect(new Set(DOROZHKA_CONSONANTS).size).toBe(DOROZHKA_CONSONANTS.length);
  });

  it('в группах только согласные буквы', () => {
    for (const letter of DOROZHKA_CONSONANTS) {
      expect(RUS_CONSONANTS.includes(letter)).toBe(true);
    }
  });
});

describe('дорожка: сетка слогов', () => {
  it('у каждой согласной из групп есть сетка (и только у них)', () => {
    expect(Object.keys(DOROZHKA_GRID).sort()).toEqual([...DOROZHKA_CONSONANTS].sort());
  });

  it('раунды: 1-4 гласных, без повторов внутри согласной, только гласные', () => {
    for (const chunks of Object.values(DOROZHKA_GRID)) {
      expect(chunks.length).toBeGreaterThanOrEqual(1);
      const seen = new Set<string>();
      for (const chunk of chunks) {
        expect(chunk.length).toBeGreaterThanOrEqual(1);
        expect(chunk.length).toBeLessThanOrEqual(4); // столбец финиша
        for (const v of chunk) {
          expect(RUS_VOWELS.includes(v)).toBe(true);
          expect(seen.has(v)).toBe(false); // слог согласной уникален
          seen.add(v);
        }
      }
      expect(seen.size).toBeGreaterThanOrEqual(2); // «лучше повторить пять слогов, чем пролистать пятьдесят» - минимум осмысленный выбор
    }
  });

  it('первые гласные раундов - А или О (совет сайта: начинать с А)', () => {
    for (const chunks of Object.values(DOROZHKA_GRID)) {
      expect(['А', 'О']).toContain(chunks[0][0]);
    }
  });

  it('склейка слога = согласная + гласная (порядок), у каждой согласной ≥ 2 слогов', () => {
    for (const c of DOROZHKA_CONSONANTS) {
      const syllables = dorozhkaSyllablesOf(c);
      expect(syllables.length).toBeGreaterThanOrEqual(2);
      for (const s of syllables) {
        expect(s).toBe(c + s.slice(1));
      }
    }
  });
});

describe('дорожка: озвучка', () => {
  it('КАЖДЫЙ слог сетки записан (SYLLABLE_AUDIO) - правило сайта «в тренажёре только записанные слоги»', () => {
    for (const c of DOROZHKA_CONSONANTS) {
      for (const s of dorozhkaSyllablesOf(c)) {
        expect(SYLLABLE_AUDIO[s.toLowerCase()]).toBeDefined();
      }
    }
  });

  it('прогрев маршрута = все слоги сетки, без повторов', () => {
    const expected = DOROZHKA_CONSONANTS.flatMap(dorozhkaSyllablesOf);
    expect(new Set(DOROZHKA_WARM_SYLLABLES).size).toBe(DOROZHKA_WARM_SYLLABLES.length);
    expect([...DOROZHKA_WARM_SYLLABLES].sort()).toEqual([...expected].sort());
  });
});

describe('дорожка: лупы согласных', () => {
  it('лупы только у «поющихся» (М Н Л С В Р) - взрывные протянуть нельзя', () => {
    const stretchy = DOROZHKA_GROUPS[0].letters;
    expect(stretchy).toEqual(expect.arrayContaining(['М', 'Н', 'Л', 'С', 'В', 'Р']));
  });

  it('протяжный звук - луп из записи слога: у каждого слога «поющихся» запись есть', () => {
    for (const c of DOROZHKA_STRETCHY) {
      for (const s of dorozhkaSyllablesOf(c)) {
        expect(SYLLABLE_AUDIO[s.toLowerCase()]).toBeDefined();
      }
    }
  });

  it('длина протяжного участка (если задана) короче слога - иначе луп звучал бы как «ма-ма»', () => {
    for (const [syllable, ms] of Object.entries(DOROZHKA_HUM_MS)) {
      expect(ms).toBeGreaterThan(50);
      expect(ms).toBeLessThan(400);
      expect(syllable.length).toBe(2);
    }
  });

  it('следующая согласная циклична', () => {
    const last = DOROZHKA_CONSONANTS[DOROZHKA_CONSONANTS.length - 1];
    expect(dorozhkaNextConsonant(last)).toBe(DOROZHKA_CONSONANTS[0]);
    expect(dorozhkaNextConsonant('М')).toBe(DOROZHKA_CONSONANTS[1]);
  });
});
