import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { type CatSkinId } from '../../data/catSkins';
import { type House, TOYS } from '../../data/house';
import { idleVisit, localLight, nextLight, petMoments, type Activity, type Light, type Moment } from '../../data/homePet';
import { useReduceMotion } from '../../utils/motion';
import { playSfx } from '../../utils/sounds';
import { ymReachGoal } from '../../utils/metrikaGame';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t, FIGURE_COLORS as c } from '../../utils/theme';
import AdventureSprite from '../maze/AdventureSprite';
import Companion from '../expedition/Critters';
import { CRITTER_NAMES } from '../../utils/critters';
import Confetti from '../maze/Confetti';
import RoomArt from './RoomArt';
import RoomIcon from './RoomIcon';

type Props = {
  house: House;
  skin: CatSkinId;
  width: number;
  onDresser: () => void;
};

type Command = 'feed' | 'pet' | 'play' | 'sleep' | 'wake';
const commands = [
  { id: 'feed', title: 'Еда', label: 'Покормить котика', sound: 'chomp' },
  { id: 'pet', title: 'Ласка', label: 'Погладить', sound: 'pet' },
  { id: 'play', title: 'Играть', label: 'Играть', sound: 'jump' },
  { id: 'sleep', title: 'Спать', label: 'Уложить спать', sound: 'click' },
  { id: 'wake', title: 'Будить', label: 'Разбудить', sound: 'pet' },
] as const;

function useRoomClock() {
  const [active, setActive] = useState(false);
  const [clock, setClock] = useState(() => localLight(new Date().getHours()));
  const [manual, setManual] = useState<Light | null>(null);
  useFocusEffect(useCallback(() => {
    const update = () => {
      const shown = AppState.currentState !== 'background' && AppState.currentState !== 'inactive'
        && (typeof document === 'undefined' || !document.hidden);
      setActive(shown);
      if (shown) setClock(localLight(new Date().getHours()));
    };
    update();
    const subscription = AppState.addEventListener('change', update);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', update);
    return () => {
      subscription.remove();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', update);
      setActive(false);
    };
  }, []));
  useEffect(() => {
    if (!active || manual) return;
    const id = setInterval(() => setClock(localLight(new Date().getHours())), 60000);
    return () => clearInterval(id);
  }, [active, manual]);
  return { active, light: manual ?? clock, setManual };
}

const curve = Easing.bezier(0.77, 0, 0.175, 1);

/** Занятия сменяются по завершении фазы. Только transform меняется каждый кадр. */
function usePet(active: boolean, reduced: boolean, light: Light) {
  const visits = useRef(0);
  const [scene, setScene] = useState<{ activity: Activity; index: number }>({ activity: 'idle', index: 0 });
  const start = useCallback((activity: Activity) => setScene({ activity, index: 0 }), []);
  const plan = petMoments(scene.activity, reduced);
  const moment = plan[Math.min(scene.index, plan.length - 1)]!;
  const x = useRef(new Animated.Value(0)).current;
  const motion = useRef(new Animated.Value(0)).current;
  const resting = moment.pose === 'rest';

  useEffect(() => {
    if (!active || resting || (!moment.ms && reduced)) return;
    const id = setTimeout(() => {
      if (moment.ms) {
        setScene(current => current === scene ? { ...scene, index: scene.index + 1 } : current);
      } else {
        start(idleVisit(light, visits.current++));
      }
    }, moment.ms || 7100);
    return () => clearTimeout(id);
  }, [active, light, moment.ms, reduced, resting, scene, start]);

  useEffect(() => {
    if (!active) return;
    if (reduced) { x.setValue(0); return; }
    const walk = Animated.timing(x, {
      toValue: moment.place, duration: moment.pose === 'walk' ? moment.ms : 250,
      easing: curve, useNativeDriver: true,
    });
    walk.start();
    return () => walk.stop();
  }, [active, moment, reduced, x]);

  useEffect(() => {
    if (!active) return;
    motion.setValue(0);
    if (reduced || (!moment.cue && moment.pose !== 'sniff') || !moment.ms) return;
    const action = Animated.timing(motion, {
      toValue: 1, duration: moment.ms, easing: Easing.linear, useNativeDriver: true,
    });
    action.start();
    return () => action.stop();
  }, [active, moment, motion, reduced, scene]);

  return { start, x, motion, moment, resting, activity: moment.ms || resting ? scene.activity : 'idle' };
}

