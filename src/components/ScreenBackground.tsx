/**
 * Единый фон приложения: градиент (GradientBackground, с пузырьками) +
 * слой BG-иконок по пресету экрана (BackgroundDecor → BACKGROUND_PRESETS).
 *
 * Решение владельца 2026-11-09: фоновые иллюстрации были только на главном
 * экране - теперь каждый экран получает свой пресет с поверхности
 * data/screenBackgrounds.ts: наборы картинок, позиции и прозрачности
 * разные (игровые 0.08–0.12 - не отвлекают от поля; меню/трофеи
 * 0.15–0.18). Декор всегда ЗА контентом (pointerEvents="none", слой
 * рисуется до children), игровые поля и Reanimated-движки экранов
 * untouched.
 *
 * prop `decor={false}` - когда фон занимает другой слой (bubbles: погода
 * подменяет градиент - декор выключаем, WeatherLayer не трогаем).
 */
import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import GradientBackground from './GradientBackground';
import { BackgroundDecor } from './menu/BackgroundDecor';
import { useReduceMotion } from '../utils/motion';
import type { ScreenPresetKey } from '../data/screenBackgrounds';

type Props = {
  /** Ключ пресета BACKGROUND_PRESETS (data/screenBackgrounds.ts). */
  preset: ScreenPresetKey;
  children: ReactNode;
  style?: ViewStyle;
  /** Перезапись градиента (bubbles: погодные палитры). */
  colors?: readonly string[];
  locations?: readonly number[];
  /** Плавающие пузырьки GradientBackground (по умолчанию - да). */
  animated?: boolean;
  /** false - без слоя декора (bubbles при активной погоде). */
  decor?: boolean;
  /** Пауза пузырьков градиента (RuStore-волна 2): экран ушёл под стек. */
  paused?: boolean;
  /** Пауза декора-иконок (RuStore-волна 2): экран ушёл под стек. */
  decorActive?: boolean;
};

export default function ScreenBackground({
  preset,
  children,
  style,
  colors,
  locations,
  animated,
  decor = true,
  paused,
  decorActive = true,
}: Props) {
  const reduceMotion = useReduceMotion();

  return (
    <GradientBackground
      style={style}
      colors={colors}
      locations={locations}
      animated={animated}
      paused={paused}
    >
      {decor && (
        <BackgroundDecor preset={preset} reduceMotion={reduceMotion} active={decorActive} />
      )}
      {children}
    </GradientBackground>
  );
}
