/**
 * Интеграция с Yandex Games SDK.
 *
 * Требования платформы, которые закрывает этот файл (п. 1.19 «Методы SDK»):
 *   • SDK инициализируется по документации: скрипт `/sdk.js` подключается в
 *     `src/app/+html.tsx`, затем `YaGames.init()` - один раз на приложение.
 *   • `LoadingAPI.ready()` вызывается не «когда захотелось», а когда игра
 *     реально готова: см. `markGameReady()` (вызывает `_layout.tsx` после
 *     первого отрисованного экрана).
 *   • `GameplayAPI.start()/stop()` размечают геймплей: `setGameplayScreen()`
 *     из `_layout.tsx` при смене маршрута, плюс реклама и уход фокуса.
 *
 * Звук на время ролика глушится/возобновляется здесь же
 * (`pauseAudio('ad')` / `resumeAudio('ad')` из audioEngine).
 */

import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { pauseAudio, resumeAudio } from './audioEngine';
import { pauseMusic, resumeMusic } from './musicPlayer';
import { setTimeTrackingPaused } from './gameplayTime';
import { IS_VK_BUILD } from '../config/platform';

export type YandexSDK = {
  adv: {
    showRewardedVideo: (opts: {
      callbacks: {
        onOpen?: () => void;
        onRewarded?: () => void;
        onClose?: (wasShown?: boolean) => void;
        onError?: (e: unknown) => void;
      };
    }) => void;
    showFullscreenAdv: (opts: {
      callbacks: {
        onOpen?: () => void;
        onClose?: (wasShown?: boolean) => void;
        onError?: (e: unknown) => void;
      };
    }) => void;
    showBannerAdv: () => Promise<{ stickyAdvIsShowing: boolean; reason?: string }>;
    hideBannerAdv: () => Promise<{ stickyAdvIsShowing: boolean }>;
  };
  features: {
    LoadingAPI?: {
      ready: () => void;
    };
    /** Разметка геймплея (п. 1.19.3). Может отсутствовать в старых версиях SDK. */
    GameplayAPI?: {
      start: () => void;
      stop: () => void;
    };
  };
  feedback: {
    canReview: () => Promise<{ value: boolean }>;
    requestReview: () => Promise<{ feedbackSent: boolean }>;
  };
  getPlayer: (opts?: { scopes?: boolean }) => Promise<YandexPlayer>;
  auth: {
    openAuthDialog: () => Promise<void>;
  };
  /** События платформы: `game_api_pause` / `game_api_resume` (потеря фокуса). */
  on?: (event: string, callback: () => void) => void;
  off?: (event: string, callback: () => void) => void;
};

export type YandexPlayer = {
  setData: (data: Record<string, unknown>, flush?: boolean) => Promise<void>;
  getData: (keys?: string[]) => Promise<Record<string, unknown>>;
  setStats: (stats: Record<string, number>) => Promise<void>;
  getStats: (keys?: string[]) => Promise<Record<string, number>>;
  getName: () => Promise<string>;
  getPhoto: (size: 'small' | 'medium' | 'large') => Promise<string>;
};

declare global {
  interface Window {
    ysdk?: YandexSDK;
    YaGames?: { init: () => Promise<YandexSDK> };
  }
}

/** Абсолютный путь - для интеграции на своём домене (запасной вариант). */
const SDK_FALLBACK_URL = 'https://yandex.ru/games/sdk/v2';
/** После сбоя инициализации не пытаемся снова чаще, чем раз в 5 минут. */
const SDK_RETRY_MS = 5 * 60_000;
/** Сколько ждём ответа рекламы: дольше ребёнок не будет смотреть на спиннер. */
const AD_TIMEOUT_MS = 30_000;

let ysdk: YandexSDK | null = null;
let initializing: Promise<YandexSDK | null> | null = null;
/** Хочет ли UI видеть стики-баннер (решение запоминается до инициализации SDK). */
let bannerWanted = false;
/** Время последнего сбоя инициализации (0 - сбоев не было). */
let sdkFailedAt = 0;

// ─── Готовность игры (Game Ready) ─────────────────────────

let gameReadyRequested = false;
let gameReadySignaled = false;

/**
 * Сообщить платформе, что игра готова к взаимодействию (LoadingAPI.ready).
 *
 * Вызывается из `_layout.tsx` после первого отрисованного экрана: по правилам
 * Яндекса `ready()` нельзя звать «по таймеру», только когда игра реально
 * готова и на экране нет загрузки. Если SDK ещё инициализируется - вызов
 * произойдёт сразу после `init()`, ровно один раз.
 */
