import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { reportError } from './errors';
import { showRewardedVideo as yandexRewarded, showInterstitialVideo as yandexInterstitial, isYandexPlatform } from './yandex';
import { isSubscriptionActive } from './subscription';
import { isRsyEnabled } from './rsyBanner';
import { showRsyRewarded } from './rsyRewarded';
import { IS_VK_BUILD, IS_RUSTORE_BUILD } from '../config/platform';
import { isVkRewardedAdAvailable, showVkInterstitialAd, showVkRewardedAd } from './vk';
import { pauseAudio, resumeAudio } from './audioEngine';

/**
 * Обёртка для показа рекламы.
 *
 * На Яндекс Играх - использует Yandex SDK.
 * На других платформах - заглушка для разработки.
 * При активной подписке «Буквоша+» реклама не показывается вовсе (страховка:
 * экраны уже не предлагают видео).
 */

export type AdResult = {
  success: boolean;
  error?: string;
};

/**
 * Показывает вознаграждаемую рекламу.
 */
export async function showRewardedAd(): Promise<AdResult> {
  if (isSubscriptionActive()) return { success: false, error: 'subscription' };

  if (IS_VK_BUILD) {
    const outcome = await showVkRewardedAd();
    if (outcome === 'rewarded') return { success: true };
    return { success: false, error: outcome === 'closed' ? 'closed' : 'unavailable' };
  }

  if (Platform.OS !== 'web') {
    if (IS_RUSTORE_BUILD) {
      // Yandex Mobile Ads SDK (нативный модуль modules/rustore-ads):
      // сначала догружаем блок, потом показываем. Под роликом - тишина,
      // как на веб-Яндексе: pauseAudio('ad') + Speech.stop() до показа
      // (требование площадки), resumeAudio('ad') - после (в finally).
      // require ленивый: на web модуля нет, файл не исполняется.
      const rustoreAds =
        require('../../modules/rustore-ads/src/RustoreAds') as typeof import('../../modules/rustore-ads/src/RustoreAds');
      const { rustoreRewardedAdUnitId } =
        require('../config/rustoreAds') as typeof import('../config/rustoreAds');
      const loaded = await rustoreAds.loadRewardedAd(rustoreRewardedAdUnitId());
      if (!loaded) return { success: false, error: 'unavailable' };
      pauseAudio('ad');
      void Speech.stop();
      let outcome: 'rewarded' | 'closed' | 'unavailable' = 'unavailable';
      try {
        outcome = await rustoreAds.showRewardedAd();
      } finally {
        void resumeAudio('ad');
      }
      if (outcome === 'rewarded') return { success: true };
      return { success: false, error: outcome === 'closed' ? 'closed' : 'unavailable' };
    }
    // Прочие native-сборки (AppGallery и т.п.): Mobile Ads SDK не подключён,
    // без показа рекламы награду не выдаём.
    reportError({
      message: 'rewarded-not-implemented-on-native',
      severity: 'warning',
      code: 'ads-rewarded-native',
      context: { os: Platform.OS },
    });
    return { success: false };
  }

  if (isYandexPlatform()) {
    const outcome = await yandexRewarded();
    if (outcome === 'rewarded') return { success: true };
    // 'closed' - не досмотрел, 'unavailable' - показа не было: тексты разные.
    return { success: false, error: outcome === 'closed' ? 'closed' : 'unavailable' };
  }

  if (isRsyEnabled()) {
    const outcome = await showRsyRewarded();
    if (outcome === 'rewarded') return { success: true };
    return { success: false, error: outcome === 'closed' ? 'closed' : 'unavailable' };
  }

  if (__DEV__) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    console.log('[ADS] Rewarded video (заглушка) - успешно');
    return { success: true };
  }

  // Fallback для не-Яндекс платформ
  return { success: true };
}

/**
 * Показывает межстраничную (full-screen) рекламу.
 */
export async function showInterstitialAd(): Promise<AdResult> {
  if (isSubscriptionActive()) return { success: false, error: 'subscription' };

  if (IS_VK_BUILD) {
    const shown = await showVkInterstitialAd();
    return { success: shown, error: shown ? undefined : 'closed' };
  }

  if (Platform.OS !== 'web') {
    // Mobile Ads SDK ещё не подключён: без показа рекламы «успеха» не возвращаем
    // (зеркально showRewardedAd, docs/rewarded-native-fix-2026-11-18.md).
    // До проверки __DEV__ - dev-заглушка на native больше не срабатывает.
    reportError({
      message: 'interstitial-not-implemented-on-native',
      severity: 'warning',
      code: 'ads-interstitial-native',
      context: { os: Platform.OS },
    });
    return { success: false };
  }

  if (Platform.OS === 'web' && isYandexPlatform()) {
    const shown = await yandexInterstitial();
    return { success: shown, error: shown ? undefined : 'closed' };
  }

  if (__DEV__) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    console.log('[ADS] Interstitial (заглушка) - успешно');
    return { success: true };
  }

  return { success: true };
}

/**
 * Проверяет, доступна ли реклама.
 */
export async function isRewardedAdAvailable(): Promise<boolean> {
  if (isSubscriptionActive()) return false;
  if (IS_VK_BUILD) return isVkRewardedAdAvailable();
  if (Platform.OS === 'web') {
    return isYandexPlatform();
  }
  // RuStore: Yandex Mobile Ads SDK подключён - блок догружается по действию.
  return IS_RUSTORE_BUILD;
}
