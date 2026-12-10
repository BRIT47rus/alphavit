/**
 * Идентификаторы РСЯ (Yandex Mobile Ads SDK) для RuStore-сборки.
 * Блоки созданы владельцем в консоли РСЯ 2026-12-02.
 *
 * В dev-сборках подставляются демоблоки Яндекса (гарантированная тестовая
 * реклама; перед публикацией dev-ветка не используется - константы выше).
 */
export const RUSTORE_BANNER_AD_UNIT_ID = 'R-M-20563136-1';
export const RUSTORE_REWARDED_AD_UNIT_ID = 'R-M-20563136-2';

export function rustoreBannerAdUnitId(): string {
  return __DEV__ ? 'demo-banner-yandex' : RUSTORE_BANNER_AD_UNIT_ID;
}

export function rustoreRewardedAdUnitId(): string {
  return __DEV__ ? 'demo-rewarded-yandex' : RUSTORE_REWARDED_AD_UNIT_ID;
}
