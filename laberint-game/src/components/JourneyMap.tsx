import { BadgeIcon, StarMeter } from './BadgeIcon';
import { ymReachGoal } from '../utils/metrikaGame';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LEVELS, STAGES, stageLevels, stageDoneCount, type LevelInfo } from '../data/levels';
import { WORD_ART } from '../data/wordImages';
import { LETTER_INK, LETTER_TINT } from '../data/letterColors';
import { APP_THEME as t } from '../utils/theme';
import { SIZES } from '../utils/sharedStyles';
import type { CatSkinId } from '../data/catSkins';
import { playSfx } from '../utils/sounds';
import { useReduceMotion } from '../utils/motion';
import TravelAtlas from './map/TravelAtlas';
import { AtlasIcon, Island } from './map/IslandArt';
import AdventureSprite from './maze/AdventureSprite';

type Props = {
  stage: number | null;
  completed: Set<string>;
  stars: Record<string, number>;
  onSelect: (stage: number | 'all') => void;
  onPlay: (level: LevelInfo, secret?: boolean) => void;
  target: LevelInfo;
  skin: CatSkinId;
  voice: boolean;
};

// На телефоне тропинка поворачивает назад, чтобы её можно было проследить
// от первой остановки до последней без горизонтальной прокрутки.
const straight = 'M50 68 Q100 68 150 36 T250 68 T350 36 T450 68 T550 36';
const bend = 'M50 45 H250 C304 45 304 148 250 148 H50';

// В режиме «Все» видно 25 отметок пёсика. Только котёнку нужен живой спрайт.
const PupPin = React.memo(function PupPin() {
  return (
    <View pointerEvents="none" style={s.dog}>
      <Svg width={23} height={23} viewBox="0 0 30 30">
        <Circle cx={15} cy={15} r={13} fill={t.biscuit} stroke={t.parchment} strokeWidth={2} />
        <Path d="M11 5Q3 0 1 11T7 17ZM19 5Q27 0 29 11T23 17Z" fill={t.cocoa} />
        <Circle cx={11} cy={13} r={2} fill={t.cocoa} /><Circle cx={19} cy={13} r={2} fill={t.cocoa} />
        <Circle cx={15} cy={20} r={6} fill={t.parchment} />
        <Path d="M11 18Q15 16 19 18Q15 25 11 18" fill={t.cocoa} />
      </Svg>
    </View>
  );
});