function RoomToy({ toy, size, play, motion }: {
  toy: number; size: number; play: boolean; motion: Animated.Value;
}) {
  // Клубок катится, утёнок клюёт, рыбка подпрыгивает, поезд подъезжает по ковру.
  const roll = toy === 0;
  const swim = toy === 2;
  const train = toy === 3;
  const side = train ? 0.88 : swim ? 0.38 : 0.52;
  const travel = motion.interpolate({ inputRange: [0, 0.26, 0.52, 0.86, 1], outputRange: [0, -side * size, 0, -side * size * 0.56, 0] });
  const inputRange = [0, 0.12, 0.26, 0.39, 0.52, 0.68, 0.86, 1];
  const lift = -size * (swim ? 0.67 : 0.2);
  const hop = motion.interpolate({ inputRange, outputRange: [0, lift, 0, lift * 0.6, 0, lift, 0, 0] });
  const turn = motion.interpolate({ inputRange, outputRange: roll
    ? ['0deg', '-37deg', '-74deg', '-37deg', '0deg', '-20deg', '-40deg', '0deg']
    : ['0deg', '16deg', '-14deg', '14deg', '0deg', '-18deg', '15deg', '0deg'] });
  return (
    <Animated.View pointerEvents="none" style={play && { transform: [
      { translateX: travel }, { translateY: train || roll ? 0 : hop }, { rotate: train ? '0deg' : turn },
    ] }}>
      <RoomIcon kind="play" toy={toy} size={size} />
    </Animated.View>
  );
}

function CatResponse({ cue, size, motion }: { cue: Moment['cue']; size: number; motion: Animated.Value }) {
  if (cue === 'moon') return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Path d="M5 74Q49 87 95 74L90 91Q49 102 10 91Z" fill={c.cold[2]} stroke={c.blue} strokeWidth={2} />
      <Path d="M5 75Q50 86 95 75" stroke={t.parchment} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M80 28H88L80 36H88M87 7H98L87 18H98" fill="none" stroke={t.surface} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M80 28H88L80 36H88M87 7H98L87 18H98" fill="none" stroke={c.plum} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
  if (cue !== 'heart' && cue !== 'empty' && cue !== 'toy' && cue !== 'star') return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.reaction, cue === 'star' && { left: 0, right: undefined }, {
      transform: [{ translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.23] }) }],
    }]}>
      <RoomIcon size={size * 0.27} kind={cue === 'star' ? 'star' : 'heart'} />
    </Animated.View>
  );
}

