import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { bannerPosition } from '../rsyLayout';
import { RSY_HOST, RSY_BLOCK_ID, RSY_REWARDED_TOUCH_ID } from '../rsyConfig';
import { renderRsyBlock } from '../rsyBanner';
import { REWARD_INTERVAL_MS, showRewardedAd } from '../ads';
import { pauseAudio, resumeAudio } from '../audioEngine';
import { setMetrikaRoute, ymGameStart, ymGameWin } from '../metrikaGame';

jest.mock('../audioEngine', () => ({ pauseAudio: jest.fn(), resumeAudio: jest.fn() }));

type Options = {
  onError: () => void;
  onRender: (data: { isEmpty?: boolean }) => void;
  onRewarded: (earned: boolean) => void;
  blockId: string;
};
const render = jest.fn<(options: Options) => void>();
const tracker = jest.fn();
const queue: (() => void)[] = [];
const savedWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const savedDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const frame = {};
const fake = {
  ym: tracker, top: frame, self: frame, yaContextCb: queue,
  matchMedia: () => ({ matches: true }),
  location: { protocol: 'https:', hostname: RSY_HOST, origin: 'https://' + RSY_HOST },
  Ya: { Context: { AdvManager: { render } as { render: typeof render } | undefined } },
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-30T00:00:00Z'));
  fake.top = frame;
  fake.location.hostname = RSY_HOST;
  fake.Ya.Context.AdvManager = { render };
  queue.length = 0;
  const node = { isConnected: true, getClientRects: () => [1] };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: fake });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { getElementById: () => node } });
});

afterEach(() => {
  if (savedWindow) Object.defineProperty(globalThis, 'window', savedWindow);
  else Reflect.deleteProperty(globalThis, 'window');
  if (savedDocument) Object.defineProperty(globalThis, 'document', savedDocument);
  else Reflect.deleteProperty(globalThis, 'document');
  jest.useRealTimers();
});

describe('Сервисы веб-версии', () => {
  it('передаёт в общий счётчик первый экран и переходы без параметров и повторов', () => {
    setMetrikaRoute('/?foo=hidden');
    setMetrikaRoute('/menu');
    setMetrikaRoute('/menu');
    setMetrikaRoute('/laberint/maze?slug=hidden');
    ymGameStart();
    ymGameWin();
    const calls = tracker.mock.calls;
    expect(calls.map(c => c[0])).toEqual(Array(5).fill(114364041));
    expect(calls.map(c => c[2])).toEqual(['', 'menu', 'maze'].map(p => 'https://game.bukwosha.ru/laberint/' + p)
      .concat('game_start', 'game_win'));
    expect(JSON.stringify(calls)).not.toContain('hidden');
  });

  it('в iframe и на тестовом хосте нет показов, наград и статистики', async () => {
    fake.top = {};
    ymGameStart();
    expect((await showRewardedAd()).success).toBe(false);
    fake.top = frame;
    fake.location.hostname = 'localhost';
    ymGameWin();
    expect((await showRewardedAd()).success).toBe(false);
    expect(tracker).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it('не рендерит исчезнувший слот при поздней загрузке и подставляет ID десктопа', () => {
    fake.Ya.Context.AdvManager = undefined;
    renderRsyBlock('gone')?.();
    renderRsyBlock('active');
    fake.Ya.Context.AdvManager = { render };
    queue.forEach(cb => cb());
    expect(render).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenCalledWith({ renderTo: 'active', blockId: RSY_BLOCK_ID });
  });

  it('выдаёт одну награду за длинный просмотр и не открывает второе видео', async () => {
    jest.setSystemTime(new Date('2026-12-29T00:00:00Z'));
    const result = showRewardedAd();
    expect((await showRewardedAd()).success).toBe(false);
    expect(render).toHaveBeenCalledTimes(1);
    const ad = render.mock.calls[0]![0];
    expect(ad.blockId).toBe(RSY_REWARDED_TOUCH_ID);
    ad.onRender({});
    jest.advanceTimersByTime(45000);
    expect(resumeAudio).not.toHaveBeenCalled();
    ad.onRewarded(true);
    ad.onError();
    expect((await result).success).toBe(true);
    expect(pauseAudio).toHaveBeenCalledWith('ad');
    expect(resumeAudio).toHaveBeenCalledTimes(1);
    expect(resumeAudio).toHaveBeenCalledWith('ad');
    jest.advanceTimersByTime(REWARD_INTERVAL_MS - 1);
    expect((await showRewardedAd()).success).toBe(false);
    expect(render).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1);
    const later = showRewardedAd();
    expect(render).toHaveBeenCalledTimes(2);
    render.mock.calls[1]![0].onRewarded(false);
    expect((await later).error).toBe('closed');
  });

  it('не выдаёт награду при отказе, пустом блоке и сбое сети', async () => {
    for (const reason of ['close', 'empty', 'error']) {
      const result = showRewardedAd();
      const ad = render.mock.calls[render.mock.calls.length - 1]![0];
      if (reason === 'close') ad.onRewarded(false);
      if (reason === 'empty') ad.onRender({ isEmpty: true });
      if (reason === 'error') ad.onError();
      ad.onRewarded(true);
      expect((await result).success).toBe(false);
    }
    expect(resumeAudio).toHaveBeenCalledTimes(3);
  });

  it('после таймаута отложенный показ отменяется', async () => {
    fake.Ya.Context.AdvManager = undefined;
    const result = showRewardedAd();
    jest.advanceTimersByTime(9000);
    expect((await result).success).toBe(false);
    fake.Ya.Context.AdvManager = { render };
    queue.forEach(cb => cb());
    expect(render).not.toHaveBeenCalled();
    expect(resumeAudio).toHaveBeenCalledTimes(1);
  });

  it('выбирает не больше одного места, оставляет маленькие телефоны свободными', () => {
    const at = (width: number, height: number, isMobilePhone = false) =>
      bannerPosition({ isWeb: true, width, height, isMobilePhone }, 850);
    expect(at(320, 568, true)).toBeNull();
    expect(at(568, 320, true)).toBeNull();
    expect(at(390, 844, true)).toBe('phone');
    expect(at(1280, 800)).toBe('bottom');
    expect(at(1440, 900)).toBe('right');
  });
});
