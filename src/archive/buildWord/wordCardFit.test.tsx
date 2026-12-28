/// <reference types="jest" />
import React from 'react';
import TestRenderer from 'react-test-renderer';

// Reanimated 4 в jest не заводится (нативный worklets-модуль) - ручной мок,
// тот же паттерн, что в wordWinBurst.test.tsx (проверяем разметку, не анимации).
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  const makeAnimated = (Comp: React.ComponentType<unknown>) =>
    React.forwardRef(function AnimatedPass(props: Record<string, unknown>, ref: React.Ref<unknown>) {
      return React.createElement(Comp, { ...props, ref });
    });
  const Actual = {
    default: { View: RN.View, Text: RN.Text, createAnimatedComponent: makeAnimated },
    View: RN.View,
    Text: RN.Text,
    createAnimatedComponent: makeAnimated,
    useSharedValue: (init: unknown) => React.useRef({ value: init }).current,
    useAnimatedStyle: (fn: () => unknown) => fn(),
    withTiming: () => ({ __anim: true }),
    withSpring: () => ({ __anim: true }),
    withSequence: (...items: unknown[]) => ({ __anim: true, items }),
    withDelay: (_ms: unknown, anim: unknown) => anim,
    withRepeat: (anim: unknown) => anim,
    cancelAnimation: () => {},
    interpolateColor: (_v: unknown, _a: unknown, _b: unknown) => '#000000',
    Easing: { linear: (t: number) => t, quad: (t: number) => t, cubic: (t: number) => t, in: (f: unknown) => f, out: (f: unknown) => f, inOut: (f: unknown) => f },
  };
  return { __esModule: true, ...Actual };
});

// expo-video в jest не заводится - ForLiveVideo рисует fallback (картинку/эмодзи)
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ play: () => {}, muted: true, loop: true }),
  VideoView: () => null,
}));
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({}) } }));
// AnimatedWord гоняет RN Animated-таймеры после teardown - в этом тесте он не нужен
jest.mock('../../components/study/AnimatedWord', () => ({ __esModule: true, default: () => null }));

// jest.mock обязан стоять до импорта компонента (hoisting); import/first ругается намеренно
// eslint-disable-next-line import/first
import WordCard, { reservedEmojiBox, WIN_STATIC_SCALE } from './WordCard';
// eslint-disable-next-line import/first
import type { BuildWord } from '../../data/buildWords';

const word: BuildWord = {
  text: 'КОТ',
  emoji: '🐱',
  syllables: [{ text: 'КОТ', sound: 'кот' }],
};

describe('резервный контейнер картинки (волна v2, блок A)', () => {
  it('на победе можно повторить слово и видеть читаемый слог без анимации', () => {
    const onPress = jest.fn();
    const fox = {
      text: 'ЛИСА', emoji: '🦊',
      syllables: [{ text: 'ЛИ', sound: 'ли' }, { text: 'СА', sound: 'са' }],
    };
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordCard word={fox} runKey={1} emojiSize={90} font={24} celebrating
          golden={false} winEmojiScale={1.5} reduceMotion reading={1} onPress={onPress} />,
      );
    });
    const button = tree.root.findByProps({ accessibilityRole: 'button', onPress });
    expect(button.props.disabled).toBeFalsy();
    button.props.onPress();
    expect(onPress).toHaveBeenCalledTimes(1);
    const highlighted = tree.root.findAll(n => n.props.style?.textDecorationLine === 'underline');
    expect(highlighted.length).toBeGreaterThan(0);
    expect(highlighted.every(n => n.props.children === 'СА')).toBe(true);
    TestRenderer.act(() => tree.unmount());
  });

  it('вне праздника контейнер равен базовому размеру (карточка не раздувается)', () => {
    expect(reservedEmojiBox(100, 1.5, false)).toEqual({ width: 100, height: 100 });
  });

  it('на празднике контейнер вмещает картинку при winEmojiScale 1.5 (+ страховочный паддинг)', () => {
    const box = reservedEmojiBox(100, 1.5, true);
    expect(box.width).toBeGreaterThanOrEqual(100 * 1.5);
    expect(box.height).toBeGreaterThanOrEqual(100 * 1.5);
  });

  it('reduceMotion: резерв под статичный масштаб 1.15, не под 1.5', () => {
    // WordCard при reduceMotion ставит maxWinScale = WIN_STATIC_SCALE
    const box = reservedEmojiBox(100, WIN_STATIC_SCALE, true);
    expect(box.height).toBeGreaterThanOrEqual(100 * WIN_STATIC_SCALE);
    expect(box.height).toBeLessThan(100 * 1.5);
  });

  it('рендер WordCard на празднике: контейнер-View несёт резервный размер', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordCard
          word={word}
          runKey={1}
          emojiSize={100}
          font={26}
          celebrating
          golden={false}
          winEmojiScale={1.5}
          reduceMotion={false}
          onPress={() => {}}
        />,
      );
    });
    const hosts = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.style !== undefined,
    );
    // Хост-View с резервной высотой ≥ 150 (100 × 1.5)
    const reserveBox = hosts.find((n) => {
      const s = n.props.style;
      const flat = Array.isArray(s) ? Object.assign({}, ...s.filter(Boolean)) : s;
      return flat && flat.height >= 150 && flat.width >= 150;
    });
    expect(reserveBox).toBeDefined();
  });
});


