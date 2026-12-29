import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { JOURNEY_SIZE, prizeHint, type HousePrize, type JourneyPrizes, type PrizeSelection } from '../../data/housePrizes';
import { LEVELS } from '../../data/levels';
import { EPISODES } from '../../data/expedition';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import { playSfx } from '../../utils/sounds';
import { ymReachGoal } from '../../utils/metrikaGame';
import Companion from '../expedition/Critters';
import RoomIcon from './RoomIcon';
import { RoomView } from './RoomViews';

export function JourneyMedal({ size }: { size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 64 64" style={{ pointerEvents: 'none' }}>
    <Path d="M25 35L7 55L20 54L24 62L34 44L43 62L47 53L59 55L40 31Z"
      fill={c.rose} stroke={c.ribbon} strokeWidth={3} strokeLinejoin="round" />
    <Circle cx={32} cy={25} r={22} fill={t.honey} stroke={t.toffee} strokeWidth={4} />
    <Path d="M32 9L37 19L49 21L40 29L42 40L32 35L22 40L24 29L15 21L27 19Z"
      fill={t.parchment} stroke={t.toffee} strokeWidth={2} strokeLinejoin="round" />
  </Svg>;
}

type Props = {
  progress: JourneyPrizes;
  selected: PrizeSelection;
  onSelect: (item: HousePrize) => void;
  onPlay: (episode?: number) => void;
  onClose: () => void;
};

export default function JourneyShelf({ progress, selected, onSelect, onPlay, onClose }: Props) {
  const [detail, setDetail] = useState<HousePrize | null>(null);
  const target = detail ?? progress.next;
  const classic = progress.classic;
  const second = progress.total - classic;
  const prompt = target ? prizeHint(target) : 'Все призы открыты!';
  const show = (prize: HousePrize) => {
    const { kind, index, title, count, need } = prize;
    const locked = count < need;
    const chosen = selected[kind] === index;
    const looking = detail?.kind === kind && detail.index === index;
    const label = locked ? 'Как открыть' : kind === 'guest' ? 'Пригласить' : 'Вид из окна';
    return <Pressable key={kind + index} accessibilityRole="button"
      accessibilityState={{ selected: chosen }} accessibilityLabel={`${label}. ${title}`}
      accessibilityHint={locked ? prizeHint(prize) : chosen ? 'Нажми ещё раз, чтобы убрать' : 'Покажи в домике'}
      onPress={() => {
        if (locked) {
          playSfx('click');
          setDetail(looking ? null : prize);
        } else {
          playSfx(chosen ? 'click' : 'bonus');
          setDetail(null);
          onSelect(prize);
        }
        ymReachGoal('house_prize', { kind, index, action: locked ? 'hint' : chosen ? 'remove' : 'select' });
      }}
      style={({ pressed }) => [s.tile, chosen && s.chosen, looking && s.looking, pressed && s.pressed]}>
      <View pointerEvents="none" style={locked && s.faded}>
        {kind === 'guest' ?
          <Companion world={index} size={40} happy={chosen} reduceMotion /> :
          <View style={s.window}>
            <Svg width={39} height={31} viewBox="0 0 180 134" preserveAspectRatio="xMidYMid slice">
              <RoomView index={index} />
            </Svg>
          </View>}
      </View>
      {locked && <View style={s.lock} pointerEvents="none"><RoomIcon kind="lock" size={18} /></View>}
      {chosen && <Text style={s.check}>✓</Text>}
    </Pressable>;
  };
  return <View style={s.shelf}>
    <View style={s.row}>
      <JourneyMedal size={37} />
      <View style={s.progress} accessibilityRole="progressbar"
        accessibilityLabel={`Лабиринты ${classic} из ${LEVELS.length}, путешествие ${second} из ${EPISODES.length}`}
        accessibilityValue={{ now: progress.total, min: 0, max: JOURNEY_SIZE }}>
        <Text style={s.heading}>Уровни · {progress.total}/{JOURNEY_SIZE}</Text>
        <View style={s.row}>
          <View style={s.bar}><View style={[s.earned, { width: `${100 * classic / LEVELS.length}%` }]} /></View>
          <View style={s.bar}><View style={[s.earned, { width: `${100 * second / EPISODES.length}%`, backgroundColor: c.grape }]} /></View>
        </View>
      </View>
      <Pressable accessibilityLabel="Закрыть призы" accessibilityRole="button" onPress={onClose} style={s.close}>
        <Svg width={23} height={23} viewBox="0 0 24 24" style={{ pointerEvents: 'none' }}>
          <Path d="M5 5L19 19M19 5L5 19" fill="none" stroke={t.lagoonEdge} strokeWidth={4} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
    <View style={s.row}>{progress.guests.map(show)}</View>
    <View style={s.row}>{progress.panoramas.map(show)}</View>
    {target ? <Pressable accessibilityLabel={`Играть за приз. ${target.title}`} accessibilityRole="button"
      onPress={() => onPlay(target.episode)}
      style={({ pressed }) => [s.action, pressed && s.pressed]}>
      <Text accessibilityLiveRegion="polite" style={s.prompt}>{prompt}</Text>
      <Svg width={24} height={24} viewBox="0 0 24 24" style={{ pointerEvents: 'none' }}>
        <Path d="M6 3L20 12L6 21Z" stroke={t.cocoa} strokeWidth={3} fill={t.cocoa} strokeLinejoin="round" />
      </Svg>
    </Pressable> : <View style={s.action}>
      <RoomIcon kind="star" size={28} /><Text style={s.prompt}>{prompt}</Text>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  shelf: { gap: 7 },
  row: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  progress: { flex: 1, gap: 4, paddingHorizontal: 4 },
  bar: { height: 8, flex: 1, backgroundColor: t.surfaceMuted, overflow: 'hidden', borderRadius: SIZES.radiusRound },
  earned: { height: '100%', backgroundColor: c.iris, borderRadius: SIZES.radiusRound },
  heading: { color: t.lagoonEdge, textAlign: 'center', fontWeight: '900', fontSize: 16 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: t.shell, borderRadius: SIZES.radiusRound },
  tile: { minWidth: 44, flex: 1, height: 55, borderWidth: 2, borderBottomWidth: 4, backgroundColor: t.surface, borderColor: t.biscuit,
    borderRadius: SIZES.radiusMd, alignItems: 'center', justifyContent: 'center', ...SIZES.shadowSm },
  lock: { position: 'absolute', right: -2, bottom: -3, backgroundColor: t.parchment, borderRadius: SIZES.radiusRound },
  check: { position: 'absolute', right: -2, bottom: -3, width: 18, lineHeight: 18, backgroundColor: t.lagoonEdge, color: t.surface,
    borderRadius: SIZES.radiusRound, fontWeight: '900', overflow: 'hidden', textAlign: 'center' },
  looking: { backgroundColor: t.shell, borderColor: t.lagoon },
  chosen: { backgroundColor: t.brightGold, borderColor: t.lagoon },
  window: { borderWidth: 2, borderColor: t.toffee, overflow: 'hidden', borderTopLeftRadius: SIZES.radiusLg,
    borderTopRightRadius: SIZES.radiusLg, borderBottomLeftRadius: SIZES.radiusSm, borderBottomRightRadius: SIZES.radiusSm },
  action: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
    borderBottomWidth: 4, borderColor: t.toffee, backgroundColor: t.honey, minHeight: 47, paddingHorizontal: 9 },
  prompt: { color: t.cocoa, fontWeight: '900', fontSize: 15, textAlign: 'center', flexShrink: 1 },
  faded: { opacity: 0.62 },
  pressed: { opacity: 0.74 },
});
