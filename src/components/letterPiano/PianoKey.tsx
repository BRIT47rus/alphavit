import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, withSpring } from 'react-native-reanimated';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import type { PianoKeyData } from '../../data/letterPianoData';

// Порядок соответствует восьми клавишам. Перемешивание меняет только слоги.
const band = [
  [require('../../../assets/images/playsets/band-panda.webp'), require('../../../assets/images/playsets/band-panda-sing.webp')],
  [require('../../../assets/images/playsets/band-cat.webp'), require('../../../assets/images/playsets/band-cat-sing.webp')],
  [require('../../../assets/images/playsets/band-frog.webp'), require('../../../assets/images/playsets/band-frog-sing.webp')],
  [require('../../../assets/images/playsets/band-bunny.webp'), require('../../../assets/images/playsets/band-bunny-sing.webp')],
  [require('../../../assets/images/playsets/band-bear.webp'), require('../../../assets/images/playsets/band-bear-sing.webp')],
  [require('../../../assets/images/playsets/band-penguin.webp'), require('../../../assets/images/playsets/band-penguin-sing.webp')],
  [require('../../../assets/images/playsets/band-pig.webp'), require('../../../assets/images/playsets/band-pig-sing.webp')],
  [require('../../../assets/images/playsets/band-lion.webp'), require('../../../assets/images/playsets/band-lion-sing.webp')],
];

export type PianoKeyProps = {
  index: number;
  data: PianoKeyData;
  width: number;
  height: number;
  labelSize: number;
  reduceMotion: boolean;
  onPress?: () => void;
  onPressIn: () => void;
  onPressOut: () => void;
  accessibilityLabel: string;
};

const PRESS_DEPTH = 4;

export default function PianoKey({
  data,
  index,
  width,
  height,
  labelSize,
  reduceMotion,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityLabel,
}: PianoKeyProps) {
  const [singing, setSinging] = useState(false);
  const pressed = useSharedValue(0);
  const setPressed = (down: boolean) => {
    setSinging(down);
    if (reduceMotion) return;
    pressed.value = down
      ? withTiming(1, { duration: 90 })
      : withSpring(0, { damping: 16, stiffness: 260 });
  };
  const keyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduceMotion ? 0 : pressed.value * PRESS_DEPTH }],
  }));
  const singerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reduceMotion ? 0 : -pressed.value * 8 },
                { scale: reduceMotion ? 1 : 1 + pressed.value * 0.13 }],
  }));
  const face = Math.floor(Math.min(height * 0.46, width * 0.87, 100));
  const label = data.kind === 'syllable' ? data.syllable : data.note;
  // На вебе adjustsFontSizeToFit не подгоняет текст. Оставляем запас даже для «ЩА».
  const fittedSize = Math.floor(Math.min(labelSize, width * (label.length > 2 ? 0.3 : 0.44)));

  return (
    <Animated.View
      style={[
        styles.keyWrap,
        { width, height }, keyStyle,
      ]}
    >
      <Pressable
        style={[styles.key, { backgroundColor: data.color, borderRadius: SIZES.radiusSm }]}
        onPress={onPress}
        onPressIn={() => {
          setPressed(true);
          onPressIn();
        }}
        onPressOut={() => {
          setPressed(false);
          onPressOut();
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Нажми, чтобы сыграть"
        hitSlop={{ top: 2, bottom: 2, left: 2, right: 2 }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[APP_THEME.glossTop, 'transparent', 'transparent', APP_THEME.shadowSmColor]}
          locations={[0, 0.19, 0.82, 1]}
          style={[StyleSheet.absoluteFill, styles.shine]}
        />
        <Animated.View pointerEvents="none" style={[{ width: face, height: face }, singerStyle]}>
          {band[index].map((source, i) => (
            <Image key={i} source={source} contentFit="contain" transition={0}
              style={[StyleSheet.absoluteFill, { opacity: i === Number(singing) ? 1 : 0 }]} />
          ))}
        </Animated.View>
        <View pointerEvents="none" style={styles.labelPlate}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label,
            { fontSize: fittedSize, color: APP_THEME.textOnAccent, lineHeight: fittedSize + 4 }]}>
            {label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  keyWrap: {
    justifyContent: 'flex-end',
  },
  key: {
    flex: 1,
    // Закруглённый низ - «пианинная» клавиша; верх почти прямой
    borderBottomWidth: 6,
    borderBottomColor: APP_THEME.shadowSmColor,
    alignItems: 'center',
    justifyContent: 'center',
    ...SIZES.shadowMd,
  },
  shine: { borderRadius: SIZES.radiusSm },
  labelPlate: {
    width: '95%',
    marginTop: 4,
    paddingVertical: 2,
    backgroundColor: APP_THEME.glassLight,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: 'bold',
  },
});
