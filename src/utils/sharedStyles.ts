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
  radiusRound: 999,

  // Отступы
  paddingXs: 4,
  paddingSm: 8,
  paddingMd: 12,
  paddingLg: 16,
  paddingXl: 24,

  // Тени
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
    color: APP_THEME.surface,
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
