import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_THEME, FIGURE_COLORS } from '../../utils/theme';
import { SparkleRing } from './CollectBurst';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';
import { useReduceMotion } from '../../utils/motion';
import { isVowel } from '../../utils/mazeEngine';
import { splitSyllables } from '../../utils/wordMazeEngine';

type Props = {
  /** Слово уровня (регистр отображения - верхний). */
  word: string;
  /** Собранные буквы: по индексу символа слова. */
  collected: boolean[];
  /** Индекс ТЕКУЩЕЙ буквы (какую собирать сейчас) - золотой пульс; -1 когда всё собрано. */
  currentIdx?: number;
  /** Размер слота (px). */
  slotSize?: number;
};

/**
 * Слоты слова («_ _ _ _ _» печатного листа). Собранная буква появляется
 * с pop-анимацией в цвете своей гласности (гласные - тёплые, согласные -
 * холодные). Текущий (следующий по порядку) слот мягко пульсирует золотом
 * - та же подсветка, что у фишки на поле.
 */
export default function WordSlots({ word, collected, currentIdx = -1, slotSize: sizeProp }: Props) {
  const r = useResponsive();
  // Одна подписка на системную настройку для всей строки.
  const reduceMotion = useReduceMotion();
  const size = sizeProp ?? r.s(r.isSmall ? 24 : 30);
  // Слоги для чтения (МА-МА, МО-ЛО-КО): группа слотов с пробелом между
  // слогами - ребёнок видит, где кончается слог, ещё до полного слова.
  const syllables = splitSyllables(word);
  const syllableStart = new Set<number>();
  let acc = 0;
  for (const s of syllables) {
    syllableStart.add(acc);
    acc += [...s].length;
  }
  const syllablesText = syllables.join('-');

  return (
    <View
      style={styles.row}
      accessibilityLabel={`Слово из ${word.length} букв, слоги: ${syllablesText}, собрано ${collected.filter(Boolean).length}`}
    >
      {word.split('').map((ch, i) => (
        <View key={i} style={{ marginLeft: i > 0 && syllableStart.has(i) ? SIZES.paddingSm : 0 }}>
          <Slot
            key={`${word}-${i}-${collected[i] ? 'got' : 'empty'}`}
            char={ch.toUpperCase()}
            filled={collected[i] ?? false}
            current={i === currentIdx && !collected[i]}
            size={size}
            reduceMotion={reduceMotion}
          />
        </View>
      ))}
    </View>
  );
}

const Slot = memo(function Slot({
  char,
  filled,
  current,
  size,
  reduceMotion,
}: {
  char: string;
  filled: boolean;
  current: boolean;
  size: number;
  reduceMotion: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const [settled, setSettled] = useState(!filled || reduceMotion);
  const warm = isVowel(char);

  // Буква читается с первого кадра. К концу полёта (520 мс) её слот
  // подпрыгивает, а искры расходятся наружу. После этого удаляем SVG.
  useEffect(() => {
    if (reduceMotion || settled) return;
    const arrival = Animated.timing(progress, {
      toValue: 1, duration: 490, delay: 400,
      easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    });
    arrival.start(({ finished }) => { if (finished) setSettled(true); });
    return () => arrival.stop();
  }, [progress, reduceMotion, settled]);

  // Пустой и заполненный слоты разделены ключом. У каждой буквы
  // в любой момент работает не более одного Animated.Value.
  useEffect(() => {
    if (!current || reduceMotion) return;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 650, useNativeDriver: true, isInteraction: false }),
        Animated.timing(progress, { toValue: 0, duration: 650, useNativeDriver: true, isInteraction: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [current, progress, reduceMotion]);

  const face = current ? FIGURE_COLORS.gold : warm ? FIGURE_COLORS.cat : FIGURE_COLORS.cold;
  const border = filled
    ? warm
      ? APP_THEME.mazeVowelBorder
      : APP_THEME.mazeConsonantBorder
    : current
      ? APP_THEME.mazeCurrentBorder
      : APP_THEME.borderWarm;
  const charColor = warm ? APP_THEME.mazeVowelText : APP_THEME.mazeConsonantText;
  const radius = filled && warm ? SIZES.radiusRound : SIZES.radiusSm / 2;
  const arriving = !reduceMotion && !settled;
  const scale = arriving
    ? progress.interpolate({ inputRange: [0, 0.22, 0.5, 0.77, 1], outputRange: [1, 1.15, 0.97, 1.02, 1] })
    : current && !reduceMotion
      ? progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] })
      : 1;

  return (
    <View style={{ width: size, height: size * 1.3 }}>
      <Animated.View style={[styles.slot, current && SIZES.glowStar, {
        borderRadius: radius, borderColor: border, transform: [{ scale }],
      }]}>
        {(filled || current) && (
          <LinearGradient colors={face} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
        )}
        {filled ? (
          <Text
            adjustsFontSizeToFit numberOfLines={1}
            style={[styles.char, { fontSize: size * 0.73, lineHeight: size, color: charColor }]}
          >
            {char}
          </Text>
        ) : current ? (
          <Text style={[styles.char, { fontSize: size * 0.62, color: APP_THEME.mazeCurrentText }]}>✦</Text>
        ) : (
          <View style={styles.dash} />
        )}
      </Animated.View>
      {arriving && (
        <SparkleRing progress={progress} cx={size / 2} cy={size * 0.65}
          diameter={size * 2.3} color={APP_THEME.accentGold} />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
  },
  slot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderBottomWidth: 3,
    backgroundColor: APP_THEME.mazePaper,
    ...SIZES.shadowSm,
  },
  char: {
    fontWeight: '900',
  },
  dash: {
    width: '52%',
    height: 3,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.borderWarm,
  },
});
