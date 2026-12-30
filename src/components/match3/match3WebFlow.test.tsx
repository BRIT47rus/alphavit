import React, { act } from 'react';
import { Platform, View } from 'react-native';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Match3Screen from '../../app/match3';
import { LETTER_TILES, TILE_POOL } from '../../data/match3';
import { getActionAudio, getActionAudioDuration } from '../../utils/actionAudio';
import { getLetterAudio, getLetterDuration, getWordAudio, getWordDuration } from '../../utils/letterAudio';
import { getSyllableAudio, SYLLABLE_DURATIONS_MS } from '../../utils/syllableAudio';
import { petWin } from '../../utils/petRewards';
import { ymGameWin } from '../../utils/metrikaGame';
import { playSfx } from '../../utils/sounds';
import { playVoiceSequence } from '../../utils/voiceSequence';
import { MoveGuide } from './MatchTiles.web';
import * as grid from '../../utils/match3Grid';
import MatchStage from './MatchStage.web';
import { matchVoice } from './matchVoice';

jest.setTimeout(60000);
jest.mock('expo-router', () => ({
  useFocusEffect: (fn: React.EffectCallback) => {
    jest.requireActual('react').useEffect(fn, [fn]);
  },
  useRouter: () => ({ back: jest.fn() }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../utils/responsive', () => ({
  useResponsive: () => ({
    width: 320, height: 568, s: (n: number) => Math.round(n * .85), scale: .85, padding: 24,
    isWeb: true, isMobilePhone: true, isSmall: false, isTablet: false,
  }),
}));
jest.mock('../../utils/rsyLayout', () => ({
  adaptiveRsySize: () => ({ width: 320, height: 50 }), BANNER_SAFE_GAP: 40, isRsySurfaceEnabled: () => true,
}));
jest.mock('../../utils/storage', () => ({
  getStars: async () => 0, addStars: async (n: number) => n, getBestScores: async () => ({}),
  updateBestScore: async () => ({ updated: false }),
}));
jest.mock('../../utils/petRewards', () => ({ petWin: jest.fn() }));
jest.mock('../../utils/metrikaGame', () => ({ ymGameWin: jest.fn() }));
jest.mock('../../utils/mediaPreloader', () => ({ preloadForRoute: jest.fn() }));
jest.mock('../../utils/imagePrefetch', () => ({ preloadImageAssets: jest.fn() }));
jest.mock('../../utils/firstGesture', () => ({ hasUserGesture: () => true }));
jest.mock('../../utils/motion', () => ({ useReduceMotion: () => true }));
jest.mock('../../hooks/useSafeHaptic', () => ({ useSafeHaptic: () => jest.fn() }));
jest.mock('../../utils/speech', () => ({ Speech: { stop: jest.fn() } }));
jest.mock('../../utils/sounds', () => ({
  playSfx: jest.fn(), refreshSoundSettings: jest.fn(), playActionSound: async () => true,
  stopActionSound: jest.fn(), stopLetterSound: jest.fn(), stopSyllableSound: jest.fn(),
  stopWordSound: jest.fn(), playSyllableSound: async () => true,
}));
jest.mock('../../utils/voiceSequence', () => ({
  playVoiceSequence: jest.fn(() => ({ cancel: jest.fn(), totalMs: 1000 })),
  cancelVoiceSequence: jest.fn(),
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: jest.requireActual('react-native').View },
  useSharedValue: (value: number) => jest.requireActual('react').useRef({ value }).current,
  useAnimatedStyle: () => ({}), withTiming: (value: number) => value, cancelAnimation: jest.fn(),
}));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-video', () => ({ useVideoPlayer: () => null }));
jest.mock('../ScreenBackground', () => ({ children }: React.PropsWithChildren) => children);
jest.mock('../BackButton', () => () => null);
jest.mock('../MusicButton', () => () => null);
jest.mock('../ads/RsyPlaceholder', () => () => null);
jest.mock('../ads/SideAdBanners', () => () => null);
jest.mock('../video/VideoWithPoster', () => () => null);
jest.mock('../skia/SkiaEffects', () => ({ SkiaConfettiOnDemand: () => null, SkiaMagicTrailOnDemand: () => null }));

let view: ReactTestRenderer;
const stage = () => view.root.findByType(MatchStage).props as React.ComponentProps<typeof MatchStage>;
const cells = () => view.root.findAllByType(View).filter(node => node.props.onPointerDown);
const labels = () => cells().map(node => node.props.accessibilityLabel);
const button = (name: string) => view.root.findByProps({ 'aria-label': name }).props;

// Фиксируем расклад и пополнение. Меняем тип собираемой тройки в правом столбце.
// Выбор, допустимость обмена, подсчёт, завершение и новый раунд обрабатывает экран.
function board(next: number) {
  return [[1, 2, 3, 0], [3, 1, 2, 3], [4, 2, 2, 0], [5, 0, 1, 0]]
    .map(row => row.map(i => (i + next) % 6));
}

async function tick(ms: number) {
  await act(async () => { jest.advanceTimersByTime(ms); });
}

async function tap(index: number) {
  const props = cells()[index].props;
  const pointer = {
    nativeEvent: { pointerId: 7, button: 0, isPrimary: true, clientX: 20, clientY: 20 },
    preventDefault: jest.fn(), currentTarget: { setPointerCapture: jest.fn() },
  };
  await act(async () => {
    props.onPointerDown(pointer);
    props.onPointerUp(pointer);
  });
}

