import { StyleSheet } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SCREEN_STYLES } from '../../utils/sharedStyles';

/**
 * Стили экрана «Змейка». Вынесены из `snake.tsx`, чтобы компоненты змейки
 * (шапка, панель управления, карточки) могли брать их без циклического импорта.
 */
export const SNAKE_STYLES = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: { ...SCREEN_STYLES.topBar },

  // 2.2: «Живот» — иконка слова + собранные буквы + счётчик N/M.
  // Волна 2026-11-18: сам сжимается (flexShrink 1 + minWidth 0), слово внутри
  // подхватывает сжатие и обрезается ellipsis — без наезда на соседние зоны.
  belly: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
  },

  // Шапка: одна строка — назад | «живот» | кнопки раунда + музыка
  // (волна v2: счётчики убраны, кнопки переехали из нижнего ряда вправо)
  headerTopBar: {
    ...SCREEN_STYLES.topBar,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
  },
  // Волна 2026-11-18: боковые зоны — по контенту (flexShrink 0), центр —
  // остаток (flex 1 + minWidth 0). `flex: 0` запрещён: на вебе это CSS
  // `flex: 0 1 0%` — зона схлопывается в нулевую ширину (наезд шапки).
  headerZone: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerZoneLeft: {
    flexShrink: 0,
    justifyContent: 'flex-start',
  },
  headerZoneCenter: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerZoneRight: {
    flexShrink: 0,
    justifyContent: 'flex-end',
  },
  // Иконка-кнопка раунда: минимум 44×44 (детская доступность)
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusMd,
    paddingHorizontal: SIZES.paddingSm,
    marginLeft: SIZES.paddingXs,
    ...SIZES.shadowSm,
  },
  headerButtonCompact: {
    borderRadius: SIZES.radiusSm,
  },
  headerButtonPressed: {
    opacity: 0.85,
  },
  headerButtonDisabled: {
    opacity: 0.5,
  },
  headerButtonIcon: {
    fontSize: 20,
  },

  // Волна v2 (D): ряд [панель событий | холст | панель управления] — панели
  // стали flex-зонами (раньше были absolute поверх/вокруг поля)
  boardArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Портрет: нижняя полоса под полем — панель событий слева, джойстик справа
  controlStrip: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  // Панель управления справа: по высоте контента, центрирована рядом с полем
  controlPanel: {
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
  letterCircle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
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
