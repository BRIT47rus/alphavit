/**
 * VK Игры: VK Bridge, реклама VK Ads и события платформы.
 *
 * Требования площадки, которые закрывает файл:
 *   • библиотека VK Bridge подключена и инициализирована (`VKWebAppInit`) —
 *     п. 2.2.1 правил VK Mini Apps. Без init игра не запускается в клиенте VK;
 *   • реклама — только рекламная сеть ВКонтакте (`VKWebAppCheckNativeAds` /
 *     `VKWebAppShowNativeAds`); сторонние сети запрещены (п. 5.1.2);
 *   • при скрытии приложения (`VKWebAppViewHide`) звук замолкает — п. 2.2.5.
 *
 * Вне VK (локальный запуск, обычный браузер) все функции — тихий no-op:
 * launch-параметров `vk_app_id` нет, значит платформа не VK.
 */
import { Platform } from 'react-native';
import { IS_VK_BUILD } from '../config/platform';
import { reportError } from './errors';
import { pauseAudio, resumeAudio } from './audioEngine';
import { pauseMusic, resumeMusic } from './musicPlayer';
import { Speech } from './speech';
import { isVkLaunchSession } from './vkLaunch';

type VkBridgeEvent = {
  detail?: { type?: string; data?: Record<string, unknown> };
};

type VkBridge = {
  send: (method: string, props?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  subscribe: (listener: (event: VkBridgeEvent) => void) => void;
};

/** Сколько ждём ответа рекламы: дольше ребёнок не будет смотреть на спиннер. */
const AD_TIMEOUT_MS = 30_000;

let bridgeInstance: VkBridge | null | undefined;

/**
 * Ленивый `require` вместо статического импорта:
 *   • `@vkontakte/vk-bridge` — браузерный ESM-пакет; статический импорт ломает
 *     jest (ESM в node_modules) и тянет `window` в нативную сборку;
 *   • Metro видит `require` статически, поэтому пакет попадает в общий бандл
 *     (динамический `import()` создал бы отдельный чанк — а в проекте
 *     `asyncRoutes` выключен именно из-за проблем с чанками).
 */
function getBridge(): VkBridge | null {
  if (bridgeInstance !== undefined) return bridgeInstance;
  if (!IS_VK_BUILD || Platform.OS !== 'web') {
    bridgeInstance = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    bridgeInstance = (require('@vkontakte/vk-bridge') as { default: VkBridge }).default;
  } catch (e) {
    trackVkError('vk-bridge-import', e);
    bridgeInstance = null;
  }
  return bridgeInstance;
}

function trackVkError(code: string, e: unknown): void {
  reportError({
    message: e instanceof Error ? e.message : String(e),
    severity: 'warning',
    code,
    context: { platform: Platform.OS },
  });
}

/**
 * Мы внутри VK: запуск был с `vk_app_id` (query или hash). Флаг залипает
 * на сеанс: SPA-переходы стирают query/hash, но приложение всё ещё в VK.
 */
export function isVkPlatform(): boolean {
  if (!IS_VK_BUILD || Platform.OS !== 'web') return false;
  return isVkLaunchSession();
}

// ─── Инициализация ────────────────────────────────────────

let initPromise: Promise<boolean> | null = null;
let lifecycleSubscribed = false;
const viewHideHandlers = new Set<() => void>();

/**
 * Подписка на `VKWebAppViewHide` (уход из мини-приложения). Нужна, чтобы
 * успеть сбросить прогресс в VK Storage до того, как WebView закроется.
 */
export function onVkViewHide(handler: () => void): () => void {
  viewHideHandlers.add(handler);
  return () => {
    viewHideHandlers.delete(handler);
  };
}

/**
 * Отправить `VKWebAppInit` (один раз за запуск).
 *
 * Вызывается из `_layout.tsx` на уровне модуля — это самая ранняя точка
 * нашего кода; VK даёт на init не больше 30 секунд после запуска.
 */
export function initVkBridge(): Promise<boolean> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (!isVkPlatform()) return false;
    const bridge = getBridge();
    if (!bridge) return false;
    try {
      const data = await bridge.send('VKWebAppInit');
      subscribeLifecycle(bridge);
      const ok = data?.result === true;
      console.log('[VK] VKWebAppInit:', ok ? 'ok' : data);
      return ok;
    } catch (e) {
      trackVkError('vk-init', e);
      return false;
    }
  })();
  return initPromise;
}

/**
 * Скрытие/возврат приложения: звук не должен продолжать играть после ухода
 * из игры (п. 2.2.5). На мобильном webview AppState/Page Visibility срабатывает
 * не всегда, поэтому слушаем событие платформы.
 */
