// ─── Кнопка игры с пружинной анимацией и визуальным состоянием ──
// Перенос из src/app/index.tsx: чисто пропсовый компонент + свои стили
// (styles.button/buttonEmoji/buttonText/lockBadge/recordBadge ушли вместе с ним).
// Locked-карточка (2026-11-18): вместо «замка» (🔒-бейдж + серое затенение
// + приглушение 0.65/0.5) - иконка видео по центру на белой круглой подложке
// с лёгким пульсом и тёплое затенение APP_THEME.lockedCardWarm: ощущение
// «посмотри видео - откроется», а не «закрыто». onPress/модалка не менялись.
import React, { useCallback, useEffect } from 'react';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { SIZES, textShadowStyle, shadowTint } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { useIdleBreathScale } from '../../hooks/useIdlePulse';
import { ROOM_TOYS } from '../../data/roomToys';
import { GAME_HINTS, type GameEntry } from '../../data/menuGames';
import { UI_ICONS, UI_ICONS_AVAILABLE } from '../../utils/uiIcons';
import { pickPrimary } from '../../utils/pickVariant';

export function GameButton({
  game,
  isLocked,
  bestScore,
  onPress,
  onGift,
  earned,
  width,
  height,
  margin,
  borderRadius,
  emojiSize,
  textSize,
  reduceMotion,
  idleActive,
  idleDelayMs,
  idleCycleMs,
  idleMaxScale,
}: {
  game: GameEntry;
  isLocked: boolean;
  bestScore: number;
  onPress: () => void;
  onGift?: () => void;
  earned?: boolean;
  width: number;
  height: number;
  margin: number;
  borderRadius: number;
  emojiSize: number;
  textSize: number;
  reduceMotion: boolean;
  /** Idle-«дыхание» меню: кнопка дышит волной, когда ребёнок не трогает экран. */
  idleActive: boolean;
  /** Задержка перед своим «дыханием» - порядковый номер в волне (шаг 200 мс). */
  idleDelayMs: number;
  /** Параметры «дыхания» (унифицированный хук useIdleBreathScale). */
  idleCycleMs: number;
  idleMaxScale: number;
}) {
  // «Желейный» сквош (2026-12-07): нажатие сжимает карточку по вертикали
  // сильнее, чем по горизонтали (scaleX 0.96 / scaleY 0.92), отпускание
  // пружинит с лёгким перелётом за 1 - характер как у «пружинки» котика
  // в лабиринте. Было: равномерный scale 0.94 без отскока.
  const press = useSharedValue(0); // 0 = покой, 1 = нажата

  // Ховер (стиль сайта, 2026-12-09): карточка приподнимается translateY(-2px),
  // как .game-card:hover на bukwosha.ru. Ховер-события - Pressable, web;
  // «Уменьшить движение» - без анимации (значение остаётся 0).
  const hover = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 - 0.04 * press.value },
      { scaleY: 1 - 0.08 * press.value },
      { translateY: -2 * hover.value },
    ],
  }));

  const handleHoverIn = useCallback(() => {
    if (!reduceMotion) hover.value = withTiming(1, { duration: 150 });
  }, [reduceMotion, hover]);
  const handleHoverOut = useCallback(() => {
    if (!reduceMotion) hover.value = withTiming(0, { duration: 150 });
  }, [reduceMotion, hover]);

  // ─── Пульс иконки видео на locked-карточке (2026-11-18) ──
  // Намёк «нажми»: scale 1↔1.04, цикл 1200 мс, с возвратом (boomerang).
  // reduceMotion - статичная иконка (без пульса); isLocked=false - тоже.
  const videoPulse = useSharedValue(1);
  useEffect(() => {
    // idleActive-гейт (RuStore-волна 2): непрерывный withRepeat тикал и под
    // стеком (меню смонтировано под открытой игрой), и при активном касании.
    // Пульс - только когда меню в фокусе и ребёнок не трогает экран.
    if (!isLocked || reduceMotion || !idleActive) {
      cancelAnimation(videoPulse);
      videoPulse.value = 1;
      return;
    }
    videoPulse.value = withRepeat(
      withTiming(1.04, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => {
      cancelAnimation(videoPulse);
    };
  }, [isLocked, reduceMotion, idleActive, videoPulse]);
  const videoPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: videoPulse.value }],
  }));

  // Размеры иконки видео (2026-12-14, просьба владельца): значок меньше и в
  // правом верхнем углу, тёмного затенения нет - карточку «читаешь» как
  // обычную, а значок лишь подсказывает «откроется за видео».
  const videoMinSide = Math.min(width, height);
  const videoIconSize = Math.round(videoMinSide * (videoMinSide < 100 ? 0.14 : 0.17));
  const videoBadgeSize = Math.round(videoIconSize * 1.35);
  /* Отступ значка от угла: четверть его подложки, но не меньше 4 px. */
  const videoBadgeInset = Math.max(4, Math.round(videoBadgeSize * 0.28));

  // ─── Idle-«дыхание» (сигнал нажимаемости) ────────────
  // Отдельный RN-Animated-слой СНАРУЖИ пружинного нажатия (Reanimated);
  // выносы скорости/амплитуды - унифицированный хук useIdleBreathScale.
  const idleScale = useIdleBreathScale({
    active: idleActive,
    delayMs: idleDelayMs,
    cycleMs: idleCycleMs,
    maxScale: idleMaxScale,
    reduceMotion,
  });
  // Покачивание заблокированной кнопки при тапе (1.5): «замок не работает».
  // Отдельный scale в том же transform-массиве (применяются последовательно,
  // множатся) - не спорит ни с пружиной нажатия, ни с idle-«дыханием».
  const shakeScale = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    if (!reduceMotion) {
      press.value = withSpring(1, { damping: 14, stiffness: 350 });
    }
    // Вибрацию (Light) поднимает сам playSfx - отдельный вызов не нужен
    playSfx('click');
  }, [reduceMotion, press]);

  const handlePressOut = useCallback(() => {
    if (!reduceMotion) {
      // damping ниже, чем у нажатия - отпускание чуть «перепрыгивает»
      // покой (мгновенный бум 1.04/1.08 -> 1), карточка дышит.
      press.value = withSpring(0, { damping: 12, stiffness: 420 });
    } else {
      press.value = 0;
    }
  }, [reduceMotion, press]);

  // Заблокированная игра: покачивание при тапе (scale 1↔1.1, два цикла) -
  // мгновенная видимая реакция «кнопка есть, но не откроется».
  // Голос «эта игра закрыта» не добавлен умышленно: модалка, которая
  // открывается сразу после тапа, говорит полную запись premiumzakryta*
  // («X закрыта. Открой за звёзды…») - два голоса в один канал перебивали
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
        <Pressable
          style={[
            styles.button,
            {
              // Логотип заливает кнопку целиком - цветную подложку не показываем
              backgroundColor: game.logo ? undefined : game.color,
              width,
              height,
              borderRadius,
              // Android: скругление клипает РОДИТЕЛЬ - иначе картинка с
              // собственным borderRadius рисуется криво по углам/сдвигом.
              overflow: 'hidden',
            },
            // Цветная тень «в цвет карточки» (2026-12-07): мягче и теплее
            // чёрной shadowMd - карточки меню становятся «сладкими».
            shadowTint(game.color),
          ]}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onHoverIn={handleHoverIn}
          onHoverOut={handleHoverOut}
          accessibilityRole="button"
          // Locked-карточка не «закрыта» - она открывает PremiumLockModal
          // (звёзды или видео): формулировка согласована с кнопкой видео
          // модалки («Посмотреть видео и открыть игру „X“…»).
          accessibilityLabel={
            isLocked
              ? `Посмотреть видео, чтобы открыть игру «${game.title}»`
              : game.title
          }
          accessibilityHint={
            isLocked
              ? 'Откроется окно с выбором: звёзды или видео'
              : (GAME_HINTS[game.id] ?? '')
          }
          // Явно не disabled: тап по карточке открывает модалку разблокировки.
          accessibilityState={{ disabled: false }}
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
                  // Подложка цветом - в СТИЛЕ (не в placeholder: строка-цвет
                  // в expo-image на Android уходит в Glide как URL и ломается).
                  // Скругление возвращено (2026-12-10): клип родителя
                  // (overflow hidden) на Android даёт тонкую светлую полосу
                  // между скруглением обложки и рамкой; собственный радиус
                  // обложки убирает шов.
                  borderRadius,
                  backgroundColor: APP_THEME.surfaceMuted,
                }}
                contentFit="cover"
                transition={reduceMotion ? 0 : 200}
                priority="high"
              />
              {/* Locked-карточка (2026-12-14, просьба владельца): картинка видна
                  целиком - затенения нет; значок видео маленький, в правом
                  верхнем углу на белой круглой подложке с лёгким пульсом.
                  Декоративный слой - вне a11y-дерева: фокус одна карточка. */}
              {isLocked && (
                <View
                  pointerEvents="none"
                  accessible={false}
                  aria-hidden
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      borderRadius,
                      overflow: 'hidden',
                      alignItems: 'flex-end',
                      justifyContent: 'flex-start',
                      padding: videoBadgeInset,
                    },
                  ]}
                >
                  <Reanimated.View
                    style={[
                      styles.videoBadge,
                      videoPulseStyle,
                      { width: videoBadgeSize, height: videoBadgeSize },
                    ]}
                  >
                    {UI_ICONS_AVAILABLE.ad ? (
                      <Image
                        source={pickPrimary(UI_ICONS.ad)}
                        style={{
                          width: videoIconSize,
                          height: videoIconSize,
                          borderRadius: videoIconSize / 2,
                        }}
                        contentFit="contain"
                        transition={200}
                        priority="high"
                        accessibilityIgnoresInvertColors
                      />
                    ) : (
                      /* Фолбэк: иконки нет - эмодзи 🎬 (UI_ICONS.ad всегда доступен,
                         ветка страховочная) */
                      <Text style={{ fontSize: videoIconSize }}>🎬</Text>
                    )}
                  </Reanimated.View>
                </View>
              )}
              {/* Скрим под подписью: затемнение к низу - текст читается на любой картинке */}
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
                    // Подпись слева внизу, отступы не трогаем (крупный шрифт ребёнку)
                    position: 'absolute',
                    left: SIZES.paddingSm,
                    right: SIZES.paddingSm,
                    bottom: Math.round(height * 0.06),
                    fontSize: textSize,
                    textAlign: 'left',
                  },
                ]}
              >
                {game.title}
              </Text>
            </>
          ) : (
            <>
              {/* Locked-карточка (2026-12-14, просьба владельца): картинка видна
                  целиком - затенения нет; значок видео маленький, в правом
                  верхнем углу на белой круглой подложке с лёгким пульсом.
                  Декоративный слой - вне a11y-дерева: фокус одна карточка. */}
              {isLocked && (
                <View
                  pointerEvents="none"
                  accessible={false}
                  aria-hidden
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      borderRadius,
                      overflow: 'hidden',
                      alignItems: 'flex-end',
                      justifyContent: 'flex-start',
                      padding: videoBadgeInset,
                    },
                  ]}
                >
                  <Reanimated.View
                    style={[
                      styles.videoBadge,
                      videoPulseStyle,
                      { width: videoBadgeSize, height: videoBadgeSize },
                    ]}
                  >
                    {UI_ICONS_AVAILABLE.ad ? (
                      <Image
                        source={pickPrimary(UI_ICONS.ad)}
                        style={{
                          width: videoIconSize,
                          height: videoIconSize,
                          borderRadius: videoIconSize / 2,
                        }}
                        contentFit="contain"
                        transition={200}
                        priority="high"
                        accessibilityIgnoresInvertColors
                      />
                    ) : (
                      /* Фолбэк: иконки нет - эмодзи 🎬 (UI_ICONS.ad всегда доступен,
                         ветка страховочная) */
                      <Text style={{ fontSize: videoIconSize }}>🎬</Text>
                    )}
                  </Reanimated.View>
                </View>
              )}

              {/* Иконка: эмодзи-фолбэк (логотипа нет) */}
              <Text
                style={[
                  styles.buttonEmoji,
                  {
                    fontSize: emojiSize,
                  },
                ]}
              >
                {game.emoji}
              </Text>
              {/* Подпись слева внизу - та же раскладка, что у кнопок с логотипом */}
              <Text
                style={[
                  styles.buttonText,
                  {
                    fontSize: textSize,
                    alignSelf: 'flex-start',
                    marginTop: 'auto',
                    paddingHorizontal: SIZES.paddingSm,
                    textAlign: 'left',
                  },
                ]}
              >
                {game.title}
              </Text>
            </>
          )}

          {/* Бейдж рекорда - только для открытых игр (замка больше нет:
              locked-карточку размечает иконка видео по центру, 2026-11-18) */}
          {!isLocked && bestScore > 0 ? (
            <View style={styles.recordBadge}>
              <Text style={styles.recordBadgeText}>🏅 {bestScore}</Text>
            </View>
          ) : null}

          {/* Цветная обводка «в цвет букв Буквоши» (стиль сайта bukwosha.ru,
              2026-12-09: .game-card border 3px accent) - последний слой,
              поверх логотипа; цвет - палитра самой игры (game.color).
              Декоративный слой - вне a11y-дерева. */}
          {game.logo ? (
            <View
              pointerEvents="none"
              accessible={false}
              aria-hidden
              style={[
                StyleSheet.absoluteFill,
                { borderRadius, borderWidth: 3, borderColor: game.color },
              ]}
            />
          ) : null}
        </Pressable>
        {onGift && ROOM_TOYS[game.route.slice(1)] && (
          <Pressable onPress={onGift} accessibilityRole="button"
            accessibilityLabel={(earned ? 'Подарок у котёнка. ' : 'Узнать про подарок. ') + game.title}
            style={({ pressed }) => [styles.giftHit, pressed && { opacity: 0.75 }]}>
            <View style={[styles.gift, earned && { borderColor: APP_THEME.accentGreen }]}>
              <Image source={ROOM_TOYS[game.route.slice(1)]} contentFit="contain" style={{ width: 30, height: 30 }} />
              {earned && <Text style={styles.check}>✓</Text>}
            </View>
          </Pressable>
        )}
      </Reanimated.View>
    </Animated.View>
  );
}

