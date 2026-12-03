import { preloadRouteBlocking, preloadRouteCapped, isRoutePreloaded, hasRouteWarmSet, preloadStartup } from './mediaPreloader';
import { warmVoiceAssets } from './audioEngine';
import { preloadMenuImages, preloadVideoAssets } from './imagePrefetch';
import { prewarmFirstTrack } from './musicPlayer';
import { reportError } from './errors';

jest.mock('../i18n/language', () => ({ getLang: () => 'ru' }));

jest.mock('./audioEngine', () => ({
  warmVoiceAssets: jest.fn(
    async (_channel: string, sources: readonly unknown[], onOne?: (ok: boolean) => void) => {
      for (let i = 0; i < sources.length; i++) onOne?.(true);
    },
  ),
}));

jest.mock('./imagePrefetch', () => ({
  preloadMenuImages: jest.fn(async (onOne?: (ok: boolean) => void) => {
    for (let i = 0; i < 19; i++) onOne?.(true);
  }),
  preloadVideoPosters: jest.fn(async () => {}),
  preloadImageAssets: jest.fn(async () => {}),
  preloadVideoAssets: jest.fn(
    async (_modules: readonly unknown[], onOne?: (ok: boolean) => void) => {
      for (let i = 0; i < _modules.length; i++) onOne?.(true);
    },
  ),
}));

jest.mock('./musicPlayer', () => ({
  prewarmFirstTrack: jest.fn(async () => true),
}));

jest.mock('./errors', () => ({
  reportError: jest.fn(),
}));

/** Тесты живут на разных маршрутах: кэш промисов маршрутов - модульный. */
const warmedCalls = () => (warmVoiceAssets as jest.Mock).mock.calls.length;

describe('mediaPreloader - блокирующие гейты маршрутов', () => {
  beforeEach(() => {
    (warmVoiceAssets as jest.Mock).mockClear();
    (preloadVideoAssets as jest.Mock).mockClear();
    (reportError as jest.Mock).mockClear();
  });

  it('hasRouteWarmSet: у игровых экранов пакет есть, у меню/трофеев - нет', () => {
    expect(hasRouteWarmSet('study')).toBe(true);
    expect(hasRouteWarmSet('snake')).toBe(true);
    expect(hasRouteWarmSet('word-album')).toBe(true);
    expect(hasRouteWarmSet('index')).toBe(false);
    expect(hasRouteWarmSet('trophies')).toBe(false);
    expect(hasRouteWarmSet('parents')).toBe(false);
    expect(hasRouteWarmSet('parent-zone')).toBe(false);
  });

  it('preloadRouteBlocking: повторный вызов возвращает тот же промис, прогрев не дублируется', async () => {
    const callsBefore = warmedCalls();
    const first = await preloadRouteBlocking('trace-letter');
    const callsAfterFirst = warmedCalls();

    const secondPromise = preloadRouteBlocking('trace-letter');
    const second = await secondPromise;
    expect(second).toEqual(first);
    expect(second.failed).toBe(0);
    expect(second.loaded).toBeGreaterThan(0);
    expect(warmedCalls()).toBe(callsAfterFirst); // второй вызов - из кэша
    expect(callsAfterFirst).toBeGreaterThan(callsBefore);
    expect(isRoutePreloaded('trace-letter')).toBe(true);
  });

  it('isRoutePreloaded: in-flight прогрев НЕ считается готовым', () => {
    // 'study' ещё не запускали в этом тест-файле - и не прогрет.
    expect(isRoutePreloaded('study')).toBe(false);
  });

  it('упавшие файлы сбрасывают кэш: следующий вход перезагружает пакет', async () => {
    (warmVoiceAssets as jest.Mock).mockImplementationOnce(
      async (_channel: string, sources: readonly unknown[], onOne?: (ok: boolean) => void) => {
        const list = [...sources];
        for (let i = 0; i < list.length; i++) onOne?.(i === list.length - 1 ? false : true);
      },
    );
    const bad = await preloadRouteBlocking('mosaic');
    expect(bad.failed).toBe(1);
    expect(isRoutePreloaded('mosaic')).toBe(false);

    await preloadRouteBlocking('mosaic'); // второй вход - снова качает (и успешно)
    expect(isRoutePreloaded('mosaic')).toBe(true);
  });

  it('preloadRouteCapped: по потолку резолвится немедленно (timedOut), задача живёт в фоне', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    (warmVoiceAssets as jest.Mock).mockImplementation(
      (_channel: string, _sources: readonly unknown[], onOne?: (ok: boolean) => void) =>
        gate.then(() => {
          onOne?.(true);
        }),
    );

    const t0 = Date.now();
    const capped = await preloadRouteCapped('memory', 40);
    const waited = Date.now() - t0;

    expect(capped.timedOut).toBe(true);
    expect(waited).toBeGreaterThanOrEqual(30);
    expect(waited).toBeLessThan(2000); // НЕ ждёт зависший прогрев
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'media-preload-timeout' }),
    );
    // Задача ещё висит - гейт снялся, но прогрев догорит и попадёт в кэш.
    expect(isRoutePreloaded('memory')).toBe(false);
    release();
    await new Promise((resolve) => setTimeout(resolve, 10)); // даём цепочке промисов дожить
    expect(isRoutePreloaded('memory')).toBe(true);
  });

  it('build-sentence: видео-петли (23 mp4) греются вместе с голосовым пакетом', async () => {
    const res = await preloadRouteBlocking('build-sentence');
    // 23 mp4 из SENTENCE_VIDEOS попали в preloadVideoAssets ( ROUTE_VIDEO_WARM).
    const videoCalls = (preloadVideoAssets as jest.Mock).mock.calls.filter(
      ([mods]) => Array.isArray(mods) && mods.length > 0,
    );
    expect(videoCalls.length).toBeGreaterThan(0);
    const lastCall = videoCalls[videoCalls.length - 1];
    expect(lastCall[0]).toHaveLength(23);
    // Видео посчитаны в общий total и отметились загруженными.
    expect(res.total).toBeGreaterThan(23);
    expect(res.failed).toBe(0);
    expect(isRoutePreloaded('build-sentence')).toBe(true);
  });
});

describe('mediaPreloader - стартовый минимум (splash)', () => {
  beforeEach(() => {
    (warmVoiceAssets as jest.Mock).mockClear();
    (preloadMenuImages as jest.Mock).mockClear();
    (prewarmFirstTrack as jest.Mock).mockClear();
  });

  it('preloadStartup: идемпотентен, прогресс доезжает до (total, total)', async () => {
    const progress: [number, number][] = [];
    const first = await preloadStartup((done, total) => progress.push([done, total]));
    const second = await preloadStartup();

    expect(second).toEqual(first);
    expect(first.failed).toBe(0);
    // буквы + actions + логотипы (19) + первый трек музыки
    expect(first.loaded).toBeGreaterThanOrEqual(19 + 1 + 1);
    expect(progress.length).toBeGreaterThan(0);
    expect(progress[progress.length - 1]).toEqual([first.total, first.total]);
    // Все единицы посчитаны - финальный done равен total (без «зависших»).
    expect(progress[progress.length - 1]?.[0]).toBe(first.total);
    expect(prewarmFirstTrack).toHaveBeenCalledTimes(1); // повторный вызов - тот же промис
  });
});
