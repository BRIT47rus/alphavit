import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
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
            char={ch.toUpperCase()}
            filled={collected[i] ?? false}
            current={i === currentIdx && !collected[i]}
            size={size}
          />
        </View>
      ))}
    </View>
  );
}

function Slot({
  char,
  filled,
  current,
  size,
}: {
  char: string;
  filled: boolean;
  current: boolean;
  size: number;
}) {
  const reduceMotion = useReduceMotion();
  // Незаполненный слот должен быть виден сразу. Раньше `pop` стартовал
  // с 0, и весь ряд «исчезал» до первой собранной буквы (scale 0).
  const pop = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const warm = isVowel(char);

  // Pop при заполнении слота.
  useEffect(() => {
    if (filled) {
      pop.setValue(0);
      Animated.spring(pop, {
        toValue: 1,
        speed: 26,
        bounciness: 9,
        useNativeDriver: true,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pop-анимация только в момент заполнения
  }, [filled]);

  // Золотой пульс текущего слота.
  useEffect(() => {
    if (!current || reduceMotion) {
      glow.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 480, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 480, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [current, glow, reduceMotion]);

  const bg = filled
    ? warm
      ? APP_THEME.mazeVowelBg
      : APP_THEME.mazeConsonantBg
    : current
      ? APP_THEME.mazeCurrentBg
      : APP_THEME.surface;
  const border = filled
    ? warm
      ? APP_THEME.mazeVowelBorder
      : APP_THEME.mazeConsonantBorder
    : current
      ? APP_THEME.mazeCurrentBorder
      : APP_THEME.borderWarm;
  const charColor = filled ? (warm ? APP_THEME.mazeVowelText : APP_THEME.mazeConsonantText) : APP_THEME.textMuted;

  return (
    <Animated.View
      style={[
        styles.slot,
        {
          width: size,
          height: size * 1.3,
          borderRadius: filled && warm ? size / 2 : size * 0.22,
          backgroundColor: bg,
          borderColor: border,
          transform: [{ scale: pop }],
        },
        current && {
          opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] }),
          transform: [
            { scale: pop },
            { scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          ],
        },
      ]}
    >
      {filled ? (
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.char, { fontSize: size * 0.8, color: charColor }]}
        >
          {char}
        </Text>
      ) : (
        <Text style={[styles.dash, { fontSize: size * 0.55 }]}>_</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    ...SIZES.shadowSm,
  },
  char: {
    fontWeight: 'bold',
  },
  dash: {
    color: APP_THEME.textMuted,
    fontWeight: 'bold',
  },
});
