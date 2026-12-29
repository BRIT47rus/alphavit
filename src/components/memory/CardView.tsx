// Карточка «Мемори». Разнесено из src/app/memory.tsx (2026-11-09),
// поведение не изменено: 3D-переворот, каскадное появление, пульс
// совпадения, тряска ошибки. Зависит только от пропсов и пулов данных.
// Звёздочка с рубашки остаётся на открытой паре для повторного прослушивания.

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { ROOM_TOYS } from '../../data/roomToys';
import { getBuildWordImage } from '../../data/buildWordImages';
import type { Card } from '../../data/memoryPools';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SKY_KEY, SKY_LETTER, textShadowStyle } from '../../utils/sharedStyles';
import TileShine from '../TileShine';

// Рисунок зависит только от места в сетке, никогда от pairId.
const backs = [
  require('../../../assets/images/playsets/pair-blue.webp'),
  require('../../../assets/images/playsets/pair-aqua.webp'),
  require('../../../assets/images/playsets/pair-lilac.webp'),
];

type CardViewProps = {
  card: Card;
  isFaceUp: boolean;
  isMatched: boolean;
  isWrong: boolean; // карточка из неверной пары - трясём перед закрытием
  reduceMotion: boolean; // системная настройка «Уменьшить движение»
  entryIndex: number; // позиция карточки - задержка каскадного появления
  roundId: number; // номер раунда - перезапуск каскада на каждой раздаче
  onPress: () => void;
  label: string; // метка для скринридера - считает родитель (по режиму)
  size: number;
  gap: number;
  emojiSize: number;
  borderRadius: number;
};

