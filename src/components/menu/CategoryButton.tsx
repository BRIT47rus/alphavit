// ─── Крупная кнопка-категория для стартового уровня ─────
// Перенос из src/app/index.tsx: чисто пропсовый компонент + свои стили
// (styles.categoryButtonWrap/categoryButton/categoryFallbackLabel/giftBadge).
import React, { useCallback, useState } from 'react';
import Reanimated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { IS_RUSTORE_BUILD } from '../../config/platform';
import ColoredWord from '../ColoredWord';
import { SIZES, shadowTint } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { useIdleBreathScale } from '../../hooks/useIdlePulse';
import type { MenuEntry } from '../../data/menuGames';
import { AttachedCatLayer, type AttachSide } from '../mascot/AttachedCat';
import type { ImageSourcePropType } from 'react-native';

/** Кот, выглядывающий из-под карточки категории (одна карточка - один кот). */
export type MenuCat = {
  source: ImageSourcePropType;
  ratio: number;
  side: AttachSide;
  offset: number;
};

export function CategoryButton({
  category,
  giftCount,
  attachedCat,
  onPress,
  isWeb,
  isSmall,
  isTablet,
  webScale,
  rsScale,
  reduceMotion,
  idleActive,
  idleDelayMs,
  idleCycleMs,
  idleMaxScale,
  width: fixedWidth,
  height: fixedHeight,
  labelSize: fixedLabelSize,
  isLocked = false,
  isWip = false,
}: {
  category: MenuEntry;
  giftCount?: number;
  attachedCat?: MenuCat;
  onPress: () => void;
  isWeb: boolean;
  isSmall: boolean;
  isTablet: boolean;
  webScale: number;
  /** Тот же множитель, что у r.s() на мобильных. */
  rsScale: number;
  reduceMotion: boolean;
  /** Idle-«дыхание» меню: карточка дышит волной, когда ребёнок не трогает экран. */
  idleActive: boolean;
  /** Задержка перед своим «дыханием» - порядковый номер в волне (шаг 300 мс). */
  idleDelayMs: number;
  /** Параметры «дыхания» (унифицированный хук useIdleBreathScale). */
  idleCycleMs: number;
  idleMaxScale: number;
  /** Фиксированный размер карточки (раскладка по измеренной площади на телефоне).
   *  Не задан - карточка растягивается flex'ом (планшет/десктоп 2×2). */
  width?: number;
  height?: number;
  /** Размер подписи (по ширине карточки, без переноса). По умолчанию - прежний
   *  расчёт от роли экрана. */
  labelSize?: number;
  /** Карточка-игра закрыта премиумом: тёплое затенение и значок видео (как в GameButton). */
  isLocked?: boolean;
  /** 2026-12-11 (QA-3, RuStore): игра-пустышка, показывает замок. */
  isWip?: boolean;
}) {
  // «Желейный» сквош (2026-12-07) - как у GameButton: вертикаль жмётся
  // сильнее горизонтали, отпускание пружинит с перелётом за 1.
  const press = useSharedValue(0); // 0 = покой, 1 = нажата
  // Ховер (стиль сайта, 2026-12-09): приподнимание translateY(-2px),
  // как .game-card:hover на bukwosha.ru (web; «Уменьшить движение» - нет).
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

  // ─── Idle-«дыхание» (сигнал нажимаемости) ────────────
  // Если ребёнок не трогает меню - карточка «дышит» волной (унифицированный
  // хук: цикл 2.4 с, амплитуда 1.04, своя задержка в волне).
  const idleScale = useIdleBreathScale({
    active: idleActive,
    delayMs: idleDelayMs,
    cycleMs: idleCycleMs,
    maxScale: idleMaxScale,
    reduceMotion,
  });

  const handlePressIn = useCallback(() => {
    if (!reduceMotion) {
      press.value = withSpring(1, { damping: 14, stiffness: 320 });
    }
    // Один click на нажатие - ровно как в GameButton: playSfx в handlePressIn,
    // а не в onPress, чтобы звук не дублировался.
    playSfx('click');
  }, [reduceMotion, press]);
  const handlePressOut = useCallback(() => {
    if (!reduceMotion) {
      // Перелёт за 1 при отпускании - «бум» и успокоение
      press.value = withSpring(0, { damping: 12, stiffness: 420 });
    } else {
      press.value = 0;
    }
  }, [reduceMotion, press]);

  const emojiSize = isWeb
    ? Math.round(72 * webScale)
    : Math.round((isSmall ? 44 : isTablet ? 64 : 54) * rsScale);
  const labelSize =
    fixedLabelSize ??
    (isWeb
      ? Math.round(26 * webScale)
      : Math.round((isSmall ? 18 : 22) * rsScale));
  const countSize = isWeb
    ? Math.round(16 * webScale)
    : Math.round((isSmall ? 13 : 15) * rsScale);

  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [pulse, setPulse] = useState(0);

  return (
    <Animated.View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[
        // Фикс-раскладка (телефон): точный размер карточки; гибкая (планшет/
        // десктоп): растягивается в ряду flex'ом, как раньше.
        fixedWidth != null && fixedHeight != null
          ? { width: fixedWidth, height: fixedHeight }
          : { flex: 1 },
        { transform: [{ scale: idleScale }] },
      ]}
    >
      {/* 2026-12-11 (QA-3, RuStore): AttachedCat грузит CPU, отключаем для RuStore */}
      {!IS_RUSTORE_BUILD && attachedCat && box && (
        <AttachedCatLayer
          source={attachedCat.source}
          ratio={attachedCat.ratio}
          side={attachedCat.side}
          offset={attachedCat.offset}
          delayMs={idleDelayMs + 800}
          everyMs={11000 + (idleDelayMs % 4000)}
          showMs={2600}
          pulseKey={pulse}
          box={box}
        />
      )}
      <Reanimated.View style={[animatedStyle, styles.categoryButtonWrap]}>
        <Pressable
          style={[
            styles.categoryButton,
            { borderColor: category.borderColor },
            // Android: скругление клипает родитель (картинка без своего borderRadius)
            { overflow: 'hidden' },
            // Цветная тень в цвет рамки категории (2026-12-07) - вместо
            // чёрной shadowMd: карточки меню «сластятся» без тяжести.
            shadowTint(category.borderColor, { alpha: 0.3 }),
          ]}
          onPress={() => {
            setPulse((p) => p + 1);
            onPress();
          }}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onHoverIn={handleHoverIn}
          onHoverOut={handleHoverOut}
          accessibilityRole="button"
          accessibilityLabel={category.label}
          accessibilityHint={
            isLocked
              ? 'Откроется за видео или за звёзды'
              : category.gameIds.length > 0
                ? `Список игр категории «${category.label}»`
                : 'Открыть игру'
          }
        >
          {category.logo ? (
            <>
              {/* Логотип: картинка на всю карточку - как у игровых кнопок */}
              <Image
                source={category.logo}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  // Подложка цветом - в СТИЛЕ (placeholder-строка на Android
                  // ломается в Glide). Скругление возвращено (2026-12-10):
                  // клип родителя (overflow hidden) на Android даёт светлую
                  // полосу между скруглением обложки и рамкой - свой радиус
                  // убирает шов.
                  borderRadius: SIZES.radiusXl,
                  backgroundColor: APP_THEME.surfaceMuted,
                }}
                contentFit="cover"
                transition={reduceMotion ? 0 : 200}
                priority="high"
              />
              {/* Скрим под подписью: затемнение к низу - текст читается на любой картинке */}
              <LinearGradient
                pointerEvents="none"
                colors={[APP_THEME.scrimTransparent, APP_THEME.overlayDeep]}
                locations={[0, 1]}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: '45%',
                  borderBottomLeftRadius: SIZES.radiusXl,
                  borderBottomRightRadius: SIZES.radiusXl,
                }}
              />
              {giftCount != null && (
                <View pointerEvents="none" style={styles.giftCounter}>
                  <Text style={styles.counterText}>🎁 {giftCount}/{category.gameIds.length}</Text>
                </View>
              )}
              <View pointerEvents="none" style={styles.caption}>
                <Text style={{
                  fontSize: Math.max(category.label.length > 16 ? 12 : 14, labelSize),
                  fontWeight: '900',
                  color: APP_THEME.white,
                  textAlign: 'left',
                }}>{category.label}</Text>
              </View>
            </>
          ) : (
            // Паддинг - только у фолбэка БЕЗ логотипа: сама карточка без
            // padding, чтобы absolute-обложка заливала её целиком (Yoga на
            // Android сдвигает absolute-детей на padding родителя).
            <View
              style={{
                flex: 1,
                alignSelf: 'stretch',
                justifyContent: 'center',
                alignItems: 'center',
                padding: SIZES.paddingMd,
              }}
            >
              {/* Иконка: эмодзи-фолбэк (логотипа нет) */}
              <Text style={{ fontSize: emojiSize }}>{category.emoji}</Text>
              {/* Подпись + счётчик - внизу слева, как у карточек с логотипом */}
              <View style={styles.categoryFallbackLabel}>
                <ColoredWord
                  text={category.label}
                  style={{
                    fontSize: labelSize,
                    fontWeight: 'bold',
                    color: APP_THEME.textPrimary,
                    textAlign: 'left',
                  }}
                  withShadow
                />
                {category.gameIds.length > 0 && (
                  <Text
                    style={{
                      fontSize: countSize,
                      color: APP_THEME.textSecondary,
                      textAlign: 'left',
                    }}
                  >
                    {category.gameIds.length}{' '}
                    {category.gameIds.length === 1
                      ? 'игра'
                      : category.gameIds.length < 5
                        ? 'игры'
                        : 'игр'}
                  </Text>
                )}
              </View>
            </View>
          )}
          {isLocked && (
            <View
              accessible={false}
              aria-hidden
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: SIZES.radiusXl,
                  overflow: 'hidden',
                  alignItems: 'flex-end',
                  justifyContent: 'flex-start',
                  padding: Math.max(4, Math.round(emojiSize * 0.16)),
                  pointerEvents: 'none',
                },
              ]}
            >
              <View style={styles.lockBadge}>
                <Text style={{ fontSize: Math.round(emojiSize * 0.34) }}>🎬</Text>
              </View>
            </View>
          )}
          {/* 2026-12-11 (QA-3, RuStore): игры-пустышки показывают замок */}
          {isWip && !isLocked && (
            <View
              accessible={false}
              aria-hidden
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: SIZES.radiusXl,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                },
              ]}
            >
              <View style={styles.lockBadge}>
                <Text style={{ fontSize: Math.round(emojiSize * 0.5) }}>🔒</Text>
              </View>
            </View>
          )}
        </Pressable>
      </Reanimated.View>
    </Animated.View>
  );
}

// Стили, использовавшиеся только CategoryButton (перенесены с index.tsx без изменений)
const styles = StyleSheet.create({
  caption: { position: 'absolute', left: 9, right: 7, bottom: 12 },
  giftCounter: {
    position: 'absolute', top: 8, right: 8, paddingVertical: 3, paddingHorizontal: 7,
    borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.surface, ...SIZES.shadowSm,
  },
  counterText: { fontSize: 13, fontWeight: '800', color: APP_THEME.textPrimary },
  categoryButtonWrap: {
    flex: 1,
  },
  categoryButton: {
    flex: 1,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    // Без padding: Yoga на Android сдвигает absolute-детей (обложку, скрим,
    // подпись) на padding родителя - обложка «не доходила» до рамки. Фолбэк
    // без логотипа несёт собственный padding (обёртка в JSX).
    // Тень задаётся инлайном через shadowTint(borderColor) - цветная
    position: 'relative',
  },
  // Подпись фолбэк-карточки (без логотипа): внизу слева, отступы карточки сохранены
  categoryFallbackLabel: {
    alignSelf: 'stretch',
    marginTop: 'auto',
  },
  lockBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
});
