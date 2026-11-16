import { Platform, StyleSheet } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SCREEN_STYLES } from '../../utils/sharedStyles';

/** Размер летящей звезды (и стиль, и расчёт полёта в экране). */
export const FLY_STAR_SIZE = 44;

/**
 * Стили экрана «Змейка». Вынесены из `snake.tsx`, чтобы компоненты змейки
 * (шапка, панель управления, карточки) могли брать их без циклического импорта.
 */
export const SNAKE_STYLES = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar },

  // 2.2: «Живот» — иконка слова + собранные буквы + счётчик N/M
  belly: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    marginHorizontal: SIZES.paddingMd,
  },

  // Счётчики справа
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBadge: {
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusSm,
    marginHorizontal: SIZES.paddingXs,
  },
  statText: {
    fontWeight: 'bold',
  },

  // Шапка: две строки — верхняя (3 зоны) и кнопочный ряд по центру
  headerContainer: {
    width: '100%',
  },
  headerTopBar: {
    ...SCREEN_STYLES.topBar,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerZone: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerZoneLeft: {
    justifyContent: 'flex-start',
  },
  headerZoneCenter: {
    justifyContent: 'center',
  },
  headerZoneRight: {
    justifyContent: 'flex-end',
  },
  headerButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    gap: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  headerButtonCompact: {
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
    borderRadius: SIZES.radiusSm,
    gap: SIZES.paddingXs,
  },
  headerButtonPressed: {
    transform: [{ scale: 0.95 }],
  },
  headerButtonDisabled: {
    opacity: 0.5,
  },
  headerButtonIcon: {
    fontSize: 18,
  },
  headerButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  headerButtonTextCompact: {
    fontSize: 12,
  },
  headerButtonFocus: Platform.select({
    web: {
      outlineWidth: 2,
      outlineColor: APP_THEME.accentBlue,
      outlineStyle: 'solid',
      outlineOffset: 2,
    },
  }) as unknown as Record<string, unknown>,

  // Холст
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Зелёный блок управления — панель справа от холста (широкие экраны);
  // волна D (решение владельца): панель по высоте контента (не на весь
  // экран) и центрирована вертикально — убрана top+bottom-растяжка
  // («большой пробел» вокруг джойстика на 1920+)
  controlPanel: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: '-50%' }],
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: APP_THEME.accentGreen,
    ...SIZES.shadowMd,
  },
  controlPanelBody: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlPanelBottom: {
    alignItems: 'center',
  },

  // Левая панель событий — фиксированные размеры, placeholder при пустоте
  eventPanel: {
    position: 'absolute',
    left: 0,
    top: '50%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: APP_THEME.accentGreen,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowLg,
  },
  eventPanelPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  eventPanelPlaceholderText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
    textAlign: 'center',
  },

  // Правка C + 2.5: кубик-молния (размер из рендера; фон — у внутреннего
  // ромба, обёртка прозрачна)
  lightningCube: {
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    overflow: 'hidden',
    ...SIZES.shadowLg,
  },
  boardGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  boardVignette: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlaySoft,
    opacity: 0.15,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: APP_THEME.borderWarm,
    opacity: 0.35,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: APP_THEME.borderWarm,
    opacity: 0.35,
  },
  letterCircle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  // 3.7: летящая звезда (позиционируется transform-ом из window-координат)
  flyStar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: FLY_STAR_SIZE,
    height: FLY_STAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },

  // Карточка победы
  cardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingHorizontal: SIZES.paddingXl,
    paddingVertical: SIZES.paddingLg,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: APP_THEME.accentGold,
    maxWidth: '90%',
    ...SIZES.shadowXl,
  },
  cardWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    marginTop: SIZES.paddingLg,
  },
});
