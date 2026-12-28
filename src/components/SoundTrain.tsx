import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { getBuildWordImage } from '../data/buildWordImages';
import { PAROVOZIK_POS_SHORT, type ParovozikPos, type ParovozikRound } from '../data/parovozik';
import { SIZES } from '../utils/sharedStyles';
import { APP_THEME } from '../utils/theme';

const wagons = {
  1: require('../../assets/images/playsets/first.webp'),
  2: require('../../assets/images/playsets/middle.webp'),
  3: require('../../assets/images/playsets/last.webp'),
};
const easeOut = cubicBezier(0.23, 1, 0.32, 1);

export function Engine({ width, steam = false }: { width: number; steam?: boolean }) {
  return (
    <View pointerEvents="none" style={{ width, height: width * 0.75 }}>
      <Image source={require('../../assets/images/playsets/express.webp')} style={StyleSheet.absoluteFill} />
      {steam && [0, 1, 2].map((i) => {
        const size = width * (0.08 + i * 0.025);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', top: '13%', left: '19%', width: size, height: size,
              borderRadius: SIZES.radiusRound, backgroundColor: APP_THEME.white, opacity: 0,
              animationName: {
                from: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.9 }] },
                to: { opacity: 0, transform: [{ translateX: width * 0.2 }, { translateY: -width * 0.31 }, { scale: 1.6 }] },
              },
              animationDelay: 130 * i, animationDuration: 680, animationTimingFunction: 'ease-out',
            }}
          />
        );
      })}
    </View>
  );
}

export function CargoPicture({ round, size }: { round: ParovozikRound; size: number }) {
  const art = getBuildWordImage(round.word);
  return art
    ? <Image source={art} draggable={false} style={{ width: size, height: size }} contentFit="contain" />
    : <Text style={{ fontSize: size * 0.72, lineHeight: size }}>{round.emoji}</Text>;
}

type WagonProps = {
  width: number;
  pos: ParovozikPos;
  hint: boolean;
  filled?: ParovozikRound;
  reduceMotion: boolean;
};

export function Wagon({ width, pos, hint, filled, reduceMotion }: WagonProps) {
  const dot = width * 0.105;
  return (
    <View pointerEvents="none" style={{ width, height: width * 0.8 }}>
      <Image source={wagons[pos]} style={StyleSheet.absoluteFill} />
      <View style={[styles.panel, hint && styles.hint]}>
        {filled ? (
          <Animated.View style={!reduceMotion && {
            animationName: {
              from: { opacity: 0.5, transform: [{ translateY: width * 0.15 }, { scale: 0.9 }] },
              to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
            },
            animationDuration: 280, animationTimingFunction: easeOut,
          }}>
            <CargoPicture round={filled} size={width * 0.4} />
          </Animated.View>
        ) : (
          <>
            <Text numberOfLines={1} style={[styles.label, { fontSize: Math.min(20, width * 0.153) }]}>
              {PAROVOZIK_POS_SHORT[pos]}
            </Text>
            <View style={{ flexDirection: 'row', gap: dot * 0.52, marginTop: dot * 0.45 }}>
              {[1, 2, 3].map((index) => (
                <View key={index} style={[styles.dot, { width: dot, height: dot }, pos === index && styles.active]} />
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Внутренние границы светлой таблички на рендере вагона.
  panel: {
    position: 'absolute', left: '11%', right: '11%', top: '17%', bottom: '31%',
    alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusSm,
  },
  hint: { backgroundColor: APP_THEME.accentYellow },
  label: { fontWeight: '800', color: APP_THEME.machineInk },
  dot: { borderRadius: SIZES.radiusRound, borderWidth: 1, borderColor: APP_THEME.machineInk },
  active: { backgroundColor: APP_THEME.machineInk },
});