// Стили, использовавшиеся только GameButton (перенесены с index.tsx без изменений)
const styles = StyleSheet.create({
  giftHit: { position: 'absolute', top: 2, left: 2, width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center' },
  gift: { width: 36, height: 36, borderRadius: SIZES.radiusRound, borderWidth: 2,
    borderColor: APP_THEME.accentGold, backgroundColor: APP_THEME.white,
    alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  check: { position: 'absolute', bottom: -3, right: -5, width: 17, lineHeight: 17,
    textAlign: 'center', borderRadius: SIZES.radiusRound, color: APP_THEME.textPrimary,
    fontSize: 13, fontWeight: '900', backgroundColor: APP_THEME.accentGreen },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    // Без padding: Yoga на Android сдвигает absolute-детей (обложку, скрим,
    // подпись) на padding родителя - вокруг обложки был зазор. Флоу-контент
    // (эмодзи-фолбэк) центрируется и без него; подписи несут свой padding.
    // Тень задаётся инлайном через shadowTint(game.color) - цветная, в цвет карточки
    position: 'relative',
  },
  buttonEmoji: {},
  buttonText: {
    fontWeight: 'bold',
    color: APP_THEME.white,
    textAlign: 'left',
  },
  // Круглая подложка иконки видео (locked-карточки, 2026-11-18): белая
  // (surface, opacity 0.85), radiusRound (круг), shadowMd - иконка читается
  // на любом логотипе. Размеры (width/height) и пульс - инлайн/Reanimated.
  videoBadge: {
    justifyContent: 'center',
    alignItems: 'center',
    // Белая подложка под белую иконку ui-video (иначе в тёмной теме
    // поверх тёмного кружка виден белый квадрат картинки).
    backgroundColor: APP_THEME.white,
    opacity: 0.85,
    borderRadius: SIZES.radiusRound,
    overflow: 'hidden',
    ...SIZES.shadowMd,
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
