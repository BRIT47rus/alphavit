import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { KITTENS, PAW_LIMIT } from '../../data/kittenCollection';
import { dailyLevel } from '../../data/levels';
import { useCatCoat, saveCatCoat } from '../../utils/catCoat';
import { playSfx } from '../../utils/sounds';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';
import AdventureSprite from '../maze/AdventureSprite';
import RoomIcon from './RoomIcon';

type Props = {
  paws: number;
  today: boolean;
  hint: string;
  setHint: (text: string) => void;
  onDaily: () => void;
};

function Stamp({ earned }: { earned: boolean }) {
  const color = earned ? t.lagoonEdge : t.borderWarm;
  return (
    <Svg width={23} height={23} viewBox="0 0 32 32" style={{ pointerEvents: 'none' }}>
      {[0, 1, 2, 3].map(i => <Ellipse key={i} cx={4 + i * 8} cy={i === 0 || i === 3 ? 13 : 7}
        rx={3.5} ry={5} fill={color} />)}
      <Path d="M5 24Q7 19 13 15Q16 13 19 15Q25 19 27 24Q29 32 16 28Q3 32 5 24Z" fill={color} />
    </Svg>
  );
}

export default function KittenFriends({ paws, today, hint, setHint, onDaily }: Props) {
  const coat = useCatCoat();
  const daily = dailyLevel();
  const complete = paws >= PAW_LIMIT;
  return <>
    <View style={s.progress} accessibilityRole="progressbar" accessibilityLabel="Лапки за лабиринты дня"
      accessibilityValue={{ min: 0, max: PAW_LIMIT, now: paws }}>
      {Array.from({ length: PAW_LIMIT }, (_, i) => <Stamp key={i} earned={paws > i} />)}
      <Text style={s.name}>{paws}/{PAW_LIMIT}</Text>
    </View>
    <View style={s.row}>
      {KITTENS.map(({ id, label, paws: goal }) => {
        const selected = id === coat;
        const locked = paws < goal;
        return <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected }}
          accessibilityLabel={locked ? `${label}, нужно лапок ${goal}` : `Выбрать котёнка ${label}`}
          style={({ pressed }) => [s.tile, selected && s.selected, pressed && s.pressed]}
          onPress={() => {
            if (locked) {
              playSfx('click');
              setHint(`${label} · лапки ${paws}/${goal}`);
            } else {
              playSfx('pet');
              setHint(`${label} идёт с тобой!`);
              void saveCatCoat(id);
            }
          }}>
          <AdventureSprite kind="cat" size={50} coat={id} state={selected ? 'happy' : 'idle'} reduceMotion />
          {locked && <View style={s.lock} pointerEvents="none">
            <RoomIcon kind="lock" size={17} /><Text style={s.name}>{goal}</Text>
          </View>}
          {selected && <Text style={s.tick}>✓</Text>}
          <Text style={s.name}>{label}</Text>
        </Pressable>;
      })}
    </View>
    <Text style={s.name} accessibilityLiveRegion="polite">
      {hint || (complete ? 'Вся семья в сборе!' : today ? 'Лапка за сегодня получена!' : 'За лабиринт дня получишь лапку')}
    </Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Лабиринт дня. ${daily.word}`} onPress={onDaily}
      style={({ pressed }) => [s.action, pressed && s.pressed]}>
      <RoomIcon kind={today || complete ? 'star' : 'gift'} size={26} />
      <Text style={s.play}>{today ? 'Ещё раз' : 'Играть'} · {daily.word}</Text>
    </Pressable>
  </>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5 },
  progress: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  tile: { flex: 1, alignItems: 'center', borderRadius: SIZES.radiusMd, backgroundColor: t.surface,
    paddingVertical: 3, borderWidth: 2, borderColor: t.shell },
  selected: { backgroundColor: t.brightGold, borderColor: t.lagoon },
  name: { color: t.lagoonEdge, fontWeight: '800', textAlign: 'center', fontSize: 13 },
  tick: { position: 'absolute', top: 0, right: 4, fontSize: 17, fontWeight: '900', color: t.lagoonEdge },
  lock: { position: 'absolute', top: 1, right: 1, flexDirection: 'row', gap: 1, paddingHorizontal: 2,
    alignItems: 'center', backgroundColor: t.parchment, borderRadius: SIZES.radiusSm },
  action: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center',
    backgroundColor: t.honey, borderBottomWidth: 4, borderColor: t.toffee, minHeight: 46, borderRadius: SIZES.radiusRound },
  play: { fontWeight: '900', color: t.cocoa, fontSize: 16 },
  pressed: { opacity: 0.75 },
});
