import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { APP_THEME } from './theme';
import { useResponsive } from './responsive';
import { hexToRgba } from './studyColors';

// ─── ОБЩИЕ РАЗМЕРЫ И ОТСТУПЫ ─────────────────────────────
// Тени - в новом формате boxShadow (RN New Architecture + RN-web 0.21):
// старые shadow*/elevation-пропсы устарели и дают предупреждения на web.
// Цвета теней - токены из APP_THEME (правило дизайн-системы).
export const SIZES = {
  // Скругления
  radiusSm: 12,
  radiusMd: 16,
  radiusLg: 20,
  radiusXl: 24,
  radiusPicture: 36,
  radiusRound: 999,

  // Отступы
  paddingXs: 4,
  paddingSm: 8,
  paddingMd: 12,
  paddingLg: 16,
  paddingXl: 24,

  // Тени
  shadowTile: {
    boxShadow: [
      { offsetX: 0, offsetY: 3, blurRadius: 0, color: APP_THEME.sky.keyLight },
      { offsetX: 0, offsetY: 6, blurRadius: 10, color: APP_THEME.sky.tileShadow },
    ],
  } as ViewStyle,
  // CSS-тени веб-пузыря реагируют на цвет оболочки и ночную тему.
  shadowSoap: (hue: string, night: boolean) => [
    `inset 0 0 0 2px ${APP_THEME.white}`,
    `inset 0 -3px 5px 1px ${APP_THEME.soap.frost}`,
    `inset 0 0 0 5px ${APP_THEME.soap.film}`,
    `inset 0 0 13px 4px ${hue}`,
    night ? `0 0 18px ${hue}` : `0 6px 10px ${APP_THEME.soap.shade}`,
  ].join(','),
  shadowHint: `0 0 0 3px ${APP_THEME.white}, 0 0 0 7px ${APP_THEME.soap.star}, 0 0 18px 8px ${APP_THEME.soap.ray}`,
  shadowSoapControl: `0 4px 0 ${APP_THEME.sky.keyShade}, 0 6px 12px ${APP_THEME.soap.shade}`,
  shadowFirefly: `0 0 5px 2px ${APP_THEME.soap.ray}, 0 0 14px 5px ${APP_THEME.soap.star}`,
  shadowPuzzleKey: (edge: string) => [
    `inset 0 3px 0 ${APP_THEME.lostStar.glare}`, `0 5px 0 ${edge}`,
    `0 9px 13px ${APP_THEME.lostStar.shadow}`,
  ].join(','),
  shadowSticker: `0 5px 0 ${APP_THEME.sky.keyShade}, 0 8px 18px ${APP_THEME.lostStar.shadow}`,
  shadowStarSlot: `inset 0 2px 3px ${APP_THEME.sky.keyShade}`,
  shadowKey: {
    boxShadow: [
      { inset: true, offsetX: 0, offsetY: 2, blurRadius: 0, color: APP_THEME.sky.keyLight },
      { inset: true, offsetX: 0, offsetY: -4, blurRadius: 0, color: APP_THEME.sky.keyShade },
      { offsetX: 0, offsetY: 3, blurRadius: 4, color: APP_THEME.sky.tileShadow },
    ],
  } as ViewStyle,
  shadowSm: {
    boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 4, color: APP_THEME.shadowSmColor }],
  },
  shadowMd: {
    boxShadow: [{ offsetX: 0, offsetY: 3, blurRadius: 6, color: APP_THEME.shadowMdColor }],
  },
  shadowLg: {
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 8, color: APP_THEME.shadowLgColor }],
  },
  shadowXl: {
    boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 16, color: APP_THEME.shadowXlColor }],
  },
} as const;

/** Веб-оформление из ролика «КОТ». На нативных экранах остаются исходные стили. */
export const SKY_HEADING: TextStyle | undefined = Platform.OS === 'web' ? {
  fontFamily: 'Nunito',
  fontWeight: '900',
  color: APP_THEME.sky.caption,
} : undefined;

export const SKY_LETTER: TextStyle | undefined = Platform.OS === 'web'
  ? { ...SKY_HEADING, color: APP_THEME.sky.ink }
  : undefined;