async function collect() {
  await tap(3);
  await tap(7);
  await tick(3500);
}

// В jest-expo window ссылается на глобальный объект Node. useCellInput
// подписывается на потерю захвата указателя и уход со вкладки.
const needsWindowEvents = typeof window.addEventListener !== 'function';
beforeAll(() => {
  if (needsWindowEvents) Object.assign(window, { addEventListener: jest.fn(), removeEventListener: jest.fn() });
});
afterAll(() => {
  if (needsWindowEvents) {
    Reflect.deleteProperty(window, 'addEventListener');
    Reflect.deleteProperty(window, 'removeEventListener');
  }
});

async function start() {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'web');
  await AsyncStorage.clear();
  // На пятом ходу не подменяем случайную клетку бомбой.
  jest.spyOn(Math, 'random').mockReturnValue(.83);
  jest.spyOn(grid, 'createInitialGrid').mockImplementation((_count, collected) => board(collected?.size ?? 0));
  jest.spyOn(grid, 'applyCollectionGravity').mockImplementation((_old, _count, collected) =>
    ({ grid: board(collected.size), moves: [], spawned: [] }));
  await act(async () => { view = create(<Match3Screen />); });
  await tick(3500);
}

afterEach(() => {
  if (view) act(() => view.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('у каждой картинки и буквы есть записи и длительности для совпадения и повтора', () => {
  const tiles = [...TILE_POOL, ...Object.entries(LETTER_TILES).map(([letter, tile]) => ({ ...tile, letter }))];
  const missing = new Set<string>();
  for (const tile of tiles) {
    for (const repeat of [false, true]) {
      const steps = matchVoice(tile, repeat);
      expect(steps).toContainEqual({ kind: 'letter', letter: tile.letter });
      expect(steps.some(step => step.kind === 'syllable' || step.kind === 'word')).toBe(true);
      for (const step of steps) {
        if (step.kind === 'letter') {
          if (getLetterAudio(step.letter) == null || !getLetterDuration(step.letter)) missing.add(step.letter);
        } else if (step.kind === 'action') {
          if (getActionAudio(step.key) == null || !getActionAudioDuration(step.key)) missing.add(step.key);
        } else if (step.kind === 'syllable') {
          if (getSyllableAudio(step.text) == null || !SYLLABLE_DURATIONS_MS[step.text.toLowerCase()]) missing.add(step.text);
        } else if (step.kind === 'word') {
          if (getWordAudio(step.word) == null || !getWordDuration(step.word)) missing.add(step.word);
        } else missing.add(tile.word);
      }
    }
  }
  expect([...missing]).toEqual([]);
});

it('ошибка возвращает плитки, верный обмен открывает карточку, перемешивание сохраняет её', async () => {
  await start();
  expect(cells()).toHaveLength(16);
  const original = labels();
  await tap(0);
  expect(cells()[0].props.accessibilityState.selected).toBe(true);
  await tap(1);
  await tick(1000);
  expect(playSfx).toHaveBeenCalledWith('wrong');
  expect(stage().collected.size).toBe(0);
  expect(labels()).toEqual(original);
  await collect();
  expect([...stage().collected]).toEqual([0]);
  const tiles = stage().tiles;
  await act(async () => { button('Перемешать поле').onClick(); });
  await tick(1000);
  expect(stage().tiles).toBe(tiles);
  expect([...stage().collected]).toEqual([0]);
  await collect();
  expect([...stage().collected]).toEqual([0, 1]);
});

it('режим букв показывает допустимый обмен, его можно сделать клавишами и повторить слово', async () => {
  await start();
  await act(async () => { button('Показывать буквы').onClick(); });
  await tick(1700);
  expect(stage().letters).toBe(true);
  await act(async () => { button('Показать ход').onClick(); });
  expect(playVoiceSequence).toHaveBeenLastCalledWith([{ kind: 'action', key: 'etotkubiksuda' }]);
  const { move } = view.root.findByType(MoveGuide).props as React.ComponentProps<typeof MoveGuide>;
  for (const [i, pos] of move.entries()) {
    const cell = cells()[pos.r * grid.GRID_SIZE + pos.c];
    await act(async () => {
      cell.props.onKeyDown({ key: i ? ' ' : 'Enter', preventDefault: jest.fn() });
    });
  }
  await tick(3200);
  const [index] = stage().collected;
  expect(index).toBeDefined();
  await act(async () => { stage().onListen(index); });
  expect(playVoiceSequence).toHaveBeenLastCalledWith(expect.arrayContaining([
    { kind: 'letter', letter: stage().tiles[index].letter },
  ]));
});

it('шесть разных троек дают одну победу, следующая игра снова принимает ходы', async () => {
  await start();
  for (let n = 1; n <= 6; n++) {
    await collect();
    expect(stage().collected.size).toBe(n);
    expect(stage().won).toBe(n === 6);
  }
  expect(ymGameWin).toHaveBeenCalledTimes(1);
  expect(petWin).toHaveBeenCalledTimes(1);
  expect(view.root.findByProps({ role: 'dialog' })).toBeDefined();
  await act(async () => { view.root.findByProps({ className: 'm3-again' }).props.onClick(); });
  await tick(1000);
  expect(stage().won).toBe(false);
  expect(stage().collected.size).toBe(0);
  await collect();
  expect([...stage().collected]).toEqual([0]);
  expect(ymGameWin).toHaveBeenCalledTimes(1);
});
