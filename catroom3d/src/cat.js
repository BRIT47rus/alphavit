import {suits} from './passport.js';
import {outfit,bib} from './craft.js';
import {makePaws} from './softpaws.js';
import {makePetting} from './kitten-petting.js';
import {refineGrooming, sweep} from './grooming.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROOM_LAYOUT, createSoftShadowTexture } from './room.js';

/**
 * Котёнок «Буквоша».
 *
 * По умолчанию — процедурная мультяшная заглушка из примитивов.
 * Замена на готовую модель: `await cat.loadModel('assets/models/cast/Bukwosha.glb')`.
 * Ожидается модель ростом ~1.7 юнита, стоящая на y = 0 и смотрящая в +Z.
 * Класс сам нормализует размер/центровку и поднимает слоты одежды.
 *
 * Аксессуары: `equipItem('head', 'cap' | 'crown')`, `equipItem('neck', 'bow')`,
 * `equipItem(slot, null)` — снять. Замена на .glb: `loadAccessoryModel(itemId, url)`.
 */

export const ACCESSORY_SLOTS = Object.freeze(['head', 'neck']);

export const ACCESSORY_ITEMS = Object.freeze({
  ...Object.fromEntries(suits.flatMap(([id,label])=>[[id,{slot:'head',label}],[id+'Vest',{slot:'neck',label}]])),
  daisy: {slot:'head',label:'Панама садовника',modelSize:.83},
  scarf: {slot:'neck',label:'Морской платок',modelSize:.52},
  redbow:{slot:'neck',label:'Алый бантик',modelSize:.46},
  cape:{slot:'neck',label:'Праздничная мантия',modelSize:.86},
  royal: {slot:'head',label:'Корона азбуки',modelSize:.6},
  space: {slot:'head',label:'Шлем космонавта',modelSize:1.2},
  wizard: Object.freeze({ slot: 'head', label: 'Звездочёт', modelSize: 0.65 }),
  cap: Object.freeze({ slot: 'head', label: 'Кепка', modelSize: 0.58 }),
  crown: Object.freeze({ slot: 'head', label: 'Корона', modelSize: 0.5 }),
  bow: Object.freeze({ slot: 'neck', label: 'Бантик', modelSize: 0.46 }),
});

const HEAD_ANCHOR_POS = new THREE.Vector3(0, 1.2, 0.04);
// Слоты — локальные координаты относительно headGroup / modelAnchor,
// поэтому шапка и бантик двигаются вместе с головой.
const SLOT_POSITIONS = Object.freeze({
  head: new THREE.Vector3(0, 0.51, 0),
  neck: new THREE.Vector3(0, -0.44, 0.4),
});
// Посадка аксессуаров на GLB-модель (рост 1.7): макушка между ушами ~y 1.58,
// шейка под подбородком ~y 0.87. Локально относительно modelAnchor (0, 1.2, 0.04).
const MODEL_SLOT_POSITIONS = Object.freeze({
  head: new THREE.Vector3(0, 0.385, 0.035),
  neck: new THREE.Vector3(0, -0.33, 0.37),
});

const MODEL_TARGET_HEIGHT = 1.7;
const TAU = Math.PI * 2;
const TOUCH_GESTURES = Object.freeze({ear: 'Curious', belly: 'Laugh', tail: 'Proud'});
const PET_REACTIONS = new Set(['Hello', 'Hug', ...Object.values(TOUCH_GESTURES)]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function lerpAngle(current, target, t) {
  let delta = (target - current + Math.PI) % TAU;
  if (delta < 0) delta += TAU;
  delta -= Math.PI;
  return current + delta * t;
}

// In the room we look down from above. Lift only the airborne section of the
// V5 toss to clear the face and hat. Leave both paw contacts exactly in place.
function raiseToss(clip,ball) {
  const path = clip.tracks.find(track => track.name === ball.name + '.position');
  if (!path) return;
  const release = 17 / 24, catchAt = 52 / 24;
  for (let i=0; i<path.times.length; i++) {
    const u = (path.times[i]-release) / (catchAt-release);
    if (u>0 && u<1) path.values[3*i+1] += .9 * 4*u*(1-u);
  }
}

function disposeMaterial(material) {
  if (!material) return;
  ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap'].forEach((key) => {
    material[key]?.dispose?.();
  });
  material.dispose?.();
}

function disposeObject(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry?.dispose?.();
    if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
    else disposeMaterial(obj.material);
  });
}

