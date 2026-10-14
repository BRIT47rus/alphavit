import { StyleSheet } from 'react-native';
import { APP_THEME } from './theme';
import { useResponsive } from './responsive';

// ─── ОБЩИЕ РАЗМЕРЫ И ОТСТУПЫ ─────────────────────────────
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  shadowMd: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  shadowLg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  shadowXl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;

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
