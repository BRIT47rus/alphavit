import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '../../../utils/responsive';
import { APP_THEME } from '../../../utils/theme';
import { useReduceMotion } from '../../../utils/motion';
import SkiaConfetti from '../SkiaConfetti';
import SkiaStarBurst from '../SkiaStarBurst';
import SkiaMagicTrail from '../SkiaMagicTrail';
import SkiaAnimatedLetter from '../SkiaAnimatedLetter';
import SkiaCharacterEffects from '../SkiaCharacterEffects';

/**
 * ВРЕМЕННАЯ демо-галерея (удаляется в конце волны 6): звёздный фон, шлейф за
 * пальцем, буква с эффектом, салют и конфетти по кнопкам. Временный экран -
 * до 5 WebGL-контекстов одновременно; боевые экраны держат не больше двух.
 */
export default function SkiaDemoStage() {
  const r = useResponsive();
  const reduceMotion = useReduceMotion();
  const [confetti, setConfetti] = useState(0);
  const [burst, setBurst] = useState(0);

  const burstPoint = () => ({
    x: r.width * (0.3 + Math.random() * 0.4),
    y: r.height * (0.25 + Math.random() * 0.3),
  });
  const [pt, setPt] = useState({ x: r.width / 2, y: r.height / 2 });

  return (
    <View style={styles.root}>
      {/* Фон: мерцающие звёзды (явные размеры - веб-рендерер Skia снимает
          размер в момент onLayout) */}
      <SkiaCharacterEffects kind="stars" width={r.width} height={r.height} reduceMotion={reduceMotion} />
      {/* Шлейф за пальцем/курсором */}
      <SkiaMagicTrail enabled reduceMotion={reduceMotion} />

      {/* Витрина живой буквы */}
      <View style={styles.letterRow} pointerEvents="none">
        <SkiaAnimatedLetter letter="О" size={Math.min(180, r.width * 0.35)} effect="fire" reduceMotion={reduceMotion} />
      </View>

      {/* Кнопки запуска эффектов */}
      <View style={styles.btnRow}>
        <Pressable
          style={[styles.btn, { backgroundColor: APP_THEME.accentGreen }]}
          onPress={() => setConfetti((c) => c + 1)}
          accessibilityRole="button"
          accessibilityLabel="Конфетти"
        >
          <Text style={styles.btnText}>Конфетти</Text>
        </Pressable>
        <Pressable
          style={[styles.btn, { backgroundColor: APP_THEME.accentBlue }]}
          onPress={() => {
            setPt(burstPoint());
            setBurst((b) => b + 1);
          }}
          accessibilityRole="button"
          accessibilityLabel="Салют"
        >
          <Text style={styles.btnText}>Салют</Text>
        </Pressable>
      </View>

      {/* Салют из точки + конфетти-дождь */}
      <SkiaStarBurst trigger={burst} x={pt.x} y={pt.y} reduceMotion={reduceMotion} />
      <SkiaConfetti trigger={confetti} reduceMotion={reduceMotion} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  letterRow: { position: 'absolute', top: '12%', alignSelf: 'center' },
  btnRow: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  btn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 18,
  },
  btnText: { color: APP_THEME.surface, fontWeight: '700', fontSize: 16 },
});
