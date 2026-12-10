/**
 * Jest-сетап (2026-12-10): мок react-native-safe-area-context.
 *
 * useResponsive читает инсеты (контентная площадь на Android edge-to-edge),
 * а хук useSafeAreaInsets без провайдера бросает исключение. Компонентные
 * тесты монтируются без SafeAreaProvider - мок даёт нулевые инсеты
 * (поведение как на вебе, где раскладки и выверялись).
 */
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const insets = { top: 0, bottom: 0, left: 0, right: 0 };
  const frame = { x: 0, y: 0, width: 0, height: 0 };
  const passthrough = ({ children }) => children;
  return {
    SafeAreaProvider: passthrough,
    SafeAreaView: passthrough,
    InitialSafeAreaProvider: passthrough,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    useSafeArea: () => ({ insets, frame }),
    withSafeAreaInsets: (Component) => (props) =>
      React.createElement(Component, { ...props, insets }),
    initialWindowMetrics: { insets, frame },
  };
});
