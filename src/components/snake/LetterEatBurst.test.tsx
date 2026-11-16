import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import LetterEatBurst from './LetterEatBurst';

/**
 * Волна v3 (блок B): смоук-тесты взрыва. Полёт частиц покрыт чистыми
 * функциями в snakeBurstEmoji.test.ts; здесь — статичная ветка reduceMotion,
 * «только Text (эмодзи), никаких Image» и минимальный размер глифа.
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

describe('LetterEatBurst v3 — только эмодзи, без webp', () => {
  let renderer: ReactTestRenderer | null = null;

  afterEach(() => {
    if (renderer) {
      act(() => renderer?.unmount());
      renderer = null;
    }
  });

  it('«К» — эмодзи-Text (НЕ <Image>, НЕ фолбэк-буква)', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="К" boardSize={480} cell={40} reduceMotion />,
      );
    });
    // Ни одного Image в дереве (webp больше не рисуется)
    const images = renderer!.root.findAll(
      (node) => node.props.source !== undefined && node.props.source !== null,
    );
    expect(images.length).toBe(0);
    // Глиф — эмодзи-строка из LETTER_WORDS (не буква «К»)
    const texts = renderer!.root.findAll(
      (node) => typeof node.props.children === 'string' && node.props.children !== '',
    );
    const glyphs = texts.map((n) => n.props.children);
    expect(glyphs).not.toContain('К');
    expect(glyphs.length).toBeGreaterThan(0);
  });

  it('глиф крупный: fontSize ≥ 32 px', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="К" boardSize={480} cell={28} reduceMotion />,
      );
    });
    const texts = renderer!.root.findAll(
      (node) => typeof node.props.style?.fontSize === 'number',
    );
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) {
      expect(t.props.style.fontSize).toBeGreaterThanOrEqual(32);
    }
  });

  it('бомба «💣» — статичный глиф 💣 (фолбэк) на 300 мс', () => {
    act(() => {
      renderer = create(
        <LetterEatBurst origin={ORIGIN} letter="💣" boardSize={480} cell={40} reduceMotion />,
      );
    });
    const bombText = renderer!.root.findByProps({ children: '💣' });
    expect(bombText).toBeTruthy();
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
