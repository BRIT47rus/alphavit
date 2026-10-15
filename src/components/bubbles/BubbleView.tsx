import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { Bubble } from '../../utils/bubblePhysics';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { readableTextOn } from '../../utils/contrast';

type Props = {
  bubble: Bubble;
  fontSize: number;
  /** Ночью глазки «сонные» (полуприкрыты) */
  sleepy: boolean;
  /** Доступность: активация через VoiceOver/TalkBack */
  onActivate: (bubble: Bubble) => void;
};

function label(bubble: Bubble): string {
  switch (bubble.type) {
    case 'enemy':
      return 'Опасный шарик, не лопать';
    case 'bonus':
      return 'Бонусная звезда, тапай и получай очки';
    case 'magic':
      return 'Волшебный квадрат, меняет погоду';
    case 'lightning':
      return 'Молния, бьёт по шарикам внизу';
    default:
      return `Шарик с буквой ${bubble.letter}`;
  }
}

function emojiFor(bubble: Bubble): string | null {
  switch (bubble.type) {
    case 'enemy':
      return '👾';
    case 'bonus':
      return '⭐';
    case 'magic':
      return bubble.magicWeather?.emoji ?? '🌈';
    case 'lightning':
      return '⚡';
    default:
      return null;
  }
}

export default function BubbleView({ bubble, fontSize, sleepy, onActivate }: Props) {
  const isNormal = bubble.type === 'normal';
  const emoji = emojiFor(bubble);
  const letterColor = readableTextOn(bubble.color, APP_THEME.surface, APP_THEME.textDark);
  const eyeOpen = sleepy ? 5 : 10;
  const radius =
    bubble.type === 'magic'
      ? bubble.size * 0.3
      : bubble.type === 'lightning'
        ? bubble.size * 0.18
        : bubble.size / 2;

  return (
    <Animated.View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label(bubble)}
      accessibilityActions={[{ name: 'activate', label: 'Лопнуть' }]}
      onAccessibilityAction={() => onActivate(bubble)}
      style={[
        styles.wrap,
        {
          width: bubble.size,
          height: bubble.size,
          opacity: bubble.opacity,
          transform: [...bubble.pos.getTranslateTransform(), { scale: bubble.scale }],
        },
      ]}
    >
      <View
        style={[
          styles.body,
          {
            width: bubble.size,
            height: bubble.size,
            borderRadius: radius,
            backgroundColor: bubble.color,
            borderWidth: bubble.isTarget ? 3 : 0,
            borderColor: bubble.isTarget ? APP_THEME.accentGold : 'transparent',
          },
        ]}
      >
        {isNormal && (
          <View style={styles.eyes}>
            {[0, 1].map((i) => (
              <Animated.View
                key={i}
                style={[
                  styles.eye,
                  {
                    height: bubble.blink.interpolate({ inputRange: [0, 1], outputRange: [eyeOpen, 2] }),
                  },
                ]}
              >
                <View style={styles.pupil} />
              </Animated.View>
            ))}
          </View>
        )}
        {emoji ? (
          <Text style={[styles.emoji, { fontSize }]}>{emoji}</Text>
        ) : (
          <Text
            style={[
              styles.letter,
              { fontSize, color: letterColor },
              letterColor === APP_THEME.surface && styles.letterShadow,
            ]}
          >
            {bubble.letter}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  body: {
    justifyContent: 'center',
    alignItems: 'center',
    ...SIZES.shadowMd,
  },
  eyes: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 2,
  },
  eye: {
    width: 10,
    borderRadius: 5,
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  pupil: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: APP_THEME.textDark,
  },
  letter: {
    fontWeight: 'bold',
  },
  letterShadow: {
    textShadowColor: APP_THEME.inkShadow,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  emoji: {
    textAlign: 'center',
  },
});
