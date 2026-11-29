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
import MascotPeek, { type Props as MascotProps } from './mascot/MascotPeek';
import { BackgroundDecor } from './menu/BackgroundDecor';
import { useReduceMotion } from '../utils/motion';
import type { ScreenPresetKey } from '../data/screenBackgrounds';

/**
 * Котики-стикеры на игровых экранах (решение владельца 2026-11-29): у каждой
 * игры свой кот, сторона, место и таймер выползания - чтобы они не
 * выползали все разом. Меню и раскраски маскотов уже имеют свои (см. index.tsx,
 * coloring.tsx), поэтому здесь их нет.
 */
const GAME_MASCOTS: Partial<Record<ScreenPresetKey, MascotProps>> = {
  study: {
    source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'),
    side: 'left', ratio: 180 / 157, place: { left: 0, top: '50%' },
    auto: { delayMs: 8000, everyMs: 40000, showMs: 3000 },
  },
  bubbles: {
    source: require('../../assets/images/mascot-game/cat-peek-right-book-9.webp'),
    side: 'right', ratio: 152 / 180, place: { right: 0, top: '62%' },
    auto: { delayMs: 12000, everyMs: 45000, showMs: 3000 },
  },
  match3: {
    source: require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp'),
    side: 'right', ratio: 156 / 180, place: { right: 0, top: '48%' },
    auto: { delayMs: 10000, everyMs: 42000, showMs: 3000 },
  },
  game: {
    source: require('../../assets/images/mascot-game/cat-peek-top-brushes-e3.webp'),
    side: 'left', ratio: 130 / 180, place: { left: 0, top: '58%' },
    auto: { delayMs: 14000, everyMs: 46000, showMs: 3000 },
  },
  buildWord: {
    source: require('../../assets/images/mascot-game/cat-peek-top-paint-e2.webp'),
    side: 'bottom', ratio: 127 / 180, place: { bottom: 0, left: '20%' },
    auto: { delayMs: 9000, everyMs: 35000, showMs: 3000 },
  },
  buildSentence: {
    source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'),
    side: 'left', ratio: 180 / 157, place: { left: 0, top: '40%' },
    auto: { delayMs: 16000, everyMs: 44000, showMs: 3000 },
  },
  missingLetter: {
    source: require('../../assets/images/mascot-game/cat-peek-right-book-9.webp'),
    side: 'right', ratio: 152 / 180, place: { right: 0, top: '70%' },
    auto: { delayMs: 11000, everyMs: 38000, showMs: 3000 },
  },
  memory: {
    source: require('../../assets/images/mascot-game/cat-peek-top-paint-e2.webp'),
    side: 'bottom', ratio: 127 / 180, place: { bottom: 0, left: '60%' },
    auto: { delayMs: 18000, everyMs: 50000, showMs: 3000 },
  },
  traceLetter: {
    source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'),
    side: 'left', ratio: 180 / 157, place: { left: 0, top: '66%' },
    auto: { delayMs: 13000, everyMs: 41000, showMs: 3000 },
  },
  snake: {
    source: require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp'),
    side: 'right', ratio: 156 / 180, place: { right: 0, top: '52%' },
    auto: { delayMs: 17000, everyMs: 47000, showMs: 3000 },
  },
  mosaic: {
    source: require('../../assets/images/mascot-game/cat-peek-right-book-9.webp'),
    side: 'right', ratio: 152 / 180, place: { right: 0, top: '44%' },
    auto: { delayMs: 15000, everyMs: 43000, showMs: 3000 },
  },
  zaitsevCubes: {
    source: require('../../assets/images/mascot-game/cat-peek-top-brushes-e3.webp'),
    side: 'left', ratio: 130 / 180, place: { left: 0, top: '45%' },
    auto: { delayMs: 19000, everyMs: 49000, showMs: 3000 },
  },
  spotIt: {
    source: require('../../assets/images/mascot-game/cat-peek-right-hero-s1.webp'),
    side: 'right', ratio: 156 / 180, place: { right: 0, top: '74%' },
    auto: { delayMs: 21000, everyMs: 52000, showMs: 3000 },
  },
  drawLetter: {
    source: require('../../assets/images/mascot-game/cat-peek-left-hero-left.webp'),
    side: 'left', ratio: 180 / 157, place: { left: 0, top: '30%' },
    auto: { delayMs: 22000, everyMs: 53000, showMs: 3000 },
  },
  letterPiano: {
    source: require('../../assets/images/mascot-game/cat-peek-top-paint-e2.webp'),
    side: 'bottom', ratio: 127 / 180, place: { bottom: 0, right: '20%' },
    auto: { delayMs: 23000, everyMs: 54000, showMs: 3000 },
  },
};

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
};

export default function ScreenBackground({
  preset,
  children,
  style,
  colors,
  locations,
  animated,
  decor = true,
}: Props) {
  const reduceMotion = useReduceMotion();
  const mascot = GAME_MASCOTS[preset];

  return (
    <GradientBackground style={style} colors={colors} locations={locations} animated={animated}>
      {decor && <BackgroundDecor preset={preset} reduceMotion={reduceMotion} />}
      {children}
      {mascot && <MascotPeek {...mascot} />}
    </GradientBackground>
  );
}
