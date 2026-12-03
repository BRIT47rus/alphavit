/**
 * Сборка VK Mini Apps — тот же код, что и основная сборка (Яндекс / RuStore).
 *
 * Включается переменной окружения при сборке: `EXPO_PUBLIC_VK_BUILD=1`.
 * В VK-сборке:
 *    подключается `@vkontakte/vk-bridge` и вызывается `VKWebAppInit`;
 *    реклама — только VK Ads (`VKWebAppShowNativeAds`), РСЯ и Яндекс SDK выключены;
 *    нет ссылок на bukwosha.ru / RuStore / оплату подписки.
 */
export const IS_VK_BUILD = process.env.EXPO_PUBLIC_VK_BUILD === '1';

/** Высота резерва снизу под баннер ВК (VKWebAppShowBannerAd, banner_location bottom). */
export const VK_BANNER_RESERVE_PX = 60;
