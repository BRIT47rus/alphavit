import { preloadRouteBlocking, preloadRouteCapped, isRoutePreloaded, hasRouteWarmSet, preloadStartup } from './mediaPreloader';
import { warmVoiceAssets } from './audioEngine';
import { preloadMenuImages, preloadVideoAssets } from './imagePrefetch';
import { prewarmFirstTrack } from './musicPlayer';
import { reportError } from './errors';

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

/** Тесты живут на разных маршрутах: кэш промисов маршрутов — модульный. */
const warmedCalls = () => (warmVoiceAssets as jest.Mock).mock.calls.length;

describe('mediaPreloader — блокирующие гейты маршрутов', () => {
  beforeEach(() => {
    (warmVoiceAssets as jest.Mock).mockClear();
    (preloadVideoAssets as jest.Mock).mockClear();
    (reportError as jest.Mock).mockClear();
  });

  it('hasRouteWarmSet: у игровых экранов пакет есть, у меню/трофеев — нет', () => {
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
    // EN-версия: голосовой пакет маршрута пуст (записей нет — TTS), все
    // загруженные счётчики нули; важен сам факт «пакет обработан, без дублей».
    expect(second.loaded).toBe(0);
    expect(warmedCalls()).toBe(callsAfterFirst); // второй вызов — из кэша
    expect(callsAfterFirst).toBeGreaterThan(callsBefore);
    expect(isRoutePreloaded('trace-letter')).toBe(true);
  });

  it('isRoutePreloaded: in-flight прогрев НЕ считается готовым', () => {
    // 'study' ещё не запускали в этом тест-файле — и не прогрет.
    expect(isRoutePreloaded('study')).toBe(false);
  });

  it('EN: пустой голосовой пакет маршрута не падает и кэшируется', async () => {
    // EN-версия (2026-11-23): записей слов нет — все наборы маршрутов пустые,
    // маршрут сразу «готов» (TTS не греется). Ветка «упавшие файлы сбрасывают
    // кэш» в EN-копии недостижима, пока не появятся записи (docs/VOICING.md).
    const res = await preloadRouteBlocking('mosaic');
    expect(res.failed).toBe(0);
    expect(res.loaded).toBe(0);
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
    // Задача ещё висит — гейт снялся, но прогрев догорит и попадёт в кэш.
    expect(isRoutePreloaded('memory')).toBe(false);
    release();
    await new Promise((resolve) => setTimeout(resolve, 10)); // даём цепочке промисов дожить
    expect(isRoutePreloaded('memory')).toBe(true);
  });

  it('EN: видео-прогрев по маршрутам пуст (ROUTE_VIDEO_WARM без mp4-пулов)', async () => {
    // EN-версия (2026-11-23): «Собери предложение» удалена, ROUTE_VIDEO_WARM {}.
    const res = await preloadRouteBlocking('trace-letter');
    const videoCalls = (preloadVideoAssets as jest.Mock).mock.calls.filter(
      ([mods]) => Array.isArray(mods) && mods.length > 0,
    );
    expect(videoCalls.length).toBe(0);
    expect(isRoutePreloaded('trace-letter')).toBe(true);
  });
});

describe('mediaPreloader — стартовый минимум (splash)', () => {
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
    // Все единицы посчитаны — финальный done равен total (без «зависших»).
    expect(progress[progress.length - 1]?.[0]).toBe(first.total);
    expect(prewarmFirstTrack).toHaveBeenCalledTimes(1); // повторный вызов — тот же промис
  });
});