function CardView({
  card,
  isFaceUp,
  isMatched,
  isWrong,
  reduceMotion,
  entryIndex,
  roundId,
  onPress,
  label,
  size,
  gap,
  emojiSize,
  borderRadius,
}: CardViewProps) {
  const flipAnim = useRef(new Animated.Value(isFaceUp ? 1 : 0)).current;
  // Каскадное появление (задача 4.6): только scale-пружинка -
  // отдельный opacity-аниматор убран (аудит P3-8, −12 аниматоров на раздачу)
  const appearScale = useRef(new Animated.Value(1)).current;
  // Пульс совпадения и «поселение» пары (задача 4.4 / 5.10)
  const pulseAnim = useRef(new Animated.Value(1)).current;
  // Тряска при ошибке (задача 4.7)
  const shakeAnim = useRef(new Animated.Value(0)).current;
  // Вспышка совпадения (2026-11-16, R2): короткая зелёная поверх лица
  const flashAnim = useRef(new Animated.Value(0)).current;

  // 3D-переворот (rotateY + perspective) - при reduceMotion мгновенный
  useEffect(() => {
    Animated.timing(flipAnim, {
      toValue: isFaceUp ? 1 : 0,
      duration: reduceMotion ? 0 : 320,
      useNativeDriver: true,
    }).start();
  }, [isFaceUp, flipAnim, reduceMotion]);

  // Каскадное появление: каждая карточка с задержкой min(entryIndex, 8) * 45 мс
  useEffect(() => {
    if (reduceMotion) {
      appearScale.setValue(1);
      return;
    }
    appearScale.setValue(0);
    Animated.sequence([
      Animated.delay(Math.min(entryIndex, 8) * 45),
      Animated.spring(appearScale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [roundId, entryIndex, reduceMotion, appearScale]);

  // Совпадение: пружинка 1 → 1.15 → 0.95 (успокоившаяся пара - 5.10)
  // + зелёная вспышка 0.45 → 0 за 220 мс (R2, 2026-11-16); reduceMotion - статично
  useEffect(() => {
    if (isMatched) {
      if (reduceMotion) {
        pulseAnim.setValue(0.95);
        flashAnim.setValue(0);
        return;
      }
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 140, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.95, duration: 220, useNativeDriver: true }),
      ]).start();
      flashAnim.setValue(0.45);
      Animated.timing(flashAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    } else {
      // Сброс при новом раунде (карточки переиспользуются по id)
      pulseAnim.setValue(1);
      flashAnim.setValue(0);
    }
  }, [isMatched, reduceMotion, pulseAnim, flashAnim]);

  // Ошибка: тряска translateX ±5px перед закрытием
  useEffect(() => {
    if (!isWrong) return;
    if (reduceMotion) {
      shakeAnim.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }, [isWrong, reduceMotion, shakeAnim]);

  const frontRotate = useMemo(
    () =>
      flipAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '180deg'],
      }),
    [flipAnim],
  );
  const backRotate = useMemo(
    () =>
      flipAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['180deg', '360deg'],
      }),
    [flipAnim],
  );

  return (
    <TouchableOpacity
      activeOpacity={isMatched ? 0.72 : 1}
      onPress={onPress}
      disabled={isFaceUp && !isMatched}
      style={{ width: size, height: size, margin: gap / 2 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={isMatched ? 'Нажми, чтобы ещё раз услышать пару' : undefined}
      accessibilityState={{ selected: isFaceUp, disabled: isFaceUp && !isMatched }}
    >
      {/* Слой 1: каскадное появление - scale-пружинка */}
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{ scale: appearScale }],
        }}
      >
        {/* Слой 2: пульс совпадения + тряска ошибки */}
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ scale: pulseAnim }, { translateX: shakeAnim }],
          }}
        >
          <View style={{ width: size, height: size, position: 'relative' }}>
            {/* Рубашка поворачивается вместе с корпусом карточки. */}
            <Animated.View
              style={[
                styles.cardFace,
                {
                  width: size,
                  height: size,
                  borderRadius,
                  transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
                },
              ]}
            >
              <Image source={backs[card.id % backs.length]} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>

            {/* У найденных пар зелёная рамка и звёздочка. */}
            <Animated.View
              style={[
                styles.cardFace,
                {
                  width: size,
                  height: size,
                  borderRadius,
                  backgroundColor: card.color,
                  borderWidth: isMatched ? 3 : 0,
                  borderColor: APP_THEME.accentGreen,
                  transform: [{ perspective: 1000 }, { rotateY: backRotate }],
                },
                card.kind === 'letter' && !isMatched && SKY_KEY,
              ]}
            >
              {card.kind === 'letter' ? (
                <>
                  <TileShine />
                  <Text style={[styles.cardLetter, { fontSize: emojiSize }]}>{card.value}</Text>
                </>
              ) : (() => {
                const img = card.kind === 'toys' ? ROOM_TOYS[card.value]
                  : card.word ? getBuildWordImage(card.word) : null;
                return img ? (
                  <Image
                    source={img}
                    style={{ width: size * 0.8, height: size * 0.8 }}
                    contentFit="contain"
                    transition={reduceMotion ? 0 : 120}
                  />
                ) : (
                  <Text style={[styles.cardEmoji, { fontSize: emojiSize }]}>{card.value}</Text>
                );
              })()}
              {isMatched && (
                <Image
                  source={require('../../../assets/images/playsets/pair-star.webp')}
                  style={{ position: 'absolute', top: -size * 0.06, right: -size * 0.06, width: size * 0.32, height: size * 0.32 }}
                  contentFit="contain"
                />
              )}
            </Animated.View>

            {/* Вспышка совпадения (R2, 2026-11-16): зелёная, гаснет за 220 мс */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: size,
                height: size,
                borderRadius,
                backgroundColor: APP_THEME.accentGreen,
                opacity: flashAnim,
              }}
            />
          </View>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    ...SIZES.shadowMd,
  },
  cardEmoji: {
    textAlign: 'center',
  },
  // Буква на лице карточки - тёмная на пастельной подложке LETTER_COLORS (3.9–9.5:1)
  cardLetter: {
    color: APP_THEME.textOnAccent,
    fontWeight: 'bold',
    ...(SKY_LETTER ?? textShadowStyle(0, 1, 2, APP_THEME.inkShadow)),
  },
});

export default CardView;
