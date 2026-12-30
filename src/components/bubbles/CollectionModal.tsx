import React, { useMemo } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { alphabetFor } from '../../data/alphabetByLang';
import { letterWordsFor } from '../../data/bubbles';
import { getBuildWordImage } from '../../data/buildWordImages';
import { useLang } from '../../i18n/language';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { BubbleAlbum } from './BubblePanels.web';

type Props = {
  visible: boolean;
  /** Ключи вида «А🍉» (буква + эмодзи) */
  collected: string[];
  onClose: () => void;
};

/** Коллекция эмодзи-подарков: собранные - цветные, остальные - приглушённые */
export default function CollectionModal({ visible, collected, onClose }: Props) {
  const lang = useLang();
  const letterWords = useMemo(() => letterWordsFor(lang), [lang]);
  const alphabet = useMemo(() => alphabetFor(lang).ALPHABET, [lang]);
  const have = useMemo(() => new Set(collected), [collected]);
  const total = useMemo(
    () => Object.values(letterWords).reduce((sum, entries) => sum + entries.length, 0),
    [letterWords],
  );

  if (Platform.OS === 'web' && lang === 'ru') {
    return visible ? <BubbleAlbum alphabet={alphabet} words={letterWords} have={have} total={total} onClose={onClose}/> : null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Закрыть коллекцию">
        <Pressable
          style={styles.card}
          onPress={() => {}}
          accessibilityViewIsModal
        >
          <Text style={styles.title}>🎒 Коллекция</Text>
          <Text style={styles.summary}>
            Собрано: {Math.min(collected.length, total)} из {total}
          </Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {alphabet.map((letter) => {
              const entries = letterWords[letter] ?? [];
              return (
                <View key={letter} style={styles.row}>
                  <Text style={styles.letter}>{letter}</Text>
                  <View style={styles.emojis}>
                    {entries.map(({ word, emoji }) => {
                      const on = have.has(`${letter}${emoji}`);
                      const img = getBuildWordImage(word);
                      if (!on) {
                        return (
                          <Text key={word} style={[styles.emoji, styles.emojiOff]}>
                            ❔
                          </Text>
                        );
                      }
                      return img ? (
                        <Image
                          key={word}
                          source={img}
                          style={styles.giftImage}
                          contentFit="contain"
                          transition={120}
                          accessibilityLabel={word}
                          accessibilityIgnoresInvertColors
                        />
                      ) : (
                        <Text key={word} style={styles.emoji}>
                          {emoji}
                        </Text>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
          >
            <Text style={styles.closeText}>Закрыть</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '85%',
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 20,
    ...SIZES.shadowXl,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  summary: {
    fontSize: 14,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  // 2026-12-11 (QA-3, аудит): было flexGrow: 0 - список из 33 букв мерил
  // полную высоту (~1100px) и вываливался из карточки 85% на Android,
  // «Закрыть» оказывалась за экраном. Растягиваем в остаток карточки -
  // карточка capped по maxHeight, список скроллится внутри.
  list: { flexGrow: 1, flexShrink: 1 },
  listContent: { gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  letter: {
    width: 28,
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.accentBlue,
    textAlign: 'center',
  },
  emojis: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  emoji: { fontSize: 24 },
  giftImage: { width: 28, height: 28 },
  emojiOff: { opacity: 0.35 },
  closeBtn: {
    marginTop: 16,
    minHeight: 48,
    borderRadius: SIZES.radiusLg,
    backgroundColor: APP_THEME.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowSm,
  },
  closeText: { fontSize: 16, fontWeight: 'bold', color: APP_THEME.textOnAccent },
});
