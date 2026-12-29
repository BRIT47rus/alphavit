import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { LEVELS } from '../../data/levels';
import { EPISODES, WORLDS } from '../../data/expedition';
import { journeyTrail, type Journey, type Trail } from '../../utils/journeyPlan';
import { Emblem, PALETTES } from '../expedition/Scapes';
import PlayIcon from '../maze/PlayIcon';
import { Island } from './IslandArt';

export type Region = 'classic' | 'extra' | 'tasks';
const pages = [['classic', 'Азбука', 'book'], ['extra', 'Новые миры', 'spark'], ['tasks', 'Задания', 'medal']] as const;

export function JourneyTabs({ current, onChoose, tight }: { current: Region; onChoose: (region: Region) => void; tight?: boolean }) {
  const { width } = useWindowDimensions();
  const tiny = width < 380 || tight;
  return <View style={[s.tabs, { paddingHorizontal: tiny ? 5 : 10 }, tight && { paddingBottom: 0 }]}>
    {pages.map(([key, title, icon]) => <Pressable key={key} accessibilityRole="button"
      accessibilityLabel={'Карта. ' + title} accessibilityState={{ selected: current === key }} onPress={() => onChoose(key)}
      style={({ pressed }) => [s.page, key === 'extra' && { flex: 1.24 }, current === key && s.active, pressed && s.press]}>
      {!tiny && <PlayIcon kind={icon} size={23} />}
      <Text numberOfLines={1} style={[s.bold, tiny && { fontSize: 13 }, current === key && s.brown]}>{title}</Text>
    </Pressable>)}
  </View>;
}

const familiar = ['Поляна', 'Лес', 'Конфеты', 'Космос', 'Замок'];
function display(id: number) {
  const extra = id > 30;
  const word = extra ? EPISODES[id - 31]!.word : LEVELS[id - 1]!.word;
  const stage = Math.floor((id - 1) / 6);
  return { word, stage, title: extra ? WORLDS[stage - 5]!.short : familiar[stage] };
}

function Stamp({ index, size, owned }: { index: number; size: number; owned: boolean }) {
  const height = size * 0.91;
  return <View style={[s.stamp, { width: size, height, opacity: owned ? 1 : 0.56 }]}>
    <View style={{ backgroundColor: owned ? t.brightGold : t.shell, width: size * 0.86, height: height * 0.84,
      alignItems: 'center', justifyContent: 'center' }}>
      {index < 5
        ? <Island width={size * 0.86} index={index} lit cloud={false} />
        : <Emblem size={height * 0.88} world={index - 5} />}
    </View>
    {owned && <View style={s.seal}><PlayIcon kind="check" size={size < 40 ? 14 : 18} /></View>}
  </View>;
}

/** Конверты открывают те же уровни, которые доступны на карте. Награду
 * выдаёт сохранение победы, поэтому возвращаться за ней не обязательно. */
function Mission({ trail, width, onPlay }: { trail: Trail; width: number; onPlay: (id: number) => void }) {
  const daily = trail.period === 'day';
  const narrow = width < 340;
  const tight = width < 295;
  const word = trail.prize < 5 ? familiar[trail.prize] : WORLDS[trail.prize - 5]!.short;
  return <View style={[s.card, { width }, trail.complete && s.earned]}>
    <View style={s.row}>
      <Stamp size={44} index={trail.prize} owned={trail.complete} />
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{daily ? 'Сегодня' : 'На этой неделе'}</Text>
        <Text style={s.note}>{trail.complete ? 'Получена марка' : 'Выиграй марку'} «{word}»</Text>
      </View>
      <Text style={s.progress}>{trail.done.length}/{trail.levels.length}</Text>
    </View>
    <View style={s.quests}>
      {trail.levels.map(id => {
        const { word: label, stage, title } = display(id);
        const done = trail.done.includes(id);
        return <Pressable key={id} accessibilityRole="button"
          accessibilityLabel={`${daily ? 'Задание дня' : 'Задание недели'}, уровень ${id}, ${label}${done ? ', пройден' : ''}`}
          onPress={() => onPlay(id)} style={({ pressed }) => [s.level, done && s.complete, pressed && s.press]}>
          {stage < 5 ? <Island index={stage} width={tight ? 23 : narrow ? 32 : 46} lit cloud={false} /> :
            <Emblem world={stage - 5} size={tight ? 21 : narrow ? 27 : 36} />}
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={s.sub}>{title} · {id}</Text>
            <Text numberOfLines={1} style={[s.bold, { fontSize: tight ? 11 : narrow ? 12 : 14 }]}>{label}</Text>
          </View>
          <PlayIcon kind={done ? 'check' : 'play'} size={tight ? 15 : 18} />
        </Pressable>;
      })}
    </View>
  </View>;
}

