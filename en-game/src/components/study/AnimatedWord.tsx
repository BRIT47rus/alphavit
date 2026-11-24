import React, { useEffect, useMemo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

type Props = {
  text: string;
  runKey: number;
  fontSize: number;
  reduceMotion: boolean;
};

export default function AnimatedWord({ text, runKey, fontSize, reduceMotion }: Props) {
  const chars = useMemo(() => text.split(''), [text]);
  const anims = useMemo(() => chars.map(() => new Animated.Value(0)), [chars, runKey]);

  useEffect(() => {
    if (reduceMotion) {
      anims.forEach((a) => a.setValue(1));
      return;
    }
    const anim = Animated.stagger(
      45,
      anims.map((a) =>
        Animated.spring(a, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
      ),
    );
    const t = setTimeout(() => anim.start(), 60);
    return () => {
      clearTimeout(t);
      anim.stop();
    };
  }, [anims, reduceMotion]);

  // «Уменьшить движение»: финальное слово сразу, без посимвольной анимации
  if (reduceMotion) {
    return (
      <View style={styles.row}>
        <Text style={[styles.char, { fontSize }]}>{text}</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {chars.map((ch, i) => (
        <Animated.Text
          key={`${runKey}-${i}`}
          style={[
            styles.char,
            {
              fontSize,
              opacity: anims[i],
              transform: [
                {
                  translateY: anims[i].interpolate({ inputRange: [0, 1], outputRange: [30, 0] }),
                },
                { scale: anims[i].interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
              ],
            },
          ]}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    maxWidth: '100%',
    marginTop: 4,
  },
  char: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
});
