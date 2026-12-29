import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { VocabMode } from '../../utils/vocabGame';
import { getBuildWordImage } from '../../data/buildWordImages';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

const c = T.vocab;
const clouds = require('../../../assets/images/background/bg-cloud-1.webp');
const starCat = require('../../../assets/images/mascot-game/cat-peek-top-star-d1.webp');
const reader = require('../../../assets/images/mascot-game/cat-peek-top-open-book-10.webp');

const modeToys = {
  insert: require('../../../assets/images/room-toys/draw-letter.webp'),
  assemble: require('../../../assets/images/room-toys/study.webp'),
  corrector: require('../../../assets/images/room-toys/bubbles.webp'),
  dictation: require('../../../assets/images/room-toys/typewriter.webp'),
};

export function Sky({ night, width, height }: { night: boolean; width: number; height: number }) {
  const size = Math.min(290, width * 0.26);
  const flowerWidth = (height * 0.42 / 320) / (width / 1400);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: night ? 0.22 : 1 }]}>
      <Image source={clouds} resizeMode="contain" style={{ position: 'absolute', top: '4%', left: '-4%', width: size, height: size }} />
      <Image source={clouds} resizeMode="contain" style={{ position: 'absolute', top: '13%', right: '-3%', width: size * 0.84, height: size * 0.84 }} />
      <Image source={clouds} resizeMode="contain" style={{ position: 'absolute', top: '1%', right: '22%', width: size * 0.44, height: size * 0.44, opacity: 0.6 }} />
      <View style={{ position: 'absolute', bottom: 0, width: '100%', height: '42%' }}>
        <Svg width="100%" height="100%" viewBox="0 0 1400 320" preserveAspectRatio="none">
          <Path d="M0 22 Q190 12 360 148 T930 133 Q1190 15 1400 45 V320 H0Z" fill={c.hill} />
          <Path d="M0 140 Q240 38 550 175 T1110 161 Q1270 102 1400 110 V320 H0Z" fill={c.meadow} />
          <Path d="M0 174 Q300 192 630 244 T1400 122 V320 H0Z" fill={c.grass} />
          <Path d="M0 234 Q440 178 810 255 T1400 224 V320 H0Z" fill={c.meadow} />
          <Path d="M0 240 Q100 194 155 262 Q220 230 265 314 L360 320 H0Z M1400 223 Q1320 167 1260 248 Q1190 239 1148 320 H1400Z" fill={c.leaf} />
          {width >= 640 && [0, 1].map(side => (
            <G key={side} transform={side ? 'translate(1400 0) scale(-1 1)' : undefined}>
              {[0, 1, 2].map(i => (
                <G key={i} transform={`translate(${32 + i * 55} ${side ? 173 : 156}) scale(${[0.8, 1.24, 0.58][i]})`}>
                  <Path d="M0 -88 Q-5 -90 -21 -52 H-14 L-29 -22 H-19 L-35 5 Q0 16 35 5 L19 -22 H29 L14 -52 H21 Q5 -90 0 -88" fill={c.pine} />
                  <Path d="M0 -88 Q-5 -90 -21 -52 H-14 L-29 -22 H-19 L-35 5 Q-16 10 0 10Z" fill={c.leaf} />
                </G>
              ))}
            </G>
          ))}
          {[34,94,144,195,245,346,460,585,793,920,1125,1210,1263,1316,1364].map((x,i) => (
            <G key={x} transform={`translate(${x} ${263 + 32 * Math.sin(i*8)}) scale(${i%3===0?1:0.65}) scale(${flowerWidth} 1)`}>
              {[0,72,144,216,288].map(a => <Circle key={a} cx={0} cy={-7} r={5} fill={T.white} transform={`rotate(${a})`} />)}
              <Circle r={5} fill={T.accentGold} />
            </G>
          ))}
        </Svg>
      </View>
    </View>
  );
}

export function WordArt({ word, size, won = false, mode }: { word?: string; size: number; won?: boolean; mode?: VocabMode }) {
  const reduced = useReduceMotion();
  const picture = word && getBuildWordImage(word);
  const fallback = won ? starCat : mode ? modeToys[mode] : reader;
  const src = typeof picture === 'string' ? { uri: picture } : picture || fallback;
  return (
    <Animated.View pointerEvents="none" entering={reduced ? undefined : FadeInDown.duration(260)}
      style={{ alignSelf: 'center', width: size * 1.6, height: size, alignItems: 'center' }}>
      <View style={{ position: 'absolute', bottom: 0, width: size * 0.74, height: size * 0.09, backgroundColor: c.toyShadow, borderRadius: SIZES.radiusRound }} />
      <Image source={src} defaultSource={fallback} resizeMode="contain"
        style={{ width: size, height: size, borderRadius: SIZES.radiusLg }} />
      {[-1, 1].map(side => <Text key={side} style={{ position: 'absolute', color: T.accentGold, fontSize: size * 0.25,
        left: side < 0 ? 0 : '84%', top: side < 0 ? '45%' : '5%' }}>✦</Text>)}
    </Animated.View>
  );
}

/** Короткая вспышка за содержимым. Не участвует в раскладке и не ловит нажатия. */
export function Sparkles() {
  const reduced = useReduceMotion();
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      {Array.from({ length: 14 }, (_, i) => {
        const a = i * Math.PI / 7;
        return (
          <Animated.Text key={i} style={{
            position: 'absolute', color: [T.accentGold, T.accentPurple, T.machineTop, T.accentOrange][i % 4],
            fontSize: i % 2 ? 18 : 26, opacity: 0, animationDuration: 760,
            animationTimingFunction: 'ease-out', animationDelay: (i % 3) * 55,
            animationName: {
              from: { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.4 }] },
              '30%': { opacity: 1 },
              to: { opacity: 0, transform: [{ translateX: 144 * Math.cos(a) }, { translateY: 104 * Math.sin(a) }, { scale: 1.2 }] },
            },
          }}>✦</Animated.Text>
        );
      })}
    </View>
  );
}
