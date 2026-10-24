import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Props = {
  visible: boolean;
  letter: string;
  rhyme: string;
  activeLine: number;
  reduceMotion: boolean;
  onClose: () => void;
};

export default function RhymeModal({
  visible,
  letter,
  rhyme,
  activeLine,
  reduceMotion,
  onClose,
}: Props) {
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      fade.setValue(1);
      pop.setValue(1);
      return;
    }
    fade.setValue(0);
    pop.setValue(0.85);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
    ]).start();
  }, [visible, fade, pop, reduceMotion]);

  const close = useCallback(() => {
    if (reduceMotion) {
      onClose();
      return;
    }
    Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: true }).start(() =>
      onClose(),
    );
  }, [fade, onClose, reduceMotion]);

  const lines = rhyme.split('\n');

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={close}>
      <Animated.View style={[styles.overlay, { opacity: fade }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Закрыть стих"
        />
        <Animated.View style={[styles.card, { transform: [{ scale: pop }] }]}>
          <Text style={styles.title}>🎵 Стих на букву {letter}</Text>
          <View style={styles.lines}>
            {lines.map((line, i) => (
              <View key={i} style={[styles.lineBox, i === activeLine && styles.lineActive]}>
                <Text style={styles.line}>{line}</Text>
              </View>
            ))}
          </View>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
            style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
          >
            <Text style={styles.closeText}>Закрыть</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: 28,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: APP_THEME.accentPurple,
    ...SIZES.shadowXl,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: APP_THEME.accentPurple,
    marginBottom: 16,
    textAlign: 'center',
  },
  lines: {
    alignItems: 'center',
    marginBottom: 24,
  },
  lineBox: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginVertical: 2,
    borderRadius: SIZES.radiusSm,
  },
  lineActive: {
    backgroundColor: APP_THEME.surfaceLight,
  },
  line: {
    fontSize: 19,
    fontWeight: '500',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
  },
  closeBtn: {
    backgroundColor: APP_THEME.accentPurple,
    minHeight: 44,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    justifyContent: 'center',
    ...SIZES.shadowSm,
  },
  closeBtnPressed: {
    opacity: 0.8,
  },
  closeText: {
    fontSize: 15,
    fontWeight: 'bold',
    // Белый на фиолетовом — 3.65:1, тёмный — 4.5:1
    color: APP_THEME.textOnAccent,
  },
});
