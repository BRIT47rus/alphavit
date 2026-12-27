import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

const VOWELS = [
  require('../../../assets/images/playsets/vowels.webp'),
  require('../../../assets/images/playsets/vowels-lit.webp'),
];
const CONSONANTS = [
  require('../../../assets/images/playsets/consonants.webp'),
  require('../../../assets/images/playsets/consonants-lit.webp'),
];

type Props = {
  vowel: boolean;
  size: number;
  arrival?: string;
  reduced: boolean;
  occupied: boolean;
};

export default function LetterHouse({ vowel, size, arrival, reduced, occupied }: Props) {
  const phase = useRef(new Animated.Value(1)).current;
  const images = vowel ? VOWELS : CONSONANTS;
  const light = occupied && (reduced || !arrival);
  useEffect(() => {
    if (!arrival || reduced) return;
    phase.setValue(0);
    const flight = Animated.timing(phase, { toValue: 1, duration: 720, useNativeDriver: true });
    flight.start();
    return () => flight.stop();
  }, [arrival, phase, reduced]);

  const pulse = (times: number[], values: number[]) =>
    phase.interpolate({ inputRange: times, outputRange: values });
  return (
    <View pointerEvents="none" aria-hidden style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, {
        transform: [{ scale: !arrival || reduced ? 1 : pulse([0, .45, .68, 1], [1, .97, 1.055, 1]) }],
      }]}>
        <Image source={images[0]} style={StyleSheet.absoluteFill} contentFit="contain" />
        <Animated.View style={[StyleSheet.absoluteFill, {
          opacity: !occupied ? 0 : light ? 1 : pulse([0, .22, .58, 1], [0, 0, 1, 1]),
        }]}>
          <Image source={images[1]} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      </Animated.View>
      {!!arrival && !reduced && (
        <Animated.View style={[styles.parcel, {
          top: size * .5 - 17, left: size / 2 - 17,
          borderColor: vowel ? APP_THEME.accentRed : APP_THEME.accentBlueDark,
          opacity: pulse([0, .1, .55, .8, 1], [0, 1, 1, 0, 0]),
          transform: [
            { translateX: pulse([0, .6, 1], [size * (vowel ? .36 : -.36), 0, 0]) },
            { translateY: pulse([0, .23, .6, 1], [-size * .4, -size * .51, size * .16, size * .16]) },
            { scale: pulse([0, .23, .55, .78, 1], [.8, 1.1, .9, .2, .2]) },
          ],
        }]}>
          <Text style={styles.letter}>{arrival}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  parcel: { position: 'absolute', width: 34, height: 34, borderRadius: SIZES.radiusRound,
    borderWidth: 3, backgroundColor: APP_THEME.white, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowMd },
  letter: { color: APP_THEME.textOnAccent, fontSize: 20, fontWeight: '900' },
});