function subscribeLifecycle(bridge: VkBridge): void {
  if (lifecycleSubscribed) return;
  lifecycleSubscribed = true;
  try {
    bridge.subscribe((event) => {
      const type = event?.detail?.type;
      if (type === 'VKWebAppViewHide') {
        viewHideHandlers.forEach((cb) => {
          try {
            cb();
          } catch {
            // обработчик не должен ломать паузу звука
          }
        });
        pauseAudio('hidden');
        void Speech.stop();
        pauseMusic();
      } else if (type === 'VKWebAppViewRestore') {
        void resumeAudio('hidden');
        resumeMusic();
      }
    });
  } catch (e) {
    trackVkError('vk-subscribe', e);
  }
}

// ─── Реклама VK Ads ───────────────────────────────────────

export type VkAdOutcome = 'rewarded' | 'closed' | 'unavailable';

function beginAd(): void {
  pauseAudio('ad');
  // Под роликом тишина: TTS живёт в expo-speech отдельно от audioEngine.
  void Speech.stop();
  pauseMusic();
}

function endAd(): void {
  void resumeAudio('ad');
  resumeMusic();
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('vk-ad-timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Код ошибки VK Bridge (`client_error` → `error_data.error_code`). */
function readErrorCode(error: unknown): number | undefined {
  const data = (error as { data?: { error_data?: { error_code?: number } } })?.data;
  return data?.error_data?.error_code;
}

/**
 * Есть ли готовый ролик за вознаграждение. VK требует проверять это до показа
 * кнопки «посмотреть видео»: без материалов нажатие ничего не делает.
 */
export async function isVkRewardedAdAvailable(): Promise<boolean> {
  if (!isVkPlatform()) return false;
  const bridge = getBridge();
  if (!bridge) return false;
  try {
    const data = await bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' });
    return data?.result === true;
  } catch (e) {
    trackVkError('vk-check-native-ads', e);
    return false;
  }
}

/**
 * Ролик за вознаграждение.
 *
 * `use_waterfall: false` — не подменять его межстраничной рекламой: награда
 * выдаётся только за настоящий rewarded-ролик.
 */
export async function showVkRewardedAd(): Promise<VkAdOutcome> {
  if (!isVkPlatform()) return 'unavailable';
  const bridge = getBridge();
  if (!bridge) return 'unavailable';

  beginAd();
  try {
    const data = await withTimeout(
      bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward', use_waterfall: false }),
      AD_TIMEOUT_MS,
    );
    return data?.result === true ? 'rewarded' : 'unavailable';
  } catch (e) {
    // 4 — пользователь отказался/закрыл, 20 — рекламных материалов нет.
    const code = readErrorCode(e);
    if (code !== 4 && code !== 20) trackVkError('vk-show-native-ads', e);
    return code === 4 ? 'closed' : 'unavailable';
  } finally {
    endAd();
  }
}

/** Баннер внизу экрана рисует клиент ВК поверх вёрстки. */
export async function showVkBanner(): Promise<void> {
  if (!isVkPlatform()) return;
  const bridge = getBridge();
  if (!bridge) return;
  try {
    await bridge.send('VKWebAppShowBannerAd', { banner_location: 'bottom' });
  } catch (e) {
    trackVkError('vk-show-banner', e);
  }
}

export async function hideVkBanner(): Promise<void> {
  if (!isVkPlatform()) return;
  const bridge = getBridge();
  if (!bridge) return;
  try {
    await bridge.send('VKWebAppHideBannerAd');
  } catch (e) {
    trackVkError('vk-hide-banner', e);
  }
}

/** Межстраничная реклама между экранами. */
export async function showVkInterstitialAd(): Promise<boolean> {
  if (!isVkPlatform()) return false;
  const bridge = getBridge();
  if (!bridge) return false;

  beginAd();
  try {
    const data = await withTimeout(
      bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }),
      AD_TIMEOUT_MS,
    );
    return data?.result === true;
  } catch (e) {
    const code = readErrorCode(e);
    if (code !== 4 && code !== 20) trackVkError('vk-show-interstitial', e);
    return false;
  } finally {
    endAd();
  }
}

/** Прогреть рекламные материалы заранее (необязательно, но убирает задержку). */
export function preloadVkAds(): void {
  if (!isVkPlatform()) return;
  const bridge = getBridge();
  if (!bridge) return;
  void bridge
    .send('VKWebAppCheckNativeAds', { ad_format: 'reward' })
    .catch(() => {});
}
