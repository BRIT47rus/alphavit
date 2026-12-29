import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode } from '../../utils/themeMode';
import { SIZES, textShadowStyle } from '../../utils/sharedStyles';
import { useReduceMotion } from '../../utils/motion';
import { VOCAB_BY_GRADE, VOCAB_GRADES, type VocabGrade, type VocabWord } from '../../data/vocabWords';
import { countMastered, type VocabProgress } from '../../utils/vocabGame';
import { AnimatedStatsBar } from './VocabWidgets';
import { WordArt } from './VocabScene';

const c = T.vocab;
const toys = {
  1: require('../../../assets/images/room-toys/study.webp'),
  2: require('../../../assets/images/room-toys/logopediya-glasnye-soglasnye.webp'),
  3: require('../../../assets/images/room-toys/logopediya-parol-bukv.webp'),
  4: require('../../../assets/images/room-toys/path33.webp'),
};

function GradeButton({ grade, width, compact, done, onPress }: {
  grade: VocabGrade; width: number; compact: boolean; done: number; onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  const reduce = useReduceMotion();
  const total = VOCAB_BY_GRADE[grade].length;
  const color = c.grades[grade];
  const { height } = useWindowDimensions();
  const size = Math.round(width * (height < 400 ? 0.42 : compact ? height < 600 ? 0.48 : 0.62 : 0.76));
  const lift = hover && !reduce;
  return (
    <Pressable onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      accessibilityRole="button" accessibilityLabel={`${grade} класс: выучено ${done} из ${total}. Играть`}
      style={{ width }}>
      {({ pressed }) => (
        <Animated.View style={[s.shell, { backgroundColor: color.edge,
          transform: [{ perspective: 700 }, { translateY: reduce ? 0 : pressed ? 4 : lift ? -5 : 0 },
            { rotateX: lift ? '4deg' : '0deg' }],
          transitionProperty: 'transform', transitionDuration: 130 }]}>
          <View style={s.face}>
            <LinearGradient colors={[color.sky, color.base]} style={[s.stage, { height: size }]}>
              <View style={[s.halo, { width: size * 0.9, height: size * 0.9 }]} />
              <Text style={[s.glint, { left: '10%', top: '9%', fontSize: size * 0.2 }]}>✦</Text>
              <Text style={[s.glint, { right: '9%', top: '54%', fontSize: size * 0.14 }]}>✦</Text>
              <View style={[s.shadow, { width: size * 0.66, height: size * 0.085 }]} />
              <Animated.View style={{ transform: [{ translateY: lift ? -6 : 0 }, { rotate: lift ? '5deg' : '0deg' }],
                transitionProperty: 'transform', transitionDuration: 145 }}>
                <Image source={toys[grade]} resizeMode="contain" style={{ width: size, height: size }} />
              </Animated.View>
            </LinearGradient>
            <View style={{ padding: width < 128 ? 5 : compact ? 7 : 12 }}>
              <View style={s.line}>
                <View>
                  <Text style={[s.label, { fontSize: width < 128 ? 16 : compact ? 18 : 24 }]}>{grade} класс</Text>
                  <Text style={{ fontSize: compact ? 12 : 14, fontWeight: '700', color: color.ink }}>{done} из {total}</Text>
                </View>
                <View style={[s.play, { backgroundColor: color.base, borderBottomColor: color.edge, width: compact ? 29 : 38, height: compact ? 30 : 39 }]}>
                  <Text style={{ color: c.title, fontSize: compact ? 13 : 17 }}>{done === total ? '★' : '▶'}</Text>
                </View>
              </View>
              <View style={s.track}><View style={{ backgroundColor: color.edge, height: '100%', width: `${100*done/total}%` }} /></View>
            </View>
          </View>
        </Animated.View>
      )}
    </Pressable>
  );
}

export function GradeDeck({ width, progress, onStart, onFamilies, onEdit, onWins, selection, done, total }: {
  width: number; progress: VocabProgress; onStart: (words: VocabWord[]) => void; onFamilies: () => void;
  onEdit: () => void; onWins: () => void; selection: VocabWord[]; done: number; total: number;
}) {
  const { height } = useWindowDimensions();
  const small = width < 490;
  const reduce = useReduceMotion();
  const short = height < 600;
  const gap = width < 656 ? 9 : 18;
  const card = Math.floor(small ? Math.min((width-gap)/2, 184) : (width-3*gap)/4);
  const compact = small || card < 190;
  const icon = short ? 29 : small ? 36 : 52;
  const links = [
    { label: 'Семьи слов', art: require('../../../assets/images/room-toys/skazki-po-slogam.webp'), press: onFamilies },
    { label: 'Моя подборка', art: require('../../../assets/images/room-toys/draw-letter.webp'), press: onEdit },
    { label: 'Мои успехи', art: require('../../../assets/images/room-toys/trainer.webp'), press: onWins },
  ];
  return (
    <>
      <View style={[s.grid, { gap, maxWidth: small ? 390 : width }]}>
        {VOCAB_GRADES.map(grade => {
          const words = VOCAB_BY_GRADE[grade];
          return <GradeButton key={grade} grade={grade} width={card} compact={compact}
            done={countMastered(words, progress)} onPress={() => onStart(words)} />;
        })}
      </View>
      <View style={[s.links, { gap: small ? 5 : 14, marginTop: short ? 9 : small ? 14 : 26 }]}>
        {links.map(({ label, art, press }) => (
          <Pressable key={label} onPress={press} accessibilityRole="button"
            accessibilityLabel={label === 'Моя подборка' ? selection.length ? 'Изменить подборку' : 'Моя подборка: выбрать слова' : label}
            style={({ pressed }) => [s.link, { flexDirection: small ? 'column' : 'row', padding: short ? 3 : 6, opacity: pressed ? 0.75 : 1 }]}>
            <Image source={art} style={{ width: icon, height: icon }} />
            <Text style={[s.label, { fontSize: small ? 12 : compact ? 14 : 17, textAlign: 'center', flexShrink: 1 }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Выучено слов"
        accessibilityValue={{ min: 0, now: done, max: total, text: `${done} из ${total}` }}
        style={[s.summary, short && { marginTop: 8, paddingVertical: 5 }]}>
        <Text style={[s.label, { fontSize: small ? 13 : 16 }]}>Выучено слов</Text>
        <AnimatedStatsBar pct={(100 * done) / total} reduceMotion={reduce}
          trackStyle={[s.track, { flex: 1, marginTop: 0 }]}
          fillStyle={{ height: '100%', backgroundColor: T.machineTop }} />
        <Text style={[s.label, { fontSize: small ? 13 : 16 }]}>{done} из {total}</Text>
      </View>
      {selection.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Моя подборка: ${selection.length} слов. Играть`}
          style={[s.link, { flex: 0, backgroundColor: T.accentYellow, minHeight: 48, marginTop: 12, paddingHorizontal: 18 }]}
          onPress={() => onStart(selection)}>
          <Text style={s.label}>Играть со своими словами ▶</Text>
        </Pressable>
      )}
    </>
  );
}

export function DeckTitle({ width }: { width: number }) {
  const night = useThemeMode() === 'night';
  const { height } = useWindowDimensions();
  const narrow = width < 490;
  if (height < 400 && !narrow) return null;
  const fontSize = Math.min(narrow ? 32 : 58, width * (narrow ? 0.09 : 0.079));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: narrow ? 8 : 18 }}>
      <WordArt size={Math.round(fontSize * 2.45)} />
      <View style={{ alignItems: 'center', flexShrink: 1 }}>
        <Text accessibilityRole="header" style={[s.title, night && s.night, { fontSize, lineHeight: Math.ceil(fontSize * 1.04) }]}>
          {narrow ? 'Словарные\nслова' : 'Словарные слова'}
        </Text>
        <Text style={[s.label, night && s.night, { fontSize: narrow ? 15 : 21, marginTop: narrow ? 2 : 10 }]}>Выбери класс</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  title: { color: c.title, fontWeight: '900', textAlign: 'center', letterSpacing: -1,
    ...textShadowStyle(0, 3, 0, T.white) },
  night: { color: T.white, ...textShadowStyle(0, 3, 0, c.title) },
  label: { color: c.title, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'center' },
  shell: { borderRadius: SIZES.radiusXl, paddingBottom: 6, ...SIZES.shadowLg },
  face: { backgroundColor: T.white, borderRadius: SIZES.radiusXl, overflow: 'hidden', borderWidth: 4, borderColor: T.white },
  stage: { alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusLg, overflow: 'hidden' },
  halo: { position: 'absolute', backgroundColor: T.white, opacity: 0.27, borderRadius: SIZES.radiusRound },
  glint: { position: 'absolute', color: T.white, fontWeight: '900' },
  shadow: { position: 'absolute', bottom: '7%', backgroundColor: c.toyShadow, borderRadius: SIZES.radiusRound },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  play: { borderRadius: SIZES.radiusRound, borderBottomWidth: 3, alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  track: { height: 7, marginTop: 8, overflow: 'hidden', borderRadius: SIZES.radiusRound, backgroundColor: c.well },
  links: { flexDirection: 'row', alignSelf: 'stretch' },
  link: { flex: 1, minHeight: 44, padding: 6, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: T.white,
    borderRadius: SIZES.radiusLg, borderBottomWidth: 4, borderColor: c.well, ...SIZES.shadowMd },
  summary: { flexDirection: 'row', gap: 12, alignItems: 'center', alignSelf: 'center', marginTop: 16,
    backgroundColor: c.cloud, borderRadius: SIZES.radiusRound, paddingHorizontal: 18, paddingVertical: 9, width: '100%', maxWidth: 420 },
});
