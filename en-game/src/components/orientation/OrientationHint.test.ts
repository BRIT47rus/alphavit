/// <reference types="jest" />
import { createElement } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { useResponsive } from '../../utils/responsive';
import { setStreakPhase } from '../../utils/streakGate';
import OrientationHint, { ORIENTATION_HINT_KEY } from './OrientationHint';

const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

jest.mock('../../utils/responsive', () => ({ useResponsive: jest.fn() }));

jest.mock('expo-router', () => ({ usePathname: jest.fn(() => '/') }));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockResponsive = useResponsive as unknown as jest.Mock;
const mockPathname = usePathname as unknown as jest.Mock;
const getItemMock = AsyncStorage.getItem as unknown as jest.Mock;
const setItemMock = AsyncStorage.setItem as unknown as jest.Mock;

function setViewport(opts: { isMobilePhone: boolean; isLandscape: boolean }) {
  mockResponsive.mockReturnValue({ ...opts, isPortrait: !opts.isLandscape });
}

async function render(storedValue: string | null = null, readFails = false) {
  if (readFails) getItemMock.mockRejectedValueOnce(new Error('read failed'));
  else getItemMock.mockResolvedValueOnce(storedValue);
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(createElement(OrientationHint));
  });
  await act(async () => {});
  return renderer;
}

function findContinueButton(renderer: TestRenderer.ReactTestRenderer) {
  return renderer.root.findAll(
    (node) =>
      node.props.accessibilityRole === 'button' &&
      node.props.accessibilityLabel === 'Продолжить, использовать вертикальную ориентацию',
  );
}

describe('OrientationHint: мягкая рекомендация ориентации (страж)', () => {
  beforeEach(() => {
    getItemMock.mockReset();
    setItemMock.mockClear();
    getItemMock.mockResolvedValue(null);
    setItemMock.mockResolvedValue(undefined);
    mockPathname.mockReturnValue('/');
    act(() => {
      setStreakPhase('idle');
    });
  });

  it('ежедневная награда открыта (open) → null, даже при портрете и без флага', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    setStreakPhase('open');
    const renderer = await render(null);
    expect(renderer.toJSON()).toBeNull();
  });

  it('награда закрыта (open → idle) → подсказка появляется', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    setStreakPhase('open');
    const renderer = await render(null);
    expect(renderer.toJSON()).toBeNull();
    await act(async () => {
      setStreakPhase('idle');
    });
    expect(findContinueButton(renderer).length).toBeGreaterThan(0);
  });

  it('главное меню, решение о награде ещё не принято (unknown) → ждём, null', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    setStreakPhase('unknown');
    const renderer = await render(null);
    expect(renderer.toJSON()).toBeNull();
  });

  it('unknown на главном меню дольше 4 с → показываем (потолок ожидания)', async () => {
    jest.useFakeTimers();
    try {
      setViewport({ isMobilePhone: true, isLandscape: false });
      setStreakPhase('unknown');
      const renderer = await render(null);
      expect(renderer.toJSON()).toBeNull();
      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(findContinueButton(renderer).length).toBeGreaterThan(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('unknown вне главного меню не блокирует (прямой заход на /study)', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    setStreakPhase('unknown');
    mockPathname.mockReturnValue('/study');
    const renderer = await render(null);
    expect(findContinueButton(renderer).length).toBeGreaterThan(0);
  });

  it('планшет/десктоп (не мобильный телефон) → null', async () => {
    setViewport({ isMobilePhone: false, isLandscape: false });
    const renderer = await render();
    expect(renderer.toJSON()).toBeNull();
  });

  it('мобильный телефон в landscape → null', async () => {
    setViewport({ isMobilePhone: true, isLandscape: true });
    const renderer = await render();
    expect(renderer.toJSON()).toBeNull();
  });

  it('портрет, но флаг уже сохранён → null', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    const renderer = await render('1');
    expect(renderer.toJSON()).toBeNull();
  });

  it('портрет, флаг не сохранён, чтение завершено → модалка с кнопкой', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    const renderer = await render(null);
    expect(renderer.toJSON()).not.toBeNull();
    expect(renderer.root.findAll((n) => n.props.role === 'dialog' && n.props['aria-modal'] === true).length).toBeGreaterThan(0);
    expect(findContinueButton(renderer).length).toBeGreaterThan(0);
  });

  it('ошибка чтения флага → модалка показывается (безопасный дефолт)', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    const renderer = await render(null, true);
    expect(findContinueButton(renderer).length).toBeGreaterThan(0);
  });

  it('кнопка «Продолжить» пишет флаг в AsyncStorage и убирает модалку', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    const renderer = await render(null);
    const button = findContinueButton(renderer)[0];
    await act(async () => {
      button.props.onPress();
    });
    expect(setItemMock).toHaveBeenCalledWith(ORIENTATION_HINT_KEY, '1');
    expect(ORIENTATION_HINT_KEY).toBe('@alphabet_en_orientation_hint_dismissed');
    expect(renderer.toJSON()).toBeNull();
  });

  it('кнопка имеет accessibilityRole="button" и label', async () => {
    setViewport({ isMobilePhone: true, isLandscape: false });
    const renderer = await render(null);
    const button = findContinueButton(renderer)[0];
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe('Продолжить, использовать вертикальную ориентацию');
  });

  it('исходник: SSR-безопасный useSyncExternalStore сохранён, lock экрана не вызывается (#418, soft)', () => {
    const src = fs.readFileSync(
      path.join(__dirname, 'OrientationHint.tsx'),
      'utf8',
    );
    expect(src).toMatch(/useSyncExternalStore\(subscribeNoop, \(\) => true, \(\) => false\)/);
    expect(src).not.toMatch(/useOrientationGate/);
    expect(src).not.toMatch(/orientation\.lock/);
  });
});
