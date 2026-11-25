import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Easing } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';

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
  const r = useResponsive();
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0.85)).current;

  // Телефон: строка стиха пропорциональна экрану (не мельче 14 px), карточка
  // компактнее; строки выше вмещаемой высоты ПРОКРУЧИВАЮТСЯ, а не обрезаются
  // (волна 2026-11-16).
  const phone = r.isMobilePhone;
  const titleSize = phone ? (r.height < 400 ? 16 : 18) : 22;
  const lineSize = phone ? (r.height < 400 ? 14 : 16) : 19;
  const cardPad = phone ? 16 : 28;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      fade.setValue(1);
      pop.setValue(1);
      return;
    }
    fade.setValue(0);
    pop.setValue(0.96);
    // Волна 2: деликатное появление - fade + scale 0.96 → 1.0 за 220 мс
    // (пружинка 0.85→1 прыгала заметнее, чем нужно).
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(pop, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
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
      <Animated.View style={[styles.overlay, { opacity: fade }, phone && styles.overlayPhone]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Закрыть стих"
        />
        <Animated.View
          style={[
            styles.card,
            { transform: [{ scale: pop }], padding: cardPad, maxHeight: '92%' },
          ]}
        >
          <Text style={[styles.title, { fontSize: titleSize, marginBottom: phone ? 10 : 16 }]}>
            🎵 Стих на букву {letter}
          </Text>
          {/* Прокрутка строк: длинный стих не обрезается на низком экране;
              кнопка «Закрыть» остаётся видимой всегда. */}
          <ScrollView
            style={styles.linesScroll}
            contentContainerStyle={styles.lines}
            showsVerticalScrollIndicator={false}
          >
            {lines.map((line, i) => (
              <View key={i} style={[styles.lineBox, i === activeLine && styles.lineActive]}>
                <Text style={[styles.line, { fontSize: lineSize, lineHeight: Math.round(lineSize * 1.55) }]}>
                  {line}
                </Text>
              </View>
            ))}
          </ScrollView>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
            style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
          >
            <Text style={[styles.closeText, phone && { fontSize: 14 }]}>Закрыть</Text>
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
    padding: SIZES.paddingXl,
  },
  overlayPhone: {
    padding: SIZES.paddingSm,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingXl,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: APP_THEME.accentPurple,
    ...SIZES.shadowXl,
  },
  title: {
    fontWeight: 'bold',
    color: APP_THEME.accentPurple,
    marginBottom: 16,
    textAlign: 'center',
  },
  linesScroll: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: 'stretch',
  },
  lines: {
    alignItems: 'center',
    paddingBottom: 8,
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
    fontWeight: '500',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  closeBtn: {
    backgroundColor: APP_THEME.accentPurple,
    minHeight: 44,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    justifyContent: 'center',
    marginTop: 12,
    ...SIZES.shadowSm,
  },
  closeBtnPressed: {
    opacity: 0.8,
  },
  closeText: {
    fontSize: 15,
    fontWeight: 'bold',
    // Белый на фиолетовом - 3.65:1, тёмный - 4.5:1
    color: APP_THEME.textOnAccent,
  },
});