export const SKY_KEY: ViewStyle | undefined = Platform.OS === 'web'
  ? {
      ...SIZES.shadowKey,
      backgroundImage: APP_THEME.sky.keyFace,
      borderWidth: 2,
      borderColor: APP_THEME.white,
    } as ViewStyle
  : undefined;

/**
 * Цветная тень «в цвет карточки» (волна стиля 2026-12-07): мягкая тень
 * оттенка самой карточки вместо чёрной - «сладкий» детский вид, глубина
 * без тяжести. Цвет - любой hex из APP_THEME (пастельные буквы дают
 * деликатную тень, насыщенные акценты - заметное цветное пятно).
 *
 * Использование: style={[CARD_STYLES.base, shadowTint(color)]} - тень
 * идёт ПОСЛЕ базовой, boxShadow в массиве заменяет её целиком.
 */
export function shadowTint(
  color: string,
  opts: { alpha?: number; offsetY?: number; blurRadius?: number } = {},
): ViewStyle {
  const { alpha = 0.35, offsetY = 6, blurRadius = 16 } = opts;
  return {
    boxShadow: [{ offsetX: 0, offsetY, blurRadius, color: hexToRgba(color, alpha) }],
  };
}

/**
 * Тень текста: на web - шорткат textShadow (react-native-web 0.21 принимает
 * CSS-строку напрямую), на нативе - раздельные textShadow*-пропсы (шортката
 * в RN-типах нет, поэтому web-ветка с явным кастом).
 * Использование: ...textShadowStyle(0, 1, 2, APP_THEME.inkShadow)
 */
export function textShadowStyle(
  offsetX: number,
  offsetY: number,
  blurRadius: number,
  color: string,
): TextStyle {
  if (Platform.OS === 'web') {
    return { textShadow: `${offsetX}px ${offsetY}px ${blurRadius}px ${color}` } as unknown as TextStyle;
  }
  return {
    textShadowColor: color,
    textShadowOffset: { width: offsetX, height: offsetY },
    textShadowRadius: blurRadius,
  };
}

// ─── ОБЩИЕ СТИЛИ КНОПОК ──────────────────────────────────
export const BUTTON_STYLES = {
  // Основная кнопка (цветная)
  primary: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingMd,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },

  // Кнопка с эмодзи
  emoji: {
    fontSize: 16,
    marginRight: 6,
  },

  // Текст кнопки
  text: {
    fontSize: 14,
    fontWeight: 'bold' as const,
    color: APP_THEME.white,
  },

  // Отключённая кнопка
  disabled: {
    opacity: 0.5,
  },
} as const;

// ─── ОБЩИЕ СТИЛИ КАРТОЧЕК ────────────────────────────────
export const CARD_STYLES = {
  base: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    ...SIZES.shadowMd,
  },
  bordered: {
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
  },
} as const;

// ─── ОБЩИЕ СТИЛИ ТЕКСТА ──────────────────────────────────
export const TEXT_STYLES = {
  title: {
    fontWeight: 'bold' as const,
    color: APP_THEME.textPrimary,
  },
  subtitle: {
    color: APP_THEME.textSecondary,
  },
  muted: {
    color: APP_THEME.textMuted,
  },
} as const;

// ─── ХУК ДЛЯ АДАПТИВНЫХ СТИЛЕЙ ──────────────────────────
export function useSharedStyles() {
  const r = useResponsive();

  return {
    // Адаптивные отступы
    padding: r.padding,

    // Адаптивные размеры кнопок
    buttonPaddingH: r.s(r.isSmall ? 12 : 16),
    buttonPaddingV: r.s(r.isSmall ? 8 : 12),

    // Адаптивные размеры текста
    titleSize: r.s(r.isSmall ? 16 : r.isTablet ? 22 : 18),
    subtitleSize: r.s(r.isSmall ? 10 : r.isTablet ? 14 : 12),
    textSize: r.s(r.isSmall ? 12 : r.isTablet ? 16 : 14),

    // Адаптивные скругления
    radius: r.s(r.isSmall ? 12 : r.isTablet ? 20 : 16),

    // Адаптивные тени
    shadow: r.isSmall ? SIZES.shadowSm : SIZES.shadowMd,
  };
}

// ─── ГОТОВЫЕ СТИЛИ ДЛЯ ЭКРАНОВ ──────────────────────────
export const SCREEN_STYLES = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  contentWrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