export class Cat {
  constructor({ shadowTexture } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'Cat';
    this.group.userData.interactive = 'cat';

    this.motion = new THREE.Group();
    this.motion.name = 'CatMotion';
    this.group.add(this.motion);

    // Мягкая тень всегда лежит на полу и не прыгает вместе с котом.
    const tex = shadowTexture || createSoftShadowTexture();
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, color: 0x5b3a2a, transparent: true, opacity: 0.78, depthWrite: false }),
    );
    this.shadow.name = 'CatShadow';
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(1.95, 1.38, 1);
    this.shadow.position.y = 0.061;
    this.shadow.renderOrder = 2;
    this.shadow.userData.noHit = true;
    this.group.add(this.shadow);

    // Слоты одежды создаются один раз и переезжают вместе с головой.
    this.slots = {
      head: new THREE.Group(),
      neck: new THREE.Group(),
    };
    this.slots.head.name = 'Slot_Head';
    this.slots.neck.name = 'Slot_Neck';
    this.slots.head.position.copy(SLOT_POSITIONS.head);
    this.slots.neck.position.copy(SLOT_POSITIONS.neck);
    this.equipped = { head: null, neck: null };

    this._accessoryObjects = new Map();
    this._accessoryTemplates = new Map();
    this._loader = new GLTFLoader();

    // Состояние и таймеры анимации.
    this.time = Math.random() * 10;
    this.state = 'idle'; // 'idle' | 'walk' | 'eat'
    this.restYaw = 0.56;
    this._yaw = this.restYaw;
    this.group.rotation.y = this._yaw;
    this.jump = null;
    this.happyTime = 0;
    this._move = null;
    this._moveResolve = null;
    this._eat = null;
    this._eatResolve = null;
    this._blinkTimer = 1.6 + Math.random() * 2.4;
    this._blinkTime = 0;
    this._earTwitch = 0;

    // Покой и настроение: засыпает, если долго не трогать; грустит, если голоден/скучно.
    this.bed=ROOM_LAYOUT.bed;
    this.idleTime = 0;
    this.sleeping = false;
    this._sad = false;
    this._moving = false;
    this._lids = [];
    this._reduced = matchMedia('(prefers-reduced-motion: reduce)');

    // Модель / заглушка.
    this.procedural = null;
    this.rig = null;
    this.visualModel = null;
    this.model = null;
    this.modelPivot = null;
    this.modelAnchor = null;
    this.mixer = null;
    this.usingModel = false;
    this._clips = new Map();
    this._actions = new Map();
    this._activeAction = null;
    this._activeActionName = '';
    this._boneSlots = false;

    this._buildProcedural();
  }

  /* ------------------------------------------------------------------ */
  /*  Процедурный котёнок                                                */
  /* ------------------------------------------------------------------ */

  _buildProcedural() {
    const M = createCatMaterials();
    const rig = new THREE.Group();
    rig.name = 'ProceduralCat';

    // --- Туловище: оранжевое яйцо с кремовым животиком (текстура в полоску) ---
    const body = new THREE.Group();
    body.name = 'Torso';
    body.position.set(0, 0.69, 0);
    addPart(body, new THREE.SphereGeometry(0.42, 28, 20), M.bodyFur, 0, 0, 0, 0.93, 1.08, 0.86);
    addPart(body, new THREE.SphereGeometry(0.3, 22, 16), M.cream, 0, -0.03, 0.255, 0.8, 1.04, 0.44);
    rig.add(body);

    // --- Задние лапки с полосочками и кремовыми стопами ---------------
    const makeHindLeg = (side) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.195, 0.3, 0);
      addPart(leg, new THREE.SphereGeometry(0.2, 20, 16), M.fur, 0, 0, 0, 0.78, 1.2, 0.86);
      // Полосочки-колечки на лапке.
      addPart(leg, new THREE.SphereGeometry(0.2, 16, 10), M.stripe, 0, 0.085, 0, 0.8, 0.13, 0.89);
      addPart(leg, new THREE.SphereGeometry(0.2, 16, 10), M.stripe, 0, -0.055, 0, 0.8, 0.13, 0.89);

      // Стопа — кремовая, с тремя пальчиками.
      const foot = new THREE.Group();
      foot.position.set(side * 0.012, -0.2, 0.075);
      foot.rotation.y = side * 0.12;
      addPart(foot, new THREE.SphereGeometry(0.15, 18, 14), M.cream, 0, 0, 0, 1.08, 0.64, 1.3);
      [-0.088, 0, 0.088].forEach((dx, i) => {
        addPart(foot, new THREE.SphereGeometry(0.062, 12, 10), M.cream, dx, 0.006, i === 1 ? 0.2 : 0.175, 1, 0.95, 1.1);
      });
      leg.add(foot);
      rig.add(leg);
      return leg;
    };
    const haunchL = makeHindLeg(-1);
    const haunchR = makeHindLeg(1);

    // --- Передние лапки-ручки: разведены в стороны, с розовыми подушечками ---
    const ARM_REST_Z = 0.95;
    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.325, 0.9, 0.06);
      pivot.rotation.z = side * ARM_REST_Z;
      addPart(pivot, new THREE.CapsuleGeometry(0.097, 0.26, 6, 14), M.fur, 0, -0.2, 0);
      // Полосочки на ручке.
      addPart(pivot, new THREE.SphereGeometry(0.1, 14, 10), M.stripe, 0, -0.145, 0, 1.08, 0.26, 1.08);
      addPart(pivot, new THREE.SphereGeometry(0.1, 14, 10), M.stripe, 0, -0.265, 0, 1.07, 0.24, 1.07);
      // Кремовая ладошка с пальчиками.
      addPart(pivot, new THREE.SphereGeometry(0.13, 18, 14), M.cream, 0, -0.475, 0.012, 1.06, 0.94, 0.66);
      [-0.085, 0, 0.085].forEach((dx, i) => {
        addPart(pivot, new THREE.SphereGeometry(0.055, 12, 10), M.cream, dx, i === 1 ? -0.575 : -0.55, 0.02, 1, 1.05, 0.78);
      });
      // Розовые подушечки (смотрят вперёд, +Z).
      addPart(pivot, new THREE.SphereGeometry(0.058, 14, 10), M.pad, 0, -0.472, 0.094, 1.1, 0.95, 0.32);
      addPart(pivot, new THREE.SphereGeometry(0.027, 10, 8), M.pad, -0.085, -0.552, 0.06, 1, 1.1, 0.36);
      addPart(pivot, new THREE.SphereGeometry(0.027, 10, 8), M.pad, 0, -0.578, 0.06, 1, 1.1, 0.36);
      addPart(pivot, new THREE.SphereGeometry(0.027, 10, 8), M.pad, 0.085, -0.552, 0.06, 1, 1.1, 0.36);
      rig.add(pivot);
      return pivot;
    };
    const frontLegL = makeArm(-1);
    const frontLegR = makeArm(1);

    // --- Голова ------------------------------------------------------
    const headGroup = new THREE.Group();
    headGroup.name = 'CatHead';
    headGroup.position.copy(HEAD_ANCHOR_POS);
    rig.add(headGroup);

    // Шарик головы с нарисованными полосками (лобик, бровки, щёчки).
    addPart(headGroup, new THREE.SphereGeometry(0.5, 36, 24), M.headFur, 0, 0.03, 0, 1.16, 0.96, 0.99);

    // Пушистые щёчки — три прядки-треугольничка с каждой стороны.
    const cheekGeo = new THREE.ConeGeometry(0.08, 1, 10);
    [-1, 1].forEach((side) => {
      [
        { y: -0.035, z: 0.0, tilt: 0.1, len: 0.19 },
        { y: -0.12, z: 0.03, tilt: 0.32, len: 0.21 },
        { y: -0.2, z: 0.06, tilt: 0.62, len: 0.17 },
      ].forEach((tuft) => {
        const angle = Math.PI / 2 + tuft.tilt;
        const dir = new THREE.Vector3(side * Math.sin(angle), Math.cos(angle), 0);
        const dy = (tuft.y - 0.03) / 0.48;
        const dz = tuft.z / 0.495;
        const surfX = 0.58 * Math.sqrt(Math.max(0.05, 1 - dy * dy - dz * dz));
        const cone = new THREE.Mesh(cheekGeo, M.fur);
        cone.scale.set(1, tuft.len, 0.62);
        cone.rotation.z = -side * angle;
        cone.position.set(
          side * surfX + dir.x * (tuft.len / 2 - 0.08),
          tuft.y + dir.y * (tuft.len / 2 - 0.08),
          tuft.z,
        );
        cone.userData.decor = true;
        headGroup.add(cone);
      });
    });

    // Большие ушки с розовой серединкой и прядками шёрстки.
    const EAR_REST_Z = 0.34;
    const earOuterGeo = new THREE.ConeGeometry(0.25, 0.44, 20);
    const earInnerGeo = new THREE.SphereGeometry(0.135, 18, 14);
    const earDeepGeo = new THREE.SphereGeometry(0.075, 14, 10);
    const earTuftGeo = new THREE.ConeGeometry(0.032, 0.13, 8);
    const makeEar = (side) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.36, 0.34, -0.03);
      ear.rotation.z = -side * EAR_REST_Z;
      ear.rotation.x = -0.08;
      const outer = addPart(ear, earOuterGeo, M.fur, 0, 0.1, 0, 1, 1, 0.62);
      outer.userData.decor = true;
      // Мягкая розовая серединка (овал) и более тёмная впадинка.
      const inner = addPart(ear, earInnerGeo, M.earInner, 0, 0.07, 0.086, 0.92, 1.42, 0.26, 18, 14);
      inner.rotation.x = -0.06;
      inner.userData.decor = true;
      const deep = addPart(ear, earDeepGeo, M.earDeep, 0, 0.04, 0.118, 0.9, 1.45, 0.24, 14, 10);
      deep.userData.decor = true;
      const tuftA = addPart(ear, earTuftGeo, M.cream, -0.045, 0, 0.115, 1, 1, 0.8);
      tuftA.rotation.z = 0.36;
      tuftA.userData.decor = true;
      const tuftB = addPart(ear, earTuftGeo, M.cream, 0.05, 0.005, 0.112, 1, 1, 0.8);
      tuftB.rotation.z = -0.3;
      tuftB.userData.decor = true;
      headGroup.add(ear);
      return ear;
    };
    const earL = makeEar(-1);
    const earR = makeEar(1);

    // Мордочка: две кремовые подушечки, подбородок, розовый носик.
    addPart(headGroup, new THREE.SphereGeometry(0.17, 20, 14), M.cream, -0.098, -0.125, 0.425, 1.1, 0.84, 0.7);
    addPart(headGroup, new THREE.SphereGeometry(0.17, 20, 14), M.cream, 0.098, -0.125, 0.425, 1.1, 0.84, 0.7);
    addPart(headGroup, new THREE.SphereGeometry(0.1, 16, 12), M.cream, 0, -0.225, 0.405, 1.35, 0.62, 0.78);
    addPart(headGroup, new THREE.SphereGeometry(0.062, 16, 12), M.nose, 0, -0.07, 0.548, 1.12, 0.78, 0.62);
    addPart(headGroup, new THREE.SphereGeometry(0.014, 8, 6), M.noseShine, -0.02, -0.052, 0.582, 1, 0.7, 0.5);

    // Улыбка «w» и вертикальная складочка под носиком.
    const mouthGeo = new THREE.TorusGeometry(0.05, 0.0125, 6, 14, Math.PI);
    const mouthArcs = [];
    [-0.05, 0.05].forEach((mx) => {
      const arc = new THREE.Mesh(mouthGeo, M.mouth);
      arc.position.set(mx, -0.152, 0.541);
      arc.rotation.z = Math.PI;
      arc.userData.decor = true;
      headGroup.add(arc);
      mouthArcs.push(arc);
    });
    const philtrum = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.012), M.mouth);
    philtrum.position.set(0, -0.118, 0.534);
    philtrum.userData.decor = true;
    headGroup.add(philtrum);
    this.mouthArcs = mouthArcs;
    this.mouthPhiltrum = philtrum;

    // Большие янтарные глаза с бликами, веком-стрелкой и ресничками.
    const lidGeo = new THREE.TorusGeometry(0.158, 0.0115, 6, 24, Math.PI * 0.82);
    const lashGeo = new THREE.CylinderGeometry(0.005, 0.011, 0.075, 6);
    const makeEye = (side) => {
      const eye = new THREE.Group();
      eye.position.set(side * 0.21, 0.065, 0.44);
      eye.rotation.y = side * 0.36;
      // Белок.
      addPart(eye, new THREE.SphereGeometry(0.152, 24, 18), M.eyeWhite, 0, 0, 0, 1, 1.08, 0.34);
      // Радужка: тёмный ободок → янтарь → большой зрачок.
      const irisX = -side * 0.006;
      addPart(eye, new THREE.SphereGeometry(0.14, 22, 16), M.irisRim, irisX, 0.004, 0.018, 1, 1.07, 0.34);
      addPart(eye, new THREE.SphereGeometry(0.125, 22, 16), M.iris, irisX, 0.004, 0.032, 1, 1.07, 0.34);
      addPart(eye, new THREE.SphereGeometry(0.093, 20, 14), M.pupil, irisX, 0, 0.048, 1, 1.08, 0.36);
      // Блики — в верхней левой части зрачка.
      addPart(eye, new THREE.SphereGeometry(0.043, 12, 10), M.eyeShine, -0.038, 0.052, 0.074, 1, 1, 0.45, 12, 10);
      addPart(eye, new THREE.SphereGeometry(0.02, 10, 8), M.eyeShine, 0.04, -0.042, 0.08, 1, 1, 0.45, 10, 8);
      addPart(eye, new THREE.SphereGeometry(0.011, 8, 6), M.eyeShine, 0.02, 0.03, 0.088, 1, 1, 0.45, 8, 6);
      // Верхнее веко-стрелка: от внешнего уголка через верх к переносице.
      const lid = new THREE.Mesh(lidGeo, M.lash);
      lid.position.set(0, 0.004, 0.016);
      lid.rotation.z = side > 0 ? 0 : Math.PI * 0.18;
      lid.userData.decor = true;
      eye.add(lid);
      // Реснички с внешней стороны.
      [0, 1].forEach((i) => {
        const lash = new THREE.Mesh(lashGeo, M.lash);
        lash.position.set(side * (0.158 + i * 0.016), 0.078 + i * 0.02, 0.016);
        lash.rotation.z = -side * (1.0 + i * 0.26);
        lash.userData.decor = true;
        eye.add(lash);
      });
      headGroup.add(eye);
      return eye;
    };
    const eyeL = makeEye(-1);
    const eyeR = makeEye(1);

    // Румянец на щёчках.
    [-1, 1].forEach((side) => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), M.blush);
      blush.position.set(side * 0.335, -0.1, 0.379);
      blush.rotation.y = side * 0.6;
      blush.scale.y = 0.62;
      blush.userData.noHit = true;
      headGroup.add(blush);
    });

    // Усы — длинные, белые, по три с каждой стороны.
    const whiskerGeo = new THREE.CylinderGeometry(0.005, 0.0035, 1, 5);
    const UP = new THREE.Vector3(0, 1, 0);
    [-1, 1].forEach((side) => {
      [
        { y: -0.088, lift: 0.18, len: 0.36 },
        { y: -0.115, lift: 0.0, len: 0.4 },
        { y: -0.14, lift: -0.16, len: 0.34 },
      ].forEach((w) => {
        const dir = new THREE.Vector3(side * 0.9, w.lift, 0.34).normalize();
        const whisker = new THREE.Mesh(whiskerGeo, M.whisker);
        whisker.quaternion.setFromUnitVectors(UP, dir);
        whisker.scale.y = w.len;
        whisker.position.set(side * 0.21, w.y, 0.495).addScaledVector(dir, w.len / 2);
        whisker.userData.decor = true;
        headGroup.add(whisker);
      });
    });

    // Хвост — трубка из восьми полосатых сегментов, поднятая вверх и загнутая крючком.
    const tailBasePos = new THREE.Vector3(0.168, 0.386, -0.263);
    const tailPose = [
      { x: -0.829, z: -0.406 }, { x: 0.314, z: -0.357 }, { x: 0.28, z: -0.28 }, { x: 0.255, z: -0.17 },
      { x: 0.249, z: 0.158 }, { x: 0.23, z: 0.103 }, { x: 0.478, z: 0.321 }, { x: 0, z: 0 },
    ];
    const tailRadii = [0.118, 0.126, 0.122, 0.114, 0.106, 0.098, 0.09, 0.08];
    const tailMats = [M.stripe, M.fur, M.stripe, M.fur, M.stripe, M.fur, M.stripe, M.fur];
    const tailSegments = [];
    let tailParent = rig;
    tailPose.forEach((pose, i) => {
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? tailBasePos.x : 0, i === 0 ? tailBasePos.y : 0.165, i === 0 ? tailBasePos.z : -0.01);
      seg.rotation.set(pose.x, 0, pose.z);
      addPart(seg, new THREE.SphereGeometry(tailRadii[i], 16, 12), tailMats[i], 0, 0.06, 0, 1, 1.28, 1);
      tailParent.add(seg);
      tailParent = seg;
      tailSegments.push(seg);
    });

    // Слоты одежды крепим к headGroup: аксессуары следуют за каждым наклоном головы.
    this.slots.head.removeFromParent();
    this.slots.neck.removeFromParent();
    this.slots.head.position.copy(SLOT_POSITIONS.head);
    this.slots.neck.position.copy(SLOT_POSITIONS.neck);
    this.slots.head.quaternion.identity();
    this.slots.neck.quaternion.identity();
    this.slots.head.scale.setScalar(1);
    this.slots.neck.scale.setScalar(1);
    headGroup.add(this.slots.head, this.slots.neck);
    this._boneSlots = false;

    this.procedural = rig;
    this.rig = {
      body, haunchL, haunchR, frontLegL, frontLegR, headGroup, earL, earR, eyeL, eyeR,
      tailSegments, tailPose, armRestZ: ARM_REST_Z, earRestZ: EAR_REST_Z,
    };
    this.motion.add(rig);
  }

  /* ------------------------------------------------------------------ */
  /*  Одежда                                                             */
  /* ------------------------------------------------------------------ */

  /**
   * Надеть/снять аксессуар. Слот: 'head' | 'neck'. itemId: 'cap' | 'crown' | 'bow' | null.
   * Возвращает итоговый itemId слота.
   */
  equipItem(slot, itemId = null) {
    if (!ACCESSORY_SLOTS.includes(slot)) {
      throw new Error(`Неизвестный слот одежды: "${slot}"`);
    }
    if (itemId == null) {
      this._detachSlot(slot);
      this.equipped[slot] = null;
      return null;
    }
    const info = ACCESSORY_ITEMS[itemId];
    if (!info) throw new Error(`Неизвестный аксессуар: "${itemId}"`);
    if (info.slot !== slot) {
      throw new Error(`Аксессуар "${itemId}" надевается в слот "${info.slot}", а не "${slot}"`);
    }
    if (this.equipped[slot] === itemId) return itemId;

    // На всякий случай снимаем тот же предмет с другого слота.
    ACCESSORY_SLOTS.forEach((other) => {
      if (other !== slot && this.equipped[other] === itemId) {
        this._detachSlot(other);
        this.equipped[other] = null;
      }
    });

    this._detachSlot(slot);
    const object = this._getAccessoryObject(itemId);
    this.slots[slot].add(object);
    this.equipped[slot] = itemId;
    return itemId;
  }

  _detachSlot(slot) {
    const slotGroup = this.slots[slot];
    for (const child of [...slotGroup.children]) slotGroup.remove(child);
  }

  _getAccessoryObject(itemId) {
    if (!this._accessoryObjects.has(itemId)) {
      const template = this._accessoryTemplates.get(itemId);
      const object = template ? template.clone(true) : buildProceduralAccessory(itemId);
      object.name = `Accessory_${itemId}`;
      object.userData.accessoryItem = itemId;
      this._accessoryObjects.set(itemId, object);
    }
    return this._accessoryObjects.get(itemId);
  }

  /**
   * Подменить процедурный аксессуар на .glb.
   * Модель нормализуется: для головных предметов низ на y = 0, для бантика центр в (0,0,0).
   */
  async loadAccessoryModel(itemId, glbUrl) {
    const info = ACCESSORY_ITEMS[itemId];
    if (!info) throw new Error(`Неизвестный аксессуар: "${itemId}"`);
    const gltf = await this._loader.loadAsync(glbUrl);
    const source = gltf.scene || gltf.scenes?.[0];
    if (!source) throw new Error(`В файле ${glbUrl} нет сцены`);

    source.updateMatrixWorld(true);
    const initialBox = new THREE.Box3().setFromObject(source);
    const size = initialBox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    source.scale.multiplyScalar(info.modelSize / maxDim);
    source.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(source);
    const center = box.getCenter(new THREE.Vector3());
    source.position.x -= center.x;
    source.position.z -= center.z;
    source.position.y -= info.slot === 'head' ? box.min.y : center.y;

    const wrapper = new THREE.Group();
    wrapper.name = `AccessoryTemplate_${itemId}`;
    wrapper.add(source);
    this._accessoryTemplates.set(itemId, wrapper);

    // Сбрасываем старый кэш и, если предмет надет, переодеваем его.
    if (this._accessoryObjects.has(itemId)) this._accessoryObjects.delete(itemId);
    const currentlyEquipped = this.equipped[info.slot] === itemId;
    if (currentlyEquipped) {
      this._detachSlot(info.slot);
      this.equipped[info.slot] = null;
      this.equipItem(info.slot, itemId);
    }
    return source;
  }

  /** Загрузить несколько замен аксессуаров: { cap: 'assets/models/accessories/cap.glb', ... }. */
  async loadAccessoryModels(map) {
    const entries = Object.entries(map || {}).filter(([itemId, url]) => ACCESSORY_ITEMS[itemId] && url);
    await Promise.all(entries.map(([itemId, url]) => this.loadAccessoryModel(itemId, url)));
  }

  /* ------------------------------------------------------------------ */
  /*  Замена заглушки на GLB                                             */
  /* ------------------------------------------------------------------ */

  /**
   * Загружает .glb/.gltf вместо процедурного котёнка.
   * При ошибке заглушка остаётся на месте, промис отклоняется.
   */
  async loadModel(glbUrl) {
    if (!glbUrl) throw new Error('loadModel: не передан путь к .glb');
    const gltf = await this._loader.loadAsync(glbUrl);
    const source = gltf.scene || gltf.scenes?.[0];
    if (!source) throw new Error(`В файле ${glbUrl} нет сцены`);

    // Нормализуем: ставим на пол, центрируем по X/Z, вписываем в рост 1.7.
    source.updateMatrixWorld(true);
    const initialBox = new THREE.Box3().setFromObject(source);
    const initialSize = initialBox.getSize(new THREE.Vector3());
    if (initialSize.y < 0.001) throw new Error('loadModel: модель нулевой высоты');
    source.scale.multiplyScalar(MODEL_TARGET_HEIGHT / initialSize.y);
    source.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(source);
    const center = box.getCenter(new THREE.Vector3());
    source.position.x -= center.x;
    source.position.z -= center.z;
    source.position.y -= box.min.y;

    // Снимаем слоты со старой головы, не теряя надетую одежду.
    this.slots.head.removeFromParent();
    this.slots.neck.removeFromParent();
    this.slots.head.scale.setScalar(1);
    this.slots.neck.scale.setScalar(1);
    this.slots.head.quaternion.identity();
    this.slots.neck.quaternion.identity();

    this._disposeVisual();

    const wrapper = new THREE.Group();
    wrapper.name = 'LoadedCat';
    // Отдельная «ось» модели (ноги на y = 0): через неё делаем подскок и лёгкий наклон,
    // не задевая нормализацию масштаба и позиции самого source.
    const pivot = new THREE.Group();
    pivot.name = 'LoadedCatPivot';
    pivot.add(source);
    wrapper.add(pivot);

    // Якорь одежды — внутри pivot, чтобы наряды наклонялись вместе с моделью.
    const anchor = new THREE.Group();
    anchor.name = 'ModelEquipmentAnchor';
    anchor.position.copy(HEAD_ANCHOR_POS);
    pivot.add(anchor);

    // Кости-крепления из GLB (Slot_Head / Slot_Neck — дочерние к Head / Chest):
    // наряды едут за анимированной головой и шеей, а не висят неподвижно.
    // Масштаб слота компенсирует нормализацию source (рост 1.7).
    const headAttach = source.getObjectByName('Slot_Head');
    const neckAttach = source.getObjectByName('Slot_Neck');
    const invScale = 1 / (source.scale.x || 1);
    if (headAttach && neckAttach) {
      this.slots.head.position.set(0, 0, 0);
      this.slots.neck.position.set(0, 0, 0);
      this.slots.head.scale.setScalar(invScale);
      this.slots.neck.scale.setScalar(invScale);
      headAttach.add(this.slots.head);
      neckAttach.add(this.slots.neck);
      this._boneSlots = true;
    } else {
      this.slots.head.position.copy(MODEL_SLOT_POSITIONS.head);
      this.slots.neck.position.copy(MODEL_SLOT_POSITIONS.neck);
      anchor.add(this.slots.head, this.slots.neck);
      this._boneSlots = false;
    }

    // Веки для моргания: якоря Eye_L / Eye_R сидят на кости Head и едут вместе с головой.
    this._setupEyelids(source, invScale);
    this._ball = source.getObjectByName('BukwoshaBall');
    if (this._ball) this._ball.visible = false;
    this._forelock = source.getObjectByName('Fringe');
    this._head = source.getObjectByName('Head');
    this._root = source.getObjectByName('Root');
    this._floor = this._root?.position.y;
    this._faces = [];

    // Скины с анимацией костей могут выйти за исходный bounding box — не отсекаем.
    source.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        obj.frustumCulled = false;
        // После нормализации raycast использует границы неподвижной модели.
        // Дать кончику хвоста место для взмаха, не пересчитывая все вершины в каждом кадре.
        if (obj.boundingBox && obj.skeleton.bones.some(bone => bone.name === 'Tail1')) {
          obj.boundingBox.expandByScalar(.3 * invScale);
          obj.boundingSphere = obj.boundingBox.getBoundingSphere(new THREE.Sphere());
        }
      }
      // The textured muzzle and the raised nose share the same expressions.
      if (obj.morphTargetDictionary?.Smile != null) this._faces.push(obj);
    });
    this._face = this._faces[0];

    this.visualModel = wrapper;
    this.model = source;this.headBase=null;this.softPaws=makePaws(source);
    this._petting = makePetting(source, this._faces);
    this.modelPivot = pivot;
    this.modelAnchor = anchor;
    this.procedural = null;
    this.rig = null;
    this.usingModel = true;
    this.motion.add(wrapper);

    // У клипов V5 уже есть мимика, у действий комнаты она задаётся отдельно.
    this._expressive = new Set();
    this._clips.clear();
    this._actions.clear();
    this._activeAction = null;
    this._activeActionName = '';
    if (gltf.animations?.length) {
      this.mixer = new THREE.AnimationMixer(source);
      gltf.animations.forEach((clip) => {
        refineGrooming(source, clip);
        if (clip.name === 'Catch' && this._ball) raiseToss(clip, this._ball);
        if (clip.tracks.some(track => track.name.endsWith('.morphTargetInfluences'))) {
          this._expressive.add(clip.name);
        }
        // The fitted patches now follow the Lids channel, including fades
        // to the older sleeping/eating clips with no eyelid animation.
        if (this._fittedLids) clip.tracks = clip.tracks.filter(track => !/^Blink[LR]\.scale$/.test(track.name));
        this._clips.set(clip.name, clip);
        this._actions.set(clip.name, this.mixer.clipAction(clip));
      });
      const initial = this._resolveClipName('Idle') || gltf.animations[0].name;
      this._activateAction(initial, 0);
    }

    return source;
  }

  /** Веки на якорях Eye_L / Eye_R (если они есть в GLB). */
  _setupEyelids(source, invScale = 1) {
    this._lids = [];
    const patches = ['BlinkL', 'BlinkR'].map(name => source.getObjectByName(name));
    this._fittedLids = patches.every(obj => obj?.isMesh);
    if (this._fittedLids) {
      for (const mesh of patches) {
        mesh.scale.setScalar(1);
        mesh.visible = false;
        mesh.userData.noHit = true;
        mesh.material.transparent = true;
        mesh.material.depthWrite = false;
        this._lids.push({mesh});
      }
      return;
    }
    const left = source.getObjectByName('Eye_L');
    const right = source.getObjectByName('Eye_R');
    if (!left || !right) return;
    const material = new THREE.MeshStandardMaterial({ color: 0xf39a41, roughness: 0.9, metalness: 0 });
    const geometry = new THREE.SphereGeometry(1, 18, 12);
    const specs = [
      { anchor: left, rx: 0.148, ry: 0.124, rz: 0.06 },
      { anchor: right, rx: 0.162, ry: 0.132, rz: 0.064 },
    ];
    specs.forEach(({ anchor, rx, ry, rz }) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = 'Eyelid';
      mesh.userData.noHit = true;
      mesh.visible = false;
      mesh.scale.set(rx * invScale, 0.001, rz * invScale);
      anchor.add(mesh);
      this._lids.push({ mesh, rx: rx * invScale, ry: ry * invScale, rz: rz * invScale });
    });
  }

  /** Имя клипа из GLB без учёта регистра; null, если такого клипа нет. */
  _resolveClipName(name) {
    if (this._actions.has(name)) return name;
    const lower = String(name).toLowerCase();
    for (const key of this._actions.keys()) {
      if (key.toLowerCase() === lower) return key;
    }
    return null;
  }

  /**
   * Переключить клип скелетной анимации (с плавным кроссфейдом).
   * once=true — проиграть один раз и застыть на последнем кадре (Eat).
   */
  _activateAction(name, fade = 0.16, { once = false, timeScale = 1 } = {}) {
    const action = this._actions.get(name);
    if (!action) return;
    const prev = this._activeAction;
    if (action === prev && !once) {
      action.setEffectiveTimeScale(timeScale);
      return;
    }
    action.reset();
    action.enabled = true;
    action.setEffectiveWeight(1);
    action.setEffectiveTimeScale(timeScale);
    if (once) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
    }
    if (fade > 0) action.fadeIn(fade);
    action.play();
    if (prev && prev !== action) {
      if (fade > 0) prev.fadeOut(fade);
      else prev.stop();
    }
    this._activeAction = action;
    this._activeActionName = name;
  }

  _disposeVisual() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this._clips.clear();
    this._actions.clear();
    this._activeAction = null;
    this._activeActionName = '';
    this._boneSlots = false;
    this._face = null;
    this._faces = [];
    this._head = this._root = this._ball = this._forelock = null;
    this.softPaws = null;
    this._petting = null;
    this._lids = [];
    if (this.procedural) {
      this.motion.remove(this.procedural);
      disposeObject(this.procedural);
      this.procedural = null;
      this.rig = null;
    }
    if (this.visualModel) {
      // Слоты могли быть детьми костей внутри модели — вынимаем до dispose.
      this.slots.head.removeFromParent();
      this.slots.neck.removeFromParent();
      this.motion.remove(this.visualModel);
      disposeObject(this.visualModel);
      this.visualModel = null;
      this.model = null;
      this.modelPivot = null;
      this.modelAnchor = null;
      this.usingModel = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Движение и анимации                                                */
  /* ------------------------------------------------------------------ */

  /** Идёт к точке (x, z). Промис резолвится по прибытии (или false, если путь перебит). */
  moveTo(x, z, { speed = 2.8, faceYaw, autonomous = false } = {}) {
    if (this._eat) return Promise.resolve(false);
    if (this._move?.follow) {
      this._move = null;
      this._moving = false;
      if (this.state === 'play') this.state = 'idle';
    }
    if (this._moveResolve) this._finishMove(false);
    this.wake();

    const dx = x - this.group.position.x;
    const dz = z - this.group.position.z;
    if (Math.hypot(dx, dz) < 0.035) {
      this.group.position.set(x, this.group.position.y, z);
      if (Number.isFinite(faceYaw)) this.restYaw = faceYaw;
      return Promise.resolve(true);
    }

    this.state = 'walk';
    this._move = { x, z, speed, autonomous, faceYaw: Number.isFinite(faceYaw) ? faceYaw : null };
    return new Promise((resolve) => {
      this._moveResolve = resolve;
    });
  }

  /**
   * Игра с удочкой: бежит за динамической целью (x, z), пока цель движется.
   * Дойдя до приманки, останавливается и смотрит на неё; еду не прерывает.
   */
  follow(x, z, { speed = 3.2 } = {}) {
    if (this._eat) return;
    if (this._move && !this._move.follow) {
      if (this._moveResolve) this._finishMove(false);
      else this._move = null;
    }
    if (this.state !== 'play') {
      if (this._moveResolve) this._finishMove(false);
      this.state = 'play';
    }
    this.wake();
    const target = this._move && this._move.follow ? this._move : { follow: true, x, z, speed, faceYaw: null };
    target.x = x;
    target.z = z;
    target.speed = speed;
    target.faceYaw = null;
    this._move = target;
  }

  stopFollow() {
    if (this._move?.follow) this._move = null;
    if (this.state === 'play') this.state = 'idle';
    this._moving = false;
  }

  cancelWalk(){if(this._move)this._finishMove(false)}

  _finishMove(result) {
    const resolve = this._moveResolve;
    this._moveResolve = null;
    this._move = null;
    this._moving = false;
    if (this.state === 'walk' || this.state === 'play') this.state = 'idle';
    resolve?.(result);
  }

  /** Задать направление взгляда в покое (радианы, 0 — в +Z). */
  faceYaw(yaw) {
    if (!Number.isFinite(yaw)) return;
    this.restYaw = yaw;
    if (this._move && this._move.faceYaw != null) this._move.faceYaw = yaw;
  }

  hasGesture(name){
    return this._expressive?.has(name)??false;
  }

  /** Область реального попадания. Касание рядом с котом остаётся обычным поглаживанием. */
  touchPart(hit) {
    if (!hit?.object || !hit.point) return null;
    const {object, point, face, barycoord} = hit;
    for (let node = object; node && node !== this.group; node = node.parent) {
      if (node === this.rig?.earL || node === this.rig?.earR || /^Ear[LR]$/.test(node.name)) return 'ear';
      if (node === this.rig?.tailSegments[0]) return 'tail';
      if (node === this.rig?.body) return node.worldToLocal(point.clone()).z > .1 ? 'belly' : null;
      if (node.name === 'SilkChest') return 'belly';
    }

    // У V5 тело, уши и хвост сшиты в одну сетку. Веса треугольника следуют
    // за позой котёнка при любом ракурсе, в том числе когда хвост перед лапой.
    if (!object.isSkinnedMesh || !face || !barycoord) return null;
    const {skinIndex, skinWeight} = object.geometry.attributes;
    let tail = 0, ear = 0, torso = 0;
    for (const [vertex, fraction] of [[face.a,barycoord.x],[face.b,barycoord.y],[face.c,barycoord.z]]) {
      for (let i = 0; i < skinWeight.itemSize; i++) {
        const weight = skinWeight.getComponent(vertex, i) * fraction;
        if (!weight) continue;
        const name = object.skeleton.bones[skinIndex.getComponent(vertex, i)].name;
        if (name.startsWith('Tail')) tail += weight;
        if (/^Ear[LR]$/.test(name)) ear += weight;
        if (name === 'Spine' || name === 'Hips' || name === 'Chest') torso += weight;
      }
    }
    if (tail > .4) return 'tail';
    if (ear > .3) return 'ear';
    // В основании уха мех привязан к голове. Координаты относительно кости,
    // а не экрана, отделяют его от лба и животик от спинки.
    const head = this._head?.worldToLocal(point.clone());
    if (head && head.y > .29 && Math.abs(head.x) > .27) return 'ear';
    const spine = object.skeleton.getBoneByName('Spine');
    if (torso > .32 && spine && spine.worldToLocal(point.clone()).z > .1) return 'belly';
    return null;
  }

  get canStroke() {
    return !!this._petting && this.state === 'idle' && !this._move && !this.sleeping &&
      !this.bedtime && (!this.habit || PET_REACTIONS.has(this.habit)) && !this._eat && !this.happyTime && !this.jump &&
      !this.hug && !this.reach && !Number.isFinite(this.playTime);
  }

  get petting() { return !!this._petting?.active; }

  stroke(side = 0) {
    if (!this.canStroke || !Number.isFinite(side)) return false;
    // После короткого касания можно сразу же гладить, пока мордочка крупным планом.
    this.habit = null;
    this.idleTime = 0;
    this._petting.stroke(side);
    return true;
  }

  reactToTouch(part) {
    const name = TOUCH_GESTURES[part];
    if (!name || !this.rig) return this.react(name || 'Hug');
    if (!this._reduced.matches && !this.hug && !this.bedtime) this.gesture(name);
  }

  /** Одно движение до конца клипа либо до следующего действия ребёнка. */
  gesture(name){
    if(!this.sleeping&&this.state==='idle'){
      if(this.habit===name)return;
      this.jump=null;
      this.happyTime=0;
      this.habit=name;
      const still=this._reduced.matches && (name==='Wash'||name==='Stretch');
      this.habitTime=still ? 1.15 : this._clips.get(name)?.duration ?? 2.46;
      if(this._activeActionName===name)this._activeAction.reset();
    }
  }

  /** У персонажа V5 прыжок и перенос веса уже записаны в клипе. */
  react(name, strength=1){
    if(this._reduced.matches)return;
    if(!this.hasGesture(name))return this.celebrate(strength);
    if(this.state!=='idle'||this.hug||this.bedtime)return;
    this.wake();
    this.gesture(name);
  }

  trackFace(dt,resting){
    const head=this._head;
    if(!head)return;
    const watch=resting&&!this.sleeping&&!this.habit&&!this._reduced.matches&&this.gaze;
    this.lookX=damp(this.lookX||0,watch?this.gaze.x:0,6,dt);
    this.lookY=damp(this.lookY||0,watch?this.gaze.y:0,6,dt);
    this.headBase??=new THREE.Quaternion();this.headBase.copy(head.quaternion);
    head.rotateY(-.33*this.lookX);head.rotateX(.21*this.lookY+.179*(this.reach||0));head.rotateZ(-.078*this.lookX);
  }


  wake() {
    this.idleTime = 0;
    this.sleeping = false;
    if (this._move?.autonomous) this._finishMove(false);
    this._outing = false;
  }

  /** Грустное настроение (голоден или скучает) — включается из main по состоянию. */
  setSad(on) {
    const sad = Boolean(on);
    if (sad === this._sad) return;
    this._sad = sad;
    if (sad) {
      this.sleeping = false;
      this.idleTime = 0;
    }
  }

  /** Радостный подпрыг (можно звать в любой момент, даже во время еды). */
  celebrate(strength = 1) {
    if (this._reduced.matches) return;
    this.habit=null;
    const s = clamp(Number(strength) || 1, 0.4, 1.6);
    this.jump = { t: 0, duration: 0.74, height: 0.46 * s };
    this.happyTime = Math.max(this.happyTime, 1.4);
    this.wake();
  }

  /** Анимация поедания; промис резолвится, когда кот доел. */
  eat(duration = 1.5) {
    if (this._eat) return Promise.resolve(false);
    if (this._move?.follow) {
      this._move = null;
      this._moving = false;
      if (this.state === 'play') this.state = 'idle';
    }
    if (this._moveResolve) this._finishMove(false);
    this.wake();
    this.state = 'eat';
    return new Promise((resolve) => {
      this._eat = { t: 0, duration };
      this._eatResolve = resolve;
    });
  }

  getHeadWorldPosition(out = new THREE.Vector3()) {
    if (this.usingModel && this.modelAnchor) {
      this.modelAnchor.getWorldPosition(out);
    } else if (this.rig) {
      this.rig.headGroup.getWorldPosition(out);
    } else {
      this.group.getWorldPosition(out);
      out.y += 1.4;
    }
    out.y += 0.25;
    return out;
  }

  update(dt) {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    if (safeDt === 0) return;
    this.time += safeDt;
    const t = this.time;

    const caress = this._petting?.beginFrame(safeDt, this.canStroke && !this.habit) ?? 0;
    this.softPaws?.restore();
    if(this.headBase)this._head?.quaternion.copy(this.headBase);
    if (this.mixer) this.mixer.update(safeDt);
    if(this.habit&&(this.sleeping||this.state!=='idle'||(this.habitTime-=safeDt)<=0))this.habit=null;

    // --- Перемещение по комнате -------------------------------------
    this._moving = false;
    if (this._move) {
      const pos = this.group.position;
      const move = this._move;
      const dx = move.x - pos.x;
      const dz = move.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (move.follow) {
        // Игра с удочкой: бежим к приманке, у цели — следим за ней взглядом.
        const stopDist = 0.66;
        if (dist > stopDist) {
          const step = Math.min(dist - stopDist, move.speed * safeDt);
          if (dist > 0.00001) {
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            this._yaw = lerpAngle(this._yaw, Math.atan2(dx, dz), 1 - Math.exp(-12 * safeDt));
            this._moving = step > 0.00005;
          }
          if (dist <= stopDist + 0.03) {
            this._yaw = lerpAngle(this._yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * safeDt));
          }
        } else if (dist > 0.00001) {
          this.restYaw = Math.atan2(dx, dz);
          this._yaw = lerpAngle(this._yaw, this.restYaw, 1 - Math.exp(-8 * safeDt));
        }
      } else {
        const step = Math.min(dist, move.speed * safeDt);
        if (dist > 0.00001) {
          pos.x += (dx / dist) * step;
          pos.z += (dz / dist) * step;
          this._yaw = lerpAngle(this._yaw, Math.atan2(dx, dz), 1 - Math.exp(-11 * safeDt));
        }
        if (step >= dist - 0.00001) {
          pos.x = move.x;
          pos.z = move.z;
          if (move.faceYaw != null) this.restYaw = move.faceYaw;
          else if (dist > 0.00001) this.restYaw = Math.atan2(dx, dz);
          this._finishMove(true);
        }
      }
    }
    const walking = (this.state === 'walk' && Boolean(this._move))
      || (this.state === 'play' && this._moving);
    if (!walking) {
      this._yaw = lerpAngle(this._yaw, this.restYaw, 1 - Math.exp(-6 * safeDt));
    }
    this.group.rotation.y = this._yaw;

    // --- Покой: засыпает, если долго не трогать; грустит по флагу main ---
    const resting = this.state === 'idle' && !this._eat && !this.happyTime && !this.jump;
    if (resting && !this.habit && !this._sad && !this.sleeping && !this.outdoors && !this.petting) {
      this.idleTime += safeDt;
      if (this.idleTime > (this.night?5:12) && !this._outing) {
        this._outing = true;
        this.state = 'walk';
        this._move = { x: .55, z: -2.25, speed: 1.65, autonomous: true, watchWindow: true, faceYaw: Math.PI };
      } else if (this.idleTime > (this.night?10:29) && Math.hypot(this.group.position.x-this.bed.x,this.group.position.z-this.bed.z)>.1) {
        this.state = 'walk';
        this._move = { ...this.bed, speed: 1.85, autonomous: true, faceYaw: 1.05 };
      } else if (this.idleTime > (this.night?12:31)) {
        this.sleeping = true;
      }
    }

    // --- Таймеры ------------------------------------------------------
    if (this.happyTime > 0) this.happyTime = Math.max(0, this.happyTime - safeDt);

    let jumpY = 0;
    let jumpK = 0;
    if (this.jump) {
      this.jump.t += safeDt;
      const p = Math.min(1, this.jump.t / this.jump.duration);
      const wave = Math.sin(Math.PI * p);
      jumpY = this.jump.height * Math.pow(wave, 0.9);
      jumpK = wave;
      if (p >= 1) this.jump = null;
    }

    let eatWeight = 0;
    let eatenT = 0;
    if (this._eat) {
      this._eat.t += safeDt;
      eatenT = this._eat.t;
      const dur = this._eat.duration;
      eatWeight = clamp(Math.min(eatenT / 0.18, (dur - eatenT) / 0.2), 0, 1);
      if (eatenT >= dur) {
        this._eat = null;
        this.state = 'idle';
      }
    }
    const eating = eatWeight > 0;
    const happy = this.happyTime > 0;

    // --- Скелетные клипы GLB: Idle / Walk / Eat / Happy -----------------
    if (this.mixer && this._actions.size) {
      let wanted = 'Idle';
      let once = false;
      let timeScale = 1;
      if (eating) {
        wanted = 'Eat';
        once = true;
        const eatClip = this._clips.get(this._resolveClipName('Eat') || '');
        if (eatClip && this._eat?.duration > 0) {
          timeScale = clamp(eatClip.duration / this._eat.duration, 0.5, 3);
        }
      } else if (walking) {
        const speed=this._move?.speed||1.6;
        wanted = speed>=2.8&&!this._reduced.matches&&this._actions.has('Run')?'Run':'Walk';
        // Walk has three stride cycles per clip, Run has five.
        timeScale=this._reduced.matches?1:clamp(speed*(wanted==='Run'?.46:.72),.9,2.1);
      } else if (happy) {
        wanted = 'Happy';
      } else if (this.sleeping) {
        const curl=this._resolveClipName('Curl');
        const done=this._activeActionName===curl && this._activeAction?.time>=this._activeAction.getClip().duration-.015;
        wanted=curl&&!done&&this._activeActionName!==this._resolveClipName('Sleep')?'Curl':'Sleep';
        once=wanted==='Curl';
      } else if(this.habit){
        wanted=this.habit;once=true;
        if(this._reduced.matches&&(wanted==='Wash'||wanted==='Stretch'))timeScale=0;
      } else if (this._sad) {
        wanted = 'Sad';
      }
      const clipName = this._resolveClipName(wanted) || this._resolveClipName('Idle');
      if (clipName) {
        if (once) {
          // Eat — одноразовый: перезапускаем только при входе в состояние еды.
          if (this._activeActionName !== clipName) {
            const waking = wanted==='Stretch' && (this._activeActionName==='Sleep'||this._activeActionName==='Curl');
            this._activateAction(clipName, waking ? .48 : .12, { once: true, timeScale });
          } else {
            this._activeAction?.setEffectiveTimeScale(timeScale);
          }
          if (!timeScale) this._activeAction.time = wanted==='Wash' ? .74 : 1.52;
        } else if (this._activeActionName !== clipName) {
          const waking=this._activeActionName==='Sleep'||this._activeActionName==='Curl';
          this._activateAction(clipName,waking?.48:.2,{timeScale});
        } else if(wanted==='Walk'||wanted==='Run'){
          this._activeAction.setEffectiveTimeScale(timeScale);
        }
      }
    }

    // Мимика накладывается на текущую позу, включая переходы между клипами.
    const expressive=this.hasGesture(this._activeActionName);
    if(this._ball)this._ball.visible=this._activeActionName==='Catch'&&this._activeAction.getEffectiveWeight()>.99;
    if(this._forelock)this._forelock.visible=!this.equipped.head||this.sleeping;
    const poseTime=this._activeAction?.time ?? (this._reduced.matches ? .74 : 2.46-this.habitTime);
    const yawn=this.habit==='Stretch'?Math.sin(Math.PI*poseTime/2.5):0;
    const wipe=this.habit==='Wash'?sweep(poseTime):0;
    if (!expressive&&this._face) for(const face of this._faces) {
      const weights = face.morphTargetInfluences;
      const keys = face.morphTargetDictionary;
      const blend = (name, value, rate = 10) => {
        const i = keys[name];
        if (i != null) weights[i] = damp(weights[i], value, rate, safeDt);
      };
      const pleased = happy && !eating;
      const worried = this._sad && !pleased && !eating && !this.sleeping;
      const bite = eatWeight * (.5 - .5 * Math.cos(6 * Math.PI * eatenT / (this._eat?.duration || 1)));
      blend('Smile', pleased ? .86 : worried || this.sleeping ? 0 : .12, 8);
      // Let the mouth lead. Keep the cheeks still during blinks.
      blend('Cheeks', this._fittedLids ? .023 : pleased ? .38 : eating ? .48 - .21 * bite : 0, 5);
      blend('Concern', worried ? 1 : 0);
      blend('Chew', Math.max(bite,yawn), 32);
    }

    // Моргание.
    if (this._blinkTime > 0) {
      this._blinkTime = Math.max(0, this._blinkTime - safeDt);
    } else {
      this._blinkTimer -= safeDt;
      if (this._blinkTimer <= 0) {
        this._blinkTime = 0.17;
        this._blinkTimer = 2.1 + Math.random() * 3.4;
      }
    }
    const blinkAmount = this._blinkTime > 0 ? Math.sin(Math.PI * (1 - this._blinkTime / 0.17)) : 0;

    // Веки GLB-модели (якоря Eye_L / Eye_R): моргание и закрытые глаза во сне.
    if (this._lids.length) {
      const expression = this.petLove>.15?.93:yawn>.1?yawn*.94:this.habit==='Wash'?.21+.77*wipe:happy ? .52 : eating ? .32 : this._sad ? .17 : 0;
      this._squint = damp(this._squint || 0, expression, 10, safeDt);
      this._sleepEyes=damp(this._sleepEyes||0,this.sleeping?1:0,5,safeDt);
      const blink=expressive&&this._fittedLids ? this._face?.morphTargetInfluences[this._face.morphTargetDictionary.Lids]??0 : blinkAmount;
      const cover=Math.max(this._sleepEyes,blink,this._squint,.94*caress);
      const show = cover > 0.02;
      for (const lid of this._lids) {
        if(this._fittedLids){
          lid.mesh.material.opacity=THREE.MathUtils.smoothstep(cover,.43,.77);
          lid.mesh.visible=lid.mesh.material.opacity>0;
          continue;
        }
        lid.mesh.visible = show;
        if (show) {
          const k = Math.max(0.06, cover);
          lid.mesh.position.y = lid.ry * (1 - cover);
          lid.mesh.scale.set(lid.rx * (0.92 + 0.08 * cover), lid.ry * k, lid.rz);
        }
      }
    }

    if (this._earTwitch > 0) {
      this._earTwitch = Math.max(0, this._earTwitch - safeDt);
    } else if (Math.random() < safeDt * 0.32) {
      this._earTwitch = 0.22;
    }
    const twitch = this._earTwitch > 0 ? Math.sin((1 - this._earTwitch / 0.22) * Math.PI * 2) * 0.085 : 0;

    // --- Анимация рта: улыбка при радости, "ах" при стерессе, еда
    const sad = this._sad;
    const mouthOpen = eating ? 0.3 : 0;
    const smile = happy && !eating ? 0.25 : 0;
    
    if (this.mouthArcs && this.mouthArcs.length) {
      const arcOpen = mouthOpen + smile * 0.4;
      this.mouthArcs.forEach((arc, i) => {
        const sign = i === 0 ? 1 : -1;
        arc.scale.y = clamp(0.3 + arcOpen * sign, 0.1, 0.6);
        arc.rotation.z = Math.PI * (0.5 - arcOpen * 0.3 * sign);
      });
      if (this.mouthPhiltrum) {
        this.mouthPhiltrum.scale.y = clamp(0.3 + mouthOpen * 0.5, 0.1, 0.6);
        this.mouthPhiltrum.position.z = -0.118 - mouthOpen * 0.05;
      }
    }
    
    // --- Поза процедурного котёнка -----------------------------------
    const rig = this.rig;
    if (this.procedural && rig) {
      const breath = Math.sin(t * 2.2);
      const walkPhase = t * 13;
      const stroke = this.habit && !this._reduced.matches ? Math.sin(Math.PI * this.habitTime / 2.46) : 0;
      const listen = this.habit === 'Curious' ? stroke : 0;
      const giggle = this.habit === 'Laugh' ? stroke : 0;
      const swish = this.habit === 'Proud' ? stroke : 0;

      rig.body.scale.set(1 + 0.018 * breath, 1 + 0.012 * breath, 1 + 0.018 * breath);
      rig.body.scale.y += giggle * .07 * Math.sin(t * 12);
      rig.haunchL.scale.set(1, 1 + 0.012 * breath, 1);
      rig.haunchR.scale.set(1, 1 + 0.012 * breath, 1);

      // Голова: покой + радость + поедание.
      const baseX = walking ? 0.04 : happy ? -0.05 : sad ? .18 : 0;
      let targetX = baseX;
      let targetY = Math.sin(t * 0.7) * 0.05;
      let targetZ = Math.sin(t * 0.9) * 0.025 + .24 * listen + .11 * giggle * Math.sin(t * 8);
      let targetHeadY = HEAD_ANCHOR_POS.y + breath * 0.012;

      if (happy && !eating) {
        targetZ += Math.sin(t * 10) * 0.055;
        targetY += Math.sin(t * 6.5) * 0.035;
      }
      if (walking) {
        targetZ = Math.sin(walkPhase) * 0.035;
        targetX = 0.045 + 0.02 * Math.sin(walkPhase * 2);
        targetHeadY += 0.02;
      }
      if (eating) {
        const chew = Math.sin(eatenT * 11);
        const eatX = 0.64 + 0.16 * chew;
        const eatY = Math.sin(eatenT * 5.5) * 0.07;
        const eatZ = Math.sin(eatenT * 5.5) * 0.05;
        const eatHeadY = HEAD_ANCHOR_POS.y - 0.075 + 0.025 * chew;
        targetX = THREE.MathUtils.lerp(targetX, eatX, eatWeight);
        targetY = THREE.MathUtils.lerp(targetY, eatY, eatWeight);
        targetZ = THREE.MathUtils.lerp(targetZ, eatZ, eatWeight);
        targetHeadY = THREE.MathUtils.lerp(targetHeadY, eatHeadY, eatWeight);
      }
      rig.headGroup.rotation.x = damp(rig.headGroup.rotation.x, targetX, 12, safeDt);
      rig.headGroup.rotation.y = damp(rig.headGroup.rotation.y, targetY, 10, safeDt);
      rig.headGroup.rotation.z = damp(rig.headGroup.rotation.z, targetZ, 12, safeDt);
      rig.headGroup.position.y = damp(rig.headGroup.position.y, targetHeadY, 12, safeDt);

      // Уши.
      const earRest = (rig.earRestZ ?? 0.23) - listen * .24;
      rig.earL.rotation.z = damp(rig.earL.rotation.z, earRest + twitch + (happy ? Math.sin(t * 9) * 0.03 : 0), 14, safeDt);
      rig.earR.rotation.z = damp(rig.earR.rotation.z, -earRest - twitch - (happy ? Math.sin(t * 9 + 0.4) * 0.03 : 0), 14, safeDt);

      // Глаза: моргание, жмуримся от удовольствия и во время еды.
      let eyeScaleY = 1 - 0.92 * blinkAmount;
      if (this.sleeping) eyeScaleY = 0.08;
      if (eating) eyeScaleY = Math.min(eyeScaleY, 0.58);
      else if (happy) eyeScaleY = Math.min(eyeScaleY, 0.62);
      rig.eyeL.scale.y = damp(rig.eyeL.scale.y, eyeScaleY, 20, safeDt);
      rig.eyeR.scale.y = damp(rig.eyeR.scale.y, eyeScaleY, 20, safeDt);

      // Лапки-ручки: шагают при ходьбе, машут от радости и подрагивают во время еды.
      // Добавим сгибание локтя и поворот запястья.
      const legSwing = walking ? Math.sin(walkPhase) * 0.4 : 0;
      const pawLift = walking ? 0 : (eating ? -0.04 * eatWeight * (0.5 + 0.5 * Math.sin(eatenT * 11)) : 0);
      // Сгибание локтя: при ходьбе мягкий наклон, при радости — больше сгибание
      const elbowBend = walking ? Math.sin(walkPhase) * 0.25 : (happy && !eating ? -0.12 : 0);
      const wristRoll = happy && !eating && !walking ? Math.sin(t * 8) * 0.08 : 0;
      
      rig.frontLegL.rotation.x = damp(rig.frontLegL.rotation.x, legSwing + pawLift + elbowBend, 16, safeDt);
      rig.frontLegR.rotation.x = damp(rig.frontLegR.rotation.x, -legSwing + pawLift + elbowBend, 16, safeDt);
      
      // Поворот запястья (роль запястья): при радости рисует восьмерку
      const armRest = rig.armRestZ ?? 0;
      const waveAmp = happy && !eating && !walking ? 0.16 : 0;
      rig.frontLegL.rotation.z = damp(rig.frontLegL.rotation.z, -armRest - waveAmp * Math.sin(t * 9) + wristRoll, 12, safeDt);
      rig.frontLegR.rotation.z = damp(rig.frontLegR.rotation.z, armRest + waveAmp * Math.sin(t * 9 + 0.6) - wristRoll, 12, safeDt);

      // Хвост ходит волной; при ходьбе и радости — быстрее.
      const tailSpeed = walking ? 5.4 : (happy ? 5.6 : (eating ? 3.6 : 2.0));
      const tailAmp = walking ? 0.15 : (happy ? 0.12 : 0.078 + .13 * swish);
      rig.tailSegments.forEach((seg, i) => {
        const pose = rig.tailPose[i];
        const sway = Math.sin(t * tailSpeed - i * 0.58);
        seg.rotation.z = pose.z + sway * tailAmp * (0.65 + i * 0.1);
        seg.rotation.x = pose.x + Math.cos(t * tailSpeed * 0.7 - i * 0.4) * 0.035;
      });
    } else if (this.modelAnchor) {
      // Для GLB-модели: со скелетными клипами (Idle/Walk/Eat/Happy) движение
      // делает AnimationMixer, здесь остаётся только лёгкий наклон корпуса.
      const skeletal = this._actions.size > 0;
      const breath = Math.sin(t * 2.2);
      if (this.modelPivot && !skeletal) {
        const happyBounce = happy && !eating && !walking ? Math.abs(Math.sin(t * 7.5)) * 0.014 : 0;
        this.modelPivot.scale.set(
          1 - 0.006 * breath,
          1 + 0.011 * breath + happyBounce,
          1 - 0.006 * breath,
        );
        this.modelPivot.rotation.z = damp(
          this.modelPivot.rotation.z,
          walking ? Math.sin(t * 13) * 0.03 : (happy ? Math.sin(t * 9) * 0.045 : Math.sin(t * 0.7) * 0.012),
          10,
          safeDt,
        );
        this.modelPivot.rotation.x = damp(
          this.modelPivot.rotation.x,
          eating ? 0.2 * eatWeight * (0.85 + 0.15 * Math.sin(eatenT * 11)) : 0,
          10,
          safeDt,
        );
      } else if (this.modelPivot) {
        // Скелет уже дышит и наклоняется клипом — добавляем лишь общий наклон к миске.
        this.modelPivot.scale.set(1, 1, 1);
        this.modelPivot.rotation.z = damp(this.modelPivot.rotation.z, 0, 10, safeDt);
        this.modelPivot.rotation.x = damp(this.modelPivot.rotation.x, eating ? 0.07 * eatWeight : 0, 10, safeDt);
      }
      if (!this._boneSlots) {
        // Старый путь для GLB без костей-креплений: наряды едут за общим якорем.
        this.modelAnchor.rotation.z = Math.sin(t * 0.9) * 0.018 + (happy ? Math.sin(t * 10) * 0.035 : 0);
        this.modelAnchor.rotation.x = damp(this.modelAnchor.rotation.x, eating ? 0.1 * eatWeight : 0, 10, safeDt);
        this.modelAnchor.position.y = HEAD_ANCHOR_POS.y - 0.015 * eatWeight + Math.sin(t * 2.2) * 0.004;
      }
    }

    this.slots.head.visible=this.slots.neck.visible=!this.sleeping;
    // --- Прыжок, походка и squash & stretch ---------------------------
    const skeletalClips = this._actions.size > 0;
    const walkBob = walking && !skeletalClips ? Math.abs(Math.sin(t * 13)) * 0.055 : 0;
    // Подъём на мягкую лежанку учитывает её овальную форму.
    const edge = Math.hypot((this.group.position.x - this.bed.x) / .95,
      (this.group.position.z - this.bed.z) / 1.32);
    const climb = this.outdoors ? 0 : THREE.MathUtils.smoothstep(1.38 - edge, 0, .66);
    this.motion.position.y = jumpY + walkBob + .48 * climb + .23 * Math.sin(Math.PI * climb);
    this.shadow.position.y = .061 + .49 * climb;
    // Nestle into the cushion as the curl settles. Don't displace the walking target.
    const doze=resting&&this.sleeping&&climb>.92;
    this.nest=damp(this.nest||0,doze?1:0,doze?1.64:8,safeDt);
    this.motion.position.y+=this.nest*(-.054+.013*Math.sin(t*2.08));
    this.motion.position.x=-.174*this.nest;
    this.motion.position.z=.123*this.nest;
    this.shadow.position.x=this.motion.position.x;
    this.shadow.position.z=this.motion.position.z;

    let targetScaleY = 1;
    let targetScaleXZ = 1;
    if (jumpK > 0) {
      targetScaleY *= 1 + 0.12 * jumpK;
      targetScaleXZ *= 1 - 0.045 * jumpK;
    }
    if (walking && !skeletalClips) targetScaleY *= 1 + 0.02 * Math.sin(t * 26);
    const scaleK = 1 - Math.exp(-16 * safeDt);
    this.motion.scale.x = THREE.MathUtils.lerp(this.motion.scale.x, targetScaleXZ, scaleK);
    this.motion.scale.y = THREE.MathUtils.lerp(this.motion.scale.y, targetScaleY, scaleK);
    this.motion.scale.z = THREE.MathUtils.lerp(this.motion.scale.z, targetScaleXZ, scaleK);
    this.motion.rotation.z = damp(
      this.motion.rotation.z,
      walking && !skeletalClips ? Math.sin(t * 13) * 0.045 : 0,
      14,
      safeDt,
    );
    const walkPhase = walking && this._activeAction
      ? this._activeAction.time / this._activeAction.getClip().duration : null;
    // Keep baked fingertip and elbow motion intact. Reach and toy play still
    // need the room's live targets for contact with objects.
    const playing=Number.isFinite(this.playTime)||this.hug>0;
    this.softPaws?.pose(safeDt,t,resting&&!this.habit&&!this.sleeping&&!this._sad&&(!expressive||playing),
      this.playTime,twitch,this.hug||0,this.reach||0,happy&&!eating&&!walking,expressive?null:walkPhase,jumpK);
    this.trackFace(safeDt,resting&&!this.petting);
    this._petting?.pose(t, this._reduced.matches);
    this.motion.rotation.x = damp(this.motion.rotation.x, 0.07 * eatWeight + .272*(this.reach||0), 13, safeDt);

    // Тень чуть сжимается и бледнеет, когда кот в прыжке.
    const rise=expressive&&this._root?(this._root.position.y-this._floor)*this.model.scale.y:0;
    const jumpNorm = clamp((jumpY+rise) / 0.55, 0, 1);
    const shadowK = 1 - jumpNorm * 0.22;
    this.shadow.scale.set(1.95 * shadowK, 1.38 * shadowK, 1);
    this.shadow.material.opacity = 0.78 * (1 - jumpNorm * 0.35);

    // Если еда закончилась в этом кадре — сообщаем main.js.
    if (this._eatResolve && !this._eat) {
      const resolve = this._eatResolve;
      this._eatResolve = null;
      resolve(true);
    }
  }

  dispose() {
    this._disposeVisual();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.group.removeFromParent();
  }
}

