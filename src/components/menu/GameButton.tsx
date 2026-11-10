// ─── Кнопка игры с пружинной анимацией и визуальным состоянием ──
// Перенос из src/app/index.tsx: чисто пропсовый компонент + свои стили
// (styles.button/buttonEmoji/buttonText/lockBadge/recordBadge ушли вместе с ним).
import React, { useCallback, useEffect } from 'react';
import Reanimated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { SIZES, textShadowStyle } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { STAR_UNLOCK_COST } from '../../utils/premium';
import { GAME_HINTS, type GameEntry } from '../../data/menuGames';

export function GameButton({
  game,
  isLocked,
  bestScore,
  onPress,
  width,
  height,
  margin,
  borderRadius,
  emojiSize,
  textSize,
  reduceMotion,
  idleActive,
  idleDelayMs,
}: {
  game: GameEntry;
  isLocked: boolean;
  bestScore: number;
  onPress: () => void;
  width: number;
  height: number;
  margin: number;
  borderRadius: number;
  emojiSize: number;
  textSize: number;
  reduceMotion: boolean;
  /** Idle-«дыхание» меню: кнопка дышит волной, когда ребёнок не трогает экран. */
  idleActive: boolean;
  /** Задержка перед своим «дыханием» — порядковый номер в волне (шаг 200 мс). */
  idleDelayMs: number;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // ─── Idle-«дыхание» (сигнал нажимаемости) ────────────
  // Отдельный RN-Animated-слой СНАРУЖИ пружинного нажатия (Reanimated):
  // scale 1↔1.03, цикл 1.2 с, старт — своя задержка в волне карточек.
  const idleScale = React.useRef(new Animated.Value(1)).current;
  // Покачивание заблокированной кнопки при тапе (1.5): «замок не работает».
  // Отдельный scale в том же transform-массиве (применяются последовательно,
  // множатся) — не спорит ни с пружиной нажатия, ни с idle-«дыханием».
  const shakeScale = React.useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!idleActive || reduceMotion) {
      idleScale.setValue(1);
      return;
    }
    const anim = Animated.sequence([
      Animated.delay(idleDelayMs),
      Animated.loop(
        Animated.sequence([
          Animated.timing(idleScale, { toValue: 1.03, duration: 600, useNativeDriver: true }),
          Animated.timing(idleScale, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
        { iterations: -1 },
      ),
    ]);
    anim.start();
    return () => {
      anim.stop();
      idleScale.setValue(1);
    };
  }, [idleActive, idleDelayMs, reduceMotion, idleScale]);

  const handlePressIn = useCallback(() => {
    if (!reduceMotion) {
      scale.value = withSpring(0.94, { damping: 14, stiffness: 350 });
    }
    // Вибрацию (Light) поднимает сам playSfx — отдельный вызов не нужен
    playSfx('click');
  }, [reduceMotion, scale]);

  const handlePressOut = useCallback(() => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 14, stiffness: 350 });
    }
  }, [reduceMotion, scale]);

  // Заблокированная игра: покачивание при тапе (scale 1↔1.1, два цикла) —
  // мгновенная видимая реакция «кнопка есть, но не откроется».
  // Голос «эта игра закрыта» не добавлен умышленно: модалка, которая
  // открывается сразу после тапа, говорит полную запись premiumzakryta*
  // («X закрыта. Открой за звёзды…») — два голоса в один канал перебивали
  // бы друг друга (решение зафиксировано в отчёте menu-ux-signals).
  const handleLockedShake = useCallback(() => {
    if (isLocked && !reduceMotion) {
      Animated.sequence([
        Animated.timing(shakeScale, { toValue: 1.1, duration: 130, useNativeDriver: true }),
        Animated.timing(shakeScale, { toValue: 1, duration: 130, useNativeDriver: true }),
        Animated.timing(shakeScale, { toValue: 1.1, duration: 130, useNativeDriver: true }),
        Animated.timing(shakeScale, { toValue: 1, duration: 130, useNativeDriver: true }),
      ]).start();
    }
  }, [isLocked, reduceMotion, shakeScale]);

  const handlePress = useCallback(() => {
    handleLockedShake();
    onPress();
  }, [handleLockedShake, onPress]);

  return (
    <Animated.View style={{ transform: [{ scale: idleScale }, { scale: shakeScale }] }}>
      <Reanimated.View style={[animatedStyle, { margin }]}>
        <TouchableOpacity
          style={[
            styles.button,
            {
              // Логотип заливает кнопку целиком — цветную подложку не показываем
              backgroundColor: game.logo ? undefined : game.color,
              width,
              height,
              borderRadius,
              opacity: isLocked ? 0.65 : 1,
            },
          ]}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            isLocked
              ? `${game.title}, закрыта, нужно ${STAR_UNLOCK_COST} звёзд`
              : game.title
          }
          accessibilityHint={GAME_HINTS[game.id] ?? ''}
        >
          {game.logo ? (
            <>
              {/* Логотип: картинка на всю кнопку. Плейсхолдер закрывает «дыру», пока webp грузится */}
              <Image
                source={game.logo}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width,
                  height,
                  borderRadius,
                  opacity: isLocked ? 0.5 : 1,
                }}
                contentFit="cover"
                placeholder={APP_THEME.surfaceMuted}
                placeholderContentFit="cover"
                transition={reduceMotion ? 0 : 200}
                priority="high"
              />
              {/* Затемняющий оверлей для заблокированных игр */}
              {isLocked && (
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      backgroundColor: 'rgba(0,0,0,0.3)',
                      borderRadius,
                    },
                  ]}
                />
              )}
              {/* Скрим под подписью: затемнение к низу — текст читается на любой картинке */}
              <LinearGradient
                pointerEvents="none"
                colors={[APP_THEME.scrimTransparent, APP_THEME.overlayLight]}
                locations={[0, 1]}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: Math.round(height * 0.45),
                  borderBottomLeftRadius: borderRadius,
                  borderBottomRightRadius: borderRadius,
                }}
              />
              {/* Подпись поверх картинки */}
              <Text
                style={[
                  styles.buttonText,
                  textShadowStyle(0, 1, 3, APP_THEME.overlayDeep),
                  {
                    position: 'absolute',
                    left: SIZES.paddingSm,
                    right: SIZES.paddingSm,
                    bottom: Math.round(height * 0.06),
                    fontSize: textSize,
                    // Подпись слева внизу, отступы не трогаем (крупный шрифт ребёнку)
                    textAlign: 'left',
                    opacity: isLocked ? 0.5 : 1,
                  },
                ]}
              >
                {game.title}
              </Text>
            </>
          ) : (
            <>
              {/* Затемняющий оверлей для заблокированных игр */}
              {isLocked && (
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      backgroundColor: 'rgba(0,0,0,0.3)',
                      borderRadius,
                    },
                  ]}
                />
              )}

              {/* Иконка: эмодзи-фолбэк (логотипа нет) */}
              <Text
                style={[
                  styles.buttonEmoji,
                  {
                    fontSize: emojiSize,
                    opacity: isLocked ? 0.5 : 1,
                  },
                ]}
              >
                {game.emoji}
              </Text>
              {/* Подпись слева внизу — та же раскладка, что у кнопок с логотипом */}
              <Text
                style={[
                  styles.buttonText,
                  {
                    fontSize: textSize,
                    alignSelf: 'flex-start',
                    marginTop: 'auto',
                    paddingHorizontal: SIZES.paddingSm,
                    textAlign: 'left',
                    opacity: isLocked ? 0.5 : 1,
                  },
                ]}
              >
                {game.title}
              </Text>
            </>
          )}

          {/* Бейдж: замок + цена для заблокированных, рекорд для открытых */}
          {isLocked ? (
            <View style={styles.lockBadge}>
              <Text style={styles.lockBadgeText}>🔒 {STAR_UNLOCK_COST}⭐</Text>
            </View>
          ) : bestScore > 0 ? (
            <View style={styles.recordBadge}>
              <Text style={styles.recordBadgeText}>🏅 {bestScore}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </Reanimated.View>
    </Animated.View>
  );
}

// Стили, использовавшиеся только GameButton (перенесены с index.tsx без изменений)
const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    ...SIZES.shadowMd,
    position: 'relative',
  },
  buttonEmoji: {},
  buttonText: {
    fontWeight: 'bold',
    color: APP_THEME.surface,
    textAlign: 'left',
  },
  lockBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
  },
  lockBadgeText: {
    // Замок ×1.3 от прежних 10 px (1.5): ребёнок видит замок сразу
    fontSize: 13,
    fontWeight: 'bold',
    color: APP_THEME.surface,
  },
  recordBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: SIZES.radiusSm,
    ...SIZES.shadowSm,
  },
  recordBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
});
