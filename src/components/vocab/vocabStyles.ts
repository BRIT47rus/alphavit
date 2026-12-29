/**
 * Стили экрана «Словарные слова» (app/slovarnye-slova-beta.tsx).
 *
 * Вынесены из экрана волной разноса 2026-12-04 (экран был 3194 строки,
 * стили - последние ~932): импорт-алиас «VOCAB_STYLES as styles» в экране
 * сохраняет все ссылки styles.* без правок тела (паттерн components/snake/
 * snakeStyles.ts).
 */
import { StyleSheet } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES, SCREEN_STYLES } from '../../utils/sharedStyles';

export const VOCAB_STYLES = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },
  topBar: {
    ...SCREEN_STYLES.topBar,
    zIndex: 10,
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    flexShrink: 1,
  },
  topSpacer: { flex: 1 },
  page: {
    flexGrow: 1,
    alignItems: 'center',
  },
  pageInner: {
    width: '100%',
    maxWidth: 760,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentArea: {
    flex: 1,
  },
  loadingText: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },

  // Плашка «бета» на hero-карточке (гейт снят 2026-12-04, статус остаётся).
  betaBadge: {
    alignSelf: 'center',
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs,
  },
  betaBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
    letterSpacing: 0.5,
  },
  // Низ РСЯ (2026-12-04): полоса центрируется, высота/зазор - инлайном.
  rsyArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Главный экран
  rulesButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: APP_THEME.white,
    paddingHorizontal: SIZES.paddingLg,
    marginRight: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    borderBottomWidth: 3,
    borderColor: APP_THEME.vocab.well,
    ...SIZES.shadowSm,
  },
  rulesButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  reviewCard: {
    marginBottom: SIZES.paddingMd,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentOrange,
    padding: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  reviewEmoji: {
    fontSize: 30,
    marginRight: SIZES.paddingSm,
  },
  reviewTextWrap: {
    flex: 1,
  },
  reviewTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  reviewText: {
    color: APP_THEME.textSecondary,
    marginTop: 2,
  },
  familyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  familyCard: {
    backgroundColor: APP_THEME.surface,
    padding: SIZES.paddingMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
    borderBottomWidth: 5,
  },
  familyEmoji: {
    fontSize: 26,
  },
  familyTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingXs,
  },
  familyHint: {
    color: APP_THEME.textSecondary,
    lineHeight: 15,
    marginTop: 2,
  },
  familyCount: {
    fontWeight: 'bold',
    color: APP_THEME.accentBlueDark,
    marginTop: SIZES.paddingXs,
  },
  familySectionHint: {
    color: APP_THEME.textSecondary,
    marginBottom: SIZES.paddingSm,
    lineHeight: 17,
  },
  skiaLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sectionTitle: {
    alignSelf: 'flex-start',
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingLg,
    marginBottom: SIZES.paddingSm,
  },
  selectionArrow: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.accentBlue,
  },
  // Конструктор
  builderTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingSm,
  },
  builderHint: {
    color: APP_THEME.textSecondary,
    marginTop: SIZES.paddingXs,
    lineHeight: 18,
  },
  searchInput: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    color: APP_THEME.textPrimary,
    marginTop: SIZES.paddingMd,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
  },
  filterChip: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    paddingHorizontal: SIZES.paddingMd,
  },
  filterChipText: {
    fontWeight: 'bold',
  },
  builderActions: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  actionButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  playSelectedButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.paddingMd,
    ...SIZES.shadowMd,
  },
  playSelectedText: {
    fontWeight: 'bold',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SIZES.paddingLg,
    marginBottom: SIZES.paddingSm,
  },
  listCount: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },
  clearLink: {
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  clearLinkText: {
    fontWeight: 'bold',
    color: APP_THEME.accentBlueDark,
    textDecorationLine: 'underline',
  },
  wordRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.paddingSm,
  },
  wordRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingXs,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SIZES.paddingSm,
  },
  checkboxOn: {
    borderColor: APP_THEME.accentBlue,
    backgroundColor: APP_THEME.accentBlue,
  },
  checkboxMark: {
    // Контраст (2026-12-04): тёмная галочка на синем чипе (правило 5)
    color: APP_THEME.textDark,
    fontWeight: 'bold',
    fontSize: 16,
  },
  wordRowText: {
    flex: 1,
  },
  wordRowMeta: {
    color: APP_THEME.textMuted,
    marginTop: 1,
  },
  deleteButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SIZES.paddingXs,
  },
  deleteText: {
    fontSize: 20,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingLg,
    gap: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  emptyEmoji: {
    fontSize: 40,
  },
  emptyText: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },

  // Раунд
  roundHeader: {
    flexWrap: 'wrap',
    gap: SIZES.paddingSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SIZES.paddingSm,
  },
  roundCount: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  roundMistakes: {
    fontWeight: '600',
    color: APP_THEME.redTextDark,
  },
  dotsRow: {
    flexShrink: 1,
    justifyContent: 'flex-end',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.white,
    backgroundColor: APP_THEME.vocab.shadow,
  },
  dotDone: {
    backgroundColor: APP_THEME.accentGreen,
  },
  dotCurrent: {
    backgroundColor: APP_THEME.accentGold,
    transform: [{ scale: 1.25 }],
  },
  dotRetry: {
    borderWidth: 2,
    borderColor: APP_THEME.accentOrange,
  },
  taskCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingMd,
    marginTop: SIZES.paddingMd,
    alignItems: 'center',
    ...SIZES.shadowMd,
    borderBottomWidth: 7,
    borderColor: APP_THEME.vocab.shadow,
  },
  modeChip: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingXs,
  },
  modeChipText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  taskHint: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingMd,
  },
  taskWordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    marginBottom: SIZES.paddingMd,
  },
  wordChar: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  gapBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    borderStyle: 'dashed',
    marginHorizontal: 2,
  },
  gapChar: {
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SIZES.paddingSm,
    width: '100%',
  },
  optionButton: {
    width: '48%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    ...SIZES.shadowSm,
    borderBottomWidth: 5,
  },
  optionText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  variantsColumn: {
    width: '100%',
    gap: SIZES.paddingSm,
  },
  variantButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 3,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingSm,
    ...SIZES.shadowSm,
    borderBottomWidth: 5,
  },
  variantText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  answerRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    padding: SIZES.paddingSm,
  },
  answerPlaceholder: {
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
  answerChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlue,
    borderBottomWidth: 5,
  },
  answerChipText: {
    fontWeight: 'bold',
    color: APP_THEME.accentBlueDark,
  },
  tilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
  },
  tileButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SIZES.paddingSm,
    backgroundColor: APP_THEME.surface,
    borderWidth: 3,
    borderColor: APP_THEME.accentPurple,
    ...SIZES.shadowSm,
    borderBottomWidth: 5,
  },
  tileText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  assembleActions: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    width: '100%',
    marginTop: SIZES.paddingMd,
  },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    paddingHorizontal: SIZES.paddingSm,
  },
  secondaryButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  checkButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGreen,
    paddingHorizontal: SIZES.paddingSm,
    ...SIZES.shadowSm,
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.grades[1].edge,
  },
  checkButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },
  listenButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentSky,
    marginBottom: SIZES.paddingSm,
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.shadow,
  },
  listenButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  dictationInput: {
    width: '100%',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    marginBottom: SIZES.paddingSm,
  },
  feedback: {
    width: '100%',
    alignItems: 'center',
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    marginTop: SIZES.paddingMd,
    gap: SIZES.paddingXs,
  },
  speakAgainButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.vocab.well,
    paddingHorizontal: SIZES.paddingMd,
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.shadow,
  },
  speakAgainText: {
    fontWeight: 'bold',
    color: APP_THEME.vocab.title,
  },
  feedbackOk: {
    backgroundColor: APP_THEME.successBg,
    borderWidth: 2,
    borderColor: APP_THEME.success,
  },
  feedbackBad: {
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
  },
  feedbackTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  feedbackWordRow: {
    flexWrap: 'wrap',
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingXs,
  },
  feedbackPrefix: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },
  feedbackHint: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  nextButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGold,
    marginTop: SIZES.paddingSm,
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.grades[2].edge,
  },
  nextButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },

  // Итоги
  resultCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingXl,
    marginTop: SIZES.paddingLg,
    gap: SIZES.paddingSm,
    ...SIZES.shadowMd,
    borderBottomWidth: 7,
    borderColor: APP_THEME.vocab.shadow,
  },
  resultTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  resultSubtitle: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  starsRow: {
    flexDirection: 'row',
    gap: SIZES.paddingXs,
  },
  star: {
    fontSize: 44,
  },
  resultProgress: {
    fontWeight: '600',
    color: APP_THEME.textPrimary,
  },
  roundSummary: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.paddingSm,
    gap: SIZES.paddingXs,
  },
  roundSummaryTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  roundWordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingXs,
  },
  roundWordMark: {
    fontSize: 14,
  },
  roundSummaryHint: {
    color: APP_THEME.textSecondary,
  },
  primaryButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGold,
    paddingHorizontal: SIZES.paddingMd,
    ...SIZES.shadowMd,
    borderBottomWidth: 5,
    borderColor: APP_THEME.vocab.grades[2].edge,
  },
  primaryButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },

  // Успехи
  winsHeader: {
    marginTop: SIZES.paddingSm,
  },
  winsTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  winsHint: {
    color: APP_THEME.textSecondary,
    marginTop: SIZES.paddingXs,
  },
  winsGroup: {
    marginTop: SIZES.paddingMd,
  },
  masteredGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SIZES.paddingSm,
  },
  masteredChip: {
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.success,
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingMd,
    paddingVertical: SIZES.paddingSm,
    ...SIZES.shadowSm,
  },
  srsBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: SIZES.paddingXs,
  },

  // Модалка
  modalOverlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: APP_THEME.surface,
    padding: SIZES.paddingLg,
    gap: SIZES.paddingSm,
    ...SIZES.shadowXl,
  },
  modalTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  modalHint: {
    color: APP_THEME.textSecondary,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
  },
  modalStep: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },
  letterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SIZES.paddingXs,
  },
  letterChip: {
    minWidth: 42,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: SIZES.paddingXs,
  },
  letterChipMarked: {
    backgroundColor: APP_THEME.surfaceLight,
    borderColor: APP_THEME.danger,
  },
  letterChipText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  letterChipTextMarked: {
    color: APP_THEME.danger,
  },
  letterSpace: {
    width: SIZES.paddingMd,
  },
  letterDash: {
    fontSize: 20,
    fontWeight: 'bold',
    color: APP_THEME.textSecondary,
    alignSelf: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
  },
});
