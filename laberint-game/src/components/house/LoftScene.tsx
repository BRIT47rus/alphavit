import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { LOFT_ITEMS, type Loft } from '../../data/garden';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';
import { playSfx } from '../../utils/sounds';
import { LoftItem } from './YardArt';

const cols = [0.18, 0.5, 0.82];
const rows = [0.305, 0.56];
const points = rows.flatMap(y => cols.map(x => ({ x, y })));

function Item({ width, slot, picked, room, item, onTap, onDrop }: {
  width: number;
  slot: number;
  picked: boolean;
  room: Loft;
  item: number;
  onTap: () => void;
  onDrop: (slot: number) => void;
}) {
  const size = width * 0.24;
  const point = points[slot]!;
  const offset = useRef(new Animated.ValueXY()).current;
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [raised, setRaised] = useState(false);
  const reset = () => {
    origin.current = null;
    setRaised(false);
    offset.setValue({ x: 0, y: 0 });
  };
  const drag = (event: GestureResponderEvent) => {
    if (!origin.current) return;
    const dx = event.nativeEvent.pageX - origin.current.x;
    const dy = event.nativeEvent.pageY - origin.current.y;
    if (Math.hypot(dx, dy) > 5 && !raised) setRaised(true);
    offset.setValue({ x: dx, y: dy });
  };
  const drop = (event: GestureResponderEvent) => {
    if (!origin.current) return;
    const dx = event.nativeEvent.pageX - origin.current.x;
    const dy = event.nativeEvent.pageY - origin.current.y;
    reset();
    if (Math.hypot(dx, dy) < 7) { onTap(); return; }
    const x = point.x + dx / width;
    const y = point.y + dy / width;
    if (x < 0 || x > 1 || y < 0.10 || y > 0.73) return;
    const distances = points.map(p => Math.hypot(p.x - x, p.y - y));
    onDrop(distances.indexOf(Math.min(...distances)));
  };
  return <Animated.View accessible accessibilityRole="button"
    accessibilityLabel={`Переместить. ${LOFT_ITEMS[room][item]}`} accessibilityState={{ selected: picked }}
    accessibilityHint="Перетащи или коснись предмета и выбери место"
    onAccessibilityTap={onTap}
    onStartShouldSetResponder={e => (e.nativeEvent.touches?.length ?? 1) <= 1}
    onResponderTerminationRequest={() => false}
    onResponderGrant={e => { origin.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; }}
    onResponderMove={drag} onResponderRelease={drop} onResponderTerminate={reset}
    style={[s.object, (picked || raised) && s.chosen,
      { width: size, height: size, left: point.x * width - size / 2, top: point.y * width - size / 2,
        zIndex: raised ? 2 : 1, transform: offset.getTranslateTransform() }]}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 64 64">
        <Ellipse cx={32} cy={57} rx={30} ry={5} fill={t.cocoa} opacity={0.28} />
        <LoftItem play={room === 'playroom'} item={item} />
      </Svg>
    </View>
  </Animated.View>;
}

export default function LoftScene({ width, room, slots, onMove }: {
  width: number;
  room: Loft;
  slots: number[];
  onMove: (item: number, target: number) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const size = width * 0.215;
  const move = (item: number, slot: number) => {
    setPicked(null);
    if (slots[item] !== slot) onMove(item, slot);
    else playSfx('click');
  };
  return <>
    {points.map(({ x, y }, slot) => slots.includes(slot) ? null :
      <Pressable key={slot} accessibilityRole="button" accessibilityLabel={`Свободное место ${slot + 1}`}
        onPress={() => move(picked ?? 0, slot)}
        style={[s.spot, picked !== null && s.target,
          { width: size, height: size, left: x * width - size / 2, top: y * width - size / 2 }]}>
        <Text style={s.plus}>+</Text>
      </Pressable>)}
    {slots.map((slot, item) => <Item key={room + ':' + width + ':' + item + ':' + slot} width={width} room={room} item={item} slot={slot}
      picked={picked === item} onDrop={target => move(item, target)}
      onTap={() => {
        if (picked !== null) move(picked, slot);
        else { playSfx('click'); setPicked(item); }
      }} />)}
  </>;
}

const s = StyleSheet.create({
  object: { position: 'absolute', touchAction: 'none', borderRadius: SIZES.radiusMd },
  chosen: { backgroundColor: t.brightGold, ...SIZES.shadowMd },
  spot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusRound,
    borderWidth: 2, borderStyle: 'dashed', borderColor: t.toffee, backgroundColor: t.glassLight },
  target: { backgroundColor: t.brightGold, borderColor: t.lagoon },
  plus: { fontWeight: '900', fontSize: 24, color: t.lagoonEdge },
});
