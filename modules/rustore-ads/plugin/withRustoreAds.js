// @ts-check
/**
 * Конфиг-плагин модуля rustore-ads: то, что не делает expo-module-gradle-plugin.
 *
 * 1. maven-репозиторий Yandex Mobile Ads (https://ads.maven.yandex.net/)
 *    в android/build.gradle → allprojects.repositories (settings.gradle у
 *    Expo не содержит репозиториев).
 * 2. COPPA-флаг «приложение для ребёнка»: meta-data
 *    yandex_mobileads_age_restricted_user=true - обязательное требование
 *    для детской игры (2–7 лет): SDK не использует персональные данные
 *    ребёнка для монетизации. Строка @string/... объявлена в AAR SDK.
 *
 * Идемпотентен: повторный prebuild не дублирует правки.
 */
const { withProjectBuildGradle, withAndroidManifest } = require('expo/config-plugins');

const YANDEX_MAVEN_URL = 'https://ads.maven.yandex.net/';
const COPPA_META_NAME = '@string/yandex_mobileads_age_restricted_user';

function withYandexMavenRepo(config) {
  return withProjectBuildGradle(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (src.includes(YANDEX_MAVEN_URL)) return cfg;
    // Expo-prebuild ставит jitpack последней строкой allprojects.repositories —
    // вставляем репозиторий Яндекса сразу после него.
    const anchor = "maven { url 'https://www.jitpack.io' }";
    if (!src.includes(anchor)) {
      throw new Error(
        '[rustore-ads] не нашёл jitpack-строку в android/build.gradle - ' +
          'структура prebuild изменилась, обновить якорь плагина',
      );
    }
    const replacement =
      anchor +
      '\n    maven {\n' +
      `      url '${YANDEX_MAVEN_URL}'\n` +
      '      content {\n' +
      '        includeGroup("com.yandex.android")\n' +
      '        includeGroupAndSubgroups("com.yandex.ads")\n' +
      '      }\n' +
      '    }';
    cfg.modResults.contents = src.replace(anchor, replacement);
    return cfg;
  });
}

function withCoppaFlag(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    const application = manifest.manifest['application']?.[0];
    if (!application) return cfg;
    const metaData = application['meta-data'] ?? [];
    const exists = metaData.some(
      (item) => item.$ && item.$['android:name'] === COPPA_META_NAME,
    );
    if (!exists) {
      metaData.push({
        $: {
          'android:name': COPPA_META_NAME,
          'android:value': 'true',
        },
      });
      application['meta-data'] = metaData;
    }
    return cfg;
  });
}

/** @type {import('@expo/config-plugins').ConfigPlugin} */
module.exports = function withRustoreAds(config) {
  config = withYandexMavenRepo(config);
  config = withCoppaFlag(config);
  return config;
};
