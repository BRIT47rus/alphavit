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
    // React Compiler в проекте ВЫКЛЮЧЕН (`app.json` → experiments.reactCompiler: false),
    // поэтому его эвристики дают только шум: замер 2026-10-26 — 373 предупреждения
    // (refs 267, immutability 90, purity 12, preserve-manual-memoization 3, use-memo 1)
    // в 40 файлах, худшие match3 (58), memory (52), snake (38). Причины штатные для RN:
    //  • `sharedValue.value = …` — единственный способ записи в Reanimated 4
    //    (так же в официальной документации), правило `immutability` его запрещает;
    //  • `Animated.Value` и прочие долгоживущие объекты по традиции RN хранятся
    //    в `useRef`, а правило `refs` считает любое чтение ref в рендере ошибкой;
    //  • `Math.random()`/`Date.now()` в инициализаторах — норма для декоративных
    //    пузырьков и замеров времени, правило `purity` видит в этом нестабильность.
    // Плагин `babel-plugin-react-compiler` при этом УСТАНОВЛЕН (его тянет Expo),
    // то есть флаг в app.json включается молча и «молча же» ломает стиль кода —
    // поэтому включать правила имеет смысл только вместе с компилятором и
    // отдельной задачей «разобрать 373 диагностики».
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