function Guest({ world, size, reduced, active, onTap }: {
  world: number; size: number; reduced: boolean; active: boolean; onTap: () => void;
}) {
  const [happy, setHappy] = useState(false);
  useEffect(() => {
    if (!happy) return;
    const timer = setTimeout(() => setHappy(false), 1350);
    return () => clearTimeout(timer);
  }, [happy]);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Погладить друга. ${CRITTER_NAMES[world]}`}
      style={[styles.guest, { width: size, height: size }]}
      onPress={() => {
        setHappy(true);
        onTap();
        playSfx('pet');
        ymReachGoal('house_guest_pet', { world: world + 1 });
      }}>
      <Companion world={world} size={size} active={active} happy={happy} reduceMotion={reduced} />
      {happy && <View style={styles.guestHeart} pointerEvents="none">
        <RoomIcon kind="heart" size={size * 0.42} />
      </View>}
    </Pressable>
  );
}

export default function PetRoom({ house, skin, width, onDresser }: Props) {
  const reduced = useReduceMotion();
  const { active, light, setManual } = useRoomClock();
  const { start, moment, motion, x, resting, activity } = usePet(active, reduced, light);
  const prev = useRef(house);
  const [celebrate, setCelebrate] = useState(false);
  const size = width * 0.365;
  const eating = moment.cue === 'bite' || moment.cue === 'empty';
  const playing = moment.cue === 'toy';
  const contact = (id: Command) => {
    const action = commands.find(cmd => cmd.id === id)!;
    playSfx(action.sound);
    ymReachGoal('house_pet', { action: id });
    start(id);
  };

  useEffect(() => {
    const before = prev.current;
    prev.current = house;
    if (before.opened.length < house.opened.length) {
      setCelebrate(true);
      start('pet');
    } else if (!resting) {
      if (before.toy !== house.toy) start('play');
      if (before.display !== house.display) start('shelf');
      if (before.guest !== house.guest && house.guest !== undefined) start('pet');
      if (before.panorama !== house.panorama) start('window');
    }
  }, [house, resting, start]);
  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(() => setCelebrate(false), 2000);
    return () => clearTimeout(id);
  }, [celebrate]);

  const forward = moment.place === -1 || (moment.pose === 'walk' && moment.place === 0 && activity === 'play') ? -1 : 1;
  const look = moment.cue === 'look' || moment.cue === 'star';
  const nod = motion.interpolate({ inputRange: [0, 0.22, 0.42, 0.68, 0.84, 1],
    outputRange: [0, size * 0.13, size * 0.05, size * 0.14, size * 0.08, 0] });

  return (
    <View style={{ width, gap: 5 }}>
      <View style={[styles.room, { width, height: width * 304 / 448 }]}>
        <RoomArt house={house} light={light} />
        <Pressable accessibilityRole="button" accessibilityLabel="Показать сокровища"
          style={[styles.dresser, house.guest !== undefined && styles.shortDresser]} onPress={onDresser} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Сменить время суток. Сейчас ${light}`}
          accessibilityHint="Долгое нажатие вернёт время на часах"
          style={styles.lamp} onLongPress={() => { playSfx('click'); setManual(null); }}
          onPress={() => { playSfx('click'); setManual(nextLight(light)); if (!resting) start('window'); }} />
        <Animated.View style={[styles.cat, {
          transform: [{ translateX: x.interpolate({ inputRange: [-1, 0, 1],
            outputRange: [width * (house.guest === undefined ? -0.127 : -0.07), 0, width * 0.127] }) }],
        }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={resting ? 'Разбудить котика' : 'Погладить котика'}
            onPress={() => contact(resting ? 'wake' : 'pet')} style={{ width: size, height: size }}>
            <Animated.View pointerEvents="none" style={moment.cue === 'bite' && { transform: [{ translateY: nod }] }}>
              <AdventureSprite kind="cat" skin={skin} size={size} state={moment.pose}
                lookX={moment.place !== 0 ? 1 : 0} lookY={eating || playing ? 1 : look ? -1 : 0}
                facing={forward} reduceMotion={reduced || !active} />
            </Animated.View>
            <CatResponse cue={moment.cue} size={size} motion={motion} />
          </Pressable>
        </Animated.View>
        {house.guest !== undefined && (
          <Guest key={house.guest} world={house.guest} size={Math.max(44, width * 0.20)}
            reduced={reduced || !active} active={playing || eating}
            onTap={() => { if (!resting) start('pet'); }} />
        )}
        {eating && <View pointerEvents="none" style={styles.bowl}>
          <RoomIcon kind={moment.cue === 'bite' ? 'feed' : 'empty'} size={width * 0.195} />
        </View>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Поиграть с котиком. ${TOYS[house.toy]!.title}`}
          style={styles.toy} onPress={() => contact('play')}>
          <Svg width="100%" height="100%" viewBox="0 0 80 80" style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
            <Ellipse cx="40" cy="68" rx="33" ry="7" fill={t.cocoa} opacity={0.17} />
          </Svg>
          <RoomToy toy={house.toy} size={width * 0.186} play={playing} motion={motion} />
        </Pressable>
        {celebrate && !reduced && active && <Confetti />}
      </View>
      <View style={styles.actions}>
        {commands.filter(cmd => cmd.id !== (resting ? 'sleep' : 'wake')).map(cmd => (
          <Pressable key={cmd.id} accessibilityRole="button" accessibilityLabel={cmd.label}
            accessibilityState={{ selected: activity === cmd.id }} onPress={() => contact(cmd.id)}
            style={({ pressed }) => [styles.button, (activity === cmd.id || pressed) && styles.selected]}>
            <RoomIcon kind={cmd.id === 'pet' ? 'heart' : cmd.id} toy={house.toy} size={28} />
            <Text style={styles.buttonTitle}>{cmd.title}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { borderWidth: 4, borderColor: t.parchment, backgroundColor: t.parchment, overflow: 'hidden', borderRadius: SIZES.radiusXl, ...SIZES.shadowLg },
  cat: { position: 'absolute', left: '31%', bottom: '19%' },
  bowl: { position: 'absolute', left: '40%', bottom: '6%' },
  reaction: { position: 'absolute', right: 0, top: 0 },
  dresser: { position: 'absolute', left: '3%', bottom: '28%', width: '25%', height: '48%' },
  shortDresser: { bottom: '34%', height: '42%' },
  guest: { position: 'absolute', left: '2%', bottom: '1%' },
  guestHeart: { position: 'absolute', right: 0, top: '-27%' },
  lamp: { position: 'absolute', right: '3%', top: '9%', width: '20%', height: '30%', minHeight: 44, minWidth: 44 },
  toy: { position: 'absolute', right: '6%', bottom: '9%', width: '23%', height: '32%', minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 5 },
  button: { minHeight: 49, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: SIZES.radiusMd,
    borderWidth: 2, borderBottomWidth: 4, borderColor: t.biscuit, backgroundColor: t.parchment },
  buttonTitle: { fontWeight: '800', color: t.lagoonEdge, fontSize: 12, lineHeight: 14 },
  selected: { borderColor: t.lagoon, backgroundColor: t.brightGold },
});
