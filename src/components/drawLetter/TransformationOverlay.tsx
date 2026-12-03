/**
 * «Оживление» буквы (draw-letter): предмет на ту же букву появляется в центре
 * холста (fade-in + пружинный scale 0.5 → 1.2 → 1), в правом верхнем углу - маскот
 * (поза happy), и 10 частиц из центра (600 мс). Букву уводит LetterTrace (revealed=true).
 * onDone - через doneInMs (конец озвучки «Молодец! Б - Бабочка!» + буфер).
 *
 * EN-режим (как в en-game): передан onReplayWord - карточка тапабельна (повтор
 * EN слова), подпись ПОД картинкой - TwoLineCaption «EN слово / русский перевод».
 * RU: onReplayWord нет - прежний статичный вид (эмодзи + слово textPrimary).
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import Mascot from '../Mascot';
import TwoLineCaption from '../common/TwoLineCaption';
import { APP_THEME } from '../../utils/theme';
import { getRuTranslation } from '../../utils/ruWordAudio';

const SPARK_EMOJI = ['✨', '⭐', '🌟', '💫', '🎉'];
const SPARK_COUNT = 10;

type Props = {
  letter: string;
  variant: { emoji: string | number; word: string };
  size: number;
  visible: boolean;
  reduceMotion: boolean;
  doneInMs: number;
  onDone: () => void;
  /** EN-режим: тап по карточке повторяет EN слово (экран отменяет цепочку сам). */
  onReplayWord?: () => void;
};

export default function TransformationOverlay({
  letter,
  variant,
  size,
  visible,
  reduceMotion,
  doneInMs,
  onDone,
  onReplayWord,
}: Props) {
  const pop = useSharedValue(reduceMotion ? 1 : 0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const replayRef = useRef(onReplayWord);
  replayRef.current = onReplayWord;

  useEffect(() => {
    if (!visible) {
      pop.value = reduceMotion ? 1 : 0;
      return;
    }
    if (reduceMotion) {
      pop.value = 1;
      return;
    }
    pop.value = withSpring(1, { damping: 8, stiffness: 120 });
  }, [visible, reduceMotion, pop]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => doneRef.current(), doneInMs);
    return () => clearTimeout(t);
  }, [visible, doneInMs]);

  const objectStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pop.value, [0, 1], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(pop.value, [0, 1], [0.5, 1]) }],
  }));

  if (!visible) return null;

  const objectSize = size * 0.5;
  // EN: карточка тапабельна, подпись - «EN слово / перевод» (как в en-game).
  const interactive = onReplayWord !== undefined;
  // Подпись под картинкой (по аналогии с spot-it): EN слово крупнее,
  // русский перевод мельче. Размер - доля холста (холст 300–1000 px).
  const captionEnSize = Math.max(14, Math.round(size * 0.055));
  const captionRuSize = Math.max(12, Math.round(captionEnSize * 0.9));
  const caption = getRuTranslation(variant.word)?.ru ?? '';

  // EN: box-none - контейнер сам не ловит тапы (не мешает маскоту/искрам),
  // но карточка-кнопка внутри - ловит. RU: none (прежде).
  return (
    <View pointerEvents={interactive ? 'box-none' : 'none'} style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.center, objectStyle]}>
        {interactive ? (
          <TouchableOpacity
            onPress={() => replayRef.current?.()}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${variant.word}, на букву ${letter}. Нажми, чтобы услышать слово`}
            accessibilityHint="Нажми, чтобы услышать слово"
          >
            {/* require(картинки) - число в нативе, объект {uri} на вебе: эмодзи - только строка */}
            {typeof variant.emoji === 'string' ? (
              <Text style={{ fontSize: objectSize * 0.8 }}>{variant.emoji}</Text>
            ) : (
              <Image
                source={variant.emoji}
                style={{ width: objectSize, height: objectSize }}
                contentFit="contain"
                transition={0}
                accessible={false}
              />
            )}
            {/* Подпись ПОД картинкой: EN слово + перевод (TwoLineCaption -
                мягкий цвет с тёмной обводкой, как в spot-it), по центру. */}
            <TwoLineCaption
              en={variant.word}
              ru={caption}
              enSize={captionEnSize}
              ruSize={captionRuSize}
              align="center"
            />
          </TouchableOpacity>
        ) : (
          <>
            {/* require(картинки) - число в нативе, объект {uri} на вебе: эмодзи - только строка */}
            {typeof variant.emoji === 'string' ? (
              <Text style={{ fontSize: objectSize * 0.8 }}>{variant.emoji}</Text>
            ) : (
              <Image
                source={variant.emoji}
                style={{ width: objectSize, height: objectSize }}
                contentFit="contain"
                transition={0}
              />
            )}
            <Text
              style={[styles.word, { fontSize: size * 0.085, marginTop: size * 0.02 }]}
              accessibilityLabel={`${variant.word}, на букву ${letter}`}
            >
              {variant.word}
            </Text>
          </>
        )}
      </Animated.View>

      <View
        pointerEvents="none"
        accessible={false}
        style={{ position: 'absolute', right: size * 0.06, top: size * 0.06 }}
      >
        <Mascot pose="happy" size={size * 0.2} reduceMotion={reduceMotion} />
      </View>

      {!reduceMotion &&
        Array.from({ length: SPARK_COUNT }, (_, i) => (
          <Spark
            key={i}
            index={i}
            size={size}
            emoji={SPARK_EMOJI[i % SPARK_EMOJI.length]}
          />
        ))}
    </View>
  );
}

function Spark({ index, size, emoji }: { index: number; size: number; emoji: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [t]);

  const angle = (Math.PI * 2 * index) / SPARK_COUNT;
  const radius = size * 0.42;

  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(angle) * radius * t.value },
      { translateY: Math.sin(angle) * radius * t.value },
    ],
  }));

  return (
    <Animated.View style={[styles.center, style]}>
      <Text style={{ fontSize: size * 0.07 }}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  word: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
});
