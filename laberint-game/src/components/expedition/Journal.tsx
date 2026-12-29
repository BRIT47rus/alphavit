import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EPISODES, MODES, WORLDS, type Mode, type Progress } from '../../data/expedition';
import { CRITTER_HINTS } from '../../utils/critters';
import { useReduceMotion } from '../../utils/motion';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import PlayIcon, { type PlayGlyph } from '../maze/PlayIcon';
import Companion from './Critters';
import { Emblem, PALETTES } from './Scapes';
import { ExtraIcon, MORE, type Extra } from './ExtraGames';

const variants = [
  ['hide', 'camp'], ['rescue', 'heart'], ['mini', 'spark'], ['custom', 'book'],
] as const;

export function Action({ name, label, onPress, gold, icon, wide, selected, symbol }: {
  name: string; label?: string; onPress: () => void; gold?: boolean; icon?: PlayGlyph; wide?: boolean; selected?: boolean;
  symbol?: Extra;
}) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={name}
    accessibilityState={selected === undefined ? undefined : { selected }}
    style={({ pressed }) => [styles.action, wide && styles.wide, (gold || selected) && styles.gold, pressed && styles.pressed]}>
    {symbol ? <ExtraIcon kind={symbol} size={26} /> : icon && <PlayIcon kind={icon} size={22} />}
    {label !== '' && <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.actionText}>{label ?? name}</Text>}
  </Pressable>;
}

type Props = {
  id: number; width: number; height: number; progress: Progress; choose: (n: number) => void; start: (m: Mode) => void;
  extra: boolean; flip: () => void;
};

