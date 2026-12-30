import React, { act } from 'react';
import { PanResponder, Platform, type GestureResponderEvent, type PanResponderGestureState } from 'react-native';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BubblesScreen from '../../app/bubbles';
import * as physics from '../../utils/bubblePhysics';
import { reportLetterAnswer } from '../../utils/letterStats';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { trainerFinishStep } from '../../utils/trainer';
import { markJourneyTask } from '../../utils/journey';
import { markDailyTaskDone } from '../../utils/dailyTask';
import BubbleView from './BubbleView';
import BubbleHud from './BubbleHud.web';
import BubbleGift from './BubbleGift.web';
import OverlayPanel from './OverlayPanel';
import CollectionModal from './CollectionModal';

// Первый рендер поднимает RN-модули даже при виртуальных игровых таймерах.
jest.setTimeout(60000);

const mockRouter = { back: jest.fn() };
let mockParams: Record<string, string>;
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (fn: React.EffectCallback) => {
    jest.requireActual('react').useEffect(fn, [fn]);
  },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../utils/responsive', () => ({
  useResponsive: () => ({
    width: 320, height: 568, s: (x: number) => x, scale: 1, padding: 10,
    isWeb: true, isSmall: true, isMobilePhone: true,
  }),
}));
jest.mock('../../utils/routeGate', () => ({
  whenRouteReady: (_route: string, ready: () => void) => { ready(); return jest.fn(); },
}));
jest.mock('../../utils/voiceSequence', () => ({
  playVoiceSequence: jest.fn(() => ({ cancel: jest.fn(), totalMs: 1200 })),
  cancelVoiceSequence: jest.fn(),
}));
jest.mock('../../utils/speech', () => ({ Speech: { stop: jest.fn() } }));
jest.mock('../../utils/audioEngine', () => ({ playLoop: jest.fn() }));
jest.mock('../../utils/sounds', () => ({ playSfx: jest.fn(), refreshSoundSettings: jest.fn() }));
jest.mock('../../utils/subscription', () => ({ useSubscriptionActive: () => false }));
jest.mock('../../utils/motion', () => ({ useReduceMotion: () => true }));
jest.mock('../../utils/mediaPreloader', () => ({ preloadForRoute: jest.fn() }));
jest.mock('../../utils/imagePrefetch', () => ({ preloadImageAssets: jest.fn(async () => undefined) }));
jest.mock('../../utils/yandex', () => ({ isYandexPlatform: () => false, onPlatformPause: jest.fn() }));
jest.mock('../../utils/petRewards', () => ({ petWin: jest.fn() }));
jest.mock('../../utils/cloudSave', () => ({ scheduleCloudSync: jest.fn() }));
jest.mock('../../utils/storage', () => ({ updateBestScore: jest.fn(), addStars: jest.fn() }));
jest.mock('../../utils/letterStats', () => ({ reportLetterAnswer: jest.fn() }));

// Чтение буквы из маршрута настоящее. Перехватываем только запись результата.
jest.mock('../../utils/trainer', () => ({ ...jest.requireActual('../../utils/trainer'), trainerFinishStep: jest.fn() }));
jest.mock('../../utils/journey', () => ({
  ...jest.requireActual('../../utils/journey'), markJourneyTask: jest.fn(async () => undefined),
}));
jest.mock('../../utils/dailyTask', () => ({
  ...jest.requireActual('../../utils/dailyTask'), markDailyTaskDone: jest.fn(async () => undefined),
}));