export function markGameReady(): void {
  gameReadyRequested = true;
  signalGameReady();
}

function signalGameReady(): void {
  if (!gameReadyRequested || gameReadySignaled || !ysdk) return;
  gameReadySignaled = true;
  try {
    ysdk.features.LoadingAPI?.ready();
    console.log('[Yandex] Game Ready отправлен');
  } catch (e) {
    console.warn('[Yandex] Ошибка LoadingAPI.ready:', e);
  }
}

// ─── Разметка геймплея (GameplayAPI) ──────────────────────

let onGameplayScreen = false;
let platformPaused = false;
let adShowing = false;
let gameplayActive = false;

/**
 * Привести состояние GameplayAPI к текущей ситуации.
 * `start()` - только когда игрок реально в игре: экран геймплея, нет рекламы,
 * вкладка в фокусе. Иначе `stop()`. Лишние вызовы не отправляем.
 */
function syncGameplay(): void {
  if (!ysdk) return;

  const shouldRun = onGameplayScreen && !platformPaused && !adShowing;
  if (shouldRun === gameplayActive) return;
  gameplayActive = shouldRun;

  try {
    if (shouldRun) {
      ysdk.features.GameplayAPI?.start();
    } else {
      ysdk.features.GameplayAPI?.stop();
    }
  } catch (e) {
    console.warn('[Yandex] Ошибка GameplayAPI:', e);
  }
}

/**
 * Игрок на экране с геймплеем (true) или в меню/альбоме/настройках (false).
 * Вызывать при каждой смене маршрута - из `_layout.tsx`.
 */
export function setGameplayScreen(active: boolean): void {
  if (onGameplayScreen === active) return;
  onGameplayScreen = active;
  syncGameplay();
}

/** Начало рекламы: тишина (требование Яндекса) + стоп геймплея. */
function beginAd(): void {
  adShowing = true;
  pauseAudio('ad');
  // Отчёт родителю: время под роликом геймплеем не считается (2026-12-09)
  setTimeTrackingPaused(true);
  // Требование площадки: под роликом тишина. Эффекты глушит pauseAudio, а TTS
  // живёт в expo-speech отдельно - без явного stop голос дочитывает фразу
  // поверх рекламы (событие game_api_pause приходит не всегда).
  void Speech.stop();
  // Фоновая музыка тоже молчит под роликом: suspend контекста её и так
  // замораживает, но явный стоп нужен, чтобы после рекламы трек точно
  // стартовал заново (а не дозвучивал замороженный хвост).
  pauseMusic();
  syncGameplay();
}

/** Конец рекламы: возвращаем звук и (если игрок всё ещё в игре) геймплей. */
function endAd(): void {
  adShowing = false;
  setTimeTrackingPaused(false);
  void resumeAudio('ad');
  resumeMusic();
  syncGameplay();
}

// ─── Загрузка и инициализация SDK ─────────────────────────

/**
 * Мы внутри платформы: iframe Яндекса или домен Яндекса.
 * Только web: на native нет `window.location`, и `window.parent` тоже нет
 * (проверка `window.parent !== window` там всегда «истинна»).
 */
function isInsideYandex(): boolean {
  if (Platform.OS !== 'web') return false;
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  const onYandex = /(^|\.)yandex\.(ru|net|com)$/i.test(window.location.hostname);
  return window.parent !== window || onYandex;
}

async function waitForYaGames(timeoutMs: number): Promise<boolean> {
  if (window.YaGames) return true;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (window.YaGames) return true;
  }
  return false;
}

/** Динамическая загрузка скрипта (разрешена документацией SDK). */
function loadScript(src: string, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => done(true);
    script.onerror = () => done(false);
    document.head.appendChild(script);
    setTimeout(() => done(false), timeoutMs);
  });
}

/**
 * Убедиться, что `window.YaGames` доступен.
 *
 * Внутри платформы `/sdk.js` подключён синхронно в `+html.tsx`, поэтому
 * обычно ждать нечего. Если относительный путь не отдал SDK (локальный
 * сервер, свой домен, кэш), подтягиваем абсолютный адрес - по документации
 * это второй равноправный способ подключения.
 */
async function ensureSdkScript(): Promise<boolean> {
  if (await waitForYaGames(1200)) return true;
  if (!isInsideYandex()) return false;

  const loaded = await loadScript(SDK_FALLBACK_URL);
  return loaded ? waitForYaGames(4000) : false;
}

type PauseListener = (paused: boolean) => void;
const pauseListeners = new Set<PauseListener>();

/**
 * Подписка на паузу платформы (оверлей, ролик, системный диалог).
 * Возвращает функцию отписки.
 */
