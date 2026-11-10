import { StyleSheet } from 'react-native';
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
  shuffleButton: {
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SIZES.paddingXs,
    ...SIZES.shadowSm,
  },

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
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: APP_THEME.hairline,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: APP_THEME.hairline,
  },
  letterCircle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },

  // 1.5 Прогресс слов до награды
  wordBarTrack: {
    height: 6,
    borderRadius: SIZES.radiusSm / 2,
    backgroundColor: APP_THEME.surfaceLight,
    overflow: 'hidden',
  },
  wordBarFill: {
    height: '100%',
    borderRadius: SIZES.radiusSm / 2,
    backgroundColor: APP_THEME.accentGold,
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
