import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ALPHABET } from '../../data/alphabet';
import { LETTER_WORDS } from '../../data/bubbles';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Props = {
  visible: boolean;
  /** Ключи вида «А🍉» (буква + эмодзи) */
  collected: string[];
  onClose: () => void;
};

/** Коллекция эмодзи-подарков: собранные - цветные, остальные - приглушённые */
export default function CollectionModal({ visible, collected, onClose }: Props) {
  const have = useMemo(() => new Set(collected), [collected]);
  const total = useMemo(
    () => Object.values(LETTER_WORDS).reduce((sum, entries) => sum + entries.length, 0),
    [],
  );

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
            {ALPHABET.map((letter) => {
              const entries = LETTER_WORDS[letter] ?? [];
              return (
                <View key={letter} style={styles.row}>
                  <Text style={styles.letter}>{letter}</Text>
                  <View style={styles.emojis}>
                    {entries.map(({ word, emoji }) => {
                      const on = have.has(`${letter}${emoji}`);
                      return (
                        <Text key={word} style={[styles.emoji, !on && styles.emojiOff]}>
                          {on ? emoji : '❔'}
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
  list: { flexGrow: 0 },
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
