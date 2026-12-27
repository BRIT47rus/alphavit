import * as THREE from 'three';

/**
 * Предметы, которые кот может сбить, играя с удочкой:
 * башенка из кубиков с буквами, горшок с цветком и пирамидка.
 *
 * Простая «игрушечная» физика: при толчке предмет получает скорость и вращение,
 * падает на пол, кувыркается, затихает, а через 16 секунд сам встаёт на место —
 * чтобы ребёнок мог сбивать его снова и снова.
 */

const FLOOR_Y = 0.035;
const GRAVITY = -9.8;
const RESPAWN_SECONDS = 16;
const RESET_SECONDS = 0.9;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function makeBlockTexture(letter, bg, fg) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  // Рамка-фаска.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 108, 108);
  ctx.fillStyle = fg;
  ctx.font = '900 82px "Arial Rounded MT Bold", "Nunito", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

export function createPlayProps() {
  const group = new THREE.Group();
  group.name = 'PlayProps';

  const wood = new THREE.MeshLambertMaterial({ color: 0xc98a4b });
  const coral = new THREE.MeshLambertMaterial({ color: 0xf27d6b });
  const coralDark = new THREE.MeshLambertMaterial({ color: 0xd95f52 });
  const sun = new THREE.MeshLambertMaterial({ color: 0xffcf5c });
  const sunDark = new THREE.MeshLambertMaterial({ color: 0xe9a93a });
  const mint = new THREE.MeshLambertMaterial({ color: 0x7fd3c0 });
  const mintDark = new THREE.MeshLambertMaterial({ color: 0x5fbaa7 });
  const cream = new THREE.MeshLambertMaterial({ color: 0xfff1d8 });
  const pink = new THREE.MeshLambertMaterial({ color: 0xff9fb2 });
  const leaf = new THREE.MeshLambertMaterial({ color: 0x5cae5a });
  const leafLight = new THREE.MeshLambertMaterial({ color: 0x8bd07c });
  const soil = new THREE.MeshLambertMaterial({ color: 0x7a5238 });

  const props = [];
  let uid = 0;

  function addProp(object, opts) {
    const {
      x, y, z,
      ry = 0,
      hitRadius = 0.4,
      contactR = 0.22,
      power = 1,
      towerId = null,
      label = 'prop',
    } = opts;
    const holder = new THREE.Group();
    holder.name = `Prop_${label}_${uid}`;
    holder.add(object);
    group.add(holder);

    const homePos = new THREE.Vector3(x, y, z);
    const homeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
    holder.position.copy(homePos);
    holder.quaternion.copy(homeQuat);

    const prop = {
      id: ++uid,
      label,
      object: holder,
      homePos,
      homeQuat,
      pos: homePos.clone(),
      quat: homeQuat.clone(),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      hitRadius,
      contactR,
      power,
      towerId,
      state: 'up', // 'up' | 'falling' | 'fallen' | 'resetting'
      restTimer: 0,
      resetT: 0,
      resetFromPos: new THREE.Vector3(),
      resetFromQuat: new THREE.Quaternion(),
      cooldown: 0,
    };
    props.push(prop);
    return prop;
  }

  /* -------------------- Башенка из кубиков -------------------- */

  const BLOCK = 0.4;
  const towerX = -1.75;
  const towerZ = -2.15;
  const towerId = 'tower';
  const blockDefs = [
    { letter: 'А', bg: '#f27d6b', fg: '#fff6e6', yOff: 0, ry: 0.16 },
    { letter: 'Б', bg: '#7fd3c0', fg: '#2f6f63', yOff: BLOCK, ry: -0.3 },
    { letter: 'В', bg: '#ffcf5c', fg: '#8a5a12', yOff: BLOCK * 2, ry: 0.42 },
  ];
  blockDefs.forEach((def) => {
    const mat = new THREE.MeshLambertMaterial({ map: makeBlockTexture(def.letter, def.bg, def.fg) });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), mat);
    addProp(cube, {
      x: towerX + (def.yOff > 0 ? (Math.random() - 0.5) * 0.015 : 0),
      y: FLOOR_Y + BLOCK / 2 + def.yOff,
      z: towerZ,
      ry: def.ry,
      hitRadius: 0.32,
      contactR: BLOCK / 2,
      power: 1,
      towerId,
      label: 'block',
    });
  });

  /* -------------------- Горшок с цветком ---------------------- */

  const pot = new THREE.Group();
  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 16), coral);
  potBody.position.y = -0.02;
  pot.add(potBody);
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.04, 7, 18), coralDark);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.15;
  pot.add(potRim);
  const potSoil = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), soil);
  potSoil.rotation.x = -Math.PI / 2;
  potSoil.position.y = 0.155;
  pot.add(potSoil);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.4, 8), leaf);
  stem.position.y = 0.36;
  pot.add(stem);
  const leafL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), leafLight);
  leafL.scale.set(1.3, 0.42, 0.7);
  leafL.position.set(-0.13, 0.34, 0.02);
  leafL.rotation.z = 0.45;
  pot.add(leafL);
  const leafR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), leaf);
  leafR.scale.set(1.3, 0.42, 0.7);
  leafR.position.set(0.14, 0.38, -0.01);
  leafR.rotation.z = -0.5;
  pot.add(leafR);
  const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), sun);
  flowerCenter.position.y = 0.62;
  pot.add(flowerCenter);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), i % 2 ? pink : cream);
    petal.scale.set(1, 0.5, 1);
    petal.position.set(Math.cos(a) * 0.15, 0.62 + Math.sin(a) * 0.03, Math.sin(a) * 0.15);
    petal.lookAt(0, 0.62, 0);
    pot.add(petal);
  }
  addProp(pot, {
    x: 1.35,
    y: FLOOR_Y + 0.24,
    z: -2.62,
    ry: 0.4,
    hitRadius: 0.42,
    contactR: 0.24,
    power: 1.05,
    label: 'flower',
  });

  /* -------------------- Пирамидка ----------------------------- */

  const pyramid = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.06, 18), wood);
  base.position.y = -0.2;
  pyramid.add(base);
  const ringDefs = [
    { r: 0.24, h: 0.1, y: -0.12, mat: coral },
    { r: 0.19, h: 0.09, y: -0.02, mat: sun },
    { r: 0.15, h: 0.09, y: 0.07, mat: mint },
    { r: 0.11, h: 0.08, y: 0.15, mat: pink },
  ];
  ringDefs.forEach((d) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r + 0.015, d.h, 16), d.mat);
    ring.position.y = d.y;
    pyramid.add(ring);
  });
  const topBall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), cream);
  topBall.position.y = 0.24;
  pyramid.add(topBall);
  const topDot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), sunDark);
  topDot.position.y = 0.31;
  pyramid.add(topDot);
  addProp(pyramid, {
    x: 3.18,
    y: FLOOR_Y + 0.24,
    z: -1.42,
    ry: -0.25,
    hitRadius: 0.4,
    contactR: 0.24,
    power: 0.95,
    label: 'pyramid',
  });

  /* -------------------- Физика -------------------------------- */

  const _axis = new THREE.Vector3();
  const _dq = new THREE.Quaternion();

  function launch(prop, nx, nz, power) {
    const len = Math.hypot(nx, nz) || 1;
    nx /= len;
    nz /= len;
    prop.state = 'falling';
    prop.cooldown = 0.25;
    const sp = (1.15 + Math.random() * 0.45) * power * prop.power;
    prop.vel.set(nx * sp, 1.6 + Math.random() * 0.6, nz * sp);
    // Ось вращения «вперёд» = up × dir = (nz, 0, -nx): верх предмета заваливается от кота.
    const spin = (5.2 + Math.random() * 2.4) * power * prop.power;
    prop.angVel.set(
      nz * spin + (Math.random() - 0.5) * 2.2,
      (Math.random() - 0.5) * 2.4,
      -nx * spin + (Math.random() - 0.5) * 2.2,
    );
  }

  /**
   * Кот пробежал рядом: сбиваем стоящие рядом предметы.
   * Возвращает список сбитых props (для звука/искр в main.js).
   */
  function knockFrom(x, z, vx, vz, speed, radius = 0.55) {
    const dirLen = Math.hypot(vx, vz);
    const moved = dirLen > 0.0005;
    const knocked = [];
    for (const p of props) {
      if (p.state !== 'up' || p.cooldown > 0) continue;
      const dx = p.pos.x - x;
      const dz = p.pos.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist > p.hitRadius + radius) continue;

      let nx;
      let nz;
      if (dist > 0.001) {
        nx = dx / dist;
        nz = dz / dist;
      } else if (moved) {
        nx = vx / dirLen;
        nz = vz / dirLen;
      } else {
        nx = 0;
        nz = 1;
      }
      if (moved) {
        // Смешиваем «от кота» с направлением его движения — так падение естественнее.
        nx = nx * 0.55 + (vx / dirLen) * 0.45;
        nz = nz * 0.55 + (vz / dirLen) * 0.45;
      }
      const power = clamp(speed / 2.7, 0.8, 1.35);
      const list = [p];
      if (p.towerId) {
        for (const q of props) {
          if (q !== p && q.towerId === p.towerId && q.state === 'up') list.push(q);
        }
      }
      list.forEach((q, idx) => {
        const jitterX = idx === 0 ? 0 : (Math.random() - 0.5) * 0.5;
        const jitterZ = idx === 0 ? 0 : (Math.random() - 0.5) * 0.5;
        launch(q, nx + jitterX, nz + jitterZ, power * (0.9 + Math.random() * 0.18));
        knocked.push(q);
      });
    }
    return knocked;
  }

  function update(dt) {
    if (!(dt > 0)) return;
    for (const p of props) {
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
      if (p.state === 'up') continue;

      if (p.state === 'resetting') {
        p.resetT += dt / RESET_SECONDS;
        const k = Math.min(1, p.resetT);
        const e = 1 - Math.pow(1 - k, 3);
        p.pos.lerpVectors(p.resetFromPos, p.homePos, e);
        p.pos.y += Math.sin(Math.PI * k) * 0.16;
        p.quat.slerpQuaternions(p.resetFromQuat, p.homeQuat, e);
        p.object.position.copy(p.pos);
        p.object.quaternion.copy(p.quat);
        if (k >= 1) {
          p.state = 'up';
          p.pos.copy(p.homePos);
          p.quat.copy(p.homeQuat);
          p.vel.set(0, 0, 0);
          p.angVel.set(0, 0, 0);
          p.object.position.copy(p.pos);
          p.object.quaternion.copy(p.quat);
        }
        continue;
      }

      if (p.state === 'falling') {
        p.vel.y += GRAVITY * dt;
        p.pos.addScaledVector(p.vel, dt);

        const minY = FLOOR_Y + p.contactR;
        let onGround = false;
        if (p.pos.y <= minY) {
          p.pos.y = minY;
          onGround = true;
          if (p.vel.y < -0.7) p.vel.y = -p.vel.y * 0.32;
          else p.vel.y = 0;
          p.vel.x *= 0.8;
          p.vel.z *= 0.8;
          p.angVel.multiplyScalar(0.84);
        }
        // Не вылетаем за пределы комнаты и не прячемся за стену.
        p.pos.x = clamp(p.pos.x, -3.3, 3.3);
        p.pos.z = clamp(p.pos.z, -3.3, 3.3);

        const av = p.angVel;
        if (av.lengthSq() > 1e-6) {
          const angle = av.length() * dt;
          _dq.setFromAxisAngle(_axis.copy(av).normalize(), angle);
          p.quat.premultiply(_dq).normalize();
        }
        p.object.position.copy(p.pos);
        p.object.quaternion.copy(p.quat);

        if (onGround && p.vel.lengthSq() < 0.045 && p.angVel.lengthSq() < 0.25) {
          p.vel.set(0, 0, 0);
          p.angVel.set(0, 0, 0);
          p.state = 'fallen';
          p.restTimer = RESPAWN_SECONDS;
        }
      } else if (p.state === 'fallen') {
        p.restTimer -= dt;
        if (p.restTimer <= 0) {
          p.state = 'resetting';
          p.resetT = 0;
          p.resetFromPos.copy(p.pos);
          p.resetFromQuat.copy(p.quat);
        }
      }
    }
  }

  function setDown(prop,at) {
    // When one block is removed the upper blocks settle onto the stack.
    if(prop.towerId){
      for(const other of props){
        if(other===prop||other.towerId!==prop.towerId||other.homePos.y<=prop.homePos.y)continue;
        other.homePos.y-=BLOCK;
        if(other.state==='up'){
          other.state='resetting';other.resetT=.47;other.resetFromPos.copy(other.pos);other.resetFromQuat.copy(other.quat)
        }
      }
      prop.towerId=null
    }
    prop.state='up';prop.cooldown=.82;prop.homePos.copy(at);prop.pos.copy(at);
    prop.quat.copy(prop.homeQuat);prop.object.quaternion.copy(prop.homeQuat);prop.object.position.copy(at);
    prop.vel.set(0,0,0);prop.angVel.set(0,0,0)
  }

  function resetAll() {
    for (const p of props) {
      if (p.state === 'up') continue;
      p.state = 'resetting';
      p.resetT = 0;
      p.resetFromPos.copy(p.pos);
      p.resetFromQuat.copy(p.quat);
      p.vel.set(0, 0, 0);
      p.angVel.set(0, 0, 0);
    }
  }

  return {
    group,
    props,
    hitRadius: 0.55,
    update,
    knockFrom,
    setDown,
    resetAll,
  };
}
