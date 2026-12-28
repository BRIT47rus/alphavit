/**
 * Стили экрана «3 в ряд» (app/match3.tsx).
 *
 * Вынесены из экрана волной разноса 2026-12-04: импорт-алиас
 * «MATCH3_STYLES as styles» сохраняет все ссылки styles.* экрана
 * (паттерн components/snake/snakeStyles.ts).
 */
import { Platform, StyleSheet } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { hexToRgba } from '../../utils/studyColors';
import { SIZES, SCREEN_STYLES, textShadowStyle } from '../../utils/sharedStyles';

export const MATCH3_STYLES = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  topBar: {
    ...SCREEN_STYLES.topBar,
    justifyContent: 'space-between',
  },

  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowSm,
  },

  starChip: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  starChipText: { fontWeight: 'bold' },
  starTrack: {
    alignSelf: 'stretch',
    height: 5,
    backgroundColor: APP_THEME.surfaceMuted,
    borderRadius: SIZES.radiusRound,
    overflow: 'hidden',
  },
  starFill: { height: '100%', backgroundColor: APP_THEME.accentGold },
  collectionStar: { position: 'absolute', top: -3, right: -3, width: '42%', height: '42%' },

  mainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  mainAreaPortrait: {
    flexDirection: 'column',
  },
  sidePanel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidePanelPortrait: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  panelTitle: {
    color: APP_THEME.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  panelTitlePortrait: {
    width: '100%',
    marginBottom: 4,
  },

  collectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  collectLetter: { fontWeight: 'bold' },

  gridArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Полоса заглушки РСЯ (волна match3-rsy, 2026-11-18): портрет телефона +
  // планшеты в портрете. Высота - из rsyAreaH (высота блока + s(8)).
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridWrapper: {
    backgroundColor: APP_THEME.surfaceLight,
    ...SIZES.shadowSm,
    // Кубики при падении/перетаскивании выезжают за рамку - не обрезаем
    overflow: 'visible',
  },
  gridRow: { flexDirection: 'row', overflow: 'visible' },
  // Строка с кубиком «в руке» - поверх остальных строк
  gridRowRaised: { zIndex: 10 },
  // Область касания остаётся на месте, двигается только её содержимое.
  cellWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
    ...Platform.select({ web: { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as const }),
  },
  picture: {
    overflow: 'hidden',
    backgroundColor: APP_THEME.white,
    flexShrink: 0,
  },
  // Кубик «в руке» - поверх соседей (обводка видна целиком)
  cellWrapRaised: { zIndex: 30 },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    // Глянцевый рант, как у «конфеток»
    borderWidth: 2,
    borderColor: APP_THEME.letterGlow,
  },
  cellPicked: { borderWidth: 4, borderColor: APP_THEME.accentBlueDark, ...SIZES.shadowMd },
  cellHint: { borderWidth: 3, borderColor: APP_THEME.accentGold },
  swapMark: {
    position: 'absolute', width: 30, height: 30, zIndex: 2, alignItems: 'center',
    justifyContent: 'center', backgroundColor: APP_THEME.accentGold, borderRadius: SIZES.radiusRound,
    ...SIZES.shadowSm,
  },
  swapArrow: { fontSize: 22, lineHeight: 26, fontWeight: '900', color: APP_THEME.textOnAccent },
  cellSelected: {
    borderWidth: 3,
    borderColor: APP_THEME.accentYellow,
    ...SIZES.shadowMd,
  },
  cellHover: {
    borderWidth: 3,
    borderColor: APP_THEME.accentGreen,
    ...SIZES.shadowSm,
  },
  // Кубик-бомба: оранжевый рант + тень поверх красного фона danger
  cellBomb: {
    borderColor: APP_THEME.accentOrange,
    ...SIZES.shadowMd,
  },
  cellEmoji: { textAlign: 'center' },
  // Буква на кубике (крупная, жирная, хорошо видна на цветном фоне)
  cellLetter: {
    textAlign: 'center',
    fontWeight: '900',
  },

  // Полёт звезды и корень для измерений (паттерн из study)
  root: { flex: 1 },
  // Приветственное видео-иконка (как в study)
  welcomeVideoWrap: {
    position: 'absolute',
    zIndex: 50,
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.surface,
    ...SIZES.shadowMd,
    overflow: 'hidden',
  },
  flyingStar: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 50,
    ...textShadowStyle(0, 0, 10, APP_THEME.sparkGlow),
  },

  // Взрывы: слой поверх сетки
  burstLayer: { position: 'absolute', zIndex: 40, overflow: 'visible' },
  burstAnchor: { position: 'absolute', width: 0, height: 0, overflow: 'visible' },
  burstRing: { position: 'absolute', borderWidth: 3 },
  burstParticle: { position: 'absolute' },
  burstEmoji: { position: 'absolute', textAlign: 'center' },

  // МЕГА-БОМБА (deadlock): полупрозрачный красный круг в центре поля,
  // поверх кубиков. Цвет и прозрачность - токен + hexToRgba, без хардкода.
  megaBombWrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: hexToRgba(APP_THEME.accentRed, 0.3),
    borderWidth: 4,
    borderColor: APP_THEME.accentRed,
    ...SIZES.shadowXl,
  },
  megaBombButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Попап-расшифровка эмодзи «А - Арбуз» (левый верхний угол, задача 3)
  emojiPopup: {
    position: 'absolute',
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlue,
    ...SIZES.shadowMd,
  },
  emojiPopupLetter: { fontWeight: 'bold', color: APP_THEME.accentBlue },
  emojiPopupWord: { fontWeight: 'bold', color: APP_THEME.textPrimary },
});