/* ------------------------------------------------------------------ */
/*  Материалы и хелперы котёнка                                        */
/* ------------------------------------------------------------------ */

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function addPart(parent, geometry, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, widthSeg, heightSeg) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

const FUR_BASE = '#f79633';
const FUR_STRIPE = '#cf5c16';

/** Рисует сужающуюся полоску-штрих (кружками вдоль кривой posAt(t) с радиусом widthAt(t)). */
function paintFurSpine(ctx, color, steps, posAt, widthAt) {
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const r = widthAt(t);
    if (r <= 0.2) continue;
    const p = posAt(t);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fill();
  }
}

/** Текстура головы: оранжевая шёрстка + полоски на лбу, бровки и щёчках. */
function createHeadFurTexture() {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = FUR_BASE;
  ctx.fillRect(0, 0, W, H);

  // В SphereGeometry u = 0.25 — это +Z (мордочка), y = 0 — макушка.
  const cx = W * 0.25;
  const taper = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.58);

  // Центральная полоска на лбу (чуть уже у макушки, где текстура сжимается).
  paintFurSpine(ctx, FUR_STRIPE, 46,
    (t) => ({ x: cx, y: 114 - 106 * t }),
    (t) => 11.5 * taper(t) * (1 - 0.22 * t * t));

  [-1, 1].forEach((s) => {
    // Боковые полоски на лбу — расходятся от переносицы к макушке.
    paintFurSpine(ctx, FUR_STRIPE, 46,
      (t) => ({ x: cx + s * (12 + 33 * t + 4 * Math.sin(t * Math.PI)), y: 110 - 101 * t }),
      (t) => 9.5 * taper(t) * (1 - 0.18 * t * t));

    // Бровки над глазами.
    ctx.fillStyle = FUR_STRIPE;
    ctx.save();
    ctx.translate(cx + s * 36, 80);
    ctx.rotate(-s * 0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 2.9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Полосочки на щёчках (ближе к пушистым бокам).
    paintFurSpine(ctx, FUR_STRIPE, 24,
      (t) => ({ x: cx + s * (62 + 32 * t), y: 140 + 14 * t + 3 * t * t }),
      (t) => 6.5 * Math.pow(Math.sin(Math.PI * t), 0.6) * (1 - 0.3 * t));
    paintFurSpine(ctx, FUR_STRIPE, 24,
      (t) => ({ x: cx + s * (60 + 28 * t), y: 159 + 17 * t }),
      (t) => 6 * Math.pow(Math.sin(Math.PI * t), 0.6) * (1 - 0.25 * t));
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Текстура туловища: оранжевая шёрстка + полоски на боках и спинке. */
function createBodyFurTexture() {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = FUR_BASE;
  ctx.fillRect(0, 0, W, H);

  // u = 0.25 (x = 64) — животик (+Z); шов текстуры проходит по боку -X (x = 0 / 256).
  const taper = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), 0.55);
  [42, 62, 82].forEach((y0, i) => {
    const w = i === 1 ? 9.5 : 8.5;
    // Бок +X.
    paintFurSpine(ctx, FUR_STRIPE, 30,
      (t) => ({ x: 92 + 46 * t, y: y0 + 14 * t * t - (i - 1) * 2 * t }),
      (t) => w * taper(t));
    // Бок -X (не заходим на шов x = 0).
    paintFurSpine(ctx, FUR_STRIPE, 28,
      (t) => ({ x: 36 - 33 * t, y: y0 + 14 * t * t - (i - 1) * 2 * t }),
      (t) => w * taper(t));
  });

  // Полоски на спинке.
  [46, 65, 84].forEach((y0) => {
    paintFurSpine(ctx, FUR_STRIPE, 28,
      (t) => ({ x: 160 + 64 * t, y: y0 + 8 * Math.sin(t * Math.PI) }),
      (t) => 8 * Math.pow(Math.sin(Math.PI * t), 0.55));
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCatMaterials() {
  return {
    fur: lam(0xf79633),
    stripe: lam(0xcf5c16),
    headFur: lam(0xffffff, { map: createHeadFurTexture() }),
    bodyFur: lam(0xffffff, { map: createBodyFurTexture() }),
    cream: lam(0xfff1d8),
    earInner: lam(0xff8397),
    earDeep: lam(0xf0647e),
    nose: lam(0xff7c92),
    noseShine: new THREE.MeshBasicMaterial({ color: 0xffd0d8 }),
    eyeWhite: lam(0xfffaf2),
    irisRim: lam(0x6e3512),
    iris: lam(0xf6a825, { emissive: 0x8a4a00, emissiveIntensity: 0.35 }),
    pupil: lam(0x1c100d),
    eyeShine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lash: lam(0x3a1c11),
    mouth: lam(0x8b3b27),
    pad: lam(0xff9db0),
    whisker: lam(0xfffaf0),
    blush: new THREE.MeshBasicMaterial({
      color: 0xff8a9e,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  };
}

/* ------------------------------------------------------------------ */
/*  Процедурные аксессуары (заглушки до подключения .glb)              */
/* ------------------------------------------------------------------ */

function buildProceduralAccessory(itemId) {
  if(itemId.endsWith('Vest'))return bib(itemId.slice(0,-4));
  if(suits.some(row=>row[0]===itemId))return outfit(itemId);
  if (itemId === 'scarf') {
    const g=new THREE.Group();
    const silk=lam(0x2989cd);
    const collar=addPart(g,new THREE.TorusGeometry(.298,.065,10,28),silk,0,0,-.27);
    collar.rotation.x=Math.PI/2;
    const flap=addPart(g,new THREE.ConeGeometry(.216,.31,3),silk,0,-.09,.056);
    flap.rotation.x=Math.PI;flap.scale.z=.29;
    addPart(g,new THREE.SphereGeometry(.052,12,8),lam(0xffcc48),0,-.062,.124);
    return g;
  }
  if(itemId==='redbow')return buildBow(true);
  if(itemId==='cape'){
    const g=new THREE.Group();
    addPart(g,new THREE.SphereGeometry(1,24,16),lam(0xa32a65),0,-.35,-.67,.51,.56,.17);
    addPart(g,new THREE.TorusGeometry(.36,.059,10,36),lam(0xffdf8e),0,0,-.32).rotation.x=Math.PI/2;
    addPart(g,new THREE.OctahedronGeometry(.104),lam(0xffb52a),0,-.04,.074);
    return g;
  }
  if (itemId === 'royal') {
    const g=buildCrown();
    g.scale.setScalar(1.16);
    for(const sign of [-1,1]) addPart(g,new THREE.OctahedronGeometry(.088),lam(0x54dced),sign*.17,.26,.218);
    return g;
  }
  if (itemId === 'space') {
    const g=new THREE.Group(), pearl=lam(0xfffaf0), blue=lam(0x4583da);
    const glass=new THREE.MeshPhongMaterial({color:0x93ebff,transparent:true,opacity:.16,depthWrite:false});
    addPart(g,new THREE.SphereGeometry(.705,32,20),glass,0,-.39,0);
    for(const side of [-1,1]){
      addPart(g,new THREE.SphereGeometry(.2,18,12),pearl,side*.62,-.42,0,.54,1,1);
      addPart(g,new THREE.SphereGeometry(.13,16,10),blue,side*.71,-.42,0,.45,1,1);
    }
    addPart(g,new THREE.TorusGeometry(.62,.042,10,42),pearl,0,-.4,.21);
    addPart(g,new THREE.CylinderGeometry(.015,.023,.34),blue,.62,-.14,0);
    addPart(g,new THREE.SphereGeometry(.062),lam(0xff7651),.62,.054,0);
    return g;
  }
  if (itemId === 'wizard') {
    const hat = new THREE.Group();
    const violet = lam(0x6552b6), gold = lam(0xffcb53);
    addPart(hat, new THREE.CylinderGeometry(.41,.43,.045,40), violet,0,.02,0);
    const cone = addPart(hat,new THREE.CylinderGeometry(.025,.305,.54,32),violet,-.045,.30,0);
    cone.rotation.z = .17;
    addPart(hat,new THREE.CylinderGeometry(.272,.304,.075,32),gold,-.01,.094,0);
    addPart(hat,new THREE.SphereGeometry(.077,16,12),gold,-.092,.58,0);
    for (const x of [-.11,0,.11]) {
      const gem = addPart(hat,new THREE.OctahedronGeometry(.048),gold,x-.035,x ? .21 : .31,x ? .185 : .17);
      gem.scale.y = 1.5;
    }
    return hat;
  }
  if (itemId === 'cap'||itemId==='daisy') return buildCap();
  if (itemId === 'crown') return buildCrown();
  if (itemId === 'bow') return buildBow();
  throw new Error(`Нет процедурного аксессуара для "${itemId}"`);
}

function buildCap() {
  const g = new THREE.Group();
  const coral = lam(0xff7c6c);
  const coralDark = lam(0xe25f52);
  const cream = lam(0xfff4e4);
  const sun = lam(0xffd166);

  // Купол кепки.
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 28, 18, 0, TAU, 0, Math.PI / 2),
    coral,
  );
  dome.scale.set(1, 0.84, 1);
  dome.position.y = 0.03;
  g.add(dome);

  // Ободок по низу купола.
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.032, 8, 28), coralDark);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.042;
  g.add(band);

  // Козырёк — полукруглая пластина, выступающая вперёд (+Z).
  const visorShape = new THREE.Shape();
  visorShape.absarc(0, 0, 0.4, 0, Math.PI, false);
  const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
    depth: 0.045,
    steps: 1,
    curveSegments: 18,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  visorGeo.rotateX(Math.PI / 2);
  const visor = new THREE.Mesh(visorGeo, coralDark);
  visor.position.set(0, 0.085, 0.06);
  g.add(visor);

  // Белая эмблема и пуговка сверху.
  addPart(g, new THREE.SphereGeometry(0.1, 16, 10), cream, 0, 0.16, 0.292, 1, 1, 0.3, 16, 10);
  addPart(g, new THREE.SphereGeometry(0.035, 10, 8), coral, 0, 0.15, 0.326, 0.95, 0.95, 0.45, 10, 8);
  addPart(g, new THREE.SphereGeometry(0.052, 14, 10), sun, 0, 0.318, 0, 1, 0.8, 1, 14, 10);

  g.position.y = 0.005;
  g.rotation.x = 0.06;
  g.rotation.z = -0.055;
  return g;
}

function buildCrown() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc63d, roughness: 0.32, metalness: 0.45 });
  const goldLight = lam(0xffe08c);
  const pink = lam(0xff7f9e);
  const teal = lam(0x5ac5c9);
  const cream = lam(0xfff5e0);

  const bandMat = gold.clone();
  bandMat.side = THREE.DoubleSide;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.265, 0.17, 28, 1, true), bandMat);
  band.position.y = 0.095;
  g.add(band);

  const bottomRing = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.028, 8, 28), goldLight);
  bottomRing.rotation.x = Math.PI / 2;
  bottomRing.position.y = 0.022;
  g.add(bottomRing);

  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.022, 8, 28), goldLight);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.182;
  g.add(topRing);

  // Пять зубцов с бусинами и камешками.
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    const x = Math.sin(a) * 0.225;
    const z = Math.cos(a) * 0.225;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 8), gold);
    cone.position.set(x, 0.278, z);
    g.add(cone);
    addPart(g, new THREE.SphereGeometry(0.033, 10, 8), goldLight, x, 0.378, z);
    const jewel = i % 2 === 0 ? pink : teal;
    addPart(g, new THREE.SphereGeometry(0.027, 10, 8), jewel, Math.sin(a) * 0.25, 0.15, Math.cos(a) * 0.25, 1, 1, 0.65, 10, 8);
  }

  // Большой передний камень.
  addPart(g, new THREE.SphereGeometry(0.05, 14, 10), pink, 0, 0.095, 0.263, 1.1, 1.3, 0.55, 14, 10);
  addPart(g, new THREE.SphereGeometry(0.018, 8, 6), cream, -0.018, 0.125, 0.29, 1, 1, 0.5, 8, 6);
  return g;
}

