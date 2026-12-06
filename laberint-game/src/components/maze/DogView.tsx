import React, { useEffect, useRef } from 'react';
import { Animated, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

/**
 * Пёсик-эмодзи: появляется с «выпрыгом», бежит плавно.
 * Над головой `!` в погоне и `?` при подозрении (opacity пульса).
 */
export default function DogView({
  anim,
  cell,
  reduceMotion,
  chase,
  resting = false,
  hintOpacity,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion: boolean;
  chase: boolean;
  /** После погони пёсик отдыхает: 😴 вместо 🐶, без «?»/«!». */
  resting?: boolean;
  hintOpacity: Animated.Value;
}) {
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.25, speed: 30, bounciness: 14, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 26, bounciness: 8, useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- одноразовый «выпрыг» при появлении
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: cell,
        height: cell,
        transform: [...anim.getTranslateTransform(), { scale: pop }],
        alignItems: 'center',
        justifyContent: 'center',
        ...SIZES.glowDog,
      }}
    >
      <Text style={{ fontSize: cell * 0.72, lineHeight: cell, textAlign: 'center' }}>{resting ? '😴' : '🐶'}</Text>
      {resting ? null : chase ? (
        <Text
          style={{
            position: 'absolute',
            top: -cell * 0.18,
            right: 0,
            fontSize: cell * 0.34,
            fontWeight: 'bold',
            color: APP_THEME.accentRed,
          }}
        >
          !
        </Text>
      ) : (
        <Animated.Text
          style={{
            position: 'absolute',
            top: -cell * 0.18,
            right: 0,
            fontSize: cell * 0.32,
            fontWeight: 'bold',
            color: APP_THEME.mazeVowelText,
            opacity: hintOpacity,
          }}
        >
          ?
        </Animated.Text>
      )}
    </Animated.View>
  );
}
