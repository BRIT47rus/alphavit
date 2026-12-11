/// <reference types="jest" />
import React from 'react';
import TestRenderer from 'react-test-renderer';

// Reanimated 4 в jest не заводится - ручной мок (проверяем разметку, не анимации)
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

// expo-linear-gradient в jest - маркерный View, чтобы считать градиенты
jest.mock('expo-linear-gradient', () => {
  const React = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  const LinearGradient = (props: Record<string, unknown>) =>
    React.createElement(RN.View, { ...props, testID: 'disco-gradient' });
  return { __esModule: true, LinearGradient };
});

// jest.mock обязан стоять до импорта компонента (hoisting)
// eslint-disable-next-line import/first
import WordWinDisco from './WordWinDisco';

const bounds = { width: 568, height: 320 };

function gradients(tree: TestRenderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) => typeof node.type === 'string' && node.props.testID === 'disco-gradient',
  );
}

describe('WordWinDisco (волна v2, блок C)', () => {
  it('летящая ветка рендерит 5 цветных градиентных пятен', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinDisco bounds={bounds} reduceMotion={false} />,
      );
    });
    expect(gradients(tree).length).toBe(5);
  });

  it('reduceMotion - статичная ветка: один градиентный слой, без пятен-орбит', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinDisco bounds={bounds} reduceMotion onDone={() => {}} />,
      );
    });
    expect(gradients(tree).length).toBe(1);
  });

  it('слои не перехватывают тапы (pointerEvents none) - кнопки победы кликабельны', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <WordWinDisco bounds={bounds} reduceMotion={false} />,
      );
    });
    const layers = tree.root.findAll(
      (node) => typeof node.type === 'string' && node.props.pointerEvents === 'none',
    );
    expect(layers.length).toBeGreaterThan(0);
  });
});


