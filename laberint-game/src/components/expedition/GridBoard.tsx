import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME as t } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { adjacent, canFly, dangerous, goal, pathTo, type Board, type Turn } from '../../utils/expedition';
import { CRITTER_NAMES, hedgehogBlocks } from '../../utils/critters';
import { useReduceMotion } from '../../utils/motion';
import AdventureSprite from '../maze/AdventureSprite';
import PlayIcon from '../maze/PlayIcon';
import Companion from './Critters';
import { Emblem, PALETTES } from './Scapes';
import { cats, ExtraIcon, RouteArrows } from './ExtraGames';

type Props = {
  b: Board; s: Turn; cell: number; editing: boolean; showPath: boolean; onTap: (to: number) => void;
};

function MovingCat({ at, cell, width, shield, still, player, resting, shared }: {
  at: number; cell: number; width: number; shield: number; still: boolean;
  player?: 0 | 1; resting?: boolean; shared?: boolean;
}) {
  const x = at % width * cell;
  const y = Math.floor(at / width) * cell;
  const pos = useRef(new Animated.ValueXY({ x, y })).current;
  const prev = useRef({ cell, at, width });
  useEffect(() => {
    const old = prev.current;
    prev.current = { cell, at, width };
    if (still || old.cell !== cell || old.width !== width || Math.abs(old.at - at) > width * 2) {
      pos.setValue({ x, y });
      return;
    }
    const slide = Animated.timing(pos, { toValue: { x, y }, duration: 120, useNativeDriver: true });
    slide.start();
    return () => slide.stop();
  }, [x, y, cell, width, at, pos, still]);
  return <Animated.View pointerEvents="none" style={[styles.cat, { width: cell, height: cell,
    transform: pos.getTranslateTransform() }]}>
    {shield > 0 && <View style={styles.bubble} />}
    {player !== undefined && !resting && <View style={[styles.ring, { borderColor: player ? t.accentBlueDark : t.toffee }]} />}
    <View style={shared && { transform: [{ translateX: (player ? 1 : -1) * cell * 0.2 }] }}>
      <AdventureSprite kind="cat" size={cell * (shared ? 0.54 : resting ? 0.68 : 0.96)}
        state={resting ? 'rest' : 'idle'} coat={player === undefined ? undefined : cats[player]} reduceMotion={still} />
    </View>
  </Animated.View>;
}

