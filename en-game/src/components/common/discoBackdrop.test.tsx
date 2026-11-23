/// <reference types="jest" />
import React from 'react';
import TestRenderer from 'react-test-renderer';

// Reanimated 4 в jest не заводится (нативный worklets-модуль). Ручной мок:
// проверяем РАЗМЕТКУ кругов и выбор ветки reduceMotion, не сами анимации
// (паттерн wordWinBurst.test.tsx).
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  const noopTiming = (_to: unknown, _opts?: unknown) => ({ __anim: true });
  const Actual = {
    default: {
      View: RN.View,
      Text: RN.Text,
      createAnimatedComponent: (Comp: React.ComponentType<unknown>) => Comp,
    },
    View: RN.View,
    Text: RN.Text,
    createAnimatedComponent: (Comp: React.ComponentType<unknown>) => Comp,
    useSharedValue: (init: unknown) => React.useRef({ value: init }).current,
    useAnimatedStyle: (fn: () => unknown) => fn(),
    withTiming: noopTiming,
    withSpring: noopTiming,
    withSequence: (...items: unknown[]) => ({ __anim: true, items }),
    withDelay: (_ms: unknown, anim: unknown) => anim,
    withRepeat: (anim: unknown) => anim,
    cancelAnimation: () => {},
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

// expo-linear-gradient — нативный модуль: в jest подменяем на прозрачный View,
// пропы (включая testID/colors) проходят насквозь. jest.requireActual внутри
// фабрики — out-of-scope переменные в фабрике запрещены.
jest.mock('expo-linear-gradient', () => {
  const React = jest.requireActual('react');
  return {
    LinearGradient: (props: Record<string, unknown>) =>
      React.createElement('View', props),
  };
});

// jest.mock обязан стоять до импорта компонента (hoisting)
// eslint-disable-next-line import/first
import DiscoBackdrop from './DiscoBackdrop';
// eslint-disable-next-line import/first
import { APP_THEME } from '../../utils/theme';

const bounds = { width: 568, height: 320 };
const colors = [
  APP_THEME.accentBlue,
  APP_THEME.accentPurple,
  APP_THEME.accentGold,
  APP_THEME.accentGreen,
  APP_THEME.accentBlue,
];

function circlesOf(tree: TestRenderer.ReactTestRenderer) {
  // только хост-узлы (мок LinearGradient виден в дереве как функция)
  return tree.root.findAll(
    (node) =>
      typeof node.type === 'string' &&
      typeof node.props.testID === 'string' &&
      String(node.props.testID).startsWith('disco-circle-'),
  );
}

describe('DiscoBackdrop', () => {
  it('анимированная ветка рендерит ровно N=5 кругов (ТЗ Q8)', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DiscoBackdrop colors={colors} bounds={bounds} reduceMotion={false} />,
      );
    });
    expect(circlesOf(tree).length).toBe(5);
  });

  it('reduceMotion даёт статичную ветку: те же N кругов, без вращения', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DiscoBackdrop colors={colors} bounds={bounds} reduceMotion />,
      );
    });
    expect(circlesOf(tree).length).toBe(5);
    // статичная ветка: rotate 0deg (spin не запускается)
    const layer = tree.root.findByProps({ accessible: false });
    expect(JSON.stringify(layer.props.style)).toContain('0deg');
  });

  it('проп count меняет число кругов', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DiscoBackdrop colors={colors} bounds={bounds} count={3} reduceMotion={false} />,
      );
    });
    expect(circlesOf(tree).length).toBe(3);
  });

  it('цвета кругов — только переданные токены (без литералов)', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DiscoBackdrop colors={colors} bounds={bounds} reduceMotion={false} />,
      );
    });
    for (const c of circlesOf(tree)) {
      expect(colors).toContain((c.props.colors as readonly string[])[0]);
    }
  });

  it('count=0 — слой не рендерится вовсе', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      tree = TestRenderer.create(
        <DiscoBackdrop colors={colors} bounds={bounds} count={0} reduceMotion={false} />,
      );
    });
    expect(tree.toJSON()).toBeNull();
  });
});
