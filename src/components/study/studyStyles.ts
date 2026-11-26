import { StyleSheet } from 'react-native';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { APP_THEME } from '../../utils/theme';
import { MIN_TAP } from '../../utils/studyHelpers';

export const styles = StyleSheet.create({
  safeArea: { ...SCREEN_STYLES.safeArea },

  // Полоса РСЯ снизу (высота из bannerHeight)
  rsyArea: { alignItems: 'center', justifyContent: 'center' },
  topBar: {
    ...SCREEN_STYLES.topBar,
  },
  welcomeVideoWrap: {
    position: 'absolute',
    // Ниже headerBlock (zIndex 10): фильтры и кнопки всегда сверху,
    // приветственный кружок не может их перекрыть.
    zIndex: 5,
    overflow: 'hidden',
    ...SIZES.shadowLg,
    borderWidth: 2,
    borderColor: APP_THEME.hairline,
  },
  root: {
    flex: 1,
    position: 'relative',
  },
  // Портрет телефона: строка «Назад / Стих / Повторить / Музыка»
  portraitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  portraitActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Фильтр в строке топбара: занимает середину между Back и Music
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    width: '100%',
    alignSelf: 'center',
    zIndex: 10,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    position: 'relative',
    overflow: 'hidden',
  },
  lettersColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    // overflow - условный в study.tsx: hidden только на телефоне (подложка),
    // на планшете/десктопе visible (волна 3: клип резал активные буквы).
    flexShrink: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  // Пагинация «Азбуки» (волна D): ‹ точки › - крупные тап-зоны, без текста
  gridPager: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    height: 44,
    marginBottom: SIZES.paddingSm,
  },
  gridPagerArrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  gridPagerArrowText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    marginTop: -2,
  },
  gridPagerDisabled: {
    opacity: 0.4,
  },
  gridPagerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gridPagerDot: {
    width: 10,
    height: 10,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surface,
  },
  gridPagerDotActive: {
    backgroundColor: APP_THEME.accentViolet,
    width: 14,
    height: 14,
  },

  // ─── Компактная шапка телефона (волна 2026-11-16) ───
  // Средний сегмент топбара: фильтр слева, действия справа. space-between
  // прижимает действия к правому краю, flexWrap - крайний случай переноса
  // (действия уходят под фильтр), замер топбара компенсирует рост высоты.
  compactHeaderMid: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 2,
    gap: SIZES.paddingXs,
  },
  // Фильтр не должен сжиматься: подписи 12 px - минимум читаемости.
  compactHeaderFilter: {
    flexShrink: 0,
  },

  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TAP,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: SIZES.radiusMd,
    ...SIZES.shadowMd,
  },
  repeatButton: {
    backgroundColor: APP_THEME.accentBlue,
  },
  rhymeButton: {
    backgroundColor: APP_THEME.accentGreen,
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlButtonEmoji: {
    fontSize: 22,
    marginRight: 6,
  },
  controlButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    // Фон кнопок - акценты (синий/фиолетовый/зелёный/красный): белый там
    // давал 2.0–3.7:1, тёмный - 4.5–8.2:1
    color: APP_THEME.textOnAccent,
  },
  // Планшет/телефон (< 1024 px): minHeight 44 сохраняем - тап-зона не меньше
  controlButtonCompact: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  controlButtonEmojiCompact: {
    fontSize: 18,
    marginRight: 4,
  },
  controlButtonTextCompact: {
    fontSize: 13,
  },
  controlButtonTextNoWrap: {
    flexShrink: 1,
  },
  // Телефонная компактная шапка: только иконка, 44×44 - тап-зона сохранена,
  // подпись доступна скринридеру (accessibilityLabel).
  controlButtonIcon: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  controlButtonEmojiIcon: {
    fontSize: 20,
    marginRight: 0,
  },
});
