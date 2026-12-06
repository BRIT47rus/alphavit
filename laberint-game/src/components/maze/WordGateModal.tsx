import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { CARD_STYLES, SIZES, TEXT_STYLES } from '../../utils/sharedStyles';
import { WORD_ART } from '../../data/wordImages';
import type { LevelInfo } from '../../data/levels';

// ─────────────────────────────────────────────────────────
// «Ворота-картинка»: слово уже собрано, ребёнок слышит его и
// выбирает подходящую картинку. Режим «Задания» (настройка
// «📖 Задания»), для старших детей - учит смысл, а не только буквы.
// Вынесено из maze.tsx: модалка самодостаточна, экран даёт данные.
// ─────────────────────────────────────────────────────────

export default function WordGateModal({
  visible,
  level,
  options,
  wrong,
  voiceEnabled,
  onHear,
  onChoose,
}: {
  visible: boolean;
  /** Собранный уровень: слово и slug (верная картинка). */
  level: LevelInfo;
  /** Три варианта картинок (включая верный). */
  options: readonly LevelInfo[];
  /** Slug уже нажатых неверных вариантов - они гаснут. */
  wrong: readonly string[];
  voiceEnabled: boolean;
  onHear: () => void;
  onChoose: (option: LevelInfo) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.modalRoot}>
        <View style={[CARD_STYLES.base, styles.card]}>
          <Text style={styles.title}>Какое слово ты собрал?</Text>
          <Pressable
            onPress={onHear}
            accessibilityRole="button"
            accessibilityLabel={`Услышать слово ${level.word}`}
            style={styles.wordBtn}
          >
            <Text style={styles.word}>{level.word.toUpperCase()}</Text>
            <Text style={styles.speaker}>{voiceEnabled ? '🔊' : '🔇'}</Text>
          </Pressable>
          <View style={styles.options}>
            {options.map((option) => {
              const optionArt = WORD_ART[option.slug] ?? {};
              const isWrong = wrong.includes(option.slug);
              return (
                <Pressable
                  key={option.slug}
                  disabled={isWrong}
                  onPress={() => onChoose(option)}
                  accessibilityRole="button"
                  accessibilityLabel={`Картинка: ${option.word}${isWrong ? ', неверно' : ''}`}
                  accessibilityState={{ disabled: isWrong }}
                  style={({ pressed }) => [
                    styles.option,
                    isWrong && styles.optionWrong,
                    { transform: [{ scale: pressed && !isWrong ? 0.96 : 1 }] },
                  ]}
                >
                  {optionArt.image ? (
                    <Image
                      source={optionArt.image}
                      style={styles.img}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <Text style={styles.emoji}>{optionArt.emoji ?? '🌟'}</Text>
                  )}
                  <Text style={styles.optionWord}>{option.word}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.hint}>Послушай слово и выбери картинку</Text>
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
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    padding: SIZES.paddingXl,
    borderWidth: 3,
    borderColor: APP_THEME.accentGold,
    borderRadius: SIZES.radiusXl,
  },
  title: {
    ...TEXT_STYLES.title,
    fontSize: 20,
    textAlign: 'center',
    color: APP_THEME.textPrimary,
  },
  wordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.paddingSm,
    minHeight: 44,
    paddingHorizontal: SIZES.paddingLg,
    marginTop: SIZES.paddingSm,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.surfaceLight,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
  },
  word: {
    fontSize: 22,
    fontWeight: '800',
    color: APP_THEME.accentBlueDark,
    letterSpacing: 1,
  },
  speaker: {
    fontSize: 18,
  },
  options: {
    flexDirection: 'row',
    gap: SIZES.paddingSm,
    marginTop: SIZES.paddingMd,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  option: {
    width: 112,
    minHeight: 132,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.paddingSm,
    borderRadius: SIZES.radiusLg,
    borderWidth: 2,
    borderColor: APP_THEME.borderWarm,
    backgroundColor: APP_THEME.surface,
    ...SIZES.shadowSm,
  },
  optionWrong: {
    opacity: 0.35,
  },
  img: {
    width: 78,
    height: 78,
  },
  emoji: {
    fontSize: 58,
  },
  optionWord: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  hint: {
    marginTop: SIZES.paddingMd,
    fontSize: 12,
    fontWeight: '700',
    color: APP_THEME.textMuted,
    textAlign: 'center',
  },
});
