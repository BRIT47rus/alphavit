import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { goal, type Board, type Turn } from '../../utils/expedition';
import AdventureSprite from '../maze/AdventureSprite';
import PlayIcon from '../maze/PlayIcon';

export const MORE = [
  ['treasure', 'Сокровища'], ['memory', 'На память'],
  ['endless', 'Без конца'], ['duo', 'Вдвоём'],
] as const;
export type Extra = typeof MORE[number][0];
export const cats = ['ginger', 'smoke'] as const;
const names = ['Рыжик', 'Дымок'];

/** Стрелки остаются между клетками, цифры и котик видны целиком. */
export function RouteArrows({ b, s, cell }: { b: Board; s: Turn; cell: number }) {
  const route = [s.cat, ...b.goals.slice(s.count), b.end];
  return <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <Svg width={b.width * cell} height={b.height * cell} viewBox={`0 0 ${b.width * 50} ${b.height * 50}`}>
      {route.slice(1).map((to, i) => {
        const from = route[i]!;
        const x = ((from % b.width) + (to % b.width) + 1) * 25;
        const y = (Math.floor(from / b.width) + Math.floor(to / b.width) + 1) * 25;
        const degrees = to === from + 1 ? 0 : to === from - 1 ? 180 : to > from ? 90 : -90;
        return <Path key={from} d="M-9 -3H-2V-7L9 0 -2 7V3H-9Z" fill={t.honey} stroke={t.cocoa}
          strokeWidth="1.7" strokeLinejoin="round" transform={`translate(${x} ${y}) rotate(${degrees})`} />;
      })}
    </Svg>
  </View>;
}

export function ExtraIcon({ kind, size }: { kind: Extra | 'empty' | 'hidden' | 'gem'; size: number }) {
  if (kind === 'duo') return <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center' }}>
    {cats.map((coat, i) => <View key={coat} style={{ position: 'absolute', top: i * size * 0.19, left: i * size * 0.34 }}>
      <AdventureSprite size={size * 0.76} reduceMotion coat={coat} kind="cat" />
    </View>)}
  </View>;
  return <Svg width={size} height={size} viewBox="0 0 42 42">
    <G strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" stroke={t.cocoa}>
      {kind === 'treasure' && <>
        <Rect x="4" y="12" width="34" height="24" rx="4" fill={t.toffee}/>
        <Path d="M4 20V14Q4 6 13 6H29Q38 6 38 14V20Z" fill={t.accentOrange}/>
        <Path d="M10 8V35M31 8V35" stroke={t.honey} strokeWidth="4"/>
        <Rect x="3" y="18" width="36" height="6" rx="2" fill={t.honey}/>
        <Rect x="16" y="16" width="10" height="12" rx="3" fill={t.brightGold}/>
        <Path d="M21 21V24"/>
      </>}
      {kind === 'hidden' && <>
        <Path d="M3 32Q8 23 14 25Q21 15 28 24Q35 24 39 32Z" fill={t.biscuit} />
        <Path d="M16 12C15 4 28 4 27 11Q27 14 21 17V19M21 23V24" fill="none" strokeWidth="4"/>
        <Path d="M11 29H14M27 27H30" stroke={t.toffee}/>
      </>}
      {kind === 'empty' && <>
        <Path d="M4 27Q10 19 21 19T38 27Q34 34 21 34T4 27Z" fill={t.biscuit} />
        <Path d="M12 27H30" />
      </>}
      {kind === 'gem' && <>
        <Path d="M3 16 11 6H31L39 16 21 36Z" fill={t.accentCyan} stroke={t.lagoonEdge}/>
        <Path d="M11 6 15 16 21 34 27 16 31 6M4 16H38" stroke={t.lagoon} fill="none" />
        <Path d="M15 15 21 7 27 15Z" stroke={t.iceBlue} fill={t.surface}/>
      </>}
      {kind === 'memory' && <>
        <Path d="M2 21Q21 -5 40 21Q21 47 2 21Z" fill={t.surface} stroke={t.lagoonEdge} />
        <Circle cx="21" cy="21" r="10" fill={t.accentCyan} stroke={t.lagoonEdge}/>
        <Circle cx="21" cy="21" r="5" fill={t.lagoonEdge} stroke="none"/>
        <Circle cx="18" cy="17" r="2.5" fill={t.surface} stroke="none"/>
        <Path d="M21 3V6M9 6 11 9M33 6 31 9" stroke={t.lagoonEdge} />
      </>}
      {kind === 'endless' && <G fill="none">
        <Path d="M21 21C0 -10 -4 52 21 21S46 52 21 21" strokeWidth="9" stroke={t.boardMaterials.castle[2]}/>
        <Path d="M21 21C0 -10 -4 52 21 21S46 52 21 21" strokeWidth="5" stroke={t.accentRose}/>
        <Path d="M15 15 21 21 15 27" stroke={t.brightGold} strokeWidth="3" />
      </G>}
    </G>
  </Svg>;
}

export function TreasurePanel({ s }: { s: Turn }) {
  return <View style={styles.row}>
    <ExtraIcon kind="treasure" size={40} />
    {[0, 1, 2].map(n => <View key={n} style={[styles.slot, n < s.count && styles.unlocked]}>
      {n < s.count ? <ExtraIcon kind="gem" size={28} /> : <Text style={styles.label}>?</Text>}
    </View>)}
  </View>;
}

export function MemoryPanel({ s, b, preview }: { s: Turn; b: Board; preview: boolean }) {
  const size = b.goals.length + 1;
  return <View style={styles.memory}>
    <View style={styles.row}>
      <ExtraIcon size={34} kind="memory" />
      <Text style={styles.label}>{preview ? 'Запомни путь' : 'Шаг ' + (s.count + 1) + ' из ' + size}</Text>
    </View>
    <View style={styles.track}>
      {Array.from({ length: size }, (_, i) => <View key={i} style={[styles.beat, i < s.count && styles.visited]} />)}
    </View>
  </View>;
}

export function DuoPanel({ s, b }: { s: Turn; b: Board }) {
  const player = s.pair!.player;
  const target = goal(b, s);
  const atStar = target === b.start || target === b.end;
  return <View style={styles.row} accessibilityLiveRegion="polite">
    <AdventureSprite kind="cat" size={38} reduceMotion coat={cats[player]} />
    <Text style={styles.label}>{names[player]}</Text>
    <PlayIcon kind="arrow" size={18} />
    {atStar ? <PlayIcon kind="star" size={23} /> : <Text style={styles.label}>{b.word[s.count]}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 40, alignItems: 'center', justifyContent: 'center', gap: 5 },
  slot: { width: 33, height: 33, backgroundColor: t.surfaceMuted, borderWidth: 2, borderColor: t.borderWarm,
    borderRadius: SIZES.radiusRound, alignItems: 'center', justifyContent: 'center' },
  unlocked: { backgroundColor: t.brightGold, borderColor: t.honey },
  label: { fontWeight: '900', fontSize: 15, color: t.lagoonEdge },
  memory: { gap: 5, paddingBottom: 6 },
  track: { height: 8, flexDirection: 'row', gap: 2 },
  beat: { flex: 1, height: 8, backgroundColor: t.borderWarm, borderRadius: SIZES.radiusSm },
  visited: { backgroundColor: t.lagoon },
});
