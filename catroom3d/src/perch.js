// В Jump V5 котёнок отталкивается на 22-м кадре и касается земли на 38-м.
// Приседание и работа лап остаются в клипе. Центр тяжести описывает дугу
// между полом и реальной верхней подушкой вместо прыжка на месте.
const takeoff = 22 / 24, flight = 16 / 24;
const clamp = x => Math.max(0, Math.min(1, x));

export function perchFlight(time, down, height) {
  const u = clamp((time - takeoff) / flight);
  const fraction = down ? 1 - u : u;
  const altitude = height * fraction + 4 * 1.54 * u * (1 - u);
  return {fraction, altitude};
}

export function createPerch({cat, tower, audio, reduced, release}) {
  const seat = tower.getObjectByName('PerchSeat');
  const top = cat.group.position.clone(), offset = top.clone();
  let phase = '', elapsed = 0;

  function enter(next) {
    phase = next;
    elapsed = 0;
    cat.gesture(next === 'rest' ? 'Sit' : 'Jump');
    const here = cat.group.position;
    if (next === 'up') cat.faceYaw(Math.atan2(top.x - here.x, top.z - here.z));
    if (next === 'rest') {
      cat.faceYaw(.52);
      audio.purr();
    }
    if (next === 'down') cat.faceYaw(Math.atan2(here.x - top.x, here.z - top.z));
  }

  function start() {
    if (phase || cat.state !== 'idle' || cat.sleeping || reduced.matches) return false;
    seat.getWorldPosition(top);
    enter('up');
    return true;
  }

  function cancel() {
    if (!phase) return;
    phase = '';
    cat.habit = null;
    cat.motion.position.set(0, 0, 0);
    cat.shadow.position.set(0, .061, 0);
    cat.shadow.scale.set(1.95, 1.38, 1);
    cat.shadow.material.opacity = .78;
    cat.faceYaw(.56);
    release();
  }

  // После cat.update. Узел маршрута остаётся в точке отталкивания, поэтому
  // новый путь, почта и выход из комнаты всегда начинаются на полу.
  function update(dt) {
    if (!phase) return;
    if (cat.state !== 'idle' || cat.sleeping || reduced.matches || !tower.visible) return cancel();
    cat.idleTime = 0;
    elapsed += dt;
    const here = cat.group.position, scale = cat.group.scale.x;
    const height = top.y - here.y;
    const jumping = phase !== 'rest';
    const clock = jumping && cat._activeActionName === 'Jump' ? cat._activeAction.time : elapsed;
    const {fraction, altitude} = phase === 'rest' ? {fraction:1, altitude:height}
      : perchFlight(clock, phase === 'down', height);
    // Учитываем масштаб героя на телефоне и разворот в воздухе.
    offset.copy(here).lerp(top, fraction);
    cat.group.worldToLocal(offset);
    const lift = cat._root ? (cat._root.position.y - cat._floor) * cat.model.scale.y : 0;
    cat.motion.position.copy(offset);
    cat.motion.position.y = altitude / scale - lift;
    const aboveSeat = fraction > .72;
    const contact = aboveSeat ? clamp((fraction - .72) / .28) : clamp(1 - fraction / .45);
    const radius = aboveSeat ? .86 / scale : 1.95;
    cat.shadow.position.copy(offset);
    cat.shadow.position.y = aboveSeat ? (height + .008) / scale : .061;
    cat.shadow.scale.set(radius, radius * .73, 1);
    cat.shadow.material.opacity = .78 * contact;
    if (phase === 'up' && clock > 1.37) cat.faceYaw(.52);
    if (phase === 'up' && elapsed >= 2.08) enter('rest');
    else if (phase === 'rest' && elapsed >= 2.82) enter('down');
    else if (phase === 'down' && elapsed >= 2.08) cancel();
  }
  return {start, update, cancel, get active(){return !!phase},
    descend(){if (phase === 'rest') enter('down')}};
}
