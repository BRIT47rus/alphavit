/**
 * Интеграция с Yandex Games SDK.
 *
 * Использование:
 * 1. Подключите SDK в index.html (web версия):
 *    <script src="https://yandex.ru/games/sdk/v2"></script>
 *
 * 2. Инициализируйте при старте приложения:
 *    import { initYandexSDK } from './yandex';
 *    await initYandexSDK();
 *
 * 3. Показывайте рекламу через:
 *    import { showRewardedVideo, showBannerAdv } from './yandex';
 */

export type YandexSDK = {
  adv: {
    showRewardedVideo: (opts: {
      callbacks: {
        onOpen?: () => void;
        onRewarded?: () => void;
        onClose?: () => void;
        onError?: (e: unknown) => void;
      };
    }) => void;
    showFullscreenAdv: (opts: {
      callbacks: {
        onClose?: () => void;
        onError?: (e: unknown) => void;
      };
    }) => void;
    showBannerAdv: () => void;
    hideBannerAdv: () => void;
  };
  features: {
    LoadingAPI?: {
      ready: () => void;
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
  eventBus: {
    on: (event: string, callback: () => void) => void;
    off: (event: string, callback: () => void) => void;
  };
};

export type YandexPlayer = {
  setData: (data: Record<string, unknown>) => Promise<void>;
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

let ysdk: YandexSDK | null = null;
let initializing: Promise<YandexSDK | null> | null = null;

/**
 * Инициализация Yandex Games SDK.
 * Безопасно вызывать несколько раз — вернёт тот же инстанс.
 */
export async function initYandexSDK(): Promise<YandexSDK | null> {
  if (typeof window === 'undefined') return null;
  if (ysdk) return ysdk;
  if (initializing) return initializing;

  initializing = (async () => {
    try {
      if (!window.YaGames) {
        console.warn('[Yandex] YaGames SDK не найден. Убедитесь, что скрипт подключён в index.html');
        return null;
      }
      ysdk = await window.YaGames.init();

      // Уведомляем SDK, что игра загрузилась
      ysdk.features.LoadingAPI?.ready();

      console.log('[Yandex] SDK инициализирован');
      return ysdk;
    } catch (e) {
      console.error('[Yandex] Ошибка инициализации:', e);
      return null;
    } finally {
      initializing = null;
    }
  })();

  return initializing;
}

/**
 * Показать вознаграждаемую рекламу.
 * Возвращает true если пользователь получил награду.
 */
export async function showRewardedVideo(): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) {
    // Fallback для разработки / не-Яндекс платформ
    console.log('[Yandex] Реклама недоступна (fallback)');
    return true;
  }

  return new Promise((resolve) => {
    try {
      sdk.adv.showRewardedVideo({
        callbacks: {
          onRewarded: () => resolve(true),
          onClose: () => resolve(false),
          onError: () => resolve(false),
        },
      });
    } catch {
      resolve(false);
    }
  });
}

/**
 * Показать полноэкранную рекламу ( interstitial ).
 */
export async function showInterstitialVideo(): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return true;

  return new Promise((resolve) => {
    try {
      sdk.adv.showFullscreenAdv({
        callbacks: {
          onClose: () => resolve(true),
          onError: () => resolve(false),
        },
      });
    } catch {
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
    sdk.adv.showBannerAdv();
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
    sdk.adv.hideBannerAdv();
  } catch (e) {
    console.warn('[Yandex] Ошибка hideBannerAdv:', e);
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
 * Сохранить данные игрока в облако Яндекса.
 */
export async function savePlayerData(data: Record<string, unknown>): Promise<boolean> {
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return false;
  try {
    const player = await sdk.getPlayer();
    await player.setData(data);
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
  const sdk = ysdk || (await initYandexSDK());
  if (!sdk) return {};
  try {
    const player = await sdk.getPlayer();
    return await player.getData(keys);
  } catch {
    return {};
  }
}

/**
 * Проверяет, запущено ли приложение на Яндекс Играх.
 */
export function isYandexPlatform(): boolean {
  return typeof window !== 'undefined' && !!window.ysdk;
}
