import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { APP_THEME } from './theme';

// ─── ОБЩИЕ РАЗМЕРЫ И ОТСТУПЫ ─────────────────────────────
// Тени - в формате boxShadow (RN New Architecture + RN-web 0.21).
// Правила дизайн-системы: тени/радиусы - только через SIZES.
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

  // Свечения лабиринта (цвета - из APP_THEME, правило «тени только в SIZES»)
  glowStar: {
    boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 12, color: APP_THEME.mazeStarGlow }],
  },
  glowDog: {
    boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 10, color: APP_THEME.mazeDogGlow }],
  },
} as const;

/**
 * Тень текста: на web - шорткат textShadow (react-native-web 0.21 принимает
 * CSS-строку напрямую), на нативе - раздельные textShadow*-пропсы.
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
export function shadowTint(color: string, { alpha }: { alpha: number }) {
  const byte = Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0');
  return { boxShadow: [{ ...SIZES.shadowMd.boxShadow[0], color: /^#[a-fA-F0-9]{6}$/.test(color) ? color + byte : color }] };
}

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

// ─── ОБЩИЕ СТИЛИ КАРТОЧЕК ───────────────────────────────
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
