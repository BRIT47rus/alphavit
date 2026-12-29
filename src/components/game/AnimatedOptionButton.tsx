import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { playSfx } from '../../utils/sounds';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SKY_KEY, SKY_LETTER } from '../../utils/sharedStyles';
import TileShine from '../TileShine';
import type { WordEntry } from '../../data/bubbles';

const BALLOONS = [
  require('../../../assets/images/playsets/berry.webp'),
  require('../../../assets/images/playsets/ocean.webp'),
  require('../../../assets/images/playsets/mango.webp'),
  require('../../../assets/images/playsets/iris.webp'),
  require('../../../assets/images/playsets/lime.webp'),
];

const OPTION_COLOR_WRONG = APP_THEME.accentRed;
const OPTION_COLOR_RIGHT = APP_THEME.accentGreen;

/* ─── Взрыв искр: 6 эмодзи разлетаются от центра кнопки (задача 5) ───
   Монтируется только при верном ответе - старт анимации на mount. */
const BURST_CHARS = ['✨', '⭐', '🎉'];

function SparkFlake({
  progress,
  angle,
  travel,
  char,
  fontSize,
}: {
  progress: SharedValue<number>;
  angle: number;
  travel: number;
  char: string;
  fontSize: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [1, 0.9, 0]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, Math.cos(angle) * travel]) },
      { translateY: interpolate(progress.value, [0, 1], [0, Math.sin(angle) * travel]) },
      { scale: interpolate(progress.value, [0, 0.4, 1], [0.4, 1.15, 0.6]) },
    ],
  }));
  return (
    <Animated.Text pointerEvents="none" style={[styles.sparkFlake, { fontSize }, style]}>
      {char}
    </Animated.Text>
  );
}

function SparkBurst({ travel, fontSize }: { travel: number; fontSize: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    // 700 мс, easing.out(quad) - как «полёт» искр в других играх
    progress.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) });
  }, [progress]);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <SparkFlake
          key={i}
          progress={progress}
          angle={(Math.PI * 2 * i) / 6}
          travel={travel}
          char={BURST_CHARS[i % BURST_CHARS.length]}
          fontSize={fontSize}
        />
      ))}
    </>
  );
}

/* Состояние праздника угаданной буквы (запрос владельца 2026-11-12) */
type CelebrationState = 'idle' | 'wrong-fading' | 'correct-revealed';

