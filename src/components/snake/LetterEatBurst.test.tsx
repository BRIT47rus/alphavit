import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import LetterEatBurst from './LetterEatBurst';

/**
 * Волна v2 (F): смоук-тесты взрыва. Полёт частиц покрыт чистыми функциями
 * в snakeBurstEmoji.test.ts; здесь — статичная ветка reduceMotion
 * (без Reanimated-хуков) и поведение «глиф бомбы — символ 💣».
 *
 * Reanimated в jest мокается минимально: в репо нет его jest-setup,
 * нативный модуль worklets в node-окружении не поднимается. Статичная
 * ветка хуков не вызывает — стабы нужны только для загрузки модуля.
 */
jest.mock('react-native-reanimated', () => {
  const { View, Text } = require('react-native');
  const identity = (v: unknown) => v;
  return {
    __esModule: true,
    default: { View, Text },
    useSharedValue: (v: unknown) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withTiming: identity,
    withDelay: (_d: unknown, v: unknown) => v,
    withSequence: (...xs: unknown[]) => xs[0],
    withSpring: identity,
    withRepeat: (v: unknown) => v,
    cancelAnimation: () => undefined,
    interpolate: () => 0,
    runOnJS: identity,
    Easing: { out: identity, in: identity, inOut: identity, quad: {} },
  };
});

const ORIGIN = { x: 120, y: 90 };

describe('LetterEatBurst — статичная ветка (reduceMotion)', () => {
  let renderer: ReactTestRenderer | null = null;

  afterEach(() => {
    if (renderer) {
      act(() => renderer?.unmount());
      renderer = null;
    }
  });

  it('буква «К» — статичный глиф-картинка, НЕ фолбэк на букву', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="К" boardSize={480} cell={40} reduceMotion />,
      );
    });
    // Картинка-глиф присутствует (в jest ассет — {testUri})
    const images = renderer!.root.findAll(
      (node) => node.props.source !== undefined && node.props.source !== null,
    );
    expect(images.length).toBeGreaterThan(0);
    // Фолбэк-текст «К» НЕ отрисован (вариант-картинка выиграл)
    const letterTexts = renderer!.root.findAll(
      (node) => typeof node.props.children === 'string' && node.props.children === 'К',
    );
    expect(letterTexts.length).toBe(0);
  });

  it('бомба «💣» — статичный глиф 💣 на 300 мс (ветка reduceMotion)', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="💣" boardSize={480} cell={40} reduceMotion />,
      );
    });
    // Фолбэк-механизм отдал сам символ 💣 (не картинку)
    const bombText = renderer!.root.findByProps({ children: '💣' });
    expect(bombText).toBeTruthy();
    expect(typeof bombText.props.style.fontSize).toBe('number');
  });

  it('слой не блокирует ввод (pointerEvents="none")', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="А" boardSize={480} cell={40} reduceMotion />,
      );
    });
    const root = renderer!.root.findByProps({ accessibilityLabel: 'Взрыв А' });
    expect(root.props.pointerEvents).toBe('none');
  });
});
