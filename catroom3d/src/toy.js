import * as THREE from 'three';

/**
 * Удочка-дразнилка для котика: палочка с леской и пушистой приманкой.
 *
 * В покое лежит на полу. По тапу или перетаскиванию «берётся в руку»:
 * приманка летит за курсором (или сама покачивается в auto-режиме после отпускания),
 * а кот бегает за ней. Состояния: 'rest' | 'playing' | 'returning'.
 */

const ROOM_LIMIT = 3.3;
const LURE_Y = 0.42;
const ROD_LENGTH = 1.7;
const AUTO_PLAY_SECONDS = 7.0;
const RETURN_SECONDS = 0.45;
const UP = new THREE.Vector3(0, 1, 0);

const PLAY_ROT = new THREE.Euler(-0.28, 0.55, 0.5, 'YXZ');
const REST_ROT = new THREE.Euler(0.05, 2.4, 1.46, 'YXZ');

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export class CatToy {
  constructor({ home = { x: 2.72, z: -0.62 } } = {}) {
    this.root = new THREE.Group();
    this.root.name = 'CatToy';

    this.state = 'rest'; // 'rest' | 'playing' | 'returning'
    this.held = false;
    this.autoTime = 0;
    this.time = 0;
    this.playTime = 0;
    this._returnT = 0;

    this.lure = new THREE.Vector3();
    this._target = new THREE.Vector3();
    this._vel = new THREE.Vector3();
    this._autoCenter = new THREE.Vector3();
    this._dragTarget = new THREE.Vector3();

    this.home = new THREE.Vector3(home.x, 0.075, home.z);
    this._tipLocal = new THREE.Vector3(0, ROD_LENGTH, 0);
    this._playQuat = new THREE.Quaternion().setFromEuler(PLAY_ROT);
    this._restQuat = new THREE.Quaternion().setFromEuler(REST_ROT);

    this._restTipOffset = this._tipLocal.clone().applyEuler(REST_ROT);
    this._restTip = this.home.clone().add(this._restTipOffset);
    this._restLure = new THREE.Vector3(this._restTip.x, 0.125, this._restTip.z);

    this._tmpQuat = new THREE.Quaternion();
    this._tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpC = new THREE.Vector3();

    this._fromRodPos = new THREE.Vector3();
    this._fromRodQuat = new THREE.Quaternion();
    this._fromLure = new THREE.Vector3();

    this._buildVisuals();
    this._applyRestPose();
  }

  _buildVisuals() {
    const wood = new THREE.MeshLambertMaterial({ color: 0xc98a4b });
    const woodDark = new THREE.MeshLambertMaterial({ color: 0x9a6432 });
    const coral = new THREE.MeshLambertMaterial({ color: 0xf27d6b });
    const coralDark = new THREE.MeshLambertMaterial({ color: 0xd95f52 });
    const sun = new THREE.MeshLambertMaterial({ color: 0xffcf5c });
    const cream = new THREE.MeshLambertMaterial({ color: 0xfff1d8 });
    const mint = new THREE.MeshLambertMaterial({ color: 0x7fd3c0 });
    const pink = new THREE.MeshLambertMaterial({ color: 0xff9fb2 });

    // --- Палочка ------------------------------------------------------
    const rod = new THREE.Group();
    rod.name = 'ToyRod';
    this.root.add(rod);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, ROD_LENGTH, 8), wood);
    stick.position.y = ROD_LENGTH / 2;
    rod.add(stick);

    // Ручка с обмоткой.
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.34, 10), coral);
    grip.position.y = 0.14;
    rod.add(grip);
    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.017, 6, 14), cream);
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.y = 0.31;
    rod.add(gripRing);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), coralDark);
    pommel.position.y = -0.02;
    rod.add(pommel);

    // Катушка сбоку.
    const reel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.032, 7, 16), sun);
    reel.rotation.y = Math.PI / 2;
    reel.position.set(0.09, 0.44, 0);
    rod.add(reel);
    const reelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.07, 10), woodDark);
    reelHub.rotation.z = Math.PI / 2;
    reelHub.position.set(0.1, 0.44, 0);
    rod.add(reelHub);

    // Ленточка-бантик у кончика.
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mint);
    bowKnot.position.set(0, 1.48, 0.035);
    rod.add(bowKnot);
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 7), mint);
      loop.position.set(side * 0.09, 1.49, 0.032);
      loop.rotation.z = side * -1.1;
      rod.add(loop);
    });

    const tipBead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), cream);
    tipBead.position.set(0, ROD_LENGTH, 0);
    rod.add(tipBead);

    this.rodGroup = rod;

    // --- Приманка: пушистый помпон с пёрышками и бубенчиком -----------
    const lure = new THREE.Group();
    lure.name = 'ToyLure';
    this.root.add(lure);

    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), sun);
    lure.add(puff);
    const offsets = [
      [0.1, 0.05, 0.04, 0.068, cream], [-0.09, 0.06, -0.02, 0.068, sun],
      [0.025, 0.11, -0.06, 0.062, cream], [0.0, -0.05, 0.09, 0.062, pink],
      [-0.05, -0.06, -0.075, 0.062, coral], [0.075, -0.06, -0.05, 0.06, cream],
      [-0.085, 0.0, 0.075, 0.06, sun],
    ];
    offsets.forEach(([x, y, z, r, mat]) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
      tuft.position.set(x, y, z);
      lure.add(tuft);
    });

    // Пёрышки назад-вниз.
    const featherDefs = [
      { rz: 0.5, rx: -0.3, mat: pink, len: 0.42, y: 0.07 },
      { rz: -0.55, rx: -0.25, mat: coral, len: 0.36, y: 0.04 },
      { rz: 0.1, rx: -0.5, mat: cream, len: 0.38, y: 0.08 },
    ];
    featherDefs.forEach(({ rz, rx, mat, len, y }) => {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.06, len, 7), mat);
      feather.scale.z = 0.5;
      feather.position.set(Math.sin(rz) * -0.16, y - 0.1, -0.12);
      feather.rotation.set(rx, 0, rz);
      lure.add(feather);
    });

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), sun);
    bell.position.set(0, -0.16, 0.01);
    lure.add(bell);
    const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.012, 5, 10), coralDark);
    bellRing.position.set(0, -0.105, 0.01);
    lure.add(bellRing);

    this.lureGroup = lure;

    // --- Леска: тонкий цилиндр от кончика палочки к приманке ----------
    const stringGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
    stringGeo.translate(0, 0.5, 0);
    this.string = new THREE.Mesh(stringGeo, new THREE.MeshBasicMaterial({ color: 0xfff3df }));
    this.string.name = 'ToyString';
    this.string.frustumCulled = false;
    this.string.userData.noHit = true;
    this.root.add(this.string);

    // --- Невидимые зоны нажатия ---------------------------------------
    const hitMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    this.hitGroup = new THREE.Group();
    this.hitGroup.name = 'ToyHit';
    this.root.add(this.hitGroup);

    this.hitLure = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), hitMaterial);
    this.hitLure.name = 'ToyHitLure';
    this.hitLure.userData.interactive = 'toy';
    this.hitGroup.add(this.hitLure);

    this.hitRod = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), hitMaterial);
    this.hitRod.name = 'ToyHitRod';
    this.hitRod.userData.interactive = 'toy';
    this.hitGroup.add(this.hitRod);
  }

  /* ---------------------- Состояния ---------------------- */

  get isPlaying() {
    return this.state === 'playing';
  }

  getLurePosition(out = new THREE.Vector3()) {
    return out.copy(this.lure);
  }

  /** Взять удочку (тап/нажатие на неё). */
  grab(point) {
    this.state = 'playing';
    this.held = true;
    this.autoTime = 0;
    this.playTime = 0;
    this._target.set(point.x, LURE_Y, point.z);
    this._dragTarget.copy(this._target);
    this._autoCenter.copy(this._target);
    this._vel.set(0, 0, 0);
    this._updatePlaying(0);
  }

  /** Ведение пальцем/мышью. */
  dragTo(point) {
    if (!this.held) return;
    const x = clamp(point.x, -ROOM_LIMIT, ROOM_LIMIT);
    const z = clamp(point.z, -ROOM_LIMIT, ROOM_LIMIT);
    this._dragTarget.set(x, LURE_Y, z);
    this._autoCenter.set(x, LURE_Y, z);
  }

  /** Отпустить: приманка ещё немного покачивается сама, потом удочка возвращается на место. */
  release() {
    if (this.state !== 'playing') return;
    this.held = false;
    this._autoCenter.copy(this.lure);
    this.autoTime = AUTO_PLAY_SECONDS;
  }

  /** Кот лапкой задел приманку — отбрасываем её в сторону. */
  poke(dx, dz) {
    if (this.state !== 'playing') return;
    const len = Math.hypot(dx, dz) || 1;
    this._vel.x += (dx / len) * 2.6;
    this._vel.z += (dz / len) * 2.6;
    if (!this.held) this.autoTime = Math.max(this.autoTime, 2.4);
  }

  stop() {
    if (this.state !== 'playing') return;
    this.held = false;
    this.state = 'returning';
    this._returnT = 0;
    this._fromRodPos.copy(this.rodGroup.position);
    this._fromRodQuat.copy(this.rodGroup.quaternion);
    this._fromLure.copy(this.lure);
    this._vel.set(0, 0, 0);
  }

  /* ---------------------- Обновление ---------------------- */

  update(dt) {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.time += safeDt;
    if (this.state === 'playing') this._updatePlaying(safeDt);
    else if (this.state === 'returning') this._updateReturning(safeDt);
  }

  _updatePlaying(dt) {
    this.playTime += dt;
    if (!this.held) {
      this.autoTime -= dt;
      if (this.autoTime <= 0) {
        this.stop();
        return;
      }
      const a = this.playTime * 2.05;
      this._target.x = this._autoCenter.x + Math.sin(a) * 0.98 + Math.sin(a * 1.7 + 0.5) * 0.22;
      this._target.z = this._autoCenter.z + Math.cos(a * 0.83) * 0.84 + Math.cos(a * 1.9) * 0.18;
    } else {
      this._target.copy(this._dragTarget);
    }
    this._target.x = clamp(this._target.x, -ROOM_LIMIT, ROOM_LIMIT);
    this._target.z = clamp(this._target.z, -ROOM_LIMIT, ROOM_LIMIT);
    this._target.y = LURE_Y;

    const k = this.held ? 46 : 22;
    const damping = this.held ? 10.5 : 4.8;
    if (dt > 0) {
      const ax = (this._target.x - this.lure.x) * k - this._vel.x * damping;
      const az = (this._target.z - this.lure.z) * k - this._vel.z * damping;
      this._vel.x += ax * dt;
      this._vel.z += az * dt;
      this.lure.x += this._vel.x * dt;
      this.lure.z += this._vel.z * dt;
      this.lure.x = clamp(this.lure.x, -ROOM_LIMIT - 0.05, ROOM_LIMIT + 0.05);
      this.lure.z = clamp(this.lure.z, -ROOM_LIMIT - 0.05, ROOM_LIMIT + 0.05);
    } else {
      // Первый кадр захвата: приманка плавно стартует с текущего места.
      this.lure.x = clamp(this.lure.x, -ROOM_LIMIT, ROOM_LIMIT);
      this.lure.z = clamp(this.lure.z, -ROOM_LIMIT, ROOM_LIMIT);
    }
    const speed = Math.hypot(this._vel.x, this._vel.z);
    this.lure.y = LURE_Y + Math.sin(this.time * 3.1) * 0.06 + Math.min(0.08, speed * 0.012);

    // Палочка наклонена так, что кончик висит прямо над приманкой.
    const sway = Math.sin(this.time * 2.2) * 0.055;
    this._tmpEuler.set(
      PLAY_ROT.x + Math.sin(this.time * 1.7) * 0.03,
      PLAY_ROT.y,
      PLAY_ROT.z + sway,
    );
    const quat = this._tmpQuat.setFromEuler(this._tmpEuler);
    const tipOffset = this._tmpA.copy(this._tipLocal).applyQuaternion(this.rodGroup.quaternion);
    const tipTarget = this._tmpB.set(this.lure.x, this.lure.y + 1.36, this.lure.z);
    this.rodGroup.quaternion.copy(quat);
    this.rodGroup.position.copy(tipTarget).sub(tipOffset);
    this._applyLureAndLine();
  }

  _updateReturning(dt) {
    this._returnT += dt / RETURN_SECONDS;
    const k = Math.min(1, this._returnT);
    const e = k * k * (3 - 2 * k);
    this.rodGroup.position.lerpVectors(this._fromRodPos, this.home, e);
    this.rodGroup.quaternion.slerpQuaternions(this._fromRodQuat, this._restQuat, e);
    this.lure.lerpVectors(this._fromLure, this._restLure, e);
    this._applyLureAndLine();
    if (k >= 1) {
      this.state = 'rest';
      this._applyRestPose();
    }
  }

  _applyRestPose() {
    this.rodGroup.position.copy(this.home);
    this.rodGroup.quaternion.copy(this._restQuat);
    this.lure.copy(this._restLure);
    this._applyLureAndLine();
  }

  _applyLureAndLine() {
    this.lureGroup.position.copy(this.lure);
    if (this.state === 'rest') {
      this.lureGroup.rotation.set(0.15, 0.7, 0.35);
    } else {
      this.lureGroup.rotation.set(
        Math.sin(this.time * 4.1) * 0.22,
        this.time * 2.4,
        Math.sin(this.time * 5.2) * 0.18,
      );
    }

    const tipOffset = this._tmpA.copy(this._tipLocal).applyQuaternion(this.rodGroup.quaternion);
    const tip = this._tmpB.copy(this.rodGroup.position).add(tipOffset);

    // Леска-цилиндр от кончика палочки к приманке.
    const toLure = this._tmpC.subVectors(this.lure, tip);
    const stringLen = toLure.length();
    if (stringLen > 0.001) {
      this.string.visible = true;
      this.string.position.copy(tip);
      this.string.quaternion.setFromUnitVectors(UP, toLure.multiplyScalar(1 / stringLen));
      this.string.scale.set(1, stringLen, 1);
    } else {
      this.string.visible = false;
    }

    this.hitLure.position.copy(this.lure);
    this.hitRod.position.copy(this.rodGroup.position).addScaledVector(tipOffset, 0.5);
  }

  /** Проверка попадания по удочке/приманке (raycaster уже настроен из main.js). */
  hitTest(raycaster) {
    return raycaster.intersectObject(this.hitGroup, true).length > 0;
  }

  dispose() {
    this.root.removeFromParent();
  }
}