export function onPlatformPause(cb: PauseListener): () => void {
  pauseListeners.add(cb);
  return () => {
    pauseListeners.delete(cb);
  };
}

function notifyPlatformPause(paused: boolean): void {
  pauseListeners.forEach((cb) => {
    try {
      cb(paused);
    } catch (e) {
      console.warn('[Yandex] Ошибка обработчика паузы:', e);
    }
  });
}

function subscribePlatformEvents(sdk: YandexSDK): void {
  try {
    sdk.on?.('game_api_pause', () => {
      platformPaused = true;
      // Требование площадки: под оверлеем/рекламой - тишина. Голос TTS
      // останавливаем отдельно, иначе ребёнок слышит его поверх ролика.
      pauseAudio('hidden');
      void Speech.stop();
      pauseMusic();
      syncGameplay();
      notifyPlatformPause(true);
    });
    sdk.on?.('game_api_resume', () => {
      platformPaused = false;
      // Речь сама не возобновляется: повторять фразу с середины нельзя.
      void resumeAudio('hidden');
      resumeMusic();
      syncGameplay();
      notifyPlatformPause(false);
    });
  } catch (e) {
    console.warn('[Yandex] Не удалось подписаться на события платформы:', e);
  }
}

/**
 * Инициализация Yandex Games SDK. Один раз на приложение.
 * Безопасно вызывать несколько раз - вернёт тот же инстанс.
 */
export async function initYandexSDK(): Promise<YandexSDK | null> {
  if (typeof window === 'undefined' || IS_VK_BUILD) return null;
  if (ysdk) return ysdk;
  // Недавно уже падало - не тратим секунды ребёнка на повторные попытки.
  if (sdkFailedAt && Date.now() - sdkFailedAt < SDK_RETRY_MS) return null;
  if (initializing) return initializing;

  initializing = (async () => {
    try {
      if (!isInsideYandex()) {
        // Вне платформы SDK не нужен: реклама идёт через заглушки.
        return null;
      }

      if (!(await ensureSdkScript())) {
        sdkFailedAt = Date.now();
        console.warn('[Yandex] SDK не загрузился - реклама и Game Ready недоступны');
        return null;
      }

      const sdk = await window.YaGames!.init();
      ysdk = sdk;
      sdkFailedAt = 0;

      // Экран мог попросить баннер раньше, чем SDK был готов.
      if (bannerWanted) void setBannerVisible(true);

      subscribePlatformEvents(sdk);
      signalGameReady(); // если экран уже успел отрисоваться раньше SDK

      console.log('[Yandex] SDK инициализирован');
      return sdk;
    } catch (e) {
      sdkFailedAt = Date.now();
      console.error('[Yandex] Ошибка инициализации:', e);
      return null;
    } finally {
      initializing = null;
    }
  })();

  return initializing;
}

// ─── Реклама ──────────────────────────────────────────────

export type RewardedOutcome = 'rewarded' | 'closed' | 'unavailable';

/**
 * Показать вознаграждаемую рекламу.
 *
 * `rewarded` - награда получена, `closed` - игрок закрыл ролик раньше,
 * `unavailable` - показа не было (нет SDK/филла, таймаут).
 *
 * Раньше при недоступном SDK возвращалось `true` («бесплатная» награда), а
 * зависший колбэк оставлял ребёнка со спиннером навсегда. Таймаут закрывает
 * и то, и другое: дольше `timeoutMs` ждать бессмысленно.
 */
export async function showRewardedVideo(timeoutMs: number = AD_TIMEOUT_MS): Promise<RewardedOutcome> {
  if (Platform.OS !== 'web') return 'unavailable';

  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return 'unavailable';

  return new Promise<RewardedOutcome>((resolve) => {
    let settled = false;
    let guard: ReturnType<typeof setTimeout> | undefined;

    const finish = (outcome: RewardedOutcome) => {
      if (settled) return;
      settled = true;
      if (guard) clearTimeout(guard);
      resolve(outcome);
    };

    guard = setTimeout(() => {
      endAd(); // ролик мог «открыться», но не закрыться
      finish('unavailable');
    }, timeoutMs);

    try {
      sdk.adv.showRewardedVideo({
        callbacks: {
          onOpen: beginAd,
          onRewarded: () => finish('rewarded'),
          onClose: () => {
            endAd();
            finish('closed');
          },
          onError: () => {
            endAd();
            finish('unavailable');
          },
        },
      });
    } catch {
      endAd();
      finish('unavailable');
    }
  });
}

