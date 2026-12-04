// ESLint (flat config) для «Лабиринтов» - Expo SDK 57.
// База - eslint-config-expo; переиспользует node_modules корневого проекта
// (laberint-game лежит внутри AlphabetKids, разрешение модулей идёт вверх).
// Правила React Compiler выключены по той же причине, что и в корне:
// компилятор в app.json выключен (experiments.reactCompiler: false),
// а `sharedValue.value = ...` / Animated-мурации - осознанный стиль кода.
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores([
    'dist/*',
    '.expo/*',
    'node_modules/*',
  ]),
  expoConfig,
  {
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/use-memo': 'off',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
