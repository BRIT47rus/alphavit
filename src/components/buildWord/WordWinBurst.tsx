// Праздник победы «Собери слово»: релевантные слову эмодзи разлетаются из
// центра карточки (волна 2026-11-16, блок E). Движок полёта — общий
// FlyingEmojiBurst из game.tsx (уже вынесен в отдельный компонент), здесь
// только сборка: короткий полёт (1200 мс), радиус ~0.4 высоты экрана и
// статичная ветка для «Уменьшить движение» (один эмодзи по центру, fade 400 мс).
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import FlyingEmojiBurst from '../game/FlyingEmojiBurst';

/** Полёт по слову короткий: слово уже собрано, дальше звучит победная цепочка */
const WIN_FLIGHT_MS = 1200;
/** Радиус разлёта — ~0.4 меньшей стороны экрана (ТЗ) */
const WIN_RADIUS_FACTOR = 0.4;
/** Статичная ветка reduceMotion: fade за 400 мс */
const STATIC_MS = 400;

/** Сборка одного статичного эмодзи: без движения — только fade in/hold/out.
 *  Позиция — центр карточки (origin), как у летящего burst. */
function StaticEmoji({ char, size, origin, onDone }: { char: string; size: number; origin: { x: number; y: number }; onDone: () => void }) {
  const fade = useSharedValue(0);
  useEffect(() => {
    fade.value = withSequence(
      withTiming(1, { duration: STATIC_MS * 0.375 }),
      withTiming(1, { duration: STATIC_MS * 0.25 }),
      withTiming(0, { duration: STATIC_MS * 0.375 }),
    );
    const t = setTimeout(onDone, STATIC_MS + 50);
    return () => {
      cancelAnimation(fade);
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fade]);

  const style = useAnimatedStyle(() => ({ opacity: fade.value }));

  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Reanimated.Text
        style={[
          styles.staticEmoji,
          { left: origin.x - size, top: origin.y - size / 2, width: size * 2, fontSize: size, lineHeight: size * 1.2 },
          style,
        ]}
      >
        {char}
      </Reanimated.Text>
    </View>
  );
}

type Props = {
  /** Пул эмодзи праздника (10 × word.emoji — релевантные слову) */
  emojis: string[];
  /** Центр карточки в координатах окна (measureInWindow) */
  origin: { x: number; y: number };
  /** Границы экрана для клампинга (useResponsive) */
  bounds: { width: number; height: number };
  /** Размер эмодзи 26–32 px */
  size: number;
  reduceMotion: boolean;
  /** Конец праздника — родитель снимает состояние */
  onDone: () => void;
};

export default function WordWinBurst({ emojis, origin, bounds, size, reduceMotion, onDone }: Props) {
  // Статичная ветка: один эмодзи по центру карточки, fade 400 мс (ТЗ блока E)
  if (reduceMotion) {
    return emojis.length > 0 ? <StaticEmoji char={emojis[0]} size={size} origin={origin} onDone={onDone} /> : null;
  }
  return (
    <FlyingEmojiBurst
      emojis={emojis}
      origin={origin}
      bounds={bounds}
      size={size}
      flightMs={WIN_FLIGHT_MS}
      radiusFactor={WIN_RADIUS_FACTOR}
      onDone={onDone}
    />
  );
}

const styles = StyleSheet.create({
  staticEmoji: {
    position: 'absolute',
    textAlign: 'center',
  },
});
