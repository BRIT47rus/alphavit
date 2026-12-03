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

  // Бета-гейт
  gateWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingLg,
  },
  gateCard: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    padding: SIZES.paddingXl,
    gap: SIZES.paddingSm,
    ...SIZES.shadowLg,
  },
  gateEmoji: {
    fontSize: 48,
  },
  gateTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  gateHint: {
    color: APP_THEME.textSecondary,
  },
  gateInput: {
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    color: APP_THEME.textPrimary,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 8,
  },
  gateError: {
    color: APP_THEME.danger,
    fontWeight: '600',
    textAlign: 'center',
  },
  gateButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentGold,
    marginTop: SIZES.paddingSm,
  },
  gateButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textOnAccent,
  },

  // Главный экран
  heroCard: {
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    paddingVertical: SIZES.paddingLg,
    paddingHorizontal: SIZES.paddingMd,
    marginTop: SIZES.paddingSm,
    ...SIZES.shadowMd,
  },
  heroEmoji: {
    fontSize: 44,
  },
  heroTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    marginTop: SIZES.paddingXs,
  },
  heroText: {
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: SIZES.paddingXs,
    lineHeight: 20,
  },
  rulesButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.accentSky,
    paddingHorizontal: SIZES.paddingLg,
    marginTop: SIZES.paddingMd,
  },
  rulesButtonText: {
    fontWeight: 'bold',
    color: APP_THEME.textDark,
  },
  statsCard: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    marginTop: SIZES.paddingMd,
    ...SIZES.shadowSm,
  },
  statsTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsLabel: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
  },
  statsValue: {
    fontWeight: 'bold',
    color: APP_THEME.greenTextDark,
  },
  progressTrack: {
    width: '100%',
    height: 12,
    borderRadius: 6,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
    marginTop: SIZES.paddingSm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentGreen,
  },
  winsLink: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceLight,
    marginTop: SIZES.paddingMd,
  },
  winsLinkText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  reviewCard: {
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
  gradeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  gradeCard: {
    backgroundColor: APP_THEME.surface,
    padding: SIZES.paddingMd,
    borderTopWidth: 4,
    borderTopColor: APP_THEME.accentBlue,
    ...SIZES.shadowSm,
  },
  gradeTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  gradeCount: {
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginTop: 2,
  },
  gradeTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
    marginTop: SIZES.paddingSm,
  },
  gradeFill: {
    height: '100%',
    backgroundColor: APP_THEME.accentBlue,
  },
  gradePlay: {
    fontWeight: 'bold',
    color: APP_THEME.accentBlueDark,
    marginTop: SIZES.paddingSm,
  },
  selectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: APP_THEME.surface,
    padding: SIZES.paddingMd,
    ...SIZES.shadowSm,
  },
  selectionTextWrap: {
    flex: 1,
    paddingRight: SIZES.paddingSm,
  },
  selectionTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  selectionText: {
    color: APP_THEME.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  selectionArrow: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.accentBlue,
  },
  builderLink: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.glassLight,
    marginTop: SIZES.paddingSm,
  },
  builderLinkText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: SIZES.paddingSm,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: APP_THEME.surfaceMuted,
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
  },
  optionText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },
  optionCorrect: {
    backgroundColor: APP_THEME.successBg,
    borderColor: APP_THEME.success,
  },
  optionWrong: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderColor: APP_THEME.danger,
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
    backgroundColor: APP_THEME.surfaceLight,
    paddingHorizontal: SIZES.paddingMd,
  },
  speakAgainText: {
    fontWeight: 'bold',
    color: APP_THEME.goldTextDark,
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
  },
  resultEmoji: {
    fontSize: 64,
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
