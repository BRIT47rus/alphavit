import {Euler, MathUtils, Quaternion} from 'three';

// Движения пальца приходят неравномерно. Короткая пауза при смене
// направления не должна прерывать поглаживание и открывать глаза.
const HOLD = .32;
const RELEASE = .5;

export function makePetting(model, faces) {
  const head = model.getObjectByName('Head');
  if (!head?.isBone) return;
  const neck = model.getObjectByName('Neck');
  const left = model.getObjectByName('EarL');
  const right = model.getObjectByName('EarR');
  const tail = [2,3,4,5].map(i => model.getObjectByName('Tail' + i)).filter(Boolean);
  const bones = [head, neck, left, right, ...tail].filter(Boolean)
    .map(node => ({node, base: node.quaternion.clone()}));
  const features = faces.flatMap(face => ['Smile', 'Concern'].map(key => ({
    weights: face.morphTargetInfluences, index: face.morphTargetDictionary[key],
    target: key === 'Smile' ? .92 : 0, base: 0,
  }))).filter(feature => feature.index != null);
  const tilt = new Euler(), target = new Quaternion();
  let age = Infinity, weight = 0, side = 0, hand = 0, applied = false;
  return {
    get active() { return age < HOLD + RELEASE; },
    stroke(x) {
      hand = MathUtils.clamp(x, -1, 1);
      age = 0;
    },
    // Снимаем последний слой до восстановления лап и обновления микшера.
    // Это важно и при резкой смене клипа, и для постоянных ключей мимики.
    beginFrame(dt, allowed) {
      if (applied) {
        for (const {node, base} of bones) node.quaternion.copy(base);
        for (const {weights, index, base} of features) weights[index] = base;
        applied = false;
      }
      if (!this.active) return 0;
      age = allowed ? age + dt : Infinity;
      if (!this.active) {
        side = weight = 0;
        return 0;
      }
      side = MathUtils.damp(side, hand, 14, dt);
      weight = MathUtils.damp(weight, age < HOLD ? 1 : 0, age < HOLD ? 16 : 10, dt);
      return weight;
    },
    pose(t, reduced) {
      if (!weight) return;
      for (const {node, base} of bones) base.copy(node.quaternion);
      applied = true;
      for (const f of features) {
        f.base = f.weights[f.index];
        f.weights[f.index] = MathUtils.lerp(f.base, f.target, weight);
      }
      if (reduced) return;

      // Подставляем щёку под ладонь. Мягко приглушаем повороты головы
      // в Idle, оставляя движение туловища и опору лап из исходного клипа.
      target.setFromEuler(tilt.set(-.21 + .023 * Math.sin(t * 3), .21 * side, -.26 * side));
      head.quaternion.slerp(target, .88 * weight);
      neck?.rotateZ(-.075 * side * weight);
      neck?.rotateX(-.04 * weight);
      left?.rotateZ(-weight * (.13 + .09 * side + .032 * Math.sin(t * 5)));
      right?.rotateZ(weight * (.13 - .09 * side + .032 * Math.sin(t * 5 - .7)));
      // Волна от основания к кончику. Само основание остаётся на месте.
      for (let i = 0; i < tail.length; i++) {
        const phase = t * 4.1 - i * .74;
        tail[i].rotateX(weight * (.046 + .055 * Math.sin(phase)));
        tail[i].rotateZ(weight * (.078 * Math.cos(phase) - .035 * side));
      }
    },
  };
}