function buildBow(red=false) {
  const g = new THREE.Group();
  const pink = lam(red?0xe42c3e:0xff86a4);
  const pinkDark = lam(red?0xab152a:0xea6a8a);
  const pinkLight = lam(0xffc2d1);
  const cream = lam(0xfff3e6);

  // Хвостики бантика.
  [-1, 1].forEach((side) => {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), pinkDark);
    tail.scale.set(0.56, 1.22, 0.26);
    tail.position.set(side * 0.085, -0.145, -0.008);
    tail.rotation.z = side * 0.3;
    g.add(tail);
  });

  // Петельки.
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), pink);
    loop.scale.set(0.95, 0.72, 0.42);
    loop.position.set(side * 0.17, 0.025, 0);
    loop.rotation.z = side * 0.18;
    g.add(loop);

    const fold = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), pinkDark);
    fold.scale.set(0.72, 1.25, 0.3);
    fold.position.set(side * 0.112, 0.018, 0.05);
    fold.rotation.z = side * 0.15;
    g.add(fold);

    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), pinkLight);
    glow.scale.set(1.25, 0.56, 0.3);
    glow.position.set(side * 0.22, 0.072, 0.058);
    glow.rotation.z = side * 0.22;
    g.add(glow);
  });

  // Узелок и блик.
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12), pinkDark);
  knot.scale.set(1, 1.05, 0.78);
  knot.position.set(0, 0.02, 0.07);
  g.add(knot);
  addPart(g, new THREE.SphereGeometry(0.04, 10, 8), cream, -0.022, 0.052, 0.132, 1.25, 0.5, 0.3, 10, 8);

  g.rotation.x = 0.06;
  return g;
}
