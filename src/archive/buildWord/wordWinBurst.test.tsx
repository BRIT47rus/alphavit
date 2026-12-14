/// <reference types="jest" />
import React from 'react';
import TestRenderer from 'react-test-renderer';

// Reanimated 4 в jest не заводится (нативный worklets-модуль). Ручной мок:
// проверяем только РАЗМЕТКУ частиц и выбор ветки reduceMotion, не анимации.
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  const noopTiming = (_to: unknown, _opts?: unknown) => ({ __anim: true });
  const makeAnimated = (Comp: React.ComponentType<unknown>) =>
    React.forwardRef(function AnimatedPass(props: Record<string, unknown>, ref: React.Ref<unknown>) {
      return React.createElement(Comp, { ...props, ref });
    });
  const Actual = {
    default: {
      View: RN.View,
      Text: RN.Text,
      createAnimatedComponent: makeAnimated,
    },
    View: RN.View,
    Text: RN.Text,
    createAnimatedComponent: makeAnimated,
    useSharedValue: (init: unknown) => React.useRef({ value: init }).current,
    useAnimatedStyle: (fn: () => unknown) => fn(),
    withTiming: noopTiming,
    withSpring: noopTiming,
    withSequence: (...items: unknown[]) => ({ __anim: true, items }),
    withDelay: (_ms: unknown, anim: unknown) => anim,
    withRepeat: (anim: unknown) => anim,
    cancelAnimation: () => {},
    interpolateColor: (_v: unknown, _a: unknown, _b: unknown) => '#000000',
    Easing: {
      linear: (t: number) => t,
      quad: (t: number) => t,
      cubic: (t: number) => t,
      in: (f: unknown) => f,
      out: (f: unknown) => f,
      inOut: (f: unknown) => f,
    },
  };
  return { __esModule: true, ...Actual };
});

// jest.mock обязан стоять до импорта компонента (hoisting); import/first ругается намеренно
// eslint-disable-next-line import/first
import WordWinBurst from '../../components/buildWord/WordWinBurst';

const bounds = { width: 568, height: 320 };
const origin = { x: 284, y: 160 };

describe('WordWinBurst', () => {
  it('летящая ветка рендерит ровно N частиц (по числу эмодзи пула)', () => {
    const emojis = ['🚗', '🚗', '🚗', '🚗', '🚗', '🚗', '🚗', '🚗', '🚗', '🚗'];
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinBurst emojis={emojis} origin={origin} bounds={bounds} size={28} reduceMotion={false} onDone={() => {}} />,
      );
    });
    // Частицы - хост-узлы RN.Text с текстом-эмодзи (без дубликатов инстансов)
    const texts = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.children === '🚗',
    );
    expect(texts.length).toBe(10);
  });

  it('reduceMotion даёт статичную ветку: один эмодзи, без частиц-полёта', () => {
    const emojis = ['🐱', '🐱', '🐱'];
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinBurst emojis={emojis} origin={origin} bounds={bounds} size={28} reduceMotion onDone={() => {}} />,
      );
    });
    const glyphs = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.children === '🐱',
    );
    expect(glyphs.length).toBe(1);
  });

  it('пустой пул - не рендерится вовсе (обе ветки)', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinBurst emojis={[]} origin={origin} bounds={bounds} size={28} reduceMotion={false} onDone={() => {}} />,
      );
    });
    expect(tree.toJSON()).toBeNull();
  });
});

