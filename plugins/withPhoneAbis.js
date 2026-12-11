const { withGradleProperties } = require('@expo/config-plugins');

/**
 * Android-сборки только под реальные устройства (решение владельца 2026-12-11).
 *
 * Шаблон RN пакует нативные библиотеки под 4 архитектуры: arm64-v8a,
 * armeabi-v7a, x86, x86_64. Эмуляторные x86/x86_64 — это ~110 МБ лишнего
 * веса APK (293 МБ против 186 МБ у листинга v6, собранного с двумя ABI),
 * на телефонах они не исполняются никогда.
 *
 * Как в v6: оставляем arm64-v8a (все современные телефоны/планшеты) +
 * armeabi-v7a (старые 32-битные детские планшеты, чтобы не отпадали).
 *
 * Экстренный выход (например, понадобился x86-эмулятор):
 *   EXPO_KEEP_ALL_ABIS=1 в окружении (в т.ч. через "env" профиля в eas.json).
 */
module.exports = function withPhoneAbis(config) {
  if (process.env.EXPO_KEEP_ALL_ABIS === '1') return config;

  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const value = 'armeabi-v7a,arm64-v8a';
    const existing = props.find(
      (p) => p.type === 'property' && p.key === 'reactNativeArchitectures'
    );
    if (existing) {
      existing.value = value;
    } else {
      props.push({ type: 'property', key: 'reactNativeArchitectures', value });
    }
    return cfg;
  });
};
