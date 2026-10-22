// ESLint (flat config) для Expo SDK 57.
// Запуск: `npm.cmd run lint` (он же `npx.cmd expo lint`).
//
// Правила — из `eslint-config-expo` (React, React Hooks, React Native, импорты);
// набор официальный и обновляется вместе с SDK.
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores([
    // Сгенерированные платформы и артефакты сборки
    'dist/*',
    'android/*',
    'ios/*',
    '.expo/*',
    'node_modules/*',
    // Node-скрипты и служебные файлы агентских скиллов (CommonJS, не приложение)
    'scripts/*',
    '.agents/*',
  ]),
  expoConfig,
  {
    // React Compiler в проекте НЕ включён (нет babel-плагина), поэтому его
    // эвристики дают сотни ложных срабатываний на штатном коде:
    //  • `sharedValue.value = …` — единственный способ записи в Reanimated 4
    //    (так же в официальной документации), правило `immutability` его запрещает;
    //  • `Animated.Value` и прочие долгоживущие объекты по традиции RN хранятся
    //    в `useRef`, а правило `refs` считает любое чтение ref в рендере ошибкой;
    //  • `Math.random()`/`Date.now()` в инициализаторах — норма для декоративных
    //    пузырьков и замеров времени, правило `purity` видит в этом нестабильность.
    // Включать эти правила имеет смысл только вместе с React Compiler.
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/use-memo': 'off',
      // Синхронизация состояния в эффекте — осознанный паттерн экранов
      // (проценты, сброс страниц при resize); держим как предупреждение.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
