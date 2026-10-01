import { Platform } from 'react-native';

/**
 * Обёртка для показа рекламы.
 *
 * Сейчас — заглушка (всегда возвращает true).
 * Позже здесь будет вызов SDK Яндекс Игр:
 *   ysdk.adv.showRewardedVideo({ callbacks: { onRewarded: ... } })
 *
 * Или RuStore Ads SDK для нативной версии.
 */

export type AdResult = {
  success: boolean; // показалась ли реклама и получена ли награда
  error?: string;
};

/**
 * Показывает вознаграждаемую рекламу.
 * Возвращает { success: true } если пользователь досмотрел до конца.
 */
export async function showRewardedAd(): Promise<AdResult> {
  // ─── Заглушка для разработки ─────────────────────────
  // Просто ждём 1.5 секунды и возвращаем успех.
  // TODO: заменить на реальный вызов SDK Яндекс Игр.

  if (__DEV__) {
    // В режиме разработки показываем "фейковую" задержку
    await new Promise((resolve) => setTimeout(resolve, 1500));
    console.log('[ADS] Rewarded video (заглушка) — успешно');
    return { success: true };
  }

  // ─── Продакшн (заглушка до интеграции) ───────────────
  // Когда подключим SDK Яндекс Игр — здесь будет:
  // try {
  //   const result = await new Promise<AdResult>((resolve) => {
  //     window.ysdk.adv.showRewardedVideo({
  //       callbacks: {
  //         onOpen: () => console.log('Ad opened'),
  //         onRewarded: () => resolve({ success: true }),
  //         onClose: () => resolve({ success: false, error: 'closed' }),
  //         onError: (e) => resolve({ success: false, error: String(e) }),
  //       },
  //     });
  //   });
  //   return result;
  // } catch (e) {
  //   return { success: false, error: String(e) };
  // }

  return { success: true };
}

/**
 * Показывает межстраничную (full-screen) рекламу.
 * Возвращает { success: true } если реклама была показана.
 * Используется редко — например, при возврате в меню.
 */
export async function showInterstitialAd(): Promise<AdResult> {
  if (__DEV__) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    console.log('[ADS] Interstitial (заглушка) — успешно');
    return { success: true };
  }

  // TODO: заменить на SDK Яндекс Игр
  // window.ysdk.adv.showFullscreenAdv({ callbacks: {...} });

  return { success: true };
}

/**
 * Проверяет, доступна ли реклама в данный момент.
 * Полезно, чтобы не показывать кнопку "Посмотреть видео"
 * когда рекламы нет.
 */
export async function isRewardedAdAvailable(): Promise<boolean> {
  // Заглушка — всегда доступна
  return true;

  // Позже (Яндекс Игры):
  // return window.ysdk?.adv?.showRewardedVideo !== undefined;
}