export function JourneyBook({ book, onPlay }: { book: Journey; onPlay: (level: number) => void }) {
  const area = useSafeAreaInsets();
  const width = useWindowDimensions().width - area.left - area.right;
  const split = width >= 540;
  const card = Math.min(425, Math.floor((width - (split ? 30 : 18)) / (split ? 2 : 1)));
  const total = book.stamps.filter(n => n > 0).length;
  const shelf = card * (split ? 2 : 1) + (split ? 8 : 0);
  const size = Math.min(65, Math.floor((shelf - 38) / 10));
  const count = book.stamps.reduce((a, b) => a + b, 0);
  return <ScrollView style={s.book} contentContainerStyle={s.paper} showsVerticalScrollIndicator={false}>
    <View style={[s.columns, split && s.split]}>
      <Mission trail={journeyTrail(book, 'day')} width={card} onPlay={onPlay} />
      <Mission trail={journeyTrail(book, 'week')} width={card} onPlay={onPlay} />
    </View>
    <View style={[s.card, { width: shelf }]}>
      <View style={s.row}>
        <PlayIcon kind="book" size={25} />
        <Text style={[s.title, { flex: 1 }]}>Марки миров</Text>
        <Text style={s.progress}>{total}/10</Text>
      </View>
      <View style={s.collection} accessibilityLabel={'Собрано разных марок ' + total + ' из десяти'}>
        {book.stamps.map((n, i) => <Stamp key={i} size={size} index={i} owned={n > 0} />)}
      </View>
      <Text style={s.note}>{count > 0 ? 'Всего марок ' + count + '. ' : ''}Задания дня меняются в полночь, недели — по понедельникам.</Text>
    </View>
  </ScrollView>;
}

export function FarIsland({ index, width }: { index: number; width: number }) {
  const destination = index < 5;
  const colors = PALETTES[index] ?? PALETTES[0];
  const height = width * 0.63;
  return <View style={{ width, height, alignItems: 'center' }}>
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} viewBox="0 0 160 101">
      <Ellipse cx="80" cy="79" rx="76" ry="19" fill={t.lagoon} opacity={0.28} />
      <Ellipse cx="80" cy="70" rx="72" ry="22" fill={colors[2]} stroke={t.surface} strokeWidth={4} />
      <Ellipse cx="80" cy="63" rx="71" ry="21" fill={colors[1]} stroke={colors[2]} strokeWidth={2} />
      <Path d="M22 65Q26 73 60 76M110 75Q134 70 138 65" fill="none" stroke={t.surface} strokeWidth="3" strokeLinecap="round" />
      {[20, 128].map(x => <Circle key={x} cx={x} cy={x < 100 ? 57 : 63} r="5" fill={t.brightGold} />)}
    </Svg>
    <View style={{ position: 'absolute', top: -height * 0.03 }}>
      {destination ? <Emblem world={index} size={height * 0.85} /> : <PlayIcon kind="medal" size={height * 0.78} />}
    </View>
    {destination && <View style={{ position: 'absolute', right: width * 0.12, top: height * 0.27 }}>
      <Emblem world={index} kind="bonus" size={height * 0.42} />
    </View>}
  </View>;
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 5, width: '100%', maxWidth: 760, paddingBottom: 5 },
  page: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44,
    backgroundColor: t.surface, borderRadius: SIZES.radiusMd, borderWidth: 2, borderBottomWidth: 4, borderColor: t.borderWarm },
  active: { backgroundColor: t.honey, borderColor: t.toffee },
  bold: { color: t.lagoonEdge, fontWeight: '900', fontSize: 15 },
  brown: { color: t.cocoa },
  press: { opacity: 0.76 },
  book: { width: '100%', backgroundColor: t.iceBlue },
  paper: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, gap: 8 },
  columns: { gap: 8 },
  split: { flexDirection: 'row', alignItems: 'center' },
  card: { backgroundColor: t.parchment, borderRadius: SIZES.radiusLg, padding: 9, gap: 9, ...SIZES.shadowSm },
  earned: { backgroundColor: t.softMint },
  row: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  stamp: { alignItems: 'center', justifyContent: 'center', backgroundColor: t.surface, borderColor: t.toffee, borderWidth: 1, borderStyle: 'dashed' },
  seal: { position: 'absolute', bottom: -3, right: -3, backgroundColor: t.softMint, borderRadius: SIZES.radiusRound },
  title: { color: t.cocoa, fontWeight: '900', fontSize: 16 },
  note: { color: t.lagoonEdge, fontSize: 12, fontWeight: '600' },
  sub: { color: t.lagoonEdge, fontWeight: '600', fontSize: 11 },
  progress: { backgroundColor: t.brightGold, color: t.cocoa, paddingHorizontal: 8, lineHeight: 27, fontSize: 14, fontWeight: '900', borderRadius: SIZES.radiusSm },
  quests: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6 },
  level: { backgroundColor: t.shell, borderRadius: SIZES.radiusMd, minHeight: 49, width: '49%', alignItems: 'center',
    flexDirection: 'row', gap: 2, paddingHorizontal: 4, borderWidth: 2, borderBottomWidth: 4, borderColor: t.borderWarm },
  complete: { backgroundColor: t.softMint, borderColor: t.accentGreen },
  collection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