// Анимации в Jest не нужны. Экран, физика, таймеры и обработчики работают вместе.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: jest.requireActual('react-native').View },
  useSharedValue: (value: number) => jest.requireActual('react').useRef({ value }).current,
  useAnimatedStyle: () => ({}),
  withTiming: (value: number) => value,
  cancelAnimation: jest.fn(),
}));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('../ScreenBackground', () => ({ children }: React.PropsWithChildren) => children);
jest.mock('../BackButton', () => () => null);
jest.mock('../MusicButton', () => () => null);
jest.mock('../AdBanner', () => () => null);
jest.mock('../ads/RsyPlaceholder', () => () => null);
jest.mock('../common/DiscoBackdrop', () => () => null);
jest.mock('../mascot/FlyingCat', () => () => null);
jest.mock('../skia/SkiaEffects', () => ({ SkiaStarBurstOnDemand: () => null }));
jest.mock('./BubbleView', () => () => null);
jest.mock('./EffectsLayer', () => () => null);
jest.mock('./WeatherLayer', () => () => null);
jest.mock('./CollectionModal', () => () => null);
jest.mock('./OverlayPanel', () => () => null);

let view: ReactTestRenderer;
const hud = () => view.root.findByType(BubbleHud).props as React.ComponentProps<typeof BubbleHud>;
const button = (label: string) => view.root.findByProps({ 'aria-label': label }).props;
const field = () => view.root.findAllByType(BubbleView).map(node => node.props as React.ComponentProps<typeof BubbleView>);
const live = (isTarget: boolean) => field().filter(({ bubble: b }) =>
  b.type === 'normal' && !b.isPopping && b.isTarget === isTarget,
);
async function advance(ms: number) {
  await act(async () => { jest.advanceTimersByTime(ms); });
}
async function start(params: Record<string, string> = {}) {
  mockParams = params;
  await act(async () => { view = create(<BubblesScreen />); });
  await advance(900);
}
async function tap(isTarget: boolean) {
  const [node] = live(isTarget);
  expect(node).toBeDefined();
  await act(async () => { node.onActivate(node.bubble); });
}
async function collectThree() {
  for (let n = 1; n <= 3; n++) {
    await tap(true);
    expect(hud().hits).toBe(n);
  }
  expect(field().some(({ bubble }) => bubble.isInflating)).toBe(true);
  expect(button('Режим малышей').disabled).toBe(true);
  expect(button('Пауза').disabled).toBe(true);
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'web');
  await AsyncStorage.clear();
});
afterEach(() => {
  if (view) act(() => view.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('после двух ошибок подсказывает цель, засчитывает все три касания и меняет букву', async () => {
  jest.spyOn(physics, 'randomTargetLetter').mockReturnValue('М');
  await start();
  expect(live(true)).toHaveLength(3);
  jest.mocked(playVoiceSequence).mockClear();
  expect(field().some(item => item.highlight)).toBe(false);
  await tap(false);
  expect(field().some(item => item.highlight)).toBe(false);
  await tap(false);
  await advance(500);
  expect(live(true).every(item => item.highlight)).toBe(true);
  expect(live(false).some(item => item.highlight)).toBe(false);
  expect(hud().hits).toBe(0);
  expect(playVoiceSequence).toHaveBeenLastCalledWith([
    expect.objectContaining({ kind: 'action', key: 'naidybukvu' }),
    { kind: 'letter', letter: 'М' },
  ]);
  await collectThree();
  expect(jest.mocked(reportLetterAnswer).mock.calls).toEqual([
    ['М', false], ['М', false], ['М', true], ['М', true], ['М', true],
  ]);
  await advance(500);
  expect(playVoiceSequence).toHaveBeenLastCalledWith([
    expect.objectContaining({ kind: 'action', key: 'bukva' }),
    { kind: 'letter', letter: 'М' },
  ]);
  await advance(1200);
  const { entry, letter } = view.root.findByType(BubbleGift).props;
  expect(letter).toBe('М');
  expect(entry.word.toUpperCase()).toContain(letter);
  expect(playVoiceSequence).toHaveBeenLastCalledWith([{ kind: 'word', word: entry.word }]);
  expect(hud().target).toBe('М');
  await advance(3000);
  expect(view.root.findAllByType(BubbleGift)).toHaveLength(0);
  expect(hud().target).not.toBe('М');
  expect(hud().hits).toBe(0);
  expect(live(true).map(item => item.bubble.letter)).toEqual(Array(3).fill(hud().target));
  expect(field().some(item => item.highlight)).toBe(false);
  expect(mockRouter.back).not.toHaveBeenCalled();
});

it('в режиме малышей есть три цели, одна другая буква и повтор задания', async () => {
  jest.spyOn(physics, 'randomTargetLetter').mockReturnValue('М');
  jest.spyOn(Math, 'random').mockReturnValue(0.01);
  await start();
  await act(async () => { button('Режим малышей').onClick(); });
  await advance(900);
  expect(field()).toHaveLength(4);
  expect(live(true)).toHaveLength(3);
  expect(live(false)).toHaveLength(1);
  jest.mocked(playVoiceSequence).mockClear();
  await act(async () => { button('Найди букву М. Повторить и подсветить шарики').onClick(); });
  await advance(100);
  expect(playVoiceSequence).toHaveBeenCalledWith([
    expect.objectContaining({ kind: 'action', key: 'naidybukvu' }),
    { kind: 'letter', letter: 'М' },
  ]);
  await tap(true);
  await act(async () => { button('Режим малышей').onClick(); });
  await advance(900);
  expect(hud()).toMatchObject({ hits: 1, target: 'М', toddler: false });
  expect(live(true)).toHaveLength(2);
});

it('быстрый свайп через три цели учитывает смещение поля и промежутки между событиями', async () => {
  const responder = jest.spyOn(PanResponder, 'create');
  await start({ trainer: '1', letter: 'М' });
  const handlers = responder.mock.calls[0][0];
  field().forEach(({ bubble }) => { bubble.y = 310; });
  live(true).forEach(({ bubble }, i) => { bubble.x = 12 + 100 * i; bubble.y = 50; });
  const event = (pageX: number) => ({
    nativeEvent: { pageX, pageY: 175, locationX: pageX - 10, locationY: 75 },
  } as GestureResponderEvent);
  const state = {} as PanResponderGestureState;
  await act(async () => {
    handlers.onPanResponderGrant?.(event(12), state);
    handlers.onPanResponderMove?.(event(320), state);
  });
  expect(hud().hits).toBe(3);
  expect(reportLetterAnswer).toHaveBeenCalledTimes(3);
});

it('альбом открывается из паузы, поле заблокировано до продолжения и задание повторяется', async () => {
  await start();
  const overlay = () => view.root.findByType(OverlayPanel).props;
  const album = () => view.root.findByType(CollectionModal).props;
  await tap(true);
  await advance(350);
  await act(async () => button('Пауза').onClick());
  expect(overlay().visible).toBe(true);
  await act(async () => overlay().onCollection());
  expect(album().visible).toBe(true);
  expect(album().collected).toHaveLength(1);
  expect(overlay().visible).toBe(false);
  await tap(true);
  expect(hud().hits).toBe(1);
  await act(async () => album().onClose());
  expect(overlay().visible).toBe(true);
  await act(async () => overlay().actions[0].onPress());
  await advance(300);
  expect(playVoiceSequence).toHaveBeenLastCalledWith([
    expect.objectContaining({ kind: 'action', key: 'naidybukvu' }),
    { kind: 'letter', letter: hud().target },
  ]);
});

it.each(['trainer', 'daily', 'journey'])('%s — буква из маршрута и выход только после победы', async mode => {
  jest.spyOn(physics, 'randomTargetLetter').mockReturnValue('М');
  jest.spyOn(Math, 'random').mockReturnValue(0.01);
  await start({ [mode]: '1', letter: 'Ё' });
  expect(hud().target).toBe('Ё');
  expect(live(true).map(item => item.bubble.letter)).toEqual(['Ё', 'Ё', 'Ё']);
  expect(field().every(item => item.bubble.type === 'normal')).toBe(true);
  await collectThree();
  expect(mockRouter.back).not.toHaveBeenCalled();
  await advance(5000);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  if (mode === 'trainer') expect(trainerFinishStep).toHaveBeenCalledTimes(1);
  if (mode === 'daily') expect(markDailyTaskDone).toHaveBeenCalledWith('Ё');
  if (mode === 'journey') expect(markJourneyTask).toHaveBeenCalledWith('Ё', 'pop');
});
