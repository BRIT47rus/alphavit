import React from 'react';
import { Animated, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { hasWordRhymeVoice } from '../../utils/rhymeAudio';
import { BigButton, SecondaryButton } from './MazeButtons';
import Confetti from './Confetti';
import WinBurst from './WinBurst';
import type { LevelInfo, StageInfo } from '../../data/levels';
import type { WordArt } from '../../data/wordImages';

// ─────────────────────────────────────────────────────────
// Карточка победы классического лабиринта: слово с картинкой и
// слогами, рейтинг ★1–4 с критериями, стих, наклейка стадии и
// прогресс бонусов/секретиков/фонариков. Вынесена из maze.tsx -
// экран только передаёт готовые значения и обработчики.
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

/** Секунды → «м:сс». */
function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const PRAISE = ['Ура! Котик молодец!', 'Супер! Так держать!', 'Отлично! Ты умница!', 'Браво! Слово собрано!'];

export default function WinCard({
  visible,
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
  onNext,
  onPrint,
  onAgain,
  onAllLetters,
}: {
  visible: boolean;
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
  onNext: () => void;
  onPrint: () => void;
  onAgain: () => void;
  onAllLetters: () => void;
}) {
  const hasWordRhyme = hasWordRhymeVoice(level.slug);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        /* Кнопки обязательны: выбор «дальше/заново/буквы» не делегируем системному «назад» */
      }}
    >
      <View style={styles.modalRoot}>
        <Confetti />
        <WinBurst />
        <View style={[CARD_STYLES.base, styles.card, { padding: SIZES.paddingXl }]}>
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.title}>{PRAISE[level.number % 4]}</Text>
          <Animated.View style={{ alignSelf: 'stretch', transform: [{ scale: wordScale }] }}>
            <Pressable
              onPress={() => { playSfx('click'); onHearWord(); }}
              accessibilityRole="button"
              accessibilityLabel={`Слово ${level.word}. Нажми, чтобы услышать ещё раз`}
              style={styles.wordCard}
            >
              {art.image ? (
                <Image source={art.image} style={styles.wordImage} resizeMode="contain" accessibilityIgnoresInvertColors />
              ) : (
                <Text style={styles.wordEmoji}>{art.emoji ?? '🌟'}</Text>
              )}
              <View style={styles.wordTexts}>
                <Text style={styles.word}>{level.word.toUpperCase()}</Text>
                <Text style={styles.wordSyllables}>{syllablesLabel}</Text>
                <Text style={styles.wordHint}>нажми, чтобы услышать слово</Text>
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
                <Animated.Text
                  key={i}
                  style={[
                    styles.ratingStar,
                    {
                      opacity: a.interpolate({
                        inputRange: [0, 1],
                        outputRange: earned ? [0, 1] : [0, 0.25],
                      }),
                      transform: [{ scale: a }],
                    },
                  ]}
                >
                  {i === 3 ? '🌟' : '⭐'}
                </Animated.Text>
              );
            })}
          </View>
          <Text style={styles.time}>
            ⏱ {formatClock(summary.seconds)} · норматив {formatClock(summary.parSeconds)}
          </Text>
          {summary.newRecord ? (
            <Text style={styles.record}>🎉 Новый рекорд скорости!</Text>
          ) : summary.bestSeconds ? (
            <Text style={styles.bestTime}>🏁 Твой рекорд: {formatClock(summary.bestSeconds)}</Text>
          ) : null}
          {summary.stars === 4 ? (
            <Text style={styles.goal}>🌟 Золотая звезда - быстро и без поимок!</Text>
          ) : (
            <Text style={styles.starsHint}>
              {summary.catches > 0 ? `🐶 Пойман: ${summary.catches}. ` : '🐶 Ни разу не пойман. '}
              {summary.hintUsed ? '💡 Была подсказка. ' : ''}
              🌟 Золотая звезда - быстрее норматива без поимок
            </Text>
          )}
          <Pressable
            onPress={() => { playSfx('click'); onRhyme(); }}
            accessibilityRole="button"
            accessibilityLabel={hasWordRhyme ? `Стих про ${level.word}` : `Стих про букву ${level.letter}`}
            style={styles.rhymeBtn}
          >
            <Text style={styles.rhymeBtnText}>
              {hasWordRhyme ? `🎵 Стих про ${level.word.toLowerCase()}` : `🎵 Стих про букву ${level.letter}`}
            </Text>
          </Pressable>
          <Text style={styles.stageLine}>
            Уровень {level.number} пройден! · {stage.icon} {stage.name}
          </Text>
          {stageJustCompleted && (
            <View
              style={styles.stageBanner}
              accessibilityRole="text"
              accessibilityLabel={`Стадия ${stageJustCompleted.name} пройдена. Наклейка ${stageJustCompleted.sticker}`}
            >
              <Animated.Text style={[styles.stageSticker, { transform: [{ scale: stickerScale }] }]}>
                {stageJustCompleted.sticker}
              </Animated.Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.stageTitle}>Стадия «{stageJustCompleted.name}» пройдена!</Text>
                <Text style={styles.stageSub}>Наклейка добавлена в альбом 🏆</Text>
              </View>
            </View>
          )}
          {progress.bonusesTotal > 0 && progress.bonusesFound >= progress.bonusesTotal && (
            <Text style={styles.goal}>🎁 Все бонусы найдены!</Text>
          )}
          {progress.secretsTotal > 0 && (
            <Text style={styles.goal}>
              ✨ Секретики: {progress.secretsFound} из {progress.secretsTotal}
            </Text>
          )}
          {progress.lampsTotal > 0 && (
            <Text style={styles.goal}>
              🏮 Фонариков: {progress.lampsFound} из {progress.lampsTotal}
            </Text>
          )}
          <BigButton
            label={`▶ Дальше: ${next.letter}`}
            a11y={`Следующий уровень ${next.letter}, слово ${next.word}`}
            onPress={onNext}
          />
          <Pressable
            onPress={() => { playSfx('click'); onPrint(); }}
            accessibilityRole="link"
            accessibilityLabel="Напечатать этот лабиринт на сайте Буквоша"
            style={styles.printLink}
          >
            <Text style={styles.printLinkText}>🖨️ Напечатать этот лабиринт</Text>
          </Pressable>
          <View style={styles.secondaryRow}>
            <SecondaryButton label="🔁 Ещё раз" a11y="Пройти уровень ещё раз" onPress={onAgain} />
            <SecondaryButton label="🔤 Все буквы" a11y="Вернуться к выбору буквы" onPress={onAllLetters} />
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
    padding: SIZES.paddingLg,
  },
  card: {
    alignItems: 'center',
    maxWidth: 380,
    width: '100%',
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  emoji: {
    fontSize: 44,
  },
  title: {
    ...TEXT_STYLES.title,
    fontSize: 24,
    marginTop: SIZES.paddingXs,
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
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    // Лёгкий «полароид»: карточка слова чуть повёрнута, как фотография.
    transform: [{ rotate: '-2deg' }],
    ...SIZES.shadowMd,
  },
  wordImage: {
    width: 72,
    height: 72,
  },
  wordEmoji: {
    fontSize: 52,
    width: 72,
    textAlign: 'center',
  },
  wordTexts: {
    flex: 1,
  },
  word: {
    ...TEXT_STYLES.title,
    fontSize: 30,
    color: APP_THEME.accentBlueDark,
  },
  wordSyllables: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 2,
    letterSpacing: 1,
  },
  wordHint: {
    color: APP_THEME.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  rating: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SIZES.paddingXs,
    marginTop: SIZES.paddingMd,
  },
  ratingStar: {
    fontSize: 26,
  },
  time: {
    color: APP_THEME.goldTextDark,
    fontSize: 14,
    fontWeight: '700',
    marginTop: SIZES.paddingXs,
  },
  goal: {
    // Тёмно-синий на белом (4.88:1): зелёный accentGreen по карточке не проходил.
    color: APP_THEME.accentBlueDark,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  record: {
    color: APP_THEME.accentDeepOrange,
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
  rhymeBtn: {
    minHeight: 44,
    marginTop: SIZES.paddingSm,
    paddingHorizontal: SIZES.paddingLg,
    paddingVertical: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentViolet,
    backgroundColor: APP_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhymeBtnText: {
    color: APP_THEME.accentViolet,
    fontWeight: '800',
    fontSize: 14,
  },
  stageLine: {
    color: APP_THEME.goldTextDark,
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: SIZES.paddingSm,
    marginBottom: SIZES.paddingLg,
  },
  stageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    alignSelf: 'stretch',
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.accentGold,
    padding: SIZES.paddingMd,
    marginTop: -SIZES.paddingSm,
    marginBottom: SIZES.paddingMd,
  },
  stageSticker: {
    fontSize: 38,
  },
  stageTitle: {
    color: APP_THEME.goldTextDark,
    fontWeight: '800',
    fontSize: 14,
  },
  stageSub: {
    color: APP_THEME.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  printLink: {
    minHeight: 44,
    paddingHorizontal: SIZES.paddingMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printLinkText: {
    color: APP_THEME.accentBlueDark,
    fontWeight: '800',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingSm,
    alignSelf: 'stretch',
  },
});
