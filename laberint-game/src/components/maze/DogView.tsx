import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

/**
 * Пёсик-эмодзи: появляется с «выпрыгом», бежит плавно.
 * Над головой `!` в погоне и `?` при подозрении (opacity пульса).
 *
 * Настроение видно ребёнку без текста: 💤 заморожен, 🍖 отвлёкся на кость,
 * «Гав!» вылетает в момент начала погони - это честный телеграф, а не
 * внезапная поимка.
 */
export default function DogView({
  anim,
  cell,
  reduceMotion,
  chase,
  resting = false,
  frozen = false,
  bone = false,
  hintOpacity,
}: {
  anim: Animated.ValueXY;
  cell: number;
  reduceMotion: boolean;
  chase: boolean;
  /** После погони пёсик отдыхает: 😴 вместо 🐶, без «?»/«!». */
  resting?: boolean;
  /** Заморожен бонусом «лёд»: стоит со снежинкой-облачком. */
  frozen?: boolean;
  /** На поле лежит кость - пёсик отвлёкся. */
  bone?: boolean;
  hintOpacity: Animated.Value;
}) {
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const bark = useRef(new Animated.Value(0)).current;
  const [barking, setBarking] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.25, speed: 30, bounciness: 14, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 26, bounciness: 8, useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- одноразовый «выпрыг» при появлении
  }, []);

  // «Гав!» - один раз на начало погони. Reduce-motion: без анимации, просто
  // не показываем облачко (погоня и так видна по «!»).
  useEffect(() => {
    if (!chase || reduceMotion) return;
    setBarking(true);
    bark.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(bark, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(650),
      Animated.timing(bark, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]);
    anim.start(({ finished }) => {
      if (finished) setBarking(false);
    });
    return () => anim.stop();
  }, [bark, chase, reduceMotion]);

  const mood = resting ? '😴' : frozen ? '💤' : bone ? '🍖' : null;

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
      <Text style={{ fontSize: cell * 0.72, lineHeight: cell, textAlign: 'center' }}>
        {resting ? '😴' : '🐶'}
      </Text>
      {mood && !resting ? (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            top: -cell * 0.18,
            right: 0,
            fontSize: cell * 0.34,
          }}
        >
          {mood}
        </Text>
      ) : null}
      {!resting && !mood ? (
        chase ? (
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
        )
      ) : null}
      {barking ? (
        <Animated.Text
          style={{
            position: 'absolute',
            top: -cell * 0.34,
            left: -cell * 0.2,
            fontSize: cell * 0.3,
            fontWeight: '800',
            color: APP_THEME.accentRed,
            opacity: bark,
            transform: [
              { scale: bark.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.1] }) },
            ],
          }}
        >
          Гав!
        </Animated.Text>
      ) : null}
    </Animated.View>
  );
}
