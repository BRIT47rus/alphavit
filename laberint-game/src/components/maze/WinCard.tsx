import React, { useState } from 'react';
import { Animated, Platform, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { hasWordRhymeVoice } from '../../utils/rhymeAudio';
import { formatClock } from '../../utils/format';
import { BigButton, SecondaryButton } from './MazeButtons';
import { BadgeIcon, BadgeLabel, PrizeStar } from '../BadgeIcon';
import AdventureSprite from './AdventureSprite';
import PuppyPicnic from './PuppyPicnic';
import type { Landscape } from '../../data/gameArt';
import { ymReachGoal } from '../../utils/metrikaGame';
import Confetti from './Confetti';
import { lightDecorNeeded, useReduceMotion } from '../../utils/motion';
import WinBurst from './WinBurst';
import type { LevelInfo, StageInfo } from '../../data/levels';
import type { WordArt } from '../../data/wordImages';

// ─────────────────────────────────────────────────────────
// Карточка победы классического лабиринта - ДВА этажа.
//
// Верхний («ура!») - для ребёнка 2–7 лет: похвала, слово со слогами,
// выпрыгивающие звёзды и одна большая кнопка «Дальше». Мелкая
// статистика сюда не попадает - раньше карточка показывала разом
// время, норматив, рекорд, критерии, бонусы и 5 кнопок, и тонул
// в ней именно ребёнок.
//
// Нижний («Подробности») - для родителя, сворачивается: время против
// норматива, рекорд, из чего сложился рейтинг, найденные бонусы и
// ссылка на печатный лист. Кнопка «Ещё раз» остаётся наверху - это
// детский выход, а не родительская опция.
// ─────────────────────────────────────────────────────────

/** Рейтинг и то, из чего он сложился. */
export type WinSummary = {
  stars: 1 | 2 | 3 | 4;
  /** Анимации выпрыгивания звёзд (по одной на звезду). */
  starAnims: readonly Animated.Value[];
  seconds: number;
  /** Норматив 4-й звезды (сек). */
  parSeconds: number;
  catches: number;
  hintUsed: boolean;
  /** Лучшее время уровня (сек): рекорд до или после этого забега. */
  bestSeconds?: number;
  /** Этот забег побил рекорд - карточка празднует. */
  newRecord?: boolean;
};

/** Собранное за раунд - строки «все бонусы», «секретики», «фонарики». */
export type WinProgress = {
  bonusesFound: number;
  bonusesTotal: number;
  secretsFound: number;
  secretsTotal: number;
  lampsFound: number;
  lampsTotal: number;
};

const PRAISE = ['Ура! Котик молодец!', 'Супер! Так держать!', 'Отлично! Ты умница!', 'Браво! Слово собрано!'];

// При закрытии размонтируем и подробности, и прокрутку. Каждый следующий
// раунд открывается с карточки слова, даже если прошлый завершили из итогов.
export default function WinCard(props: React.ComponentProps<typeof VisibleWinCard>) {
  return props.visible ? <VisibleWinCard {...props} /> : null;
}

function VisibleWinCard({
  visible,
  world = 'meadow',
  bayName,
  level,
  art,
  stage,
  next,
  syllablesLabel,
  summary,
  progress,
  stageJustCompleted,
  stickerScale,
  wordScale,
  onHearWord,
  onRhyme,
  onHouse,
  onNext,
  onPrint,
  onAgain,
  onAllLetters,
}: {
  visible: boolean;
  world?: Landscape;
  bayName?: string;
  level: LevelInfo;
  art: WordArt;
  stage: StageInfo;
  next: LevelInfo;
  /** Слово по слогам: МА-МА. */
  syllablesLabel: string;
  summary: WinSummary;
  progress: WinProgress;
  /** Стадия закрыта именно этим забегом - показываем церемонию наклейки. */
  stageJustCompleted: StageInfo | null;
  stickerScale: Animated.Value;
  wordScale: Animated.Value;
  onHearWord: () => void;
  onRhyme: () => void;
  onHouse?: () => void;
  onNext: () => void;
  onPrint: () => void;
  onAgain: () => void;
  onAllLetters: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 500 && height <= 440;
  const compact = wide || width < 400 || height < 640;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [picnic, setPicnic] = useState(false);
  const reduce = useReduceMotion();
  const light = reduce || lightDecorNeeded();
  const reveal = React.useCallback((node: View | null) => {
    if (!node || light || Platform.OS !== 'web') return;
    (node as unknown as HTMLElement).animate?.([
      { opacity: .2, transform: `translateX(${detailsOpen ? 16 : -16}px)` },
      { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 235, easing: 'ease-out' });
  }, [detailsOpen, light]);
  const prize = React.useCallback((view: View | null) => {
    if (!view || light || Platform.OS !== 'web') return;
    (view as unknown as HTMLElement).animate?.([
      { opacity: 0.32, transform: 'translateY(22px) scale(.92)' },
      { opacity: 1, transform: 'translateY(-3px) scale(1.012)', offset: 0.72 },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 390, easing: 'ease-out' });
  }, [light]);
  const hasWordRhyme = hasWordRhymeVoice(level.slug);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (picnic) setPicnic(false);
        /* Кнопки обязательны: выбор «дальше/заново/буквы» не делегируем системному «назад» */
      }}
    >
      <View style={styles.modalRoot}>
        {!light && !picnic && <><Confetti /><WinBurst /></>}
        {picnic && <PuppyPicnic host={world} level={level.number} reduceMotion={light} onClose={() => setPicnic(false)} />}
        <View ref={prize} style={[CARD_STYLES.base, styles.card, wide && styles.wide, picnic && styles.hidden]}>
          <ScrollView
            key={detailsOpen ? 'details' : 'reward'}
            style={wide ? styles.column : styles.info}
            contentContainerStyle={styles.center}
          >
            {detailsOpen ? (
              <View ref={reveal} style={styles.details}>
                <BadgeLabel symbol="⏱" size={17} style={styles.time}>{formatClock(summary.seconds)} · норматив {formatClock(summary.parSeconds)}</BadgeLabel>
                {summary.newRecord ? (
                  <BadgeLabel symbol="🎉" size={17} style={styles.record}>Новый рекорд скорости!</BadgeLabel>
                ) : summary.bestSeconds ? (
                  <BadgeLabel symbol="🏁" size={17} style={styles.bestTime}>Твой рекорд: {formatClock(summary.bestSeconds)}</BadgeLabel>
                ) : null}
                {summary.stars < 4 && (
                  <BadgeLabel symbol="🌟" size={18} style={styles.starsHint}>
                    {summary.catches > 0 ? `Пойман: ${summary.catches}. ` : 'Ни разу не пойман. '}
                    {summary.hintUsed ? 'Была подсказка. ' : ''}
                    Золотая звезда - быстрее норматива без поимок
                  </BadgeLabel>
                )}
                {progress.bonusesTotal > 0 && progress.bonusesFound >= progress.bonusesTotal && (
                  <BadgeLabel symbol="🎁" size={17} style={styles.goal}>Все бонусы найдены!</BadgeLabel>
                )}
                {progress.secretsTotal > 0 && (
                  <BadgeLabel symbol="✨" size={17} style={styles.goal}>Секретики: {progress.secretsFound} из {progress.secretsTotal}</BadgeLabel>
                )}
                {progress.lampsTotal > 0 && (
                  <BadgeLabel symbol="🏮" size={17} style={styles.goal}>Фонариков: {progress.lampsFound} из {progress.lampsTotal}</BadgeLabel>
                )}
                {!bayName && <Pressable
                  onPress={() => { playSfx('click'); onPrint(); }}
                  accessibilityRole="link"
                  accessibilityLabel="Напечатать лабиринт для этой буквы на сайте Буквоша"
                  style={styles.printLink}
                >
                  <BadgeLabel symbol="🖨️" size={17} style={styles.printLinkText}>Напечатать лабиринт для этой буквы</BadgeLabel>
                </Pressable>}
              </View>
            ) : (
              <>
                {/* ── Этаж «ура!»: ребёнок видит праздник, а не таблицу ── */}
                <View ref={reveal} style={styles.praise}>
                  <AdventureSprite kind="cat" state="happy" size={compact ? 42 : 62} reduceMotion={reduce} />
                  <Text style={[styles.title, compact && { fontSize: 18 }]}>{PRAISE[level.number % 4]}</Text>
                </View>
                <Animated.View style={{ alignSelf: 'stretch', transform: [{ scale: wordScale }] }}>
                  <Pressable
                    onPress={() => { playSfx('click'); onHearWord(); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать ещё раз`}
                    style={({ pressed }) => [styles.wordCard, compact && styles.compactWord, pressed && styles.pressed]}
                  >
                    {art.image ? (
                      <Image source={art.image} style={[styles.wordImage, compact && styles.smallArt]} resizeMode="contain" accessibilityIgnoresInvertColors />
                    ) : (
                      <BadgeIcon symbol={art.emoji ?? '🌟'} size={compact ? 36 : 58} />
                    )}
                    <View style={styles.wordTexts}>
                      <Text style={[styles.word, compact && { fontSize: level.word.length > 6 ? 18 : 21 }]}>{level.word.toUpperCase()}</Text>
                      <Text style={styles.wordSyllables}>{syllablesLabel}</Text>
                      {!compact && <Text style={styles.wordHint}>Нажми, чтобы услышать слово</Text>}
                    </View>
                  </Pressable>
                </Animated.View>
                <View
                  style={styles.rating}
                  accessibilityRole="text"
                  accessibilityLabel={`Рейтинг уровня: ${summary.stars} из 4`}
                >
                  {[0, 1, 2, 3].map((i) => {
                    const a = summary.starAnims[i]!;
                    const earned = i < summary.stars;
                    return (
                      <Animated.View
                        key={i}
                        style={{
                          opacity: a.interpolate({
                            inputRange: [0, 1],
                            outputRange: earned ? [0, 1] : [0, 0.55],
                            extrapolate: 'clamp',
                          }),
                          transform: [
                            { scale: a },
                            { rotate: a.interpolate({ inputRange: [0, 1], outputRange: [i % 2 ? '26deg' : '-26deg', '0deg'] }) },
                          ],
                        }}
                      >
                        <PrizeStar earned={earned} special={i === 3} size={compact ? 29 : 38} />
                      </Animated.View>
                    );
                  })}
                </View>
                {summary.stars === 4 && <BadgeLabel symbol="🌟" size={17} style={styles.goal}>Золотая звезда - быстро и без поимок!</BadgeLabel>}
                {!stageJustCompleted && <BadgeLabel symbol={bayName ? undefined : stage.icon} size={19} style={styles.stageLine}>
                  {bayName ? `Тайная бухта · ${bayName} найден!` : `Уровень ${level.number} пройден! · ${stage.name}`}
                </BadgeLabel>}
                {stageJustCompleted && (
                  <Pressable
                    onPress={onHouse}
                    style={styles.stageBanner}
                    accessibilityRole="button"
                    accessibilityLabel={`Открыть сундук в домике. Стадия ${stageJustCompleted.name} пройдена. Наклейка за прохождение`}
                  >
                    <Animated.View style={{ transform: [{ scale: stickerScale }] }}>
                      <BadgeIcon symbol={stageJustCompleted.sticker} size={38} />
                    </Animated.View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stageTitle}>Стадия «{stageJustCompleted.name}» пройдена!</Text>
                      <BadgeLabel symbol="🏆" size={17} style={styles.stageSub}>Наклейка в альбоме · Открыть сундук</BadgeLabel>
                    </View>
                  </Pressable>
                )}
              </>
            )}
          </ScrollView>
          <View style={[styles.actions, wide && styles.column]}>
            <BigButton
              label={bayName ? '▶ В бухту' : `▶ Дальше: ${next.letter}`}
              a11y={bayName ? 'Вернуться в Тайную бухту' : `Следующий уровень ${next.letter}, слово ${next.word}`}
              onPress={onNext}
            />
            <View style={styles.secondaryRow}>
              <SecondaryButton label="🔁 Ещё раз" a11y="Пройти уровень ещё раз" onPress={onAgain} />
              <SecondaryButton label="🔤 Все буквы" a11y="Вернуться к выбору буквы" onPress={onAllLetters} />
            </View>
            <View style={styles.tools}>
              <Pressable
                onPress={() => {
                  playSfx('click');
                  setPicnic(true);
                  ymReachGoal('puppy_picnic_start', { level: level.number, replay: false });
                }}
                accessibilityRole="button"
                accessibilityLabel="Поиграть со щенками"
                style={({ pressed }) => [styles.puppyButton, pressed && styles.pressed]}
              >
                <AdventureSprite kind="dog" world={world} state="happy" size={38} reduceMotion />
                {!compact && <Text style={styles.rhymeBtnText}>Щенки</Text>}
              </Pressable>
              <Pressable
                onPress={() => { playSfx('click'); onRhyme(); }}
                accessibilityRole="button"
                accessibilityLabel={hasWordRhyme ? `Стих про ${level.word}` : `Стих про букву ${level.letter}`}
                style={({ pressed }) => [styles.rhymeBtn, pressed && styles.pressed]}
              >
                <BadgeLabel symbol="🎵" size={18} style={styles.rhymeBtnText}>
                  {compact ? 'Стих' : hasWordRhyme ? `Стих про ${level.word.toLowerCase()}` : `Стих про букву ${level.letter}`}
                </BadgeLabel>
              </Pressable>
              <Pressable
                onPress={() => { playSfx('click'); setDetailsOpen((v) => !v); }}
                accessibilityRole="button"
                accessibilityLabel={detailsOpen ? 'Скрыть подробности прохождения' : 'Подробности прохождения'}
                accessibilityState={{ expanded: detailsOpen }}
                style={({ pressed }) => [styles.detailsToggle, pressed && styles.pressed]}
              >
                {compact ? <BadgeIcon symbol={detailsOpen ? '🏆' : '📊'} size={23} /> : (
                  <Text style={styles.detailsToggleText}>{detailsOpen ? 'К победе' : 'Итоги'}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
  },
  card: {
    maxWidth: 420,
    maxHeight: '100%',
    padding: SIZES.paddingMd,
    gap: SIZES.paddingSm,
    width: '100%',
    backgroundColor: APP_THEME.mazePaper,
    borderRadius: SIZES.radiusXl,
    ...SIZES.shadowXl,
  },
  wide: {
    flexDirection: 'row',
    maxWidth: 720,
    height: '100%',
  },
  column: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 0 },
  info: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: SIZES.paddingXs },
  actions: { justifyContent: 'center', alignItems: 'center' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: SIZES.paddingXs, marginTop: SIZES.paddingSm },
  praise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    maxWidth: '100%',
  },
  pressed: { opacity: 0.76 },
  title: {
    ...TEXT_STYLES.title,
    flexShrink: 1,
    fontWeight: '900',
    color: APP_THEME.lagoonEdge,
    fontSize: 24,
    textAlign: 'center',
  },
  wordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingMd,
    alignSelf: 'stretch',
    marginTop: SIZES.paddingMd,
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingMd,
    borderBottomWidth: 4,
    borderBottomColor: APP_THEME.biscuit,
    ...SIZES.shadowSm,
  },
  compactWord: {
    padding: SIZES.paddingSm,
    gap: SIZES.paddingXs,
    marginTop: SIZES.paddingSm,
  },
  wordImage: {
    width: 72,
    height: 72,
  },
  smallArt: { width: 44, height: 44 },
  wordTexts: {
    flex: 1,
  },
  word: {
    ...TEXT_STYLES.title,
    fontSize: 30,
    color: APP_THEME.cocoa,
    fontWeight: '900',
  },
  wordSyllables: {
    color: APP_THEME.lagoon,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 2,
    letterSpacing: 1,
  },
  wordHint: {
    color: APP_THEME.cocoa,
    fontSize: 13,
    marginTop: 4,
  },
  rating: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    marginTop: SIZES.paddingSm,
  },
  hidden: { display: 'none' },
  puppyButton: {
    minWidth: 48, minHeight: 44, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', backgroundColor: APP_THEME.softMint,
    borderRadius: SIZES.radiusRound, paddingHorizontal: SIZES.paddingXs,
  },
  rhymeBtn: {
    minHeight: 44,
    flexShrink: 1,
    paddingHorizontal: SIZES.paddingSm,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.shell,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhymeBtnText: {
    color: APP_THEME.lagoonEdge,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 14,
  },
  stageLine: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: SIZES.paddingSm,
    textAlign: 'center',
  },
  stageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.softMint,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingSm,
    marginTop: SIZES.paddingXs,
  },
  stageTitle: {
    color: APP_THEME.grass,
    fontWeight: '800',
    fontSize: 14,
  },
  stageSub: {
    color: APP_THEME.lagoon,
    fontSize: 12,
    marginTop: 2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
  detailsToggle: {
    minHeight: 44,
    minWidth: 44,
    backgroundColor: APP_THEME.shell,
    borderRadius: SIZES.radiusRound,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsToggleText: {
    color: APP_THEME.lagoonEdge,
    fontWeight: '800',
    fontSize: 16,
  },
  details: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: SIZES.paddingXs,
    backgroundColor: APP_THEME.parchment,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingSm,
  },
  time: {
    color: APP_THEME.cocoa,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    marginTop: SIZES.paddingXs,
  },
  goal: {
    color: APP_THEME.lagoon,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  record: {
    color: APP_THEME.grass,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  bestTime: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  starsHint: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 2,
  },
  printLink: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printLinkText: {
    color: APP_THEME.lagoonEdge,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