export default function GridBoard({ b, s, cell, editing, showPath, onTap }: Props) {
  const still = useReduceMotion();
  const { world, width, height } = b;
  const [tile, light, dark, tone] = PALETTES[world]!;
  const target = goal(b, s);
  const rescue = b.mode === 'rescue';
  const hiding = b.mode === 'hide';
  const memory = b.mode === 'memory';
  const treasure = b.mode === 'treasure';
  const path = !memory && (showPath || s.map || b.mode === 'mini') ? pathTo(b, s.cat, target) : [];
  const fire = useRef(onTap);
  useEffect(() => { fire.current = onTap; }, [onTap]);
  const skipClick = useRef(0);
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => !editing && Math.hypot(g.dx, g.dy) > 10,
    onPanResponderRelease: (_, g) => {
      skipClick.current = Date.now() + 85;
      if (Math.hypot(g.dx, g.dy) < 14) return;
      const to = s.cat + (Math.abs(g.dx) > Math.abs(g.dy) ? Math.sign(g.dx) : Math.sign(g.dy) * width);
      if (adjacent(b, s.cat).includes(to)) fire.current(to);
    },
  }), [b, s.cat, editing, width]);
  useEffect(() => {
    if (typeof window === 'undefined' || editing) return;
    const move = (e: KeyboardEvent) => {
      const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width } as Record<string, number>)[e.key];
      if (!by || e.repeat) return;
      e.preventDefault();
      if (adjacent(b, s.cat).includes(s.cat + by)) fire.current(s.cat + by);
    };
    window.addEventListener('keydown', move);
    return () => window.removeEventListener('keydown', move);
  }, [b, editing, s.cat, width]);

  return <View style={[styles.frame, { backgroundColor: dark }]}>
    <View {...responder.panHandlers} style={{ width: width * cell, height: height * cell, touchAction: 'none' }}>
      {Array.from({ length: width * height }, (_, i) => {
        const wall = b.walls.has(i);
        const here = s.cat === i;
        const finish = s.pair ? i === target && s.count === b.goals.length : i === b.end;
        const mark = b.goals.indexOf(i);
        const shown = !memory && !treasure && (mark >= s.count || (mark >= 0 && hiding));
        const aim = i === target && !editing && (finish || showPath || (!memory && !treasure));
        const trace = memory && mark >= 0 && (showPath || mark < s.count);
        const cache = b.caches?.includes(i);
        const checked = s.searched?.includes(i);
        const hiddenArt = checked ? (mark === -1 ? 'empty' : 'gem') : 'hidden';
        const bonus = !s.prizeGone && b.prize === i;
        const trap = b.trap === i;
        const windy = b.wind === i;
        const flying = canFly(b, s, i);
        const pos = { left: i % width * cell, top: Math.floor(i / width) * cell };
        const hint = wall ? 'стена' : here ? 'котик' : finish ? 'звезда' : trace ? 'шаг ' + (mark + 1) :
          cache ? checked ? (mark === -1 ? 'пусто' : 'клад найден') : 'тайник' : shown ?
          (hiding ? 'куст' : rescue ? 'котёнок' : b.word[mark]) : bonus ? 'бонус' : trap ? 'ловушка' : windy ? 'вперёд' : 'путь';
        const backgroundColor = wall ? tone : aim ? t.brightGold : flying ? t.iceBlue : path.includes(i) || trace ? t.softMint : tile;
        const enemy = s.enemy === i && !here;
        const active = world === 2 ? hedgehogBlocks(s.turn) : world === 1 ? s.turn % 4 === 3 : world === 0 ? s.prizeGone : s.turn % 2 === 0;
        const small = enemy && (shown || finish || bonus || trap || windy);
        const size = cell * (small ? 0.56 : 0.84);
        return <Pressable key={i} accessibilityRole="button"
          accessibilityLabel={(aim ? 'Цель, ' : '') + 'Клетка ' + (i + 1) + ', ' + hint + (enemy ? ', ' + CRITTER_NAMES[world] : '')}
          onPress={() => { if (Date.now() >= skipClick.current) onTap(i); }}
          style={({ pressed }) => [styles.cell, pos, { width: cell, height: cell, backgroundColor, borderColor: dark }, pressed && styles.pressed]}>
          <View pointerEvents="none" style={[styles.face, { backgroundColor, borderColor: wall ? light : aim ? t.toffee : t.surface,
            borderBottomWidth: wall ? 7 : 4, borderBottomColor: wall ? dark : aim ? t.toffee : t.borderWarm }]}>
            {wall && <View style={[styles.gleam, { backgroundColor: light }]} />}
            {wall && <View style={[styles.shade, { backgroundColor: dark }]} />}
            {!wall && !aim && !shown && !finish && !trap && !bonus && !windy && !trace && !cache &&
              <View style={[styles.detail, { backgroundColor: dark, left: i % 2 ? '15%' : '70%' }]} />}
            {wall && <Emblem kind="rock" world={world} size={size} />}
            {finish && <PlayIcon kind="star" size={size} />}
            {cache && !here && <ExtraIcon kind={hiddenArt} size={size} />}
            {trace && !here && (mark < s.count ? <PlayIcon kind="check" size={size * 0.56} /> :
              <Text style={[styles.index, { fontSize: Math.floor(cell * 0.42) }]}>{mark + 1}</Text>)}
            {shown && !here && (hiding ? <Emblem kind="hide" world={world} size={size} /> : rescue ?
              <AdventureSprite kind="cat" coat="pearl" reduceMotion size={size * 0.85} /> :
              <Text style={{ color: aim ? t.cocoa : dark, fontWeight: '900', fontSize: Math.floor(size * 0.67) }}>{b.word[mark]}</Text>)}
            {bonus && <Emblem kind="bonus" world={world} size={size} />}
            {trap && <View style={{ opacity: dangerous(b,s) || world === 4 ? 1 : 0.35 }}>
              <Emblem kind="trap" world={world} size={size} />
            </View>}
            {windy && <Emblem kind="wind" world={world} size={size} turn={b.landing === i + 1 ? 0 : b.landing === i - 1 ? 180 : b.landing > i ? 90 : -90} />}
            {world === 4 && !here && !enemy && !wall && !finish && !shown && !bonus && !trap && !windy && !trace && !cache &&
              <View style={{ opacity: 0.36 }}><Emblem kind="cloud" world={world} size={size} /></View>}
            {path.includes(i) && !here && !shown && !finish && !cache && <View style={styles.dot} />}
            {enemy && <View style={small ? styles.corner : undefined}>
              <Companion world={world} size={small ? cell * 0.52 : cell * 0.87} active={active} reduceMotion={still} />
            </View>}
          </View>
        </Pressable>;
      })}
      {memory && showPath && <RouteArrows b={b} s={s} cell={cell}/>}
      {s.pair ? ([0, 1] as const).map(player => {
        const resting = player !== s.pair!.player;
        return <MovingCat key={player} player={player} resting={resting} shared={s.pair!.waiting === s.cat}
          at={resting ? s.pair!.waiting : s.cat} width={width} cell={cell} shield={0} still={still} />;
      }) : <MovingCat at={s.cat} width={width} cell={cell} shield={s.shield} still={still || editing} />}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  frame: { padding: 5, borderColor: t.parchment, borderWidth: 3, borderRadius: SIZES.radiusLg, ...SIZES.shadowLg },
  cell: { position: 'absolute', borderRadius: SIZES.radiusSm, borderWidth: 1 },
  face: { flex: 1, borderWidth: 2, borderBottomWidth: 4, borderRadius: SIZES.radiusSm, justifyContent: 'center', alignItems: 'center' },
  gleam: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%', opacity: 0.3, borderRadius: SIZES.radiusSm },
  shade: { position: 'absolute', bottom: 1, left: '12%', width: '76%', height: '18%', opacity: 0.55, borderRadius: SIZES.radiusRound },
  detail: { position: 'absolute', bottom: '20%', width: '13%', height: '7%', opacity: 0.12, borderRadius: SIZES.radiusRound },
  corner: { position: 'absolute', bottom: -4, right: -3, backgroundColor: t.parchment, borderRadius: SIZES.radiusRound },
  cat: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  bubble: { ...StyleSheet.absoluteFill, backgroundColor: t.iceBlue, borderWidth: 2, borderColor: t.accentBlueDark, opacity: 0.73, borderRadius: SIZES.radiusRound },
  ring: { ...StyleSheet.absoluteFill, borderWidth: 3, borderRadius: SIZES.radiusRound, backgroundColor: t.brightGold },
  index: { color: t.lagoonEdge, fontWeight: '900' },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: SIZES.radiusRound, backgroundColor: t.lagoon },
  pressed: { opacity: 0.72 },
});
