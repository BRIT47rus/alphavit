import React, { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated } from 'react-native';
import { Path } from 'react-native-svg';
import type { Cell, Point } from '../../utils/mazeEngine';
import { pawPrints, type PawHistory } from '../../utils/footprints';
import { APP_THEME } from '../../utils/theme';
import AdventureSprite, { type CharacterState } from './AdventureSprite';
import { useKittenMoment } from './petMotion';
import type { CatSkinId } from '../../data/catSkins';

type Props = {
  anim: Animated.ValueXY;
  dog?: Animated.ValueXY;
  chasing?: boolean;
  alert?: boolean;
  night?: boolean;
  facing: Animated.Value;
  lift: Animated.Value;
  size: number;
  skin: CatSkinId;
  state: CharacterState;
  heading?: React.RefObject<Point>;
  delighted?: boolean;
  reduceMotion: boolean;
  target: Cell;
};

/** Внешняя фигурка уже отражена по горизонтали. На развороте взгляд
 * остаётся направлен к той же букве. В погоне кот оглядывается на пса. */
export function gaze(dx: number, dy: number, facing = 1) {
  const threshold = Math.max(0.1, Math.hypot(dx, dy) * 0.39);
  return {
    x: Math.abs(dx) <= threshold ? 0 : Math.sign(dx * facing),
    y: Math.abs(dy) <= threshold ? 0 : Math.sign(dy),
  };
}

function MazeCat({ anim, dog, chasing = !!dog, facing, lift, size, target, state, heading, delighted, ...props }: Props) {
  const position = useRef({ cat: { x: 0, y: 0 }, dog: null as Point | null, facing: 1, lift: 0, landing: false });
  const [pose, setPose] = useState({ ...gaze(target.x, target.y), air: false, near: false, landing: false });
  const last = useRef(pose);

  // Слушатели обновляют только эту фигурку при смене сектора взгляда
  // или отрыве от земли. Смена цели на стоянке тоже сразу поворачивает глаза.
  useEffect(() => {
    const p = position.current;
    if (!dog) p.dog = null;
    const update = () => {
      // Два порога, чтобы при встрече на повороте поза не дрожала.
      const near = !!p.dog && Math.hypot(p.dog.x - p.cat.x, p.dog.y - p.cat.y) < (last.current.near ? 2.45 : 2);
      const danger = p.dog && (near || chasing);
      const moving = heading && (state === 'walk' || state === 'run');
      const goal = danger ? p.dog! : target;
      const { x, y } = moving && !danger
        ? gaze(heading.current.x, heading.current.y, p.facing)
        : gaze(goal.x - p.cat.x, goal.y - p.cat.y, p.facing);
      const air = p.lift < -0.1;
      if (x === last.current.x && y === last.current.y && air === last.current.air &&
          near === last.current.near && p.landing === last.current.landing) return;
      last.current = { x, y, air, near, landing: p.landing };
      setPose(last.current);
    };
    const fromPixels = (point: Point) => ({ x: point.x / size, y: point.y / size });
    const catId = anim.addListener(point => { p.cat = fromPixels(point); update(); });
    const dogId = dog?.addListener(point => { p.dog = fromPixels(point); update(); });
    const facingId = facing.addListener(({ value }) => {
      if (value === p.facing) return;
      p.facing = value;
      update();
    });
    const liftId = lift.addListener(({ value }) => {
      if (p.lift === value) return;
      p.landing = value < -0.1 && value > p.lift;
      p.lift = value;
      update();
    });
    update();
    return () => {
      anim.removeListener(catId);
      if (dogId !== undefined) dog?.removeListener(dogId);
      facing.removeListener(facingId);
      lift.removeListener(liftId);
    };
  }, [anim, dog, chasing, facing, lift, size, target, heading, state]);

  const alert = !!dog && (pose.near || chasing);
  const sneak = alert && !chasing && !pose.air && (state === 'walk' || state === 'idle');
  const cue = useKittenMoment(props.reduceMotion || pose.air ? 'busy'
    : sneak ? 'watch' : state === 'idle' && !props.alert && !alert ? 'quiet' : 'busy');
  return (
    <AdventureSprite {...props} size={size} kind="cat" cue={cue} state={pose.air ? 'jump' : state}
      delighted={delighted && !pose.air && !alert && !props.alert && state !== 'sad'}
      lookX={pose.x} lookY={pose.air ? (pose.landing ? 1 : -1) : pose.y} scared={!!dog && chasing}
      landing={pose.air && pose.landing} alert={props.alert || alert}
      sneaking={sneak} />
  );
}

export default memo(MazeCat);

// Один путь на отпечаток, включая подушечки. Маленькие матовые следы
// позади кота отличаются от больших ярких подсказок «Нюха» впереди.
const print = 'M-8 4 Q0 -11 8 4 Q12 11 0 8 Q-12 11 -8 4 M-10 -2 a3 3 0 1 1 0.1 0 M-4 -6 a3 3 0 1 1 0.1 0 M4 -6 a3 3 0 1 1 0.1 0 M10 -2 a3 3 0 1 1 0.1 0';

const splashed = print + ' M-11 7q-6 2-4 5q4 2 4-5Z M10 13a1.8 1.8 0 1 1 .1 0';

export const PawTrail = memo(function PawTrail({ trail, easy, winter = false, puddles = [], light = false, space = false }: {
  trail: PawHistory; easy: boolean; winter?: boolean;
  puddles?: readonly Cell[]; light?: boolean; space?: boolean;
}) {
  const { points, now } = useSyncExternalStore(trail.subscribe, trail.snapshot, trail.snapshot);
  const prints = pawPrints(points, puddles, light ? 6 : 10, now);
  const dryColor = space ? APP_THEME.moonMist : winter ? APP_THEME.lagoon : APP_THEME.toffee;
  return (
    <>
      {prints.map(({ x, y, degrees, wet, depth }, i) => {
        const scale = (easy ? 0.012 : 0.01) * (1 + wet * 0.13);
        return (
          <Path key={i} d={wet > 0.65 && !light ? splashed : print}
            fill={wet ? APP_THEME.moonWater : dryColor}
            stroke={wet && !light ? APP_THEME.accentCyan : 'none'} strokeWidth={wet * 1.45}
            opacity={depth * (easy ? 0.47 : 0.39) + wet * 0.4}
            transform={`translate(${x} ${y}) rotate(${degrees}) scale(${scale})`} />
        );
      })}
    </>
  );
});
