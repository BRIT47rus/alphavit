import { BadgeLabel } from '../BadgeIcon';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { CROSSINGS, crossingSteps, GEMS } from '../../data/islands';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { playHintVoice, playMission, playVictoryVoice } from '../../utils/voice';
import type { CatSkinId } from '../../data/catSkins';
import WordPicture from '../album/WordPicture';
import AdventureSprite from '../maze/AdventureSprite';
import { Gem, Island } from './IslandArt';

type Props = {
  index: number;
  version: number;
  voice: boolean;
  skin: CatSkinId;
  reduceMotion: boolean;
  onWin: () => void;
  onNext: () => void;
  onReplay: () => void;
};

/** От одного берега до другого котёнку нужно открыть мостик из букв. */
export default function Crossing({ index, voice, version, onWin, onReplay, onNext, skin, reduceMotion }: Props) {
  const { width, height } = useWindowDimensions();
  const compact = height <= 430;
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState('');
  const [playing, setPlaying] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const lock = useRef(false);
  const level = CROSSINGS[index]!;
  const word = level.word.toUpperCase();
  const steps = crossingSteps(index, version);
  const complete = step === steps.length;
  const laneWidth = Math.min(640, width - 18);
  const span = Math.floor((laneWidth - 8) / (steps.length + 2));
  const size = Math.min(78, span * 0.94);
  const catSize = Math.min(compact ? 47 : 82, span * 1.18);
  const laneHeight = compact ? 96 : Math.min(height * 0.34, 260);
  const y = Math.round(laneHeight * 0.60);
  const letter = word[step];

  useEffect(() => () => progress.stopAnimation(), [progress]);

  function choose(candidate: string) {
    if (lock.current || complete) return;
    if (candidate !== letter) {
      setWrong(candidate);
      playSfx('wrong');
      if (voice) playHintVoice(letter!);
      return;
    }
    const last = step === steps.length - 1;
    const count = step + 1;
    setWrong('');
    lock.current = true;
    setPlaying(true);
    playSfx(last ? 'win' : 'jump');
    if (last) {
      onWin();
      if (voice) playVictoryVoice(level.slug, level.number);
    }
    const dest = last ? count + 1 : count;
    Animated.timing(progress, {
      toValue: dest, duration: reduceMotion ? 100 : last ? 510 : 255,
      easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      setPlaying(false);
      setStep(count);
      lock.current = false;
    });
  }

  const arc = Array.from({ length: 2 * (steps.length + 1) + 1 }, (_, i) => i * 0.5);
  const translateX = progress.interpolate({ inputRange: [0, steps.length + 1], outputRange: [0, (steps.length + 1) * span] });
  const translateY = progress.interpolate({ inputRange: arc, outputRange: arc.map(x => Number.isInteger(x) ? 0 : -Math.min(16, 0.19 * laneHeight)) });
  return (
    <ScrollView contentContainerStyle={[s.session, compact && s.short]}>
      <Pressable onPress={() => {
        if (voice) playMission(level.slug);
        else playSfx('click');
      }} accessibilityLabel={'Собери слово ' + level.word} accessibilityRole="button"
        style={({ pressed }) => [s.mission, pressed && s.pressed]}>
        <WordPicture slug={level.slug} size={compact ? 46 : 68} />
        <View>
          {!compact && <Text style={s.caption}>{complete ? 'Мостик готов!' : 'Построй мостик'}</Text>}
          <View style={s.letters}>
            {[...word].map((l, i) => <Text key={i} style={[s.letter, compact && s.small,
              i < step && s.solved, i === step && s.gold]}>{l}</Text>)}
          </View>
        </View>
        {voice && <Svg width={22} height={24} viewBox="0 0 24 24">
          <Path d="M1 8H5L12 3V21L5 16H1Z" fill={t.lagoon} />
          <Path d="M15 7Q20 12 15 17M18 3Q27 12 18 21" stroke={t.lagoon} strokeWidth={2} fill="none" strokeLinecap="round" />
        </Svg>}
      </Pressable>
      <LinearGradient colors={[c.ghost[1],t.accentCyan,t.accentSeaGreen]} style={[s.lane, { width: laneWidth, height: laneHeight }]}>
        <Svg width="100%" height="100%">
          {Array.from({ length: steps.length + 2 }, (_, i) => (
            <Path key={i} d={`M${span * (i + 0.1)} ${laneHeight * (i % 2 ? 0.18 : 0.29)} q6 5 12 0t12 0`}
              fill="none" stroke={t.surface} opacity={0.78} strokeWidth={3} strokeLinecap="round" />
          ))}
          {steps.map((_, i) => <Ellipse key={i} cx={(i + 1.5) * span + 4} cy={y + 6} rx={span * 0.43}
            ry={Math.min(14, span * 0.21)} fill={i < step ? t.grass : t.lagoon} opacity={0.65} />)}
        </Svg>
        <View style={[s.absolute, { top: y - 0.44 * size, left: 4 + (span - size) / 2 }]}><Island index={index} width={size} lit cloud={false} /></View>
        {steps.map((_, i) => (
          <View key={i} style={[s.stone, { left: 4 + span * (i + 1.07), width: span * 0.86, top: y - 7 }, i < step && s.board]}>
            <Text style={[s.plank, i < step && s.ink]}>{i < step ? word[i] : '·'}</Text>
          </View>
        ))}
        <View style={[s.absolute, { top: y - 0.44 * size, left: 4 + span * (steps.length + 1) + (span - size) / 2 }]}>
          <Island index={5} width={size} lit={complete} cloud={false} />
        </View>
        <Animated.View pointerEvents="none" style={[s.absolute, {
          left: 4 + (span - catSize) / 2, top: y - catSize,
          transform: reduceMotion ? [{ translateX: span * (complete ? step + 1 : step) }] : [{ translateX }, { translateY }],
        }]}>
          <AdventureSprite size={catSize} kind="cat" skin={skin}
            state={playing ? 'jump' : complete ? 'happy' : wrong ? 'startled' : 'idle'} reduceMotion={reduceMotion} />
        </Animated.View>
      </LinearGradient>
      {complete ? (
        <View style={[s.row, !compact && s.tall]}>
          <View style={s.row}>
            <Gem stage={index} size={compact ? 36 : 55} />
            <Text style={s.name}>{GEMS[index]}</Text>
          </View>
          <View style={s.row}>
            <Pressable accessibilityRole="button" accessibilityLabel="Повторить переправу" onPress={onReplay} style={s.action}>
              <Text style={s.name}>Ещё раз</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Дальше к самоцветам" onPress={onNext} style={[s.action, s.gold]}>
              <BadgeLabel symbol="▶" size={17} style={s.name}>Дальше</BadgeLabel>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          {!compact && <Text style={s.name} accessibilityLiveRegion="polite">{wrong ? 'Попробуй другую букву' : 'Выбирай золотую букву'}</Text>}
          <View style={s.row}>
            {steps[step]!.map(l => (
              <Pressable key={step + l} accessibilityRole="button" accessibilityLabel={'Доска с буквой ' + l}
                disabled={playing || wrong === l} onPress={() => choose(l)}
                style={({ pressed }) => [s.choice, compact && s.lowChoice, wrong === l && s.wrong, pressed && s.pressed]}>
                <Text style={s.choiceLetter}>{l === wrong ? '↺' : l}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  session: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 9, gap: 16 },
  short: { gap: 5, paddingVertical: 4 },
  mission: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, padding: 5, gap: 6, borderRadius: SIZES.radiusLg, ...SIZES.shadowSm },
  caption: { textAlign: 'center', fontWeight: '700', fontSize: 13, color: t.lagoon, marginBottom: 4 },
  letters: { flexDirection: 'row', gap: 2 },
  letter: { color: t.lagoonEdge, backgroundColor: t.shell, fontSize: 21, lineHeight: 34, width: 29, borderRadius: SIZES.radiusSm, fontWeight: '900', textAlign: 'center' },
  small: { lineHeight: 31, fontSize: 19 },
  solved: { color: t.grass, backgroundColor: t.softMint },
  gold: { color: t.cocoa, backgroundColor: t.honey },
  lane: { borderWidth: 2, borderColor: t.surface, borderRadius: SIZES.radiusLg, overflow: 'hidden' },
  absolute: { position: 'absolute' },
  stone: { position: 'absolute', backgroundColor: t.glassLight, borderRadius: SIZES.radiusRound, alignItems: 'center', justifyContent: 'center', height: 23 },
  board: { backgroundColor: t.brightGold, borderBottomWidth: 4, borderBottomColor: t.toffee, borderRadius: SIZES.radiusSm },
  plank: { color: t.lagoon, fontWeight: '900', fontSize: 17 },
  ink: { color: t.cocoa },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  tall: { flexDirection: 'column' },
  name: { color: t.lagoonEdge, fontWeight: '900', fontSize: 17 },
  action: { backgroundColor: t.surface, borderRadius: SIZES.radiusMd, minHeight: 48, paddingHorizontal: 10, justifyContent: 'center', ...SIZES.shadowSm },
  choice: { width: 80, height: 76, alignItems: 'center', justifyContent: 'center', backgroundColor: t.parchment,
    borderRadius: SIZES.radiusLg, borderWidth: 3, borderColor: t.surface, borderBottomWidth: 6, borderBottomColor: t.biscuit, ...SIZES.shadowMd },
  lowChoice: { height: 54 },
  choiceLetter: { fontWeight: '900', fontSize: 30, color: t.cocoa },
  wrong: { backgroundColor: t.surfaceMuted, borderColor: t.borderWarm, opacity: 0.66 },
  pressed: { opacity: 0.72 },
});
