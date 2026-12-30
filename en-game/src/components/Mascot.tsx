/** Портреты из одной сцены Буквоши V5. Маскот пропускает нажатия к игре. */
import { Image } from 'expo-image';
import React, { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Reanimated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const poses = {
  idle: { source: require('../../assets/images/mascot/v5-idle.webp'), label: 'Котёнок Буквоша' },
  happy: { source: require('../../assets/images/mascot/v5-happy.webp'), label: 'Буквоша радуется' },
  sad: { source: require('../../assets/images/mascot/v5-sad.webp'), label: 'Буквоша предлагает попробовать ещё раз' },
  hint: { source: require('../../assets/images/mascot/v5-hint.webp'), label: 'Буквоша подсказывает' },
  win: { source: require('../../assets/images/mascot/v5-win.webp'), label: 'Буквоша поздравляет с победой' },
  thinking: { source: require('../../assets/images/mascot/v5-thinking.webp'), label: 'Буквоша задумался' },
};

export type MascotPose = keyof typeof poses;

type Props = {
  pose: MascotPose;
  size: number;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function Mascot({ pose, size, reduceMotion, style }: Props) {
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const { source, label } = poses[pose];

  useEffect(() => {
    scale.value = 1;
    lift.value = 0;
    if (reduceMotion) return;

    if (pose === 'idle') {
      lift.value = withRepeat(withTiming(-size * 0.035, { duration: 1400 }), -1, true);
    } else if (pose === 'happy' || pose === 'win') {
      scale.value = withSequence(
        withSpring(pose === 'win' ? 1.12 : 1.07, { damping: 11, stiffness: 190 }),
        withSpring(1, { damping: 12, stiffness: 140 }),
      );
    }
    return () => {
      cancelAnimation(scale);
      cancelAnimation(lift);
    };
  }, [pose, size, reduceMotion, scale, lift]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: lift.value }],
  }));

  return (
    <Reanimated.View
      style={[{ width: size, height: size }, !reduceMotion && animatedStyle, style]}
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <Image
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={reduceMotion ? 0 : 80}
        accessible={false}
      />
    </Reanimated.View>
  );
}