export default function Journal({ id, width, height, progress, choose, start, extra, flip }: Props) {
  const { world, part, word } = EPISODES[id - 1]!;
  const location = WORLDS[world]!;
  const still = useReduceMotion();
  const wide = width >= 542 && width > height;
  const compact = (wide && height < 450) || (!wide && height < 610);
  const cover = Math.min(wide ? width * 0.47 - 9 : width - 18, 455);
  const dock = Math.min(wide ? width * 0.53 - 20 : width - 18, 436);
  const art = compact ? 43 : Math.min(72, Math.floor(cover * 0.215));
  const worldSize = Math.max(44, Math.floor((cover - 32) / 5));
  const icon = Math.min(worldSize - 7, 48);
  const finished = progress.won.filter(n => n > world * 6 && n <= world * 6 + 6).length;
  return <ScrollView contentContainerStyle={[styles.wrap, wide && styles.across]} showsVerticalScrollIndicator={false}>
    <View style={[styles.paper, { width: cover, gap: compact ? 4 : 7 }]}>
      <View style={styles.spread}>
        {WORLDS.map((v, i) => <Pressable key={v.short} accessibilityRole="button" accessibilityLabel={'Мир ' + v.title}
          accessibilityState={{ selected: world === i }}
          onPress={() => choose(progress.won.filter(n => n > i * 6 && n <= i * 6 + 6).length === 6 ? i * 6 + 1 :
            EPISODES.find(p => p.world === i && !progress.won.includes(p.id))!.id)}
          style={({ pressed }) => [styles.island, { width: worldSize, backgroundColor: PALETTES[i]![0] },
            world === i && styles.current, pressed && styles.pressed]}>
          <Emblem size={icon} world={i} />
          <Text style={styles.cap}>{v.short}</Text>
        </Pressable>)}
      </View>
      <View style={styles.spread}>
        {extra ? <ExtraIcon kind="duo" size={art} /> :
          <Companion world={world} size={art} happy={finished === 6} reduceMotion={still} />}
        <View style={styles.stack}>
          <Text style={styles.head} numberOfLines={2}>{location.title}</Text>
          <Text style={styles.desc}>{extra ? 'Ищи клады, запоминай путь или сыграй с другом!' :
            finished === 6 ? 'Награда мира — ' + location.prize : location.intro}</Text>
        </View>
      </View>
      <View style={[styles.line, { backgroundColor: PALETTES[world]![0] }]}>
        {extra ? <ExtraIcon kind="endless" size={31} /> : <Emblem kind="bonus" size={31} world={world} />}
        <Text style={[styles.desc, { flex: 1 }]}>{extra ? progress.voyage ?
          'Продолжай путешествие с острова ' + progress.voyage.lap : 'В бесконечном путешествии каждый остров новый.' : location.help}</Text>
      </View>
      {!compact && <Text style={styles.desc}>{extra ? 'В игре вдвоём передавай ход после каждой буквы.' : CRITTER_HINTS[world]}</Text>}
    </View>
    <View style={{ width: dock, gap: compact ? 5 : 8 }}>
      <View style={styles.spread}>
        {Array.from({ length: 6 }, (_, index) => {
          const n = world * 6 + index + 1;
          const won = progress.won.includes(n);
          return <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: n === id }}
            accessibilityLabel={'Глава ' + n + ', ' + EPISODES[n - 1]!.word} onPress={() => choose(n)}
            style={({ pressed }) => [styles.part, won && styles.passed, n === id && styles.current, pressed && styles.pressed]}>
            <Text style={styles.head}>{index + 1}</Text>
            {won && <View style={styles.badge}><PlayIcon kind="check" size={16} /></View>}
          </Pressable>;
        })}
      </View>
      <Action icon="play" gold name={'Начать приключение ' + id + ', ' + word} label={'Играть   ' + part + ' · ' + word} onPress={() => start('story')} />
      <View style={[styles.paper, { gap: 5, paddingVertical: compact ? 5 : 8 }]}>
        <View style={styles.extra}>
          {extra ? MORE.map(([mode, title]) => {
            const done = progress.badges.includes(mode + '-' + id);
            return <View style={{ width: '49%' }} key={mode}>
              <Action name={MODES[mode]} label={title} symbol={mode} onPress={() => start(mode)} />
              {done && <View pointerEvents="none" style={styles.badge}><PlayIcon kind="check" size={16} /></View>}
            </View>;
          }) : variants.map(([mode, glyph]) => {
            const done = progress.badges.includes(mode + '-' + id);
            return <View style={{ width: '49%' }} key={mode}>
              <Action name={MODES[mode]} label={mode === 'mini' && dock < 340 ? 'Малышам' : undefined} icon={done ? 'check' : glyph} onPress={() => start(mode)} />
            </View>;
          })}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={extra ? 'К первым играм' : 'Ещё 4 игры'}
          onPress={flip} style={({ pressed }) => [styles.switcher, pressed && styles.pressed]}>
          {extra && <View style={{ transform: [{ rotate: '180deg' }] }}><PlayIcon kind="arrow" size={21} /></View>}
          <Text style={styles.minor}>{extra ? 'К первым играм' : 'Ещё 4 игры'}</Text>
          <View style={[styles.dot, !extra && styles.chosen]} /><View style={[styles.dot, extra && styles.chosen]} />
          {!extra && <PlayIcon kind="arrow" size={21} />}
        </Pressable>
      </View>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 9, paddingVertical: 6 },
  across: { flexDirection: 'row' },
  paper: { backgroundColor: t.parchment, padding: 8, borderRadius: SIZES.radiusLg, ...SIZES.shadowMd },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  line: { flexDirection: 'row', alignItems: 'center', borderRadius: SIZES.radiusSm, padding: 4, gap: 6 },
  extra: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', rowGap: 5 },
  island: { minHeight: 44, alignItems: 'center', borderRadius: SIZES.radiusMd, borderWidth: 2, borderColor: t.shell, paddingVertical: 3 },
  cap: { fontWeight: '800', color: t.lagoonEdge, fontSize: 11 },
  stack: { flex: 1, gap: 2 },
  head: { fontWeight: '900', color: t.cocoa, fontSize: 17, textAlign: 'center' },
  desc: { fontSize: 13, lineHeight: 16, color: t.lagoonEdge, textAlign: 'center', fontWeight: '600' },
  minor: { color: t.lagoonEdge, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  switcher: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: t.surfaceLight, borderRadius: SIZES.radiusMd },
  dot: { width: 9, height: 9, backgroundColor: t.biscuit, borderRadius: SIZES.radiusRound },
  chosen: { width: 18, backgroundColor: t.lagoon },
  part: { width: '15%', minWidth: 44, height: 45, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.parchment, borderRadius: SIZES.radiusMd, borderWidth: 3, borderColor: t.biscuit, ...SIZES.shadowSm },
  passed: { backgroundColor: t.softMint, borderColor: t.grass },
  current: { backgroundColor: t.brightGold, borderColor: t.toffee },
  badge: { position: 'absolute', right: -3, top: -4, backgroundColor: t.softMint, borderRadius: SIZES.radiusRound },
  action: { minHeight: 45, minWidth: 44, borderRadius: SIZES.radiusMd, borderWidth: 2, borderBottomWidth: 4,
    gap: 4, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', backgroundColor: t.shell, borderColor: t.borderWarm },
  wide: { flex: 1 },
  gold: { backgroundColor: t.honey, borderColor: t.toffee },
  actionText: { flexShrink: 1, textAlign: 'center', fontWeight: '900', fontSize: 14, color: t.cocoa },
  pressed: { opacity: 0.74 },
});