export default function JourneyMap({ stage, completed, stars, onSelect, onPlay, target, skin, voice }: Props) {
  const { width } = useWindowDimensions();
  const narrow = width < 610;
  const levels = stage === null ? LEVELS : stageLevels(stage);
  const world = stage !== null ? STAGES[stage] : undefined;
  const diameter = narrow ? 65 : Math.min(98, Math.floor(width / 8.5));
  const rows = narrow && world;
  const [chart, setChart] = useState<{ initial: number; previous?: number } | null>(null);
  const launched = useRef<{ from: LevelInfo; secret?: boolean; before: Set<string> } | null>(null);
  const [span, setSpan] = useState(0);
  const reduce = useReduceMotion();
  const position = levels.indexOf(target);
  const walk = useRef(new Animated.Value(0)).current;
  const [walking, setWalking] = useState(false);
  const previous = useRef({ stage, position, completed });

  // Карту возвращаем лишь после игры, начатой с неё. Меню перечитывает
  // пройденные слова при получении фокуса, в том числе после поражения.
  useEffect(() => {
    const visit = launched.current;
    if (!visit || visit.before === completed) return;
    launched.current = null;
    if (visit.secret) { setChart({ initial: STAGES.length }); return; }
    const stage = visit.from.stage;
    const advance = completed.has(visit.from.slug) && !visit.before.has(visit.from.slug)
      && stageDoneCount(completed, stage) === 6 && stage < STAGES.length - 1;
    setChart({ initial: advance ? stage + 1 : stage, previous: stage });
  }, [completed]);

  useEffect(() => {
    const last = previous.current;
    previous.current = { stage, position, completed };
    if (reduce || stage == null || last.stage !== stage || last.position === position ||
        last.completed.size >= completed.size || position < 0 || last.position < 0) {
      walk.setValue(position);
      setWalking(false);
      return;
    }
    walk.setValue(last.position);
    setWalking(true);
    const motion = Animated.timing(walk, { toValue: position, duration: Math.min(1400, 500 * Math.abs(position - last.position)),
      easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    motion.start(({ finished }) => { if (finished) setWalking(false); });
    return () => motion.stop();
  }, [completed, position, reduce, stage, walk]);
  const marker = narrow ? 32 : 46;
  const route = [0, 1, 2, 3, 4, 5];
  return (
    <View style={s.map}>
      {chart && <TravelAtlas {...chart} completed={completed} skin={skin} voice={voice}
        onClose={() => setChart(null)}
        onPlay={(level, secret) => {
          launched.current = { from: level, secret, before: completed };
          setChart(null);
          onPlay(level, secret);
        }} />}
      <View style={s.tabs}>
        {STAGES.map((w) => {
          const done = stageDoneCount(completed, w.index);
          const active = stage === w.index;
          return (
            <Pressable key={w.index} onPress={() => onSelect(w.index)} accessibilityRole="button"
              accessibilityLabel={`Мир ${w.name}, пройдено ${done} из 6`} accessibilityState={{ selected: active }}
              style={({ pressed }) => [s.tab, active && s.active, pressed && s.press]}>
              <View pointerEvents="none">
                <Island index={w.index} width={narrow ? 42 : 50} cloud={false} lit />
                {done === 6 && <Text style={s.check}>✓</Text>}
              </View>
              {!narrow && <Text style={[s.tabName, active && s.selected]} numberOfLines={2}>{w.name}</Text>}
            </Pressable>
          );
        })}
        <Pressable onPress={() => onSelect('all')} accessibilityRole="button" accessibilityLabel="Показать все 30 букв"
          accessibilityState={{ selected: !world }} style={({ pressed }) => [s.tab, !world && s.active, pressed && s.press]}>
          <Text style={[s.tabName, !world && s.selected]}>Все</Text>
        </Pressable>
      </View>
      <View style={s.line}>
        <View style={s.caption}>
          <Text numberOfLines={1} style={[s.title, narrow && { fontSize: 13 }]}>{world ? world.name : 'Все буквы'}</Text>
          <Text style={s.score}>{stage === null ? completed.size : stageDoneCount(completed, stage)}/{levels.length}</Text>
        </View>
        <Pressable onPress={() => { playSfx('click'); ymReachGoal('map_open'); setChart({ initial: stage ?? target.stage }); }}
          accessibilityRole="button" accessibilityLabel="Открыть карту миров" style={({ pressed }) => [s.open, pressed && s.press]}>
          <AtlasIcon size={28} />
          <Text style={s.openLabel}>Карта</Text>
        </Pressable>
      </View>
      <View onLayout={e => setSpan(e.nativeEvent.layout.width)} style={[s.stops, world && { height: rows ? 207 : 192 }]}>
        {world && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox={rows ? '0 0 300 207' : '0 0 600 192'} preserveAspectRatio="none">
              <Path d={rows ? bend : straight} stroke={t.biscuit} strokeWidth={18} fill="none" />
              <Path d={rows ? bend : straight} stroke={t.parchment} strokeWidth={13} fill="none" />
              <Path d={rows ? bend : straight} stroke={t.accentDeepOrange} strokeWidth={3} strokeDasharray="4 7" strokeLinecap="round" fill="none" />
            </Svg>
          </View>
        )}
        {levels.map((level, i) => {
          const done = completed.has(level.slug);
          const selected = target.slug === level.slug;
          const art = WORD_ART[level.slug];
          const rating = stars[level.slug] ?? 0;
          const x = rows && i >= 3 ? 5 - i : i;
          const y = rows ? (i < 3 ? 45 : 148) : (i % 2 ? 42 : 74);
          return (
            <Pressable key={level.slug} onPress={() => onPlay(level)} accessibilityRole="button"
              accessibilityLabel={`${level.letter} — ${level.word}${level.hasDog ? ', с пёсиком' : ''}${done ? ', звёзд ' + rating : ''}`}
              style={({ pressed }) => [s.stop, { width: narrow ? '33.333%' : '16.666%' },
                world ? { position: 'absolute', top: y - diameter / 2, left: `${100 * x / (rows ? 3 : 6)}%` } : { marginVertical: 8 },
                pressed && s.press]}>
              <View style={[s.coin, done && s.complete, selected && s.next, { width: diameter, height: diameter }]}>
                {art?.image ? <Image source={art.image} resizeMode="contain" style={s.art} accessible={false} />
                  : <BadgeIcon symbol={art?.emoji ?? '⭐'} size={diameter * 0.53} />}
                <View style={[s.badge, { backgroundColor: LETTER_TINT[level.letter] }]}>
                  <Text style={[s.letter, { color: LETTER_INK[level.letter] }]}>{level.letter}</Text>
                </View>
                {level.hasDog && <PupPin />}
                {done && <View style={s.rating}><StarMeter value={Math.max(1, Math.min(4, rating))} size={13} label={`Звёзды: ${rating} из 4`} /></View>}
              </View>
              <Text style={[s.label, narrow && { fontSize: 13 }, selected && s.now]}>{level.word}</Text>
            </Pressable>
          );
        })}
        {world && !!span && position >= 0 && !chart && <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: 0, left: 0, transform: [
            { translateX: walk.interpolate({ inputRange: route, outputRange: route.map(i =>
              ((rows && i >= 3 ? 5 - i : i) + 0.5) * span / (rows ? 3 : 6) - marker * 0.5 - diameter * 0.41) }) },
            { translateY: walk.interpolate({ inputRange: route, outputRange: route.map(i =>
              (rows ? i < 3 ? 45 : 148 : i % 2 ? 42 : 74) + diameter * 0.1) }) },
          ],
        }}>
          <AdventureSprite kind="cat" skin={skin} size={marker} reduceMotion={reduce || !walking} state={walking ? 'run' : 'idle'} />
        </Animated.View>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  map: { width: '100%', alignItems: 'center', gap: 10 },
  tabs: { flexDirection: 'row', gap: 4, width: '100%', maxWidth: 810, justifyContent: 'center' },
  tab: { flex: 1, minWidth: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.parchment, borderRadius: SIZES.radiusMd, borderColor: t.biscuit, borderBottomWidth: 4, paddingVertical: 3, ...SIZES.shadowSm },
  active: { backgroundColor: t.lagoon, borderColor: t.lagoonEdge },
  check: { position: 'absolute', top: 0, right: 0, backgroundColor: t.softMint, color: t.grass,
    fontSize: 13, fontWeight: '900', paddingHorizontal: 3, borderRadius: SIZES.radiusRound },
  tabName: { fontWeight: '800', color: t.lagoonEdge, fontSize: 13, textAlign: 'center' },
  selected: { color: t.surface },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%' },
  open: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10,
    backgroundColor: t.brightGold, borderRadius: SIZES.radiusLg, borderBottomWidth: 4, borderColor: t.toffee, ...SIZES.shadowMd },
  openLabel: { fontSize: 15, fontWeight: '900', color: t.cocoa },
  caption: { flexDirection: 'row', gap: 9, flexShrink: 1, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: SIZES.radiusRound, backgroundColor: t.lagoonEdge },
  title: { color: t.surface, fontWeight: '900', fontSize: 16, flexShrink: 1 },
  score: { fontWeight: '900', color: t.brightGold },
  stops: { flexDirection: 'row', width: '100%', flexWrap: 'wrap' },
  stop: { alignItems: 'center', gap: 4 },
  coin: { backgroundColor: t.parchment, borderColor: t.surface, borderWidth: 4, borderBottomWidth: 7,
    borderBottomColor: t.biscuit, borderRadius: SIZES.radiusRound, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowLg },
  next: { borderColor: t.honey, borderBottomColor: t.toffee, backgroundColor: t.brightGold, ...SIZES.glowStar },
  complete: { backgroundColor: t.softMint, borderBottomColor: t.lagoon },
  art: { width: '100%', height: '100%', borderRadius: SIZES.radiusRound },
  badge: { position: 'absolute', left: -9, top: -5, borderWidth: 2, borderColor: t.surface, borderRadius: SIZES.radiusRound,
    width: 31, height: 31, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  letter: { fontSize: 20, fontWeight: '900' },
  dog: { position: 'absolute', right: -7, top: -6 },
  rating: { position: 'absolute', bottom: -7, paddingVertical: 1,
    backgroundColor: t.lagoonEdge, paddingHorizontal: 4, borderRadius: SIZES.radiusSm },
  label: { fontSize: 16, fontWeight: '800', color: t.lagoonEdge, backgroundColor: t.frosted,
    borderRadius: SIZES.radiusRound, paddingHorizontal: 7, paddingVertical: 2 },
  now: { color: t.cocoa, backgroundColor: t.brightGold },
  press: { transform: [{ scale: 0.94 }] },
});
