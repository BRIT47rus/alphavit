import React from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ColoredWord from './ColoredWord';
import { APP_THEME } from '../utils/theme';
import { SIZES, shadowTint } from '../utils/sharedStyles';
import { useResponsive } from '../utils/responsive';

/**
 * Крупная карточка-категория главного экрана - порт CategoryButton
 * корневой Буквоши (обложка на всю карточку, скрим под подписью,
 * подпись цветными буквами внизу слева, цветная тень в цвет рамки).
 *
 * Без Reanimated-маскота и замков: у лабиринта свои тапы и свой гейт.
 * Обложка (cover) - картинка владельца; без неё - эмодзи-фолбэк
 * (карточка «Лабиринты слов» до своей обложки).
 */
export default function CategoryCard({
  label,
  cover,
  emoji,
  borderColor,
  progress,
  aspectRatio = 2,
  onPress,
  idleScale,
}: {
  label: string;
  /** Обложка на всю карточку (require картинки). Нет - эмодзи-фолбэк. */
  cover?: number;
  emoji?: string;
  borderColor: string;
  /** Прогресс под подписью («Собери 0 из 30 слов»). */
  progress?: string;
  /** Пропорции карточки: обложка абсолютна - высоту даёт соотношение сторон. */
  aspectRatio?: number;
  onPress: () => void;
  /** «Дыхание» карточки (как у CategoryButton Буквоши): 0→1 = scale 1↔1.03. */
  idleScale?: Animated.Value;
}) {
  const r = useResponsive();
  const labelSize = r.isWeb ? r.s(26) : r.s(r.isSmall ? 18 : 22);
  const emojiSize = r.isWeb ? r.s(72) : r.s(r.isSmall ? 44 : 54);

  const pulse = idleScale
    ? idleScale.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] })
    : null;

  return (
    <Animated.View
      style={[
        styles.wrap,
        pulse ? { transform: [{ scale: pulse }] } : null,
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={progress ? progress : undefined}
        style={({ pressed }) => [
          styles.card,
          { borderColor, aspectRatio },
          // Цветная тень в цвет рамки - вместо чёрной shadowMd (как в Буквоше).
          shadowTint(borderColor, { alpha: 0.3 }),
          // «Желейный» сквош при нажатии (упрощение пружины CategoryButton).
          { transform: [{ scaleX: pressed ? 0.96 : 1 }, { scaleY: pressed ? 0.92 : 1 }] },
        ]}
      >
      {cover ? (
        <>
          <Image
            source={cover}
            style={styles.cover}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          {/* Скрим под подписью: затемнение к низу - текст читается на любой картинке */}
          <LinearGradient
            pointerEvents="none"
            colors={[APP_THEME.scrimTransparent, APP_THEME.overlayLight]}
            locations={[0, 1]}
            style={styles.scrim}
          />
          <View accessible={false} pointerEvents="none" style={styles.labelBox}>
            <ColoredWord
              text={label}
              withShadow
              style={{
                fontSize: labelSize,
                fontWeight: 'bold',
                color: APP_THEME.surface,
                textAlign: 'left',
              }}
            />
            {progress ? (
              <Text style={[styles.progress, styles.progressOnCover]}>{progress}</Text>
            ) : null}
          </View>
        </>
      ) : (
        <>
          {/* Фолбэк без обложки: крупный эмодзи по центру, подпись внизу слева */}
          <View style={styles.fallback}>
            {emoji ? <Text style={{ fontSize: emojiSize }}>{emoji}</Text> : null}
            <View style={styles.fallbackLabel}>
              <ColoredWord
                text={label}
                withShadow
                style={{
                  fontSize: labelSize,
                  fontWeight: 'bold',
                  color: APP_THEME.textPrimary,
                  textAlign: 'left',
                }}
              />
              {progress ? (
                <Text style={[styles.progress, styles.progressOnWhite]}>{progress}</Text>
              ) : null}
            </View>
          </View>
        </>
      )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    // На узком экране (320) карточки не делят строку пополам, а складываются
    // друг под другом на всю ширину - как фиксированные карточки Буквоши.
    flex: 1,
    minWidth: 280,
  },
  card: {
    width: '100%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderRadius: SIZES.radiusXl,
    backgroundColor: APP_THEME.surfaceMuted,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
    borderBottomLeftRadius: SIZES.radiusXl,
    borderBottomRightRadius: SIZES.radiusXl,
  },
  labelBox: {
    position: 'absolute',
    left: SIZES.paddingMd,
    right: SIZES.paddingMd,
    bottom: SIZES.paddingMd,
  },
  progress: {
    marginTop: 2,
    fontWeight: '700',
    textAlign: 'left',
  },
  progressOnCover: {
    color: APP_THEME.surface,
    opacity: 0.92,
  },
  progressOnWhite: {
    color: APP_THEME.textSecondary,
  },
  fallback: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingMd,
  },
  fallbackLabel: {
    alignSelf: 'stretch',
    marginTop: 'auto',
  },
});