/**
 * Показать полноэкранную рекламу (interstitial).
 * Возвращает true, если реклама действительно была показана:
 * платформа может отказать (слишком частый вызов) - тогда `wasShown === false`.
 */
export async function showInterstitialVideo(): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return true;

  return new Promise((resolve) => {
    try {
      sdk.adv.showFullscreenAdv({
        callbacks: {
          onOpen: beginAd,
          onClose: (wasShown) => {
            endAd();
            resolve(wasShown !== false);
          },
          onError: () => {
            endAd();
            resolve(false);
          },
        },
      });
    } catch {
      endAd();
      resolve(false);
    }
  });
}

/**
 * Показать баннерную рекламу.
 */
export function showBannerAdv(): void {
  const sdk = ysdk;
  if (!sdk) return;
  try {
    void sdk.adv.showBannerAdv();
  } catch (e) {
    console.warn('[Yandex] Ошибка showBannerAdv:', e);
  }
}

/**
 * Скрыть баннерную рекламу.
 */
export function hideBannerAdv(): void {
  const sdk = ysdk;
  if (!sdk) return;
  try {
    void sdk.adv.hideBannerAdv();
  } catch (e) {
    console.warn('[Yandex] Ошибка hideBannerAdv:', e);
  }
}

/**
 * Показать/скрыть стики-баннер платформы.
 *
 * Экран вызывает это при монтировании, часто раньше, чем `initYandexSDK()`
 * успевает создать `ysdk`. Раньше в такой ситуации вызов молча терялся и
 * баннер не появлялся никогда - теперь намерение хранится и применяется сразу
 * после инициализации (см. `initYandexSDK`).
 */
export async function setBannerVisible(visible: boolean): Promise<void> {
  bannerWanted = visible;
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return;
  try {
    if (visible) {
      const result = await sdk.adv.showBannerAdv();
      // Отказ платформы (нет филла, лимит) - не ошибка: просто пишем в лог.
      if (!result?.stickyAdvIsShowing) {
        console.log('[Yandex] Баннер не показан:', result?.reason ?? 'без причины');
      }
    } else {
      await sdk.adv.hideBannerAdv();
    }
  } catch (e) {
    console.warn('[Yandex] Ошибка баннера:', e);
  }
}

/**
 * Запросить отзыв об игре (если доступно).
 */
export async function canRequestReview(): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return false;
  try {
    const result = await sdk.feedback.canReview();
    return result.value;
  } catch {
    return false;
  }
}

export async function requestReview(): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return false;
  try {
    const result = await sdk.feedback.requestReview();
    return result.feedbackSent;
  } catch {
    return false;
  }
}

/**
 * Объект `Player` - один на приложение.
 *
 * `getPlayer()` платформа ограничивает 20 запросами за 5 минут, поэтому
 * инстанс кэшируем: без кэша каждая синхронизация прогресса тратила бы лимит.
 */
let cachedPlayer: YandexPlayer | null = null;

export async function getYandexPlayer(): Promise<YandexPlayer | null> {
  if (cachedPlayer) return cachedPlayer;

  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return null;

  try {
    cachedPlayer = await sdk.getPlayer();
    return cachedPlayer;
  } catch (e) {
    console.warn('[Yandex] Не удалось получить игрока:', e);
    return null;
  }
}

/**
 * Сохранить данные игрока в облако Яндекса.
 * `flush: true` - отправить сразу, не ставя в очередь (лимит: 100 запросов / 5 мин).
 */
export async function savePlayerData(
  data: Record<string, unknown>,
  flush = false,
): Promise<boolean> {
  const player = await getYandexPlayer();
  if (!player) return false;
  try {
    await player.setData(data, flush);
    return true;
  } catch (e) {
    console.warn('[Yandex] Ошибка сохранения данных:', e);
    return false;
  }
}

/**
 * Загрузить данные игрока из облака Яндекса.
 */
export async function loadPlayerData(keys?: string[]): Promise<Record<string, unknown>> {
  const player = await getYandexPlayer();
  if (!player) return {};
  try {
    return await player.getData(keys);
  } catch {
    return {};
  }
}

/**
 * Запущено ли приложение на Яндекс Играх.
 *
 * Важно: SDK НЕ выставляет `window.ysdk` автоматически - проверять нужно наш
 * инстанс после `init()`, наличие `YaGames` или сам факт жизни в iframe.
 * Раньше здесь был только `window.ysdk`, из-за чего реклама на платформе
 * молча не показывалась, а SDK вообще не инициализировался.
 */
export function isYandexPlatform(): boolean {
  if (typeof window === 'undefined') return false;
  return ysdk !== null || typeof window.YaGames !== 'undefined' || isInsideYandex();
}