/* ─── Анимированная кнопка варианта (каскад + цвет + тряска + пружинка + искры) ─── */
function AnimatedOptionButton({
  letter,
  index,
  isWrong,
  isRight,
  locked,
  size,
  font,
  gap,
  onPress,
  baseColor,
  reduceMotion,
  hint,
  hintEpoch,
  word,
  showWordText = false,
  balloon = false,
  balloonOffset = 0,
  celebrationState,
}: {
  letter: string;
  index: number;
  isWrong: boolean;
  isRight: boolean;
  /** P2-3: замок ответа - попадает в aria-disabled (state, не ref). */
  locked: boolean;
  size: number;
  font: number;
  gap: number;
  onPress: () => void;
  /** Цвет кнопки по букве (LETTER_COLORS), фолбэк - жёлтый (задача 4) */
  baseColor: string;
  /** «Уменьшить движение» - без тряски, искр и пульса */
  reduceMotion: boolean;
  /** true после 3 ошибок подряд - пульсируем, показывая правильный вариант (задача 9) */
  hint: boolean;
  /**
   * P2-8: эпоха подсказки - инкремент на каждой ошибке ≥ 3. В deps эффекта
   * пульса: без него повторный hint=true (уже true) давал React-бейлаут и
   * затухший пульс не возобновлялся.
   */
  hintEpoch: number;
  /** Слово на букву - эмодзи-бейдж у правильной кнопки при верном ответе (задача 3) */
  word: WordEntry | null;
  /**
   * EN-режим (как в en-game): показать текст слова рядом с эмодзи бейджа -
   * пилюля «эмодзи + английское слово», плавное появление текста
   * (пауза 200 мс → fade 450 мс + сдвиг 10→0). RU: только эмодзи (прежде).
   */
  showWordText?: boolean;
  balloon?: boolean;
  balloonOffset?: number;
  /**
   * Праздник угаданной буквы: правильная остаётся (correct-revealed, scale 1.1
   * + свечение), неправильные мягко гаснут (wrong-fading, 250 мс). По умолчанию
   * idle. reduceMotion: фейд мгновенный, угаданная без увеличения.
   */
  celebrationState: CelebrationState;
}) {
  const enterScale = useSharedValue(0);
  const enterOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);
  const colorProgress = useSharedValue(0); // 0 = normal, 1 = wrong, 2 = right
  const shake = useSharedValue(0); // тряска при ошибке (задача 2)
  const hintScale = useSharedValue(1); // пульс подсказки (задача 9)
  const ringOpacity = useSharedValue(0); // пульс рамки-подсказки (волна B, B4)
  const badgeScale = useSharedValue(0); // появление бейджа слова (задача 3)
  const badgeOpacity = useSharedValue(0); // fade-in бейджа слова (волна B, B6)
  // Текст EN-слова рядом с эмодзи (EN-режим, как в en-game): появление
  // после бейджа - opacity 0→1 за 450 мс + лёгкий сдвиг 10→0.
  const wordTextOpacity = useSharedValue(0);
  const wordTextTranslateX = useSharedValue(10);
  // Праздник: фейд неправильных и увеличение угаданной (2026-11-12)
  const celebFade = useSharedValue(1);
  const celebScale = useSharedValue(1);

  // Каскадное появление при монтировании (key = letter → remount при новом раунде).
  // P3-2: при «Уменьшить движение» каскада нет - кнопки сразу на месте.
  useEffect(() => {
    if (reduceMotion) {
      enterScale.value = 1;
      enterOpacity.value = 1;
      return;
    }
    const delay = index * 80;
    enterScale.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 200 }));
    enterOpacity.value = withDelay(delay, withTiming(1, { duration: 220 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter, reduceMotion]);

  // Плавный переход цвета и масштаба при wrong / right (+ тряска при ошибке)
  useEffect(() => {
    if (isWrong) {
      colorProgress.value = withTiming(1, { duration: 200 });
      pressScale.value = withTiming(0.94, { duration: 150 });
      // тряска влево-вправо; при reduceMotion остаётся только смена цвета.
      // Сегменты 55 мс - унифицированы с SyllableButton/SentenceWordButton/Cube.
      if (!reduceMotion) {
        shake.value = withSequence(
          withTiming(-8, { duration: 55 }),
          withTiming(8, { duration: 55 }),
          withTiming(-6, { duration: 55 }),
          withTiming(0, { duration: 55 }),
        );
      }
    } else if (isRight) {
      colorProgress.value = withTiming(2, { duration: 200 });
      // pop: 1 → 1.08 → 1 за 260 мс (волна B, B2); reduceMotion - сразу 1
      // (увеличение праздника даёт celebScale 1.1 ниже). Прежнее «удержание»
      // 1.08 заменено pop-ом - onPressOut больше не надувает обратно.
      pressScale.value = reduceMotion
        ? 1
        : withSequence(
            withTiming(1.08, { duration: 130, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 130 }),
          );
    } else {
      colorProgress.value = withTiming(0, { duration: 200 });
      pressScale.value = withTiming(1, { duration: 150 });
    }
  }, [isWrong, isRight, colorProgress, pressScale, shake, reduceMotion]);

  // Бейдж слова: пружинка 0 → 1 при верном ответе + fade-in 200 мс (волна B,
  // B6). reduceMotion - мгновенно, без пружинки.
  useEffect(() => {
    if (isRight && word) {
      badgeScale.value = reduceMotion ? 1 : withSpring(1, { damping: 6, stiffness: 220 });
      badgeOpacity.value = reduceMotion ? 1 : withTiming(1, { duration: 200 });
    } else {
      badgeScale.value = 0;
      badgeOpacity.value = 0;
    }
  }, [isRight, word, badgeScale, badgeOpacity, reduceMotion]);

  // Текст EN-слова в бейдже (EN-режим, как в en-game): плавное появление
  // ПОСЛЕ бейджа - пауза 200 мс, затем opacity 0→1 за 450 мс + сдвиг 10→0;
  // reduceMotion - мгновенно (текст - часть награды).
  useEffect(() => {
    if (isRight && word && showWordText) {
      if (reduceMotion) {
        wordTextOpacity.value = 1;
        wordTextTranslateX.value = 0;
      } else {
        wordTextOpacity.value = withDelay(
          200,
          withTiming(1, { duration: 450, easing: Easing.inOut(Easing.quad) }),
        );
        wordTextTranslateX.value = withDelay(
          200,
          withTiming(0, { duration: 450, easing: Easing.out(Easing.quad) }),
        );
      }
    } else {
      wordTextOpacity.value = 0;
      wordTextTranslateX.value = 10;
    }
  }, [isRight, word, showWordText, reduceMotion, wordTextOpacity, wordTextTranslateX]);

  // Пульс подсказки: scale 1 → 1.15 → 1, три цикла. P2-8: hintEpoch в deps -
  // каждая новая ошибка ≥ 3 перезапускает пульс заново.
  useEffect(() => {
    if (hint && !reduceMotion) {
      hintScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        ),
        // первый прогон + 2 повтора = 3 цикла
        2,
        false,
      );
    } else if (!hint) {
      hintScale.value = withTiming(1, { duration: 120 });
    }
  }, [hint, hintEpoch, reduceMotion, hintScale]);

  // Мягкий пульс РАМКИ-подсказки (волна B, B4): opacity 1 ↔ 0.6, 800 мс,
  // 2 цикла - ТОЛЬКО при переходе в состояние «подсвечена» (deps без
  // hintEpoch: не «мигаем» на 4-й/5-й ошибке подряд, ТЗ B4). reduceMotion -
  // статичная рамка (opacity 1).
  useEffect(() => {
    if (hint) {
      ringOpacity.value = reduceMotion
        ? 1
        : withRepeat(
            withSequence(
              withTiming(0.6, { duration: 200, easing: Easing.inOut(Easing.quad) }),
              withTiming(1, { duration: 200, easing: Easing.inOut(Easing.quad) }),
            ),
            2,
            false,
          );
    } else {
      ringOpacity.value = 0;
    }
  }, [hint, reduceMotion, ringOpacity]);

  // Праздник угаданной буквы: неправильные гаснут (250 мс, out cubic) - тап
  // по ним заблокирован answerLockRef; угаданная остаётся, пружинка 1 → 1.1.
  // reduceMotion: фейд мгновенный, угаданная без увеличения (план 4.2).
  // idle (новый раунд): перманентные key-кнопки (буква повторилась в двух
  // раундах подряд - remount нет) мягко возвращаются (fade-in 150 мс).
  useEffect(() => {
    if (celebrationState === 'wrong-fading') {
      if (reduceMotion) {
        celebFade.value = 0;
        celebScale.value = 0.85;
      } else {
        celebFade.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.cubic) });
        celebScale.value = withTiming(0.85, { duration: 250, easing: Easing.out(Easing.cubic) });
      }
    } else if (celebrationState === 'correct-revealed') {
      celebFade.value = 1;
      celebScale.value = reduceMotion ? 1 : withSpring(1.1, { damping: 9, stiffness: 170 });
    } else {
      celebFade.value = reduceMotion ? 1 : withTiming(1, { duration: 150 });
      celebScale.value = withTiming(1, { duration: 120 });
    }
  }, [celebrationState, reduceMotion, celebFade, celebScale]);

  const lift = useSharedValue(0);
  useEffect(() => {
    if (!balloon || reduceMotion) {
      lift.value = 0;
      return;
    }
    const altitude = index % 2 ? 0.031 : -0.031;
    lift.value = isRight
      ? withSpring(-0.075, { damping: 12, stiffness: 95 })
      : withRepeat(withTiming(altitude, {
          duration: 1350 + index * 138, easing: Easing.inOut(Easing.sin),
        }), -1, true);
    return () => cancelAnimation(lift);
  }, [balloon, isRight, reduceMotion, lift, index]);

  const animStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      colorProgress.value,
      [0, 1, 2],
      [baseColor, OPTION_COLOR_WRONG, OPTION_COLOR_RIGHT],
    );
    return {
      width: balloon ? size * 0.76 : size,
      height: size,
      borderRadius: size * 0.28,
      marginHorizontal: gap / 2,
      backgroundColor: balloon ? 'transparent' : bg,
      // Подсветка верного ответа: белое кольцо 3 px поверх зелёной вспышки
      // (волна B, B2 - «рамка тем же токеном»; фон уже accentGreen, кольцо
      // делает pop читаемым на любой пастельной плитке). Ширина рамки
      // ступенчатая (внутри размера - layout не прыгает).
      borderWidth: !balloon && isRight ? 3 : 0,
      borderColor: APP_THEME.surface,
      transform: [
        { translateX: shake.value },
        { translateY: lift.value * size },
        { scale: enterScale.value * pressScale.value * hintScale.value * celebScale.value },
      ],
      opacity: enterOpacity.value * celebFade.value,
    };
  });

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
    opacity: badgeOpacity.value,
  }));

  const wordTextStyle = useAnimatedStyle(() => ({
    opacity: wordTextOpacity.value,
    transform: [{ translateX: wordTextTranslateX.value }],
  }));

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => {
        // отклик на касание: щелчок + пружинка (задача 8). P2-7: отдельный
        // safeHaptic убран - playSfx('click') сам вибрирует (Light).
        // P3-2: при reduceMotion пружинки нет - прямая запись.
        // Волна B (Q7): 0.96, damping 14/stiffness 320 - консистентно
        // с пружинками study/build-word/snake.
        playSfx('click');
        pressScale.value = reduceMotion
          ? 0.96
          : withSpring(0.96, { damping: 14, stiffness: 320 });
      }}
      onPressOut={() => {
        // отпускаем - но не в 1, а в масштаб текущего состояния,
        // чтобы не «съедать» ужимание ошибки / pop успеха
        const target = isWrong ? 0.94 : 1;
        pressScale.value = reduceMotion
          ? target
          : withSpring(target, { damping: 14, stiffness: 320 });
      }}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Буква ${letter}`}
      /* P2-3: RNW 0.86 не транслирует объект accessibilityState в DOM
         (образец study 1677f07) - прямые aria-* для веба, объект для натива. */
      aria-disabled={locked}
      aria-selected={isRight}
      accessibilityState={{ disabled: locked, selected: isRight }}
    >
      <Animated.View
        style={[
          styles.optionButtonBase,
          !balloon && SIZES.shadowLg,
          animStyle,
          !balloon && !isRight && SKY_KEY,
          // Праздник: мягкое свечение угаданной буквы (токен sparkGlow, не литерал;
          // статично - анимация boxShadow в worklet на web даёт deprecation-варнинг)
          !balloon && celebrationState === 'correct-revealed'
            ? { boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 18, color: APP_THEME.sparkGlow }] }
            : null,
        ]}
      >
        {balloon ? (
          <>
            <Image source={BALLOONS[(index + balloonOffset) % BALLOONS.length]} pointerEvents="none"
              style={{ width: size, height: size, position: 'absolute' }} contentFit="contain" />
            <Text style={[styles.optionText, { position: 'absolute', top: size * 0.143,
              fontSize: size * 0.315, lineHeight: size * 0.413, textAlign: 'center',
              color: isWrong ? APP_THEME.redTextDark : isRight ? APP_THEME.greenTextDark : APP_THEME.textOnAccent,
            }]}>{letter}</Text>
          </>
        ) : (
          <>
            <TileShine />
            <Text style={[styles.optionText, SKY_LETTER, { fontSize: font }]}>{letter}</Text>
          </>
        )}

        {/* мягкий пульс рамки подсказки после 3 ошибок (волна B, B4):
            кольцо 3 px accentGreen поверх кнопки, opacity 1↔0.6; reduceMotion -
            статичная рамка (opacity 1, без пульса) */}
        {hint ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.hintRing,
              {
                top: -2,
                left: -2,
                width: size + 4,
                height: size + 4,
                borderRadius: size * 0.28 + 2,
              },
              balloon && {
                width: size * 0.51, height: size * 0.51, left: size * 0.125, top: size * 0.096,
                borderRadius: SIZES.radiusRound,
              },
              ringStyle,
            ]}
          />
        ) : null}

        {/* эмодзи слова у правильной кнопки (задача 3); EN-режим (как в
            en-game) - горизонтальная пилюля «эмодзи + английское слово»
            (автоширина, растёт влево от правого якоря), RU - квадрат-эмодзи */}
        {isRight && word ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.wordBadge,
              showWordText && styles.wordBadgePill,
              {
                top: balloon ? size * 0.58 : -font * 0.5,
                right: balloon ? 0 : -font * 0.28,
                ...(showWordText ? null : { width: font * 0.66, height: font * 0.66 }),
                borderRadius: font * 0.33,
              },
              badgeStyle,
            ]}
          >
            <Text style={{ fontSize: font * 0.4 }}>{word.emoji}</Text>
            {showWordText && (
              <Animated.View style={wordTextStyle}>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.wordBadgeText,
                    {
                      fontSize: Math.max(13, Math.round(font * 0.22)),
                      maxWidth: Math.max(90, size * 0.9),
                    },
                  ]}
                >
                  {word.word}
                </Text>
              </Animated.View>
            )}
          </Animated.View>
        ) : null}

        {/* взрыв искр (задача 5) */}
        {isRight && !reduceMotion ? (
          <SparkBurst travel={Math.max(44, size * 0.5)} fontSize={font * 0.34} />
        ) : null}
      </Animated.View>
    </TouchableOpacity>
  );
}

export default AnimatedOptionButton;

const styles = StyleSheet.create({
  optionButtonBase: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Буква на пастельной плитке: тёмный `textOnAccent` (3.9–9.5:1), белый давал 1.7–4.2:1.
  // На вспышках «верно/неверно» (accentGreen/accentRed) тёмный тоже читается (8.2/5.9:1).
  optionText: { fontWeight: 'bold', color: APP_THEME.textOnAccent },

  // Бейдж эмодзи слова у правильной кнопки (задача 3)
  wordBadge: {
    position: 'absolute',
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },

  // EN-режим (как в en-game): пилюля «эмодзи + английское слово» -
  // автоширина, растёт влево от правого якоря, над кнопкой букву не закрывает
  wordBadgePill: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  // Английский текст слова в бейдже (EN-режим): мягкий вторичный цвет
  // (запрос владельца en-game - «более мягкий и приятный», не резкий тёмный)
  wordBadgeText: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },

  // Кольцо подсказки после 3 ошибок подряд (волна B, B4): 3 px accentGreen,
  // выносится на 2 px за кнопку, opacity анимируется (1 ↔ 0.6)
  hintRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: APP_THEME.accentGreen,
  },

  // Искра «взрыва» - летит от центра кнопки transform-ами (задача 5)
  sparkFlake: {
    position: 'absolute',
  },
});
