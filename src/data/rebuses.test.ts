/// <reference types="jest" />
import {
  REBUSES,
  REBUS_EMOJI,
  REBUS_OPTION_SYLLABLES,
  REBUS_WARM_SYLLABLES,
  REBUS_WARM_WORDS,
  rebusSegments,
  sessionOrderRebuses,
  rebusCycle,
} from './rebuses';

/**
 * Инварианты пула ребусов: элементы в сумме дают ответ (лента победы режет
 * слово ровно по элементам), в каждом шифре есть картинка-слово (иначе
 * «секрета» нет - только буквы/чипы), у каждого варианта есть слоги и их
 * склейка даёт слово, дистракторы не собираются из шифра, а порядок
 * сессии идёт от простого к сложному.
 */
describe('пул ребусов: целостность', () => {
  it('склейка элементов совпадает с ответом', () => {
    const broken = REBUSES.filter((rb) => {
      const joined = rb.elements
        .map((el) => (el.kind === 'picture' ? el.word : el.kind === 'letter' ? el.letter : el.text))
        .join('');
      return joined !== rb.answer;
    });
    expect(broken.map((rb) => rb.answer)).toEqual([]);
  });

  it('rebusSegments режет ответ ровно на элементы', () => {
    for (const rb of REBUSES) {
      const segments = rebusSegments(rb);
      expect(segments.map((s) => s.text).join('')).toBe(rb.answer);
      expect(segments.length).toBe(rb.elements.length);
      for (const s of segments) expect(s.text.length).toBeGreaterThan(0);
    }
  });

  it('в каждом шифре 2-3 элемента и есть элемент НЕ-чип (картинка/буква)', () => {
    for (const rb of REBUSES) {
      expect(rb.elements.length).toBeGreaterThanOrEqual(2);
      expect(rb.elements.length).toBeLessThanOrEqual(3);
      expect(rb.elements.some((el) => el.kind !== 'chunk')).toBe(true);
    }
  });

  it('у каждого элемента непустые слово/буква/звук; звук слога - строчными', () => {
    for (const rb of REBUSES) {
      for (const el of rb.elements) {
        if (el.kind === 'picture') expect(el.word.length).toBeGreaterThan(0);
        if (el.kind === 'letter') expect(el.letter.length).toBe(1);
        if (el.kind === 'chunk') {
          expect(el.text.length).toBeGreaterThan(0);
          expect(el.sound).toBe(el.sound.toLowerCase());
        }
      }
    }
  });

  it('два дистрактора, они не ответ и не элементы своего шифра', () => {
    for (const rb of REBUSES) {
      const own = new Set(
        rb.elements.map((el) =>
          el.kind === 'picture' ? el.word : el.kind === 'letter' ? el.letter : el.text,
        ),
      );
      expect(new Set(rb.distractors).size).toBe(rb.distractors.length);
      expect(rb.distractors.length).toBe(2);
      for (const d of rb.distractors) {
        expect(d).not.toBe(rb.answer);
        expect(own.has(d)).toBe(false);
      }
    }
  });

  it('ответы не повторяются', () => {
    const answers = REBUSES.map((rb) => rb.answer);
    expect(new Set(answers).size).toBe(answers.length);
  });
});

describe('варианты ответа: слоги', () => {
  it('у ответов и дистракторов есть деление на слоги, склейка даёт слово', () => {
    for (const rb of REBUSES) {
      const words = [rb.answer, ...rb.distractors];
      for (const w of words) {
        const syllables = REBUS_OPTION_SYLLABLES[w];
        expect(syllables).toBeDefined();
        expect(syllables.join('')).toBe(w);
        expect(syllables.length).toBeGreaterThanOrEqual(1);
        for (const s of syllables) expect(s.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('порядок сессии', () => {
  it('в каждом круге шесть простых и три сложных задания без повторов', () => {
    for (const cycle of [rebusCycle((a) => a), rebusCycle((a) => [...a].reverse())]) {
      expect(cycle.map((r) => r.elements.length)).toEqual([2, 2, 2, 2, 2, 2, 3, 3, 3]);
      expect(new Set(cycle.map((r) => r.answer)).size).toBe(9);
    }
  });

  it('сначала 2-элементные, потом 3-элементные, без потерь', () => {
    const identity = <T,>(arr: T[]): T[] => [...arr];
    const order = sessionOrderRebuses(identity);
    expect(order.length).toBe(REBUSES.length);
    const counts = order.map((rb) => rb.elements.length);
    expect([...new Set(counts)]).toEqual([...new Set(counts)].sort((a, b) => a - b));
  });

  it('перемешивание не теряет ребусы', () => {
    const reverse = <T,>(arr: T[]): T[] => [...arr].reverse();
    const order = sessionOrderRebuses(reverse);
    expect(order.length).toBe(REBUSES.length);
    expect(new Set(order.map((rb) => rb.answer)).size).toBe(REBUSES.length);
  });
});

describe('прогрев маршрута', () => {
  it('в списке прогрева есть все слова-картинки и все ответы', () => {
    const warm = new Set(REBUS_WARM_WORDS);
    for (const rb of REBUSES) {
      for (const el of rb.elements) {
        if (el.kind === 'picture') expect(warm.has(el.word)).toBe(true);
      }
      expect(warm.has(rb.answer)).toBe(true);
    }
  });

  it('слоги-чипы шифра перечислены в прогреве строчными', () => {
    // Записи чипов стражится live-проверкой (импорт SYLLABLE_AUDIO тянет
    // в jest нативный AsyncStorage через sounds.ts - не подключаем).
    const warmSyllables = new Set(REBUS_WARM_SYLLABLES);
    for (const rb of REBUSES) {
      for (const el of rb.elements) {
        if (el.kind !== 'chunk') continue;
        expect(el.sound).toBe(el.sound.toLowerCase());
        expect(warmSyllables.has(el.sound)).toBe(true);
      }
    }
  });
});

describe('картинки шифра', () => {
  it('все слова-картинки имеют webp, эмодзи-фолбэк не нужен', () => {
    expect(REBUS_EMOJI).toEqual({});
  });
});
