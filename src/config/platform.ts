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

/**
 * Сборка RuStore (Android) — тот же код, что и основная (Яндекс-веб / VK).
 *
 * Включается переменной окружения при сборке: `EXPO_PUBLIC_RUSTORE_BUILD=1`
 * (задаётся в профиле сборки eas.json, на web-экспорт не действует).
 * В RuStore-сборке:
 *    нет ссылок на bukwosha.ru — глобус, тап по лого и строка «Сайт Буквоша»
 *    в листе ⚙️ скрыты (решение владельца 2026-12-10);
 *    в модалках закрытых игр нет кнопки подписки на сайт — путь активации
 *    «Буквоша+» один: ввод кода в родительском разделе (SUBSCRIPTION_CHECK_URL
 *     остаётся рабочим, в отличие от VK-сборки);
 *    реклама — Yandex Mobile Ads SDK (баннер + rewarded), не веб-SDK Яндекса.
 */
export const IS_RUSTORE_BUILD = process.env.EXPO_PUBLIC_RUSTORE_BUILD === '1';

/** Высота резерва снизу под баннер ВК (VKWebAppShowBannerAd, banner_location bottom). */
export const VK_BANNER_RESERVE_PX = 60;
