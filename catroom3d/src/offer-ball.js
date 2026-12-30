// Расстояние от лап до точки остановки на полу. Маршрут проверяет её заранее.
export const offerDistance = 1.33;
const releaseDistance = .60, floor = .36, radius = .317;
const liftTime = .57, rollStart = .37, rollTime = .85;

// Одна точка захвата для мягких игрушек, ручного переноса и приглашения в игру.
export function handCenter(cat, hand, offset) {
  cat.motion.updateWorldMatrix(true, false);
  if (!cat.softPaws?.contact(hand)) return cat.motion.localToWorld(hand.set(0, .71, .536));
  offset.set(0, .042, .109).applyQuaternion(cat.group.quaternion);
  return hand.add(offset);
}

function ease(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function createBallOffer(cat, rolling) {
  const {ball} = rolling;
  const origin = ball.position.clone(), rotation = ball.quaternion.clone(), size = ball.scale.clone();
  const hand = origin.clone(), offset = origin.clone(), release = origin.clone();
  const forward = origin.clone(), axis = origin.clone();
  let phase = '', elapsed = 0, delivered = false;

  function begin() {
    if (phase || !ball.visible) return false;
    rolling.stop();
    origin.copy(ball.position);
    rotation.copy(ball.quaternion);
    size.copy(ball.scale);
    delivered = false;
    phase = 'lift';
    elapsed = 0;
    return true;
  }

  function present(yaw = cat.restYaw) {
    if (phase !== 'carry') return false;
    forward.set(Math.sin(yaw), 0, Math.cos(yaw));
    axis.set(forward.z, 0, -forward.x);
    release.copy(cat.group.position).addScaledVector(forward, releaseDistance);
    release.y = floor;
    phase = 'lower';
    elapsed = 0;
    return true;
  }

  function cancel() {
    if (phase) {
      ball.position.copy(origin);
      ball.quaternion.copy(rotation);
      ball.scale.copy(size);
      rolling.stop();
      cat.hug = cat.reach = 0;
      phase = '';
    }
    delivered = false;
  }

  // Вызывать после cat.update, когда микшер уже поставил обе лапы в позу шага.
  function update(dt) {
    if (!phase) return;
    elapsed += dt;
    if (phase === 'lift' && elapsed >= liftTime) phase = 'carry';
    // Сначала наклон и захват, затем подъём вместе с кистями. При передаче
    // лапы раскрываются только после касания пола.
    const t = phase === 'carry' ? 1 : phase === 'lift' ? elapsed / liftTime : Math.max(0, 1 - elapsed / liftTime);
    cat.reach = Math.sin(Math.PI * t);
    cat.hug = ease(t / .44);
    if (phase === 'lower' && elapsed >= rollStart) {
      ball.scale.copy(size);
      // Замедление до остановки. Угол поворота определяется пройденным путём.
      const progress = Math.min(1, (elapsed - rollStart) / rollTime);
      const distance = (offerDistance - releaseDistance) * progress * (2 - progress);
      ball.position.copy(release).addScaledVector(forward, distance);
      ball.quaternion.setFromAxisAngle(axis, distance / radius).multiply(rotation);
      if (progress === 1) {
        rolling.stop();
        delivered = true;
        phase = '';
      }
      return;
    }

    const blend = ease((t - .36) / .55);
    handCenter(cat, hand, offset);
    ball.position.copy(phase === 'lower' ? release : origin).lerp(hand, blend);
    ball.quaternion.copy(rotation).slerp(cat.group.quaternion, blend);
    ball.scale.copy(size).multiplyScalar(1 - .07 * blend);
  }

  return {begin, present, cancel, update, get active(){return !!phase}, get delivered(){return delivered}};
}
