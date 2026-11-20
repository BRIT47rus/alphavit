/* eslint-disable @typescript-eslint/no-require-imports -- модуль грузится через isolateModules с подменённым window */
/**
 * Страж гейта звука «по маршруту» (фантом в меню, 2026-11-19).
 * Окружение — с фейковым window: модуль ставит слушатели жестов при импорте.
 */
type Listener = (e?: unknown) => void;

function loadWithWindow() {
  const listeners: Record<string, Listener[]> = {};
  const fakeWindow = {
    addEventListener: (type: string, fn: Listener) => {
      (listeners[type] ??= []).push(fn);
    },
  };
  (globalThis as unknown as { window: unknown }).window = fakeWindow;
  let mod: typeof import('./firstGesture') | undefined;
  jest.isolateModules(() => {
    mod = require('./firstGesture');
  });
  const tap = () => listeners.pointerdown?.forEach((fn) => fn());
  return { mod: mod!, tap };
}

describe('firstGesture: гейт по маршруту', () => {
  let nowSpy: jest.SpyInstance<number, []>;
  let now = 1_000_000;

  beforeEach(() => {
    now = 1_000_000;
    nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => now);
  });

  afterEach(() => {
    nowSpy.mockRestore();
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('без жеста и без перехода по тапу звук молчит (prefetch-монтирование меню)', () => {
    const { mod } = loadWithWindow();
    mod.markRouteChanged(); // запуск: маршрут «/» без тапа
    expect(mod.hasUserGesture()).toBe(false);
    expect(mod.hasAnyGesture()).toBe(false);
  });

  it('тап в меню открывает звук на меню, но не делает маршрут «армированным»', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged();
    tap();
    expect(mod.hasUserGesture()).toBe(true);
    expect(mod.hasAnyGesture()).toBe(true);
  });

  it('переход по тапу: экран открыт тапом — звук разрешён сразу (вход в игру)', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged();
    tap();
    now += 1500; // фейд + голос названия игры перед push
    mod.markRouteChanged(); // новый маршрут — игра
    expect(mod.hasUserGesture()).toBe(true);
  });

  it('смена маршрута без свежего тапа гасит звук, даже если в приложении был жест', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged();
    tap();
    now += 10_000; // тап был давно — переход не по тапу
    mod.markRouteChanged();
    expect(mod.hasUserGesture()).toBe(false);
    expect(mod.hasAnyGesture()).toBe(true);
  });

  it('меню (/): тап по категории не открывает звук игровых экранов, греемых prefetch-ом', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged('/');
    tap(); // ребёнок тапнул по категории в меню
    expect(mod.hasAnyGesture()).toBe(true);
    expect(mod.hasUserGesture()).toBe(false);
  });

  it('меню (/): голос «Нажми сюда» идёт после первого тапа, но не от prefetch-монтажа', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged('/');
    expect(mod.hasMenuGesture()).toBe(false);
    tap();
    expect(mod.hasMenuGesture()).toBe(true);
  });

  it('вход в игру по тапу из меню открывает её звук сразу', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged('/');
    tap();
    now += 1500;
    mod.markRouteChanged('/game');
    expect(mod.hasUserGesture()).toBe(true);
  });

  it('жест на экране открывает звук только на нём самом (после смены маршрута)', () => {
    const { mod, tap } = loadWithWindow();
    mod.markRouteChanged();
    tap();
    now += 10_000;
    mod.markRouteChanged();
    expect(mod.hasUserGesture()).toBe(false);
    tap(); // ребёнок тапнул уже на новом экране
    expect(mod.hasUserGesture()).toBe(true);
  });
});
