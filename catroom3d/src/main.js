import {makeWalk} from './walk.js';
import {homeCinema} from './cinema.js';
import {createCuriosity} from './curiosity.js';
import {createBallOffer,offerDistance} from './offer-ball.js';
import {createPeekaboo,hidingPlaces} from './peekaboo.js';
import {createPerch} from './perch.js';
import {createWindowWatch} from './window-watch.js';
import {createWishes} from './wishes.js';
import {wireRoomMenu, labelAction} from './room-menu.js';
import {readingPet,prizeIcon,readerPrizes,readingKey,readingRank} from './reader-pet.js';
import {meet,greeting} from './pet-memory.js';
import {welcomeSteps,takeStep,curtainGone,enterByDoor} from './arrival.js';
import {buildAtlas} from './atlas.js';
import {createPost} from './mailroom.js';
import {newParcelWaiting,rememberParcels} from './site-post.js';
import {buildPlaces,rooms} from './places.js';
import {roomPicture} from './room-pictures.js';
import {parcel} from './book.js';
import {metOnMap,adventureKey} from './map-friends.js';
import {gardenKeepsakes,newGardenMoment,putOnShelf,shelfTitles,sproutUrl} from './garden-keepsakes.js';
import {windowGuests} from './window-guests.js';
import {gardenCorner} from './garden-corner.js';
import {createLife} from './life.js';
import {createGarden,makeToy} from './garden.js';
import {read,write,suffix,award,progress as book,gifts as prizes,currentProfile,profile} from './book.js';
import * as THREE from 'three';
import { createScene } from './scene.js';
import { ROOM_LAYOUT, createRoom } from './room.js';
import { Cat, ACCESSORY_SLOTS, ACCESSORY_ITEMS } from './cat.js';
import { CatToy } from './toy.js';
import { createPlayProps } from './props.js';
import { CatAudio } from './audio.js';

/**
 * «Комната котёнка Буквоши» — точка сборки.
 * Здесь живут: состояние и сохранение, HUD, raycasting по коту/миске,
 * полёт еды, гардероб, частицы (сердечки/звёздочки) и публичное API.
 */

const STORAGE_KEY = 'bukwosha_cat_room_v1'+suffix;
const CAT_GROUND_Y = 0.026;
const TAU = Math.PI * 2;
// Основная модель котика (лежит в catroom3d/assets/models). Если не загрузилась —
// остаётся процедурный котёнок.
const CAT_MODEL_URL = 'assets/models/cast/Bukwosha.glb';
// Сколько ждём модель при старте, прежде чем показать комнату с процедурным котёнком.
const CAT_MODEL_WAIT_MS = 4500;

/* ------------------------------------------------------------------ */
/*  DOM                                                                */
/* ------------------------------------------------------------------ */

const byId = (id) => document.getElementById(id);

const canvas = byId('scene-canvas');
const hudTop = byId('hudTop');
const hudDock = byId('hudDock');
const hintEl = byId('hint');
const catBubble = byId('catBubble');
const viewResetBtn = byId('viewResetBtn');
const toastEl = byId('toast');
const loaderEl = byId('loader');

const satietyValue = byId('satietyValue');
const satietyFill = byId('satietyFill');
const satietyTrack = byId('satietyTrack');
const moodValue = byId('moodValue');
const moodFill = byId('moodFill');
const moodTrack = byId('moodTrack');
const starsPill = byId('starsPill');
const starsValue = byId('starsValue');
const soundBtn = byId('soundBtn');

const foodButtons = [...document.querySelectorAll('.toy-btn--food')];
const dressButtons = [...document.querySelectorAll('.toy-btn--dress')];
const toyButtons = [...document.querySelectorAll('.toy-btn--tool')];

/* ------------------------------------------------------------------ */
/*  Игровые данные                                                     */
/* ------------------------------------------------------------------ */

const FOODS = Object.freeze({
  fish: Object.freeze({
    id: 'fish',
    label: 'Рыбка',
    satiety: 22,
    mood: 4,
    pitch: 540,
    crumb: 0xffb27a,
    sounds: Object.freeze(['Ммм, рыбка! 🐟', 'Ура, рыбка! 😋', 'Обожаю рыбку! 🐠']),
  }),
  milk: Object.freeze({
    id: 'milk',
    label: 'Молоко',
    satiety: 14,
    mood: 4,
    pitch: 470,
    crumb: 0xf2fbff,
    sounds: Object.freeze(['Мурр, молочко! 🥛', 'Тёплое молочко! 😽', 'Буль-буль! 🥛']),
  }),
  apple: Object.freeze({
    id: 'apple',
    label: 'Яблоко',
    satiety: 18,
    mood: 4,
    pitch: 610,
    crumb: 0xff8585,
    sounds: Object.freeze(['Хрум, яблочко! 🍎', 'Сочное яблоко! 😋', 'Хрусть-хрусть! 🍏']),
  }),
});

const DRESS_LABELS = Object.freeze({
  cap: Object.freeze({ on: 'Надеть кепку', off: 'Снять кепку' }),
  crown: Object.freeze({ on: 'Надеть корону', off: 'Снять корону' }),
  bow: Object.freeze({ on: 'Надеть бантик', off: 'Снять бантик' }),
});

const DRESS_PHRASES = Object.freeze({
  cap: Object.freeze(['Кепка — просто класс! 🧢', 'Как тебе моя кепочка? 🧢']),
  crown: Object.freeze(['Я король двора! 👑', 'Корона сияет! ✨👑']),
  bow: Object.freeze(['Бантик — прелесть! 🎀', 'Я нарядный! 🎀']),
});

const PET_PHRASES = Object.freeze([
  'Мурр! 🧡',
  'Мяу! Приятно! 💕',
  'Мур-мур-мур! 🐾',
  'Обожаю, когда гладят! ✨',
  'Ещё немножко, пожалуйста! 😻',
]);

const TOY_PHRASES = Object.freeze([
  'Ура, удочка! 🎣',
  'Сейчас поймаю! 🐾',
  'Хватай-хватай! 🧶',
  'Лови, котик! ✨',
]);

const TOY_KNOCK_PHRASES = Object.freeze([
  'Ой, упало! 😹',
  'Хвостик-разбойник! 🐾',
  'Бум! 🙃',
]);

const DEFAULT_STATE = Object.freeze({
  version: 1,
  stars: 100,
  satiety: 70,
  mood: 85,
  equipped: Object.freeze({ head: null, neck: null }),
  soundOn: true,
});

/* ------------------------------------------------------------------ */
/*  Утилиты                                                            */
/* ------------------------------------------------------------------ */

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return clamp(Math.round(n), min, max);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function bump(el) {
  if (!el) return;
  el.classList.remove('is-bump');
  // Перезапуск CSS-анимации: принудительный reflow между снятием и добавлением класса.
  void el.offsetWidth;
  el.classList.add('is-bump');
  const clear = () => el.classList.remove('is-bump');
  el.addEventListener('animationend', clear, { once: true });
}

function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.geometry?.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!mat) return;
      mat.map?.dispose?.();
      mat.dispose?.();
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Состояние и localStorage                                           */
/* ------------------------------------------------------------------ */

const gifts = [
  ['mobile','🌟','Звёзды у окна','Погладь котёнка',1],
  ['bowl','🍯','Медовая миска','Покорми котёнка',1],
  ['wizard','🧙','Звездочёт','Поймай помпон',3],
  ['rug','🌙','Лунный ковёр','Поймай помпон',8],
];

function sanitizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const equippedSrc = src.equipped && typeof src.equipped === 'object' ? src.equipped : {};
  const progress = Object.fromEntries(gifts.map(([id,,,,goal]) =>
    [id, clampInt(src.progress?.[id],0,goal,0)]));
  const decor = Object.fromEntries(['mobile','bowl','rug'].map(id =>
    [id, progress[id] === gifts.find(g => g[0] === id)[4] && src.decor?.[id] === true]));
  const equipped = { head: null, neck: null };
  ACCESSORY_SLOTS.forEach((slot) => {
    const item = equippedSrc[slot];
    if(item==='daisy'&&!read('watered',false))return;
    if (item === "wizard" && progress.wizard < 3) return;
    if (typeof item === 'string' && ACCESSORY_ITEMS[item]?.slot === slot) equipped[slot] = item;
  });
  return {
    version: 1,
    stars: clampInt(src.stars, 0, 999999, DEFAULT_STATE.stars),
    satiety: clampInt(src.satiety, 0, 100, DEFAULT_STATE.satiety),
    mood: clampInt(src.mood, 0, 100, DEFAULT_STATE.mood),
    extra:Object.fromEntries(prizes.map(([id])=>[id,!!src.extra?.[id] && book().unlocked.includes(id)])),
    equipped, progress, decor,
    soundOn: typeof src.soundOn === 'boolean' ? src.soundOn : DEFAULT_STATE.soundOn,
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeState(DEFAULT_STATE);
    return sanitizeState(JSON.parse(raw));
  } catch {
    return sanitizeState(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Приватный режим / переполнение — игра продолжает работать в памяти.
  }
}

let state = loadState();

/* ------------------------------------------------------------------ */
/*  Сцена, комната, кот, звук (создаются в init)                       */
/* ------------------------------------------------------------------ */

let world = null;
let room = null;
let cat = null;
let audio = null;
let fxGroup = null;
let toy = null;
let playProps = null;
let playSwipeTimer = 0;
const prevCatPos = new THREE.Vector3();
const tmpLurePoint = new THREE.Vector3();

let camera = null;
let busy = false;
let hasInteracted = false;

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const tmpVec = new THREE.Vector3();
const tmpHead = new THREE.Vector3();

/* ------------------------------------------------------------------ */
/*  Анимации полёта еды и частицы                                      */
/* ------------------------------------------------------------------ */

const flights = [];
const particles = [];

/** Масштаб мира в пикселях при текущем зуме (для ортографической камеры). */
function getPxPerUnit() {
  const span = Math.max(0.0001, camera.top - camera.bottom);
  return (window.innerHeight / span) * camera.zoom;
}

/** Компенсация размера частиц/еды на узких экранах, где комната вписана по ширине. */
function getVisualScale() {
  return clamp(82 / getPxPerUnit(), 0.95, 2.2);
}

function worldToScreen(worldPoint) {
  camera.updateMatrixWorld();
  tmpVec.copy(worldPoint).project(camera);
  return {
    x: (tmpVec.x * 0.5 + 0.5) * window.innerWidth,
    y: (-tmpVec.y * 0.5 + 0.5) * window.innerHeight,
  };
}

function screenToWorld(px, py, target = new THREE.Vector3()) {
  camera.updateMatrixWorld();
  const nx = (px / Math.max(1, window.innerWidth)) * 2 - 1;
  const ny = -(py / Math.max(1, window.innerHeight)) * 2 + 1;
  target.set(nx, ny, 0).unproject(camera);
  return target;
}

/* ------------------------------------------------------------------ */
/*  Процедурные текстуры частиц                                        */
/* ------------------------------------------------------------------ */

let particleTextures = null;
const baseParticleMaterials = new Map();

function starPath(ctx, outer, inner, points = 5, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = rotation + (i * Math.PI) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function makeParticleTexture(kind) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (kind === 'heart') {
    const grad = ctx.createLinearGradient(0, -48, 0, 44);
    grad.addColorStop(0, '#ffb6c8');
    grad.addColorStop(1, '#ff5f86');
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.bezierCurveTo(-66, -2, -46, -58, 0, -24);
    ctx.bezierCurveTo(46, -58, 66, -2, 0, 40);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-22, -22, 11, 7, -0.6, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fill();
  } else if (kind === 'star') {
    const grad = ctx.createLinearGradient(0, -46, 0, 46);
    grad.addColorStop(0, '#fff2ad');
    grad.addColorStop(1, '#ffbe33');
    starPath(ctx, 46, 21);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.stroke();
    starPath(ctx, 21, 9.5);
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.fill();
  } else if (kind === 'sparkle') {
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 48);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#fff3b8');
    grad.addColorStop(1, '#ffd35c');
    starPath(ctx, 48, 11, 4, 0);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
  } else {
    // Мягкая крошка: белая, тонируется цветом еды через material.color.
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 50);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, TAU);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 1;
  tex.needsUpdate = true;
  return tex;
}

function initParticleTextures() {
  if (particleTextures) return;
  particleTextures = {
    heart: makeParticleTexture('heart'),
    star: makeParticleTexture('star'),
    sparkle: makeParticleTexture('sparkle'),
    crumb: makeParticleTexture('crumb'),
  };
}

function getBaseParticleMaterial(kind) {
  if (!baseParticleMaterials.has(kind)) {
    baseParticleMaterials.set(
      kind,
      new THREE.SpriteMaterial({
        map: particleTextures[kind],
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
  }
  return baseParticleMaterials.get(kind);
}

function spawnParticle({
  kind = 'star',
  position,
  velocity,
  gravity = 1.4,
  drag = 1.0,
  life = 0.9,
  size = 0.26,
  spin = 0,
  tint = null,
  opacity = 1,
}) {
  if (!fxGroup) return;
  const material = getBaseParticleMaterial(kind).clone();
  if (tint != null) material.color.setHex(tint);
  material.rotation = (Math.random() - 0.5) * 0.6;
  material.opacity = 0;

  const sprite = new THREE.Sprite(material);
  sprite.position.copy(position);
  sprite.renderOrder = 45;
  sprite.frustumCulled = false;
  const scaledSize = size * getVisualScale();
  sprite.scale.setScalar(scaledSize);
  fxGroup.add(sprite);

  particles.push({
    sprite,
    material,
    velocity: velocity.clone(),
    gravity,
    drag,
    life,
    age: 0,
    size: scaledSize,
    spin,
    opacity,
  });
}

function spawnHearts(origin, count = 6) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * TAU;
    const spread = .25 + Math.random() * .4;
    const side = (i % 2 ? 1 : -1) * (.57 + Math.random() * .32);
    spawnParticle({
      kind: 'heart',
      position: new THREE.Vector3(
        origin.x + camera.matrixWorld.elements[0] * side,
        origin.y + 0.05 + Math.random() * 0.25,
        origin.z + camera.matrixWorld.elements[2] * side,
      ),
      velocity: new THREE.Vector3(Math.cos(a) * spread, 0.95 + Math.random() * 0.75, Math.sin(a) * spread * 0.6),
      gravity: 0.85,
      drag: 1.15,
      life: 0.95 + Math.random() * 0.45,
      size: 0.25 + Math.random() * 0.14,
      spin: (Math.random() - 0.5) * 2.2,
    });
  }
}

function spawnStars(origin, count = 6) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + Math.random() * 0.6;
    const speed = 1.15 + Math.random() * 1.05;
    spawnParticle({
      kind: i % 3 === 2 ? 'sparkle' : 'star',
      position: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, Math.random() * 0.2, (Math.random() - 0.5) * 0.25)),
      velocity: new THREE.Vector3(Math.cos(a) * speed, 1.05 + Math.random() * 0.9, Math.sin(a) * speed * 0.7),
      gravity: 2.5,
      drag: 1.35,
      life: 0.65 + Math.random() * 0.35,
      size: 0.2 + Math.random() * 0.14,
      spin: (Math.random() - 0.5) * 4.5,
    });
  }
}

function spawnSparkles(origin, count = 8) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + Math.random() * 0.5;
    const speed = 0.85 + Math.random() * 0.6;
    spawnParticle({
      kind: 'sparkle',
      position: origin.clone().add(new THREE.Vector3(Math.cos(a) * 0.22, 0.12 + Math.random() * 0.22, Math.sin(a) * 0.22)),
      velocity: new THREE.Vector3(Math.cos(a) * speed, 0.35 + Math.random() * 0.45, Math.sin(a) * speed),
      gravity: 0.9,
      drag: 2.1,
      life: 0.55 + Math.random() * 0.35,
      size: 0.17 + Math.random() * 0.09,
      spin: (Math.random() - 0.5) * 5,
    });
  }
}

function spawnCrumbs(origin, tint) {
  for (let i = 0; i < 7; i += 1) {
    const a = Math.random() * TAU;
    const speed = 0.5 + Math.random() * 0.85;
    spawnParticle({
      kind: 'crumb',
      position: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.08, (Math.random() - 0.5) * 0.25)),
      velocity: new THREE.Vector3(Math.cos(a) * speed, 1.25 + Math.random() * 0.95, Math.sin(a) * speed * 0.8),
      gravity: 3.4,
      drag: 0.7,
      life: 0.45 + Math.random() * 0.3,
      size: 0.09 + Math.random() * 0.07,
      tint,
      opacity: 0.96,
    });
  }
  spawnSparkles(origin, 3);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      fxGroup.remove(p.sprite);
      p.material.dispose();
      particles.splice(i, 1);
      continue;
    }
    const k = p.age / p.life;
    p.velocity.y -= p.gravity * dt;
    p.velocity.multiplyScalar(Math.max(0, 1 - p.drag * dt));
    p.sprite.position.addScaledVector(p.velocity, dt);
    p.material.rotation += p.spin * dt;
    const wobble = 1 + 0.16 * Math.sin(Math.min(1, k) * Math.PI);
    p.sprite.scale.setScalar(p.size * wobble);
    const fadeIn = Math.min(1, p.age / 0.1);
    const fadeOut = k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.45);
    p.material.opacity = p.opacity * fadeIn * fadeOut;
  }
}

/* ------------------------------------------------------------------ */
/*  Процедурные модельки еды (летят из кнопки в миску)                 */
/* ------------------------------------------------------------------ */

function lam(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

function basic(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function buildFishModel() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), lam(0xff9a68));
  body.scale.set(1.35, 0.84, 0.56);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), lam(0xfff3dc));
  belly.position.set(0.01, -0.055, 0.045);
  belly.scale.set(1.25, 0.55, 0.5);
  g.add(belly);

  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 4), lam(0xf0794c));
  fin.scale.z = 0.35;
  fin.position.set(0.02, 0.15, 0);
  g.add(fin);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.25, 4), lam(0xf0794c));
  tail.rotation.z = Math.PI / 2;
  tail.scale.z = 0.35;
  tail.position.set(-0.31, 0.03, 0);
  g.add(tail);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), lam(0x3a2924));
  eye.position.set(0.16, 0.04, 0.075);
  g.add(eye);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), basic(0xffffff));
  shine.position.set(0.172, 0.057, 0.1);
  g.add(shine);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 10, Math.PI), lam(0xc75f3a));
  smile.position.set(0.215, 0.0, 0.055);
  smile.rotation.set(0, 0.8, Math.PI);
  g.add(smile);

  return g;
}

function buildMilkModel() {
  const g = new THREE.Group();
  const glass = lam(0xe8f6ff);
  const blue = lam(0x6cb6ef);
  const blueDark = lam(0x4f9cdc);
  const cream = lam(0xfffdf6);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.34, 20), glass);
  g.add(body);

  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.148, 0.2, 18), cream);
  milk.position.y = -0.055;
  g.add(milk);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.024, 8, 22), blue);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.045;
  g.add(band);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.09, 18), glass);
  neck.position.y = 0.21;
  g.add(neck);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 20), blueDark);
  cap.position.y = 0.29;
  g.add(cap);

  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 9), cream);
  drop.scale.set(1, 1.15, 0.35);
  drop.position.set(0, 0.0, 0.17);
  g.add(drop);

  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), basic(0xffffff));
  shine.scale.set(0.45, 1.6, 0.4);
  shine.position.set(-0.085, 0.08, 0.125);
  g.add(shine);

  return g;
}

function buildAppleModel() {
  const g = new THREE.Group();
  const red = lam(0xff6464);
  const redDark = lam(0xe84d55);
  const leaf = lam(0x6fbf8f);
  const stem = lam(0x8a5a3a);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), red);
  body.scale.set(1.02, 0.94, 1.0);
  g.add(body);

  const dent = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8), redDark);
  dent.scale.set(0.9, 0.25, 0.9);
  dent.position.y = 0.17;
  g.add(dent);

  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.13, 8), stem);
  stalk.position.set(0.012, 0.22, 0);
  stalk.rotation.z = -0.22;
  g.add(stalk);

  const leafMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), leaf);
  leafMesh.scale.set(1.25, 0.28, 0.6);
  leafMesh.position.set(0.095, 0.245, 0.01);
  leafMesh.rotation.z = 0.42;
  g.add(leafMesh);

  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), basic(0xffffff));
  shine.scale.set(0.55, 1.15, 0.35);
  shine.position.set(-0.09, 0.07, 0.135);
  shine.rotation.z = 0.5;
  g.add(shine);

  return g;
}

function buildFoodModel(foodId) {
  if (foodId === 'fish') return buildFishModel();
  if (foodId === 'milk') return buildMilkModel();
  if (foodId === 'apple') return buildAppleModel();
  return new THREE.Group();
}

/* ------------------------------------------------------------------ */
/*  Полёт еды из кнопки в миску (экрано-пространственная дуга)         */
/* ------------------------------------------------------------------ */

const bowlMouthPoint = new THREE.Vector3(ROOM_LAYOUT.bowl.x, ROOM_LAYOUT.bowl.topY, ROOM_LAYOUT.bowl.z);

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function launchFlight(btn, foodId) {
  return new Promise((resolve) => {
    const mesh = buildFoodModel(foodId);
    mesh.traverse((obj) => {
      obj.userData.noHit = true;
      obj.frustumCulled = false;
      if (obj.isMesh && obj.material) {
        obj.material.depthTest = false;
        obj.material.depthWrite = false;
        obj.material.transparent = true;
        obj.renderOrder = 60;
      }
    });
    fxGroup.add(mesh);

    // Обед с кнопки на кухне тоже начинается внизу, даже если еда скрыта.
    const rect = (btn.offsetWidth ? btn : byId('careBtn')).getBoundingClientRect();
    const startPx = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const endWorld = new THREE.Vector3(ROOM_LAYOUT.bowl.x, ROOM_LAYOUT.bowl.topY + 0.3, ROOM_LAYOUT.bowl.z);
    const sign = Math.random() < 0.5 ? -1 : 1;

    const flight = {
      mesh,
      startPx,
      endWorld,
      baseScale: getVisualScale(),
      t: 0,
      duration: 0.78,
      sway: sign * (18 + Math.random() * 22),
      resolve,
    };
    updateFlightTransform(flight);
    flights.push(flight);
  });
}

function updateFlightTransform(f) {
  const e = easeInOutQuad(f.t);
  const endPx = worldToScreen(f.endWorld);
  const dx = endPx.x - f.startPx.x;
  const dy = endPx.y - f.startPx.y;
  const dist = Math.hypot(dx, dy);
  const arc = Math.min(window.innerHeight * 0.3, Math.max(64, dist * 0.34));
  const x = THREE.MathUtils.lerp(f.startPx.x, endPx.x, e) + Math.sin(Math.PI * f.t) * f.sway;
  const y = THREE.MathUtils.lerp(f.startPx.y, endPx.y, e) - Math.sin(Math.PI * f.t) * arc;
  screenToWorld(x, y, f.mesh.position);

  f.mesh.rotation.y = f.t * 9.5;
  f.mesh.rotation.x = Math.sin(Math.PI * f.t) * 0.65;
  f.mesh.rotation.z = Math.sin(Math.PI * 2 * f.t) * 0.22;
  const s = f.baseScale * (0.82 + 0.24 * Math.sin(Math.PI * f.t));
  f.mesh.scale.setScalar(s);
}

function updateFlights(dt) {
  for (let i = flights.length - 1; i >= 0; i -= 1) {
    const f = flights[i];
    f.t = Math.min(1, f.t + dt / f.duration);
    updateFlightTransform(f);
    if (f.t >= 1) {
      fxGroup.remove(f.mesh);
      disposeObject3D(f.mesh);
      flights.splice(i, 1);
      f.resolve(true);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Облачко кота, тост, всплывающие звёздочки                          */
/* ------------------------------------------------------------------ */

const bubble = { visible: false, timer: 0, duration: 1.6 };
let discovery;

function clearDiscovery(){
  discovery?.classList.remove('is-discovery');
  discovery=null;
}

function pointOut(button,point){
  discovery=byId(button);
  discovery.classList.add('is-discovery');
  if(point&&!reduced.matches)spawnSparkles(point,7);
}

function showBubble(text, duration = 1600) {
  clearDiscovery();
  catBubble.textContent = text;
  catBubble.classList.add('is-visible');
  bubble.visible = true;
  bubble.timer = 0;
  bubble.duration = duration / 1000;
  positionBubble();
}

function hideBubble() {
  clearDiscovery();
  bubble.visible = false;
  bubble.timer = 0;
  catBubble.classList.remove('is-visible');
}

function positionBubble() {
  if (!cat) return;
  cat.getHeadWorldPosition(tmpHead);
  tmpHead.y += state.equipped.head ? .76 : .48;
  const p = worldToScreen(tmpHead);
  const w = window.innerWidth;
  const closeUp=document.body.classList.contains('show-post');
  const h = window.innerHeight;
  const topRect = hudTop.getBoundingClientRect();
  const bw = catBubble.offsetWidth || 170;
  const bh = catBubble.offsetHeight || 42;

  const half = Math.min(bw / 2, w / 2 - 8);
  const x = clamp(p.x, half + 8, Math.max(half + 8, w - half - 8));

  const minY = Math.min(h - bh - 8, (closeUp?61:topRect.bottom) + bh + 14);
  const maxY = Math.max(minY, h - (closeUp?68:dockH) - 12);
  const y = clamp(p.y - 6, minY, maxY);

  catBubble.style.setProperty('--bx', `${x.toFixed(1)}px`);
  catBubble.style.setProperty('--by', `${y.toFixed(1)}px`);
}

let toastTimer = 0;

function showToast(text, duration = 2300) {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
}

function spawnStarPop(amount, worldPoint) {
  if (!(amount > 0)) return;
  const p = worldPoint ? worldToScreen(worldPoint) : { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  const el = document.createElement('div');
  el.className = 'star-pop';
  el.textContent = `+${amount} ⭐`;
  el.style.left = `${clamp(p.x, 64, Math.max(64, window.innerWidth - 64))}px`;
  el.style.top = `${clamp(p.y - 24, 72, Math.max(72, window.innerHeight - 96))}px`;
  document.body.appendChild(el);
  const remove = () => el.remove();
  el.addEventListener('animationend', remove, { once: true });
  window.setTimeout(remove, 1400);
}

/* ------------------------------------------------------------------ */
/*  HUD: отрисовка значений и раскладка                                */
/* ------------------------------------------------------------------ */

function renderMeters({ bumpSatiety = false, bumpMood = false } = {}) {
  satietyValue.textContent = String(state.satiety);
  satietyFill.style.setProperty('--value', `${state.satiety}%`);
  satietyTrack.setAttribute('aria-valuenow', String(state.satiety));

  moodValue.textContent = String(state.mood);
  moodFill.style.setProperty('--value', `${state.mood}%`);
  moodTrack.setAttribute('aria-valuenow', String(state.mood));

  if (bumpSatiety) bump(satietyValue);
  if (bumpMood) bump(moodValue);
  cat?.setSad?.(state.satiety <= 25 || state.mood <= 25);
}

function renderStars(shouldBump = false) {
  starsValue.textContent = String(state.stars);
  if (shouldBump) bump(starsPill);
}

function renderDressButtons() {
  dressButtons.forEach((btn) => {
    const slot = btn.dataset.slot;
    const item = btn.dataset.item;
    const on = Boolean(slot && item) && state.equipped[slot] === item;
    btn.setAttribute('aria-pressed', String(on));
    const labels = DRESS_LABELS[item];
    if (labels) btn.setAttribute('aria-label', on ? labels.off : labels.on);
  });
}

function renderSoundButton() {
  soundBtn.classList.toggle('is-muted', !state.soundOn);
  soundBtn.setAttribute('aria-pressed', String(state.soundOn));
  soundBtn.setAttribute('aria-label', state.soundOn ? 'Выключить звук' : 'Включить звук');
}

function renderAllHud() {
  renderMeters();
  renderStars(false);
  renderDressButtons();
  renderSoundButton();
}

let layoutQueued = false;
let dockH = 0;

function layoutHud() {
  layoutQueued = false;
  if (!hudTop || !hudDock || !world) return;
  if(wishes?.active){world.setInsets({normal:true,top:25,bottom:36});return}
  if(document.body.classList.contains('travelling')){world.setInsets({top:96,bottom:112});return}
  if(document.body.classList.contains('arranging')){world.setInsets({top:82,bottom:174});return}
  if(document.body.classList.contains('show-post')){world.setInsets({top:65,bottom:72});return}
  const h = window.innerHeight;
  const topRect = hudTop.getBoundingClientRect();
  const dockRect = hudDock.getBoundingClientRect();
  const topH = Math.round(Math.max(0, topRect.bottom));
  const side = getComputedStyle(hudDock).getPropertyValue('--side-menu') === '1';
  dockH = Math.round(Math.max(0, side ? 0 : h - dockRect.top));
  document.documentElement.style.setProperty('--top-h', `${topH}px`);
  document.documentElement.style.setProperty('--dock-h', `${dockH}px`);
  world.setInsets({
    normal:true,
    home:!outdoors && area==='hall',
    top: topH + (h > 560 ? 20 : 10),
    bottom: dockH + 6,
  });
}

function scheduleLayoutHud() {
  if (layoutQueued) return;
  layoutQueued = true;
  window.requestAnimationFrame(layoutHud);
}

function markInteracted(keepWalk=false,keepBall=false) {
  washAfterMeal=false;
  perch?.cancel();
  windowWatch?.cancel();
  if(keepWalk!==true)wishes?.stop();
  if(!pointerState?.stroking)world.releaseDetail(reduced.matches);
  world.endTrick(reduced.matches);
  stopWelcome(keepBall);
  if(keepWalk!==true)walk?.cancel();
  places?.stop(cat);habitClock=0;if(cat)cat.habit=null;
  quietTime=0;
  if(sleepClose){world.resetCamera(reduced.matches);sleepClose=false}
  if(cat)cat.bedtime=false;
  cat?.wake?.();
  if (hasInteracted) return;
  hasInteracted = true;
  hintEl?.classList.add('is-hidden');
}

function setDockBusy(on) {
  hudDock.classList.toggle('is-busy', Boolean(on));
  for (const button of hudDock.querySelectorAll('section button')) button.disabled = on;
}

/* ------------------------------------------------------------------ */
/*  Действия: покормить, погладить, подозвать, нарядить, звук          */
/* ------------------------------------------------------------------ */

let hatRequest;
function loadGardenHat() {
  // Пока панама закрыта или лежит в шкафу, она не нужна для первого кадра.
  hatRequest ??= cat.loadAccessoryModel('daisy', 'assets/models/daisy.glb').catch(error => {
    hatRequest = null;
    console.warn(error);
  });
}

function setEquipped(slot, itemId) {
  state.equipped[slot] = itemId;
  cat.equipItem(slot, itemId);
  if (itemId === 'daisy') loadGardenHat();
  saveState();
  if(itemId)remember("Наряд · "+ACCESSORY_ITEMS[itemId].label);
  renderDressButtons();
}

function inspectRoom(name, panel = null, seconds = 0) {
  if (reduced.matches || outdoors || wishes?.active || mail?.active || atlas?.occupied) return;
  if (area !== 'hall' && name !== 'kitten' && !(name === 'bowl' && area === 'kitchen')) return;
  const point = new THREE.Vector3();
  if (name === 'kitten') point.copy(cat.group.position).setY(1.05 + cat.motion.position.y);
  if (name === 'perch') point.set(3.1, 2.25, -2.29);
  if (name === 'window') point.set(.56, 1.93, -2.95);
  if (name === 'wardrobe') room.wardrobe.localToWorld(point.set(.38, 1.4, .26));
  if (name === 'toybox') room.toybox.localToWorld(point.set(0, .61, .07));
  if (name === 'bowl') {
    const {catAtBowl, bowl} = ROOM_LAYOUT;
    const kitten = panel && cat.group.position.distanceToSquared(room.bowlGroup.position)<12
      ? cat.group.position : catAtBowl;
    point.set((bowl.x + kitten.x) / 2, .82, (bowl.z + kitten.z) / 2);
  }
  world.focusDetail(name, point, panel, seconds);
}

let washAfterMeal=false;
async function handleFood(foodId, btn) {
  if (busy) return;
  if(catching)return;
  if(outdoors||!room.bowlGroup.visible)switchPlace(false,'kitchen');
  const food = FOODS[foodId];
  if (!food || !btn) return;
  if(area==='kitchen')places.craft.react(area);
  markInteracted();
  stopToyPlay();

  busy = true;
  setDockBusy(true);
  btn.classList.add('is-flying');
  audio.pop(food.pitch);

  const target = ROOM_LAYOUT.catAtBowl;
  const faceYaw = Math.atan2(ROOM_LAYOUT.bowl.x - target.x, ROOM_LAYOUT.bowl.z - target.z);

  try {
    const movePromise = cat.moveTo(target.x, target.z, { speed: 3.2, faceYaw });
    const flightPromise = launchFlight(btn, foodId);
    inspectRoom('bowl', null, 2.85);
    await Promise.all([flightPromise, movePromise]);
    if (busy === false) return;

    room.bounceBowl();
    audio.pop(food.pitch * 1.22);
    spawnCrumbs(bowlMouthPoint, food.crumb);

    audio.chomp(1.3);
    showBubble(pick(food.sounds), 1400);
    await cat.eat(1.3);
    cat.faceYaw(ROOM_LAYOUT.catFacingYaw);

    earn('bowl');
    const prevSatiety = state.satiety;
    state.satiety = clamp(state.satiety + food.satiety, 0, 100);
    state.mood = clamp(state.mood + food.mood, 0, 100);
    const satietyGain = state.satiety - prevSatiety;
    if (satietyGain > 0) {
      state.stars = clamp(state.stars + satietyGain, 0, 999999);
    }
    saveState();
    renderMeters({ bumpSatiety: true, bumpMood: true });

    if (satietyGain > 0) {
      renderStars(true);
      spawnStarPop(satietyGain, bowlMouthPoint);
      audio.chime(satietyGain >= 18);
    } else {
      audio.chime(false);
    }

    cat.react(satietyGain > 0 ? 'Joy' : 'Shy', satietyGain > 0 ? 1 : 0.7);
    washAfterMeal = !reduced.matches;
    const head = cat.getHeadWorldPosition(new THREE.Vector3());
    spawnHearts(head, 4);
    if (satietyGain > 0) spawnStars(head, 6);
    showBubble(satietyGain > 0 ? 'Спасибо, вкусно! 😻' : 'Я уже сыт, но спасибо! 😊', 1700);
  } catch (error) {
    console.error('[BukwoshaCatRoom] Не удалось покормить котика:', error);
    showToast('Ой, что-то пошло не так. Попробуй ещё раз!');
  } finally {
    btn.classList.remove('is-flying');
    setDockBusy(false);
    busy = false;
  }
}

function handleBowl() {
  if (!cat || busy) return;
  markInteracted();
  stopToyPlay();
  hideBubble();
  roomMenuUI.open('careBtn');
  inspectRoom('bowl', byId('actionTray'));
  room.bounceBowl();
  audio.meow();
}

function petKitten() {
  meet(true);
  markInteracted();
  atlas?.magic.love();
  audio.purr();
  earn('mobile');
  cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
  state.mood = clamp(state.mood + 6, 0, 100);
  saveState();
  renderMeters({ bumpMood: true });
}

function handlePet(hit,found=false) {
  if (!cat) return;
  const waking = cat.sleeping;
  const part=cat.touchPart(hit);
  const welcome=greeting(read(readingKey));
  petKitten();
  if (waking) stretchAfterSleep();
  else {
    if(found)cat.react('Laugh');
    else cat.reactToTouch(part);
    inspectRoom('kitten', null, 2.75);
  }

  const head = cat.getHeadWorldPosition(new THREE.Vector3());
  spawnHearts(head, 7);
  spawnStars(head.clone().setY(head.y + .72), 3);

  const reply=found?'Ку-ку! Вот я! 😸':{ear:'Мур-р, за ушком!',belly:'Щекотно! 😸',tail:'Вот мой хвостик!'}[part];
  showBubble(reply || (welcome.stage&&welcome.stroked?welcome.reply:pick(PET_PHRASES)), 1800);
}

function handleDress(btn) {
  if (busy || !btn || !cat) return;
  const slot = btn.dataset.slot;
  const itemId = btn.dataset.item;
  if (!ACCESSORY_SLOTS.includes(slot) || !ACCESSORY_ITEMS[itemId]) return;
  markInteracted();

  const isOn = state.equipped[slot] === itemId;
  const next = isOn ? null : itemId;
  setEquipped(slot, next);
  cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
  inspectRoom('kitten', null, 2.75);

  const head = cat.getHeadWorldPosition(new THREE.Vector3());
  if (next) {
    cat.react('Proud', .74);
    audio.pop(640);
    spawnSparkles(head, 8);
    if (next === 'crown') spawnStars(head, 4);
    showBubble(pick(DRESS_PHRASES[next] || ['Как красиво! ✨']), 1600);
  } else {
    audio.pop(400);
    showBubble(pick(['Сняли — и снова пушистик! 🐱', 'Отдыхаем от нарядов ✨']), 1400);
  }
}

function handleSoundToggle() {
  state.soundOn = !state.soundOn;
  audio.setEnabled(state.soundOn);
  saveState();
  renderSoundButton();
  if (state.soundOn) audio.pop(560);
}

/* ------------------------------------------------------------------ */
/*  Звёздочки: внутренние и внешние (window.addBukwoshaStars)          */
/* ------------------------------------------------------------------ */

function applyStarsDelta(delta, { shouldBump = true } = {}) {
  const next = clamp(Math.round(state.stars + delta), 0, 999999);
  if (next === state.stars) return state.stars;
  state.stars = next;
  saveState();
  if (shouldBump) renderStars(true);
  return state.stars;
}

function addBukwoshaStars(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return state.stars;
  const delta = Math.round(value);
  if (delta === 0) return state.stars;
  // Внешние вызовы (например, из викторины) не играют звук — только обновляют баланс.
  return applyStarsDelta(delta, { shouldBump: true });
}

/* ------------------------------------------------------------------ */
/*  Удочка и предметы: игра с котиком                                  */
/* ------------------------------------------------------------------ */

function stopToyPlay() {
  chasing=0;
  if (toy?.isPlaying) toy.stop();
  if (cat?.state === 'play') cat.stopFollow();
  playSwipeTimer = 0;
}

function updateToyPlay(dt) {
  if (!cat) return;
  if (playSwipeTimer > 0) playSwipeTimer = Math.max(0, playSwipeTimer - dt);
  if(chasing>0)return;
  if (!toy || !toy.isPlaying) {
    if (cat.state === 'play') cat.stopFollow();
    return;
  }
  if (busy || cat._eat) {
    if (cat.state === 'play') cat.stopFollow();
    return;
  }
  const lure = toy.getLurePosition(tmpLurePoint);
  const cx = cat.group.position.x;
  const cz = cat.group.position.z;
  const dx = lure.x - cx;
  const dz = lure.z - cz;
  const dist = Math.hypot(dx, dz);
  cat.follow(lure.x, lure.z, { speed: dist > 2.4 ? 3.4 : 2.95 });

  // Кот догнал приманку — «ловит» её лапками (клип Happy + подскок).
  if (dist < 0.98 && playSwipeTimer <= 0) {
    playSwipeTimer = 0.82 + Math.random() * 0.32;
    earn('wizard');
    earn('rug');
    cat.celebrate(0.46);
    const len = dist || 1;
    toy.poke(dist > 0.001 ? dx / len : 0, dist > 0.001 ? dz / len : 1);
    audio.pop(620 + Math.random() * 180);
    const head = cat.getHeadWorldPosition(new THREE.Vector3());
    spawnHearts(head, 2);
    spawnSparkles(lure, 3);
  }
}

function updatePropKnock(dt) {
  if (!playProps || !cat) return;
  const pos = cat.group.position;
  const dx = pos.x - prevCatPos.x;
  const dz = pos.z - prevCatPos.z;
  const moved = Math.hypot(dx, dz);
  prevCatPos.set(pos.x, pos.y, pos.z);
  if (walk?.protects||cat._move?.autonomous || moved < 0.008 || dt <= 0 || cat._eat) return;
  const speed = moved / dt;
  if (speed < 0.6 || (cat.state !== 'walk' && cat.state !== 'play')) return;

  const knocked = playProps.knockFrom(pos.x, pos.z, dx, dz, speed);
  if (!knocked.length) return;
  audio.thud();
  for (const prop of knocked) {
    const point = new THREE.Vector3(prop.pos.x, prop.pos.y + 0.15, prop.pos.z);
    spawnStars(point, 2);
  }
  if (!bubble.visible && Math.random() < 0.4) {
    showBubble(pick(TOY_KNOCK_PHRASES), 1150);
  }
}

/* ------------------------------------------------------------------ */
/*  Raycasting: клик/тап по коту, миске и удочке                       */
/* ------------------------------------------------------------------ */

let pickedHit;
function pickInteractive(clientX, clientY) {
  pickedHit=null;
  if (!world || !cat || !room) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  pointerNdc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  camera.updateMatrixWorld();
  raycaster.setFromCamera(pointerNdc, camera);
  const targets=outdoors?[...yard.outside,...places.targets,cat.group,yard.butterfly]:
    [places.door,room.clock,places.areas[area],cat.group,...(room.bowlGroup.visible?[room.bowlHit]:[]),...(area==='hall'?yard.inside:[])];
  if(mail?.dock.visible)targets.push(mail.dock);
  if(atlas)targets.push(...atlas.targets);
  if(walk)targets.push(...walk.targets);
  if(rolling.ball.visible)targets.push(rolling.ball);
  if (toy?.root.visible) targets.push(toy.hitGroup);
  const hits = raycaster.intersectObjects(targets.filter(x=>x.visible), true);
  for (const hit of hits) {
    if (hit.object.userData?.noHit) continue;
    let visible=hit.object;
    while(visible?.visible)visible=visible.parent;
    if(visible)continue;
    let node = hit.object;
    while (node) {
      const interactive = node.userData?.interactive;
      if (interactive){pickedHit=hit;return interactive}
      node = node.parent;
    }
  }
  // На общем плане расширяем маленькие цели только над пустым местом.
  const playingBall=curiosity?.offered||curiosity?.fetching;
  if (!walk?.busy && getPxPerUnit() < (playingBall?70:48)) {
    cat.getHeadWorldPosition(tmpHead);
    tmpHead.y -= .49;
    const center = worldToScreen(tmpHead);
    const nearby=[['cat',center]];
    if(!outdoors)nearby.push(['clock',worldToScreen(room.clock.position)]);
    if(!outdoors&&area==='hall'){
      if(playingBall)nearby.push(['roll',worldToScreen(rolling.ball.position)]);
      nearby.push(['cinema',worldToScreen(places.tv.localToWorld(tmpHead.set(-.103,0,.158)))]);
      nearby.push(['perch',worldToScreen(room.tower.localToWorld(tmpHead.set(0,1.52,0)))],
        ['window',worldToScreen(tmpHead.set(.55,2.58,-3.84))]);
      for(const [object,y,z] of [[room.wardrobe,.78,.34],[room.toybox,.61,.16],[room.bowlGroup,.46,0],[room.bed,.45,0]]){
        nearby.push([object===room.bowlGroup?'bowl':object.userData.interactive,worldToScreen(object.localToWorld(tmpHead.set(0,y,z)))]);
      }
      for(const {obj} of walk.starters())nearby.push([obj.userData.interactive,worldToScreen(tmpHead.copy(obj.position).setY(.45))]);
    }
    let best=null,dist=Infinity;
    for(const [id,p] of nearby){
      const x=Math.abs(clientX-p.x),y=Math.abs(clientY-p.y);
      if(x<=22&&y<=22&&x*x+y*y<dist){best=id;dist=x*x+y*y}
    }
    return best;
  }
  return null;
}

function handleTap(clientX, clientY,down) {
  const kind = pickInteractive(clientX, clientY);
  if(mail?.active){mail.touch(kind,raycaster);return}
  if(atlas?.occupied){atlas.touch(kind,raycaster);return}
  if(busy||catching||toyPointer.id!==null)return;
  if(perch.active && (kind==='cat'||kind==='perch')){perch.descend();return}
  if((kind==='roll'||down.ball)&&curiosity.offered){roll();return}
  if(kind==='cat'&&down.wasHiding){handlePet(pickedHit,true);return}
  if(wishes.touch(kind,clientX,clientY))return;
  if(walk?.touch(kind,raycaster,pickedHit))return;
  runAction(kind,pickedHit)
}
function runAction(kind,hit){
  if(atlas?.touch(kind,raycaster))return;
  if(kind==='playPost')mail.play();
  else if(kind==='postbox')mail.open();
  else if(kind?.startsWith('collect:'))mail.open(kind.slice(8),-1);
  else if(kind==='bird'){
    if(busy||catching)return;
    markInteracted();stopToyPlay();places.details.chirp();audio.squeak(947);
    cat.moveTo(.31,-.64,{speed:2.33,faceYaw:2.89});showBubble('Чик-чирик!');
  }
  else if(kind==='door')roomMenu();
  else if(kind==='cinema')cinema.show();
  else if(kind?.startsWith('premiere:'))cinema.show(Number(kind.slice(9)));
  else if(kind?.startsWith('myBook:'))cinema.readBook(Number(kind.slice(7)));
  else if(kind==='clock'){
    markInteracted();hideBubble();wardrobe('time');
  }
  else if(kind==='activity')activity();
  else if(kind==='treasure'&&area==='attic'&&!outdoors){
    places.chest.open();
    cat.react('Surprise');audio.pop(710);
    if(!reduced.matches)spawnSparkles(new THREE.Vector3(-2.8,1.3,0),8);
  }
  else if(['swing','slide','sand','plant'].includes(kind))playground(kind);
  else if(kind==='water')waterGarden();
  else if(kind==='pond'&&yard.pond.visible)feedPond();
  else if(kind==='mail'){if(mail.pending)mail.open();else location.assign('/zadanie-na-segodnya/')}
  else if(kind==='tree')showAlbum('tree');
  else if(kind==='picture')showAlbum('art');
  else if(kind==='careerPrizes')showAlbum('shelf',true);
  else if(kind==='shelf')showAlbum('shelf');
  else if(kind==='pusha')location.assign('/priklyucheniya/');
  else if(kind==='wordOwl'||kind==='wordFlower')showAlbum('shelf');
  else if(kind?.startsWith('story:'))location.assign(kind.slice(6)===sproutUrl?sproutUrl:kind.slice(6)+'#read');
  else if(kind?.startsWith('say:'))sayLetter(kind.slice(4));
  else if (kind === 'fly') catchFly();
  else if(kind==='roll') roll();
  else if(kind==='wardrobe'||kind==='toybox'){
    markInteracted();stopToyPlay();hideBubble();
    if(kind==='wardrobe'){
      roomMenuUI.open('dressBtn');
      inspectRoom(kind, byId('actionTray'));
    }else{
      walk.chooseToy(true);
      if(byId('pickToy').open)inspectRoom(kind, byId('pickToy'));
    }
  }
  else if(kind==='nap')restKitten();
  else if (kind === 'cat') handlePet(hit);
  else if (kind === 'bowl') handleBowl();
}

/* ------------------------------------------------------------------ */
/*  Замена заглушек на .glb (вызывается из кода/консоли)               */
/* ------------------------------------------------------------------ */

async function loadCatModel(url) {
  if (!cat) throw new Error('Сцена ещё не готова');
  try {
    await cat.loadModel(url);
    const head = cat.getHeadWorldPosition(new THREE.Vector3());
    spawnSparkles(head, 10);
    spawnStars(head, 6);
    showBubble('Мурр! Какой я красивый! ✨', 1800);
    showToast('Модель котика загружена ✨');
    return true;
  } catch (error) {
    console.warn('[BukwoshaCatRoom] loadCatModel:', error);
    showToast('Не удалось загрузить модель котика');
    throw error;
  }
}

async function loadAccessoryModel(itemId, url) {
  if (!cat) throw new Error('Сцена ещё не готова');
  try {
    await cat.loadAccessoryModel(itemId, url);
    const label = ACCESSORY_ITEMS[itemId]?.label ?? itemId;
    showToast(`Аксессуар «${label}» обновлён ✨`);
    return true;
  } catch (error) {
    console.warn('[BukwoshaCatRoom] loadAccessoryModel:', error);
    showToast('Не удалось загрузить аксессуар');
    throw error;
  }
}

async function loadAccessoryModels(map) {
  if (!cat) throw new Error('Сцена ещё не готова');
  const entries = Object.entries(map || {}).filter(([itemId, url]) => ACCESSORY_ITEMS[itemId] && url);
  if (entries.length === 0) return 0;
  const results = await Promise.allSettled(entries.map(([itemId, url]) => cat.loadAccessoryModel(itemId, url)));
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.warn('[BukwoshaCatRoom] loadAccessoryModels:', r.reason));
  if (failed.length === 0) showToast('Наряды обновлены ✨');
  else if (failed.length < entries.length) showToast('Часть нарядов не загрузилась');
  else showToast('Не удалось загрузить наряды');
  if (failed.length > 0) throw failed[0].reason;
  return entries.length;
}

function getState() {
  return {
    version: 1,
    stars: state.stars,
    satiety: state.satiety,
    mood: state.mood,
    equipped: { ...state.equipped },
    extra: {...state.extra}, progress: { ...state.progress }, decor: { ...state.decor },
    soundOn: state.soundOn,
  };
}

/* ------------------------------------------------------------------ */
/*  События                                                            */
/* ------------------------------------------------------------------ */

let pointerState = null;
let hovering = false;
let lastHoverAt = 0;

function canPet() {
  return cat.canStroke && !busy && !catching && !places.riding && !perch.active &&
    !wishes.active && !atlas.occupied && !mail.active && !walk.busy &&
    !toy.isPlaying && toyPointer.id===null && world.controls.enabled;
}

function strokeKitten(down,x,y) {
  if(!canPet())return;
  const head=worldToScreen(cat._head.getWorldPosition(tmpHead));
  const unit=getPxPerUnit()*cat.group.scale.x;
  const dx=x-head.x,dy=y-head.y;
  if(Math.abs(dx)>Math.max(33,.94*unit)||dy < -Math.max(28,.7*unit)||dy>1.42*unit)return;
  if(!cat.stroke(dx/Math.max(18,.52*unit)))return;
  // Одно поглаживание — одна награда, независимо от частоты событий пальца.
  if(!down.stroking){
    down.stroking=true;
    hideBubble();
    petKitten();
    if(!reduced.matches)spawnHearts(cat.getHeadWorldPosition(tmpHead),3);
  }
  world.holdKitten();
}

function wireCanvas() {
  function releasePointer(){
    if(pointerState?.onFur)world.controls.enableRotate=true;
    pointerState=null;
    canvas.classList.remove('is-dragging');
  }
  window.addEventListener('blur',releasePointer);
  canvas.addEventListener('lostpointercapture',event=>{
    if(event.pointerId===pointerState?.id)releasePointer();
  });
  // Тап уже обработан на pointerup. Не посылать следом синтетический
  // клик на игрушку из только что открывшегося под пальцем окна.
  canvas.addEventListener('touchend',event=>{
    if(event.cancelable)event.preventDefault();
  },{passive:false});
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if(pointerState||event.isPrimary===false){
      world.interruptFocus();releasePointer();return
    }
    const kind=pickInteractive(event.clientX,event.clientY);
    const wasHiding=cat._activeActionName.startsWith('Peek');
    const onFur=kind==='cat'&&!wasHiding&&world.controls.enableRotate&&canPet();
    // OrbitControls продолжает захватывать указатель. Второй палец возвращает масштабирование.
    if(onFur)world.controls.enableRotate=false;
    pointerState = {
      id: event.pointerId,
      ball: curiosity.offered&&kind==='roll',
      onFur,wasHiding,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      time: performance.now(),
    };
    canvas.classList.add('is-dragging');
    canvas.classList.remove('is-hovering');
    hovering = false;
  },true);

  canvas.addEventListener('pointermove', (event) => {
    if (pointerState) {
      if (event.pointerId === pointerState.id) {
        const dist = Math.hypot(event.clientX - pointerState.x, event.clientY - pointerState.y);
        if (dist > 9 && !pointerState.moved) {
          pointerState.moved = true;
          if(!pointerState.onFur)world.interruptFocus();
        }
        if(pointerState.moved&&pointerState.onFur)strokeKitten(pointerState,event.clientX,event.clientY);
      }
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now - lastHoverAt < 70) return;
    lastHoverAt = now;
    const overInteractive = pickInteractive(event.clientX, event.clientY) != null;
    if (overInteractive !== hovering) {
      hovering = overInteractive;
      canvas.classList.toggle('is-hovering', hovering);
    }
  });

  const endPointer = (event, cancelled) => {
    if (!pointerState || event.pointerId !== pointerState.id) return;
    const down = pointerState;
    releasePointer();
    if (cancelled || down.moved||Math.hypot(event.clientX-down.x,event.clientY-down.y)>9) return;
    if (performance.now() - down.time > 700) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    handleTap(event.clientX, event.clientY,down);
  };

  canvas.addEventListener('pointerup', (event) => endPointer(event, false));
  canvas.addEventListener('pointercancel', (event) => endPointer(event, true));
  canvas.addEventListener('pointerleave', () => {
    if (pointerState) return;
    hovering = false;
    canvas.classList.remove('is-hovering');
  });
}

/* ------------------------------------------------------------------ */
/*  Удочка: захват пальцем/мышью (раньше OrbitControls)                */
/* ------------------------------------------------------------------ */

const toyPointer = { id: null, moved: false, x: 0, y: 0 };
const toyRaycaster = new THREE.Raycaster();
const toyPointerNdc = new THREE.Vector2();
const toyDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.42);

function setToyPointerNdc(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  toyPointerNdc.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  camera.updateMatrixWorld();
  toyRaycaster.setFromCamera(toyPointerNdc, camera);
  return true;
}

function toyPointerWorld(event) {
  const point = new THREE.Vector3(0, 0.42, 0);
  if (setToyPointerNdc(event)) {
    if (!toyRaycaster.ray.intersectPlane(toyDragPlane, point)) point.set(0, 0.42, 0);
  }
  return point;
}

function onToyPointerMove(event) {
  if (toyPointer.id === null || event.pointerId !== toyPointer.id) return;
  event.stopPropagation();
  event.preventDefault();
  const moved = Math.hypot(event.clientX - toyPointer.x, event.clientY - toyPointer.y);
  if (moved > 7) toyPointer.moved = true;
  if (toy) toy.dragTo(toyPointerWorld(event));
}

function onToyPointerUp(event) {
  if (toyPointer.id === null || event.pointerId !== toyPointer.id) return;
  if (event.cancelable) event.preventDefault();
  event.stopPropagation();
  toyPointer.id = null;
  window.removeEventListener('pointermove', onToyPointerMove, true);
  window.removeEventListener('pointerup', onToyPointerUp, true);
  window.removeEventListener('pointercancel', onToyPointerUp, true);
  canvas.classList.remove('is-dragging', 'is-toy-dragging');
  if (world?.controls) world.controls.enabled = true;
  if (toy) toy.release();
  audio?.pop(720);
}

function onToyPointerDown(event) {
  if (wishes?.active||walk?.busy||atlas?.occupied||mail?.active||!toy || !cat || event.target !== canvas) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (busy || toyPointer.id !== null) return;
  if (!setToyPointerNdc(event)) return;
  if (catching || !toy.hitTest(toyRaycaster)) return;
  chasing=0;

  // Забираем событие себе — OrbitControls не должен вращать камеру.
  event.stopPropagation();
  if (event.cancelable) event.preventDefault();

  markInteracted();
  toyPointer.id = event.pointerId;
  toyPointer.moved = false;
  toyPointer.x = event.clientX;
  toyPointer.y = event.clientY;

  const point = new THREE.Vector3(0, 0.42, 0);
  if (toyRaycaster.ray.intersectPlane(toyDragPlane, point)) {
    toy.grab(point);
  } else {
    toy.grab(new THREE.Vector3(0, 0.42, 0));
  }
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // Старые браузеры могут не знать pointer capture — не критично.
  }
  if (world?.controls) world.controls.enabled = false;
  canvas.classList.add('is-dragging', 'is-toy-dragging');
  canvas.classList.remove('is-hovering');
  hovering = false;

  audio?.squeak(820 + Math.random() * 160);
  if (!bubble.visible) showBubble(pick(TOY_PHRASES), 1300);

  window.addEventListener('pointermove', onToyPointerMove, true);
  window.addEventListener('pointerup', onToyPointerUp, true);
  window.addEventListener('pointercancel', onToyPointerUp, true);
}

function wireToy() {
  window.addEventListener('pointerdown', onToyPointerDown, true);
}

const earnedParcels=[];
function earn(id) {
  const gift = gifts.find(item => item[0] === id);
  if (state.progress[id] >= gift[4]) return;
  if (++state.progress[id] === gift[4]) {
    // Награда уже доступна. Не закрывать анимацию котёнка диалогом.
    earnedParcels.push(gift);
    starsPill.setAttribute('aria-label','Открыть новые подарки');
    showToast('🎁 ' + gift[2]);
    starsPill.classList.add('has-gift');
    spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.84,0)), 5);
  }
  saveState();
  if (byId('collection').open) renderCollection();
}

let life,quietTime=0,greeted=false,tab='all',walkIndex=0;
const panel=()=>byId('collection');
const times=[['morning','🌅','Утро'],['day','☀️','День'],['evening','🌇','Вечер'],['night','🌙','Ночь'],['auto','🕒','По часам']];
const buttons=[['all','Все'],['wear','Наряды'],['play','Игры и трюки'],['home','Комната'],['garden','Двор'],['weather','Погода'],['album','Память']];
const extras=[['cap','🧢','Кепка'],['crown','👑','Корона'],['bow','🎀','Бантик'],['daisy','🌼','Панама садовника']];
function wardrobe(next='all'){
  if(busy||catching)return;
  world.endTrick(true);
  stopToyPlay();tab=next;
  panel().querySelector('details').open=false;
  renderCollection();
  if(!earnedParcels.length)starsPill.classList.remove('has-gift');
  if(!panel().open)panel().showModal();
  world.setPaused(true);
  panel().scrollTop=0;
}
function tile(parent,label,desc,action,on=false){
  const btn=document.createElement('button');btn.type='button';
  const strong=document.createElement('strong');strong.textContent=label;
  const small=document.createElement('small');small.textContent=desc;
  btn.append(strong,small);btn.onclick=action;parent.append(btn);
  if(on)btn.setAttribute('aria-pressed','true');return btn;
}
function remember(text,picture=false){
  const entries=read('memories',[]);
  if(!picture&&entries.some(e=>e.text===text))return;
  const item={text,day:new Date().toLocaleDateString('ru-RU')};
  if(picture){
    const c=document.createElement('canvas'),s=Math.min(1,520/Math.max(canvas.width,canvas.height));
    c.width=Math.floor(canvas.width*s);c.height=Math.floor(canvas.height*s);
    const ctx=c.getContext('2d');ctx.fillStyle=life.night?'#252744':outdoors?'#def6db':'#fff0dd';ctx.fillRect(0,0,c.width,c.height);
    world.renderer.render(world.scene,world.camera);ctx.drawImage(canvas,0,0,c.width,c.height);
    item.image=c.toDataURL('image/webp',.81);
  }
  write('memories',[item,...entries].slice(0,18));
  return read('memories',[])[0]?.image===item.image;
}
function renderCollection(){
  const tabs=byId('giftTabs'),list=byId('gifts');tabs.replaceChildren();list.replaceChildren();
  panel().querySelector('details').hidden = tab==='time';
  list.classList.toggle('time-options',tab==='time');
  if(tab==='time'){
    byId('giftTitle').textContent='Время суток';
    for(const [id,icon,label] of times){
      const option=tile(list,label,'',()=>{life.choose('time',id);panel().close()},(life.prefs.time||'auto')===id);
      const pic=document.createElement('span');
      pic.textContent=icon;pic.setAttribute('aria-hidden','true');
      option.prepend(pic);
    }
    return;
  }
  byId('giftTitle').textContent=tab==='all'?'Мои подарки':buttons.find(b=>b[0]===tab)[1];
  for(const [id,title] of buttons){
    const b=document.createElement('button');b.textContent=title;b.setAttribute('aria-pressed',String(id===tab));b.onclick=()=>wardrobe(id);tabs.append(b);
  }
  const shortcuts={all:['✨ Мои приключения','map'],home:['🛋 Обустроить','sets'],wear:['🎭 Костюмы','wear'],play:['🧸 Новые игрушки','toys'],garden:['🌿 Прогулки','garden'],album:['🏅 Мои успехи','album']};
  const action=shortcuts[tab];
  if(tab==='play'){
    const tricks=[['Hello','👋','Помахать'],['Hug','🤗','Обняться'],['Laugh','😸','Посмеяться']];
    if(!reduced.matches)tricks.push(['Catch','🏐','Бросить мяч'],['Jump','🐾','Прыгнуть']);
    for(const [clip,icon,label] of tricks){
      if(!cat.hasGesture(clip))continue;
      const b=tile(list,label,'',()=>{
        panel().close();markInteracted();cat.cancelWalk();hideBubble();
        cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
        cat.gesture(clip);
        if(!reduced.matches)world.focusTrick(cat.group.position,clip);
      });
      const symbol=document.createElement('span');symbol.textContent=icon;b.prepend(symbol);
    }
    tile(list,'🎣 Удочка','Играть',()=>{panel().close();toyButtons[0].click()});
    for(const [id,title] of [['Wash','🫧 Умыться'],['Scratch','🐾 Почесать ушко'],['Stretch','☀ Потянуться']])
      tile(list,title,'Попробовать',()=>{
        panel().close();markInteracted();cat.cancelWalk();hideBubble();
        cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
        cat.gesture(id);
        inspectRoom('kitten',null,2.85);
      });
  }
  if(action)tile(list,action[0],'Открыть →',()=>{panel().close();atlas.open(action[1])});
  if(tab==='all'||tab==='play'){
    tile(list,'📬 Почта котёнка','Подарки из игр',()=>{panel().close();mail.open()});
  }
  if(tab==='album'){
    tile(list,'📷 Сфотографировать','Оставить в альбоме',()=>{
      const ok=remember((outdoors?'Во дворе':'Дома')+' · '+(ACCESSORY_ITEMS[state.equipped.head]?.label||'Буквоша'),true);
      if(ok)wardrobe('album');else showToast('Не хватает места для фото');
    });
    for(const entry of read('memories',[])){
      const a=document.createElement(entry.image?'a':'article');
      if(entry.image){a.href=entry.image;a.download='bukwosha.webp';const img=new Image();img.src=entry.image;img.alt='';a.append(img)}
      a.append(document.createTextNode(entry.text+' · '+entry.day));list.append(a);
    }
    for(const [key,pic] of Object.entries(read('artwork'))){
      if(!pic?.image?.startsWith('data:image/'))continue;
      const b=tile(list,key==='★'?'Мой рисунок':'Буква '+key,'В рамку',()=>{write('frame',key);location.assign(location.pathname)});
      const img=new Image();img.src=pic.image;img.alt='';b.prepend(img);
    }
    return;
  }
  if(tab==='weather'){
    const [,icon,name]=times.find(([key])=>key===life.prefs.time)||times.at(-1);
    tile(list,icon+' '+name,'Время суток',()=>wardrobe('time'));
    for(const [id,title] of [['auto','📅 Календарь'],['spring','🌸 Весна'],['summer','☀ Лето'],['autumn','🍁 Осень'],['winter','❄ Зима']]){
      tile(list,title,'Время года',()=>{life.choose('season',id);life.choose('weather','auto');panel().close()},(life.prefs.season||'auto')===id);
    }
    for(const [key,value,label] of [
      ['weather','auto','🍂 По сезону'],['weather','clear','🌤 Ясно'],['weather','rain','🌧 Дождь'],['weather','snow','❄️ Снег']
    ]){
      tile(list,label,outdoors?'Во дворе':'За окном',()=>{
        life.choose(key,value);panel().close();
      },(life.prefs[key]||'auto')===value);
    }
    return;
  }
  if(tab==='garden'){
    for(const [id,name,label] of [['swing','Качели','Покачаться'],['slide','Горка','Скатиться'],['sand','Песочница','Построить замок'],['plant',places.stage===4?'Новый цветок':places.stage?'Подсолнух':'Посадить семечко',places.stage&&places.stage<4?'Полить · '+(places.stage-1)+'/3':'Посадить']]){
      tile(list,name,label,()=>playground(id));
    }
    tile(list,'💧 Полить','Цветы и ростки',waterGarden);
    tile(list,'🐟 Покормить','Рыбки в пруду',feedPond);
  }
  if(tab==='home'){
    for(const [id,name] of [['rug','Ковёр'],['shelf','Полка'],['bed','Лежанка']]){
      tile(list,name,'Переставить →',()=>{
        if(outdoors||area!=='hall')switchPlace(false);
        const layout=read('placements');layout[id]=((layout[id]||0)+1)%3;
        write('placements',layout);arrange();atlas?.editor.quick(id);panel().close();markInteracted();
        if(id==='bed')cat.moveTo(cat.bed.x,cat.bed.z,{speed:2,faceYaw:1});
      });
    }
  }
  if(tab==='all'||tab==='wear'){
    if (read('watered', false)) loadGardenHat();
    for(const [id,icon,label] of extras){
      const slot=ACCESSORY_ITEMS[id].slot,on=state.equipped[slot]===id;
      const locked=id==='daisy'&&!read('watered',false);
      const b=tile(list,label,locked?'Полей цветы →':on?'✓ Снять':'Надеть',()=>{
        if(locked){wardrobe('garden');return}
        panel().close();markInteracted();setEquipped(slot,on?null:id);cat.react(on?'Shy':'Proud',.74);audio.chime(false);
      },on);
      const symbol=document.createElement('span');symbol.textContent=icon;b.prepend(symbol);
    }
  }
  const unlocks=document.createElement('div');fillGifts(unlocks);
  for(const el of [...unlocks.children]){
    const id=el.dataset.id;
    const type=ACCESSORY_ITEMS[id]?'wear':outsideItems.includes(id)?'garden':['yarn','ball','rod'].includes(id)?'play':'home';
    if(tab==='all'||tab===type)list.append(el);
  }
}
function arrange(){
  const cfg=read('placements'),bedZ=[.72,-.23,1.05][cfg.bed||0];
  room.bed.position.z=bedZ;cat.bed={x:ROOM_LAYOUT.bed.x,z:bedZ};
  for(const carpet of room.carpets)carpet.position.z=[.28,-.73,.92][cfg.rug||0];
  yard.shelf.position.z=[2.59,2.95,2.13][cfg.shelf||0];
}
function waterGarden(){
  panel().close();if(!outdoors)switchPlace(true);
  if(!outdoors)return;
  markInteracted();const first=!read('watered',false);
  const grew=places.grow(false);write('watered',true);yard.water();audio.chime(false);
  if(first){remember('Первый полив');starsPill.classList.add('has-gift')}
  showToast(first?'🌼 В шкафу появилась панама!':'🌷 Цветы напились!',3200);
  if(first)openParcel([['daisy','🌼','Панама садовника']]);
  if(grew&&places.stage===4){showToast('🌻 Подсолнух расцвёл!');remember('Первый подсолнух');spawnStars(new THREE.Vector3(.24,1.55,-2.38),10)}
  cat.moveTo(1,-1.18,{speed:2,faceYaw:2.6});
}
function feedPond(){
  if(!yard.pond.visible){
    if(book().unlocked.includes('pond')){state.extra.pond=true;decorate();saveState()}
    else {panel().close();showToast('Собери 5 мозаик или раскрась рыбку',3600);return}
  }
  panel().close();if(!outdoors)switchPlace(true);markInteracted();
  yard.feed();audio.pop(480);remember('Покормили рыбок');
  cat.moveTo(1.34,1.73,{speed:2,faceYaw:.93});showBubble('Рыбки, обед! 🐟');
}
let sleepClose=false;
function stretchAfterSleep(){
  cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
  if(reduced.matches)return;
  cat.gesture('Stretch');
  inspectRoom('kitten',null,2.85);
}
async function restKitten(){
  if(busy||catching)return;
  if(cat.sleeping||cat.bedtime){
    const waking=cat.sleeping;
    if(cat.bedtime)cat.cancelWalk();
    markInteracted();
    if(waking){stretchAfterSleep();audio.purr();showBubble('Мур-р!')}
    return
  }
  stopToyPlay();if(outdoors||!room.bed.visible)switchPlace(false,'bedroom');markInteracted();
  if(area==='bedroom')places.craft.react(area);
  hideBubble();cat.bedtime=true;
  const arrived=await cat.moveTo(cat.bed.x,cat.bed.z,{speed:1.75,faceYaw:.97});
  if(arrived&&cat.bedtime&&!outdoors){
    cat.sleeping=true;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      world.focusBed(cat.bed);sleepClose=true;
    }
  }
  cat.bedtime=false;
}
function celebrateLetters(){
  const letters=book().known,known=read('metLetters',[]);
  const fresh=letters.filter(x=>!known.includes(x));
  if(!fresh.length)return false;
  write('metLetters',letters);const text='Новая буква · '+fresh.at(-1);
  remember(text);showBubble(text+' ⭐',3100);
  if(!reduced.matches){cat.react('Joy',.92);spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()),5)}
  return true;
}
let guests,gardenMoment='',gardenChanged=false;
function syncGarden(){
  const items=gardenKeepsakes();
  guests.sync(items);
  gardenMoment=newGardenMoment(items);
}
function celebrateGarden(){
  const text=gardenMoment;
  if(!text||outdoors||area!=='hall'||currentProfile()!==profile)return false;
  gardenMoment='';gardenChanged=false;
  const {count,book,owl}=gardenKeepsakes();
  const before=read('gardenMoments');
  write('gardenMoments',{count,book,owl});
  remember(text);showBubble(text,3400);
  const parcel=owl&&mail.pending&&newParcelWaiting();
  pointOut(parcel?'postButton':'albumBtn',guests.atWindow());
  if(!owl&&count>0&&Math.min(2,count)>(before.count||0))guests.landFlower();
  if(parcel)rememberParcels();
  if(!reduced.matches){
    cat.faceYaw(.68);cat.react('Surprise',.72);
  }
  return true;
}
function celebrateReading(){
  const rank=readingRank(read(readingKey));
  if(!rank||rank<=read('metReadingRank',0))return false;
  write('metReadingRank',rank);
  const text='Новое умение · '+readerPrizes[rank-1].name;
  remember(text);showBubble(text,3200);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    cat.react('Proud',.94);
    spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()),5);
  }
  return true;
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let steps=[],welcome,interrupted=false,entrance=[],doorPause=0;
function stopWelcome(keepBall=false){
  if(curiosity?.offered&&chasing>0)stopToyPlay();
  curiosity?.cancel(keepBall===true);
  interrupted=true;
  entrance=[];
  if(steps.length){
    steps.length=0;
    if(cat?._move?.autonomous)cat.cancelWalk();
  }
  clearDiscovery();
}
function welcomeHome(dt){
  if(!greeted){
    greeted=true;
    if(currentProfile()!==profile)return;
    welcome=greeting(read(readingKey));
    meet();
    if(interrupted||hasInteracted||outdoors||area!=='hall')return;
    steps=welcomeSteps({search:location.search,familiar:welcome.familiar,
      garden:!!gardenMoment,parcel:mail.pending&&newParcelWaiting(),reduced:reduced.matches});
    if(entrance.length&&!reduced.matches){
      steps.unshift(...entrance);
      entrance=[];
      doorPause=.72;
    }
  }
  if(doorPause>0){doorPause-=dt;return}
  if(!steps.length||bubble.visible||cat.state!=='idle')return;
  if(currentProfile()!==profile||outdoors||area!=='hall')return stopWelcome();
  const action=takeStep(steps,cat,walk,reduced.matches);
  if(!action)return;
  if(action==='notice'){
    if(celebrateGarden())return;
    if(mail.pending&&newParcelWaiting()){
      showBubble('Тебе посылка! 📬',3400);
      pointOut('postButton',places.details.letterBox.getWorldPosition(new THREE.Vector3()));
      rememberParcels();
      if(!reduced.matches){cat.faceYaw(.68);cat.react('Curious',.72)}
      return;
    }
    if(cinema.premiere()||celebrateReading()||celebrateLetters())return;
  }
  const hug=action==='hug';
  showBubble(hug||welcome.far||welcome.stroked?welcome.hello:welcome.recall||welcome.hello,hug?1500:3200);
  if(!reduced.matches){
    if(welcome.familiar){
      cat.react(hug||welcome.pose==='cuddle'?'Hug':welcome.pose==='read'?'Curious':'Hello',.65);
      spawnHearts(cat.getHeadWorldPosition(new THREE.Vector3()),4);
      if(welcome.pose==='cuddle')atlas?.magic.love();
    }else cat.react('Hello',.57);
  }
}
function companion(dt,t){
  life.update(dt,t,outdoors);
  const asleep=cat.sleeping||cat.bedtime;
  labelAction('sleepBtn',asleep?'☀️':'🌙',asleep?'Встать':'Спать');
  if(walk?.protects||wishes.active||roomMenuUI.visible||perch.active||windowWatch.active){
    audio.atmosphere(dt,cat.state==='walk',outdoors,life.weather,life.night);
    return
  }
  habits(dt);
  if(places.riding||cat.habit||cat.petting||pointerState?.onFur||!roomVisible||busy||catching||cat.bedtime||cat.sleeping||toy.isPlaying||chasing>0||document.hidden)return;
  if(document.querySelector('dialog[open]'))return;
  if(!greeted||steps.length){welcomeHome(dt);return}
  if(gardenChanged&&gardenMoment&&!bubble.visible&&cat.state==='idle')celebrateGarden();
  if(cat.state!=='idle'||curiosity.active)return;
  quietTime+=dt;
  if(outdoors&&quietTime>7){
    quietTime=0;const [x,z]=[[-1.4,-1.1],[.85,1.36],[-1.13,1.75],[.56,-1.4]][walkIndex++%4];
    cat.moveTo(x,z,{speed:1.55,faceYaw:.7});return;
  }
}


function fillGifts(list) {
  schoolGifts(list);
  for (const [id,icon,label,task,goal] of gifts) {
    const count = state.progress[id];
    const active = id === 'wizard' ? state.equipped.head === id : state.decor[id];
    const btn = document.createElement('button');
    btn.disabled = count < goal;
    btn.setAttribute('aria-pressed',String(active));
    const action = active ? '✓ Убрать' : id === 'wizard' ? 'Надеть' : 'Поставить';
    btn.innerHTML = '<span>' + icon + '</span><strong>' + label + '</strong><small>' +
      (btn.disabled ? task + ' · ' + count + '/' + goal : action) + '</small>';
    btn.onclick = () => {
      if (id === 'wizard') setEquipped('head',active ? null : id);
      else {
        state.decor[id] = !active;
        if(outdoors)switchPlace(false);
        decorate();
        saveState();
      }
      byId('collection').close();
      markInteracted();
      cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
      cat.celebrate(.65);
      audio.chime(false);
    };
    btn.dataset.id=id;list.append(btn);
  }
}

let yard, rolling, outdoors=false, chasing=0, catching=false;
const outsideItems=['pond','house','lights'];
function switchPlace(next,key='hall'){
  if(busy||catching||toyPointer.id!==null)return;
  stopToyPlay();
  markInteracted();
  outdoors=next;
  area=key;mail?.place();cat.outdoors=next||!['hall','bedroom'].includes(key);
  room.group.visible=playProps.group.visible=!next;
  yard.garden.visible=next;
  playProps.group.visible=!next&&key==='hall';
  byId('doIt').hidden=next||key==='hall'||key==='bedroom';
  byId('doIt').textContent=rooms[key][0]+' '+rooms[key][2];
  if(!next&&key!=='hall')audio.pop(390);
  decorate();
  document.body.classList.toggle('outside',next);
  hideBubble();
  labelAction('albumBtn',next?'🌳':'📚',next?'Буквы':'Полка');
  labelAction('exit',next?'🏠':'🌳',next?'Домой':'Во двор');
  labelAction('toAtlas',next?'🌿':'🗺️',next?'Прогулки':'Карта');
  labelAction('houseBtn',next?'🌷':'🛋️',next?'Уход':'Мебель');
  byId('hunt').hidden=!next;
  byId('sleepBtn').hidden=next;
  byId('bunnyStory').hidden=next||key!=='hall';
  const placeName=next?'Во дворе':rooms[key][1];
  document.querySelector('.brand__title').textContent=placeName;
  byId('roomSwitch').setAttribute('aria-label',placeName+'. Выбрать комнату');
  cat.moveTo(0,.35,{speed:3,faceYaw:ROOM_LAYOUT.catFacingYaw});
  world.resetCamera(reduced.matches);
  if(next)showBubble('Лови бабочку! 🦋');
  scheduleLayoutHud();
}
function roll(){
  if(!rolling.ball.visible||busy||catching)return;
  stopToyPlay();
  markInteracted(false,curiosity.offered);
  hideBubble();
  rolling.kick(cat);
  chasing=4;
  audio.pop(565);
}
async function catchFly(manual=true){
  if(!outdoors||busy||catching)return;
  stopToyPlay();
  markInteracted();
  catching=true;
  const {x,z}=yard.butterfly.position;
  const arrived=await cat.moveTo(x,z,{speed:3.7,faceYaw:.58});
  catching=false;
  if(!arrived||!outdoors)return;
  cat.react('Jump',1.34);
  spawnSparkles(yard.butterfly.position,12);
  audio.chime(false);
  yard.next();
  if(!manual){showBubble('Поймал! 🦋');return}
  award('flies');
  const count=book().flies;
  if(count===1)remember('Первая бабочка');
  if(count===5){
    showToast('🎁 Фонарики для сада! Открой подарки',3500);
    starsPill.classList.add('has-gift');
    bump(starsPill);
  }
  showBubble('🦋 '+count+(count<5?' / 5':'!'));
}
function decorate(){
  const extra=state.extra;
  room.decorate({...state.decor,...extra});
  yard.decorate(extra);
  places.enter(area);places.lamp.visible=!!extra.lamp&&['hall','bedroom'].includes(area);
  rolling.reset(extra.yarn?'yarn':extra.ball||area==='games'?'ball':null);
  byId('kick').hidden=!rolling.ball.visible;
  labelAction('kick',extra.yarn?'🧶':'⚽',extra.yarn?'Клубок':'Мяч');
  toy.star.visible=!!extra.rod;
  toy.original.forEach(m=>m.visible=!extra.rod);
}
function schoolGifts(list){
  const stats=book();
  for(const [id,icon,label,task,field,goal,url] of prizes){
    const slot=ACCESSORY_ITEMS[id]?.slot;
    const active=slot?state.equipped[slot]===id:state.extra[id];
    const open=stats.unlocked.includes(id);
    const el=document.createElement(open?'button':'a');
    el.innerHTML='<span>'+icon+'</span><strong>'+label+'</strong>';
    const caption=document.createElement('small');
    caption.textContent=open?(active?'✓ Убрать':slot?'Надеть':outsideItems.includes(id)?'Во двор':'Выбрать'):task+' · '+Math.min(stats[field],goal)+'/'+goal+' →';
    el.append(caption);
    if(!open){
      el.href=url.startsWith('/')&&!location.pathname.startsWith('/kot/')?'https://bukwosha.ru'+url:url;
      if(id==='lights')el.onclick=e=>{e.preventDefault();byId('collection').close();switchPlace(true);};
    }else{
      el.setAttribute('aria-pressed',String(!!active));
      el.onclick=()=>{
        byId('collection').close();
        stopToyPlay();
        if(slot)setEquipped(slot,active?null:id);
        else {
          if(id==='yarn'||id==='ball') state.extra.yarn=state.extra.ball=false;
          state.extra[id]=!active;
          if(!active && outsideItems.includes(id) && !outdoors)switchPlace(true);
          if(!active && ['bed','books','lamp'].includes(id) && (outdoors||area!=='hall'))switchPlace(false);
          decorate();
          saveState();
        }
        markInteracted();
        cat.celebrate(.8);
        audio.chime(false);
      };
    }
    el.dataset.id=id;list.append(el);
  }
}
function sayLetter(letter){
  showBubble(letter+' ✨');
  if(state.soundOn && 'speechSynthesis' in window){
    const u=new SpeechSynthesisUtterance(letter);u.lang='ru-RU';u.rate=.8;
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
  }
}
function showAlbum(type,showPrizes=false){
  const dialog=byId('album'),body=byId('albumContent');
  body.replaceChildren();
  const add=(name,action)=>{
    const b=document.createElement('button');b.textContent=name;b.onclick=action;body.append(b);return b;
  };
  const nav=(name,url)=>add(name,()=>location.assign(url));
  const title=document.createElement('h2');body.append(title);
  if(type==='tree'){
    title.textContent='Дерево азбуки · '+book().letters+'/33';
    for(const l of book().known)add(l,()=>sayLetter(l));
    nav('Отметить буквы','/treker-bukv/');nav('Письмо котёнка','/zadanie-na-segodnya/');
  }else if(type==='shelf'){
    title.textContent='Моя полка';
    const plan=read(readingKey),rank=readingRank(plan);
    const corner=document.createElement('div'),perks=document.createElement('section');
    corner.className='bk-corner';
    const welcome=greeting(plan);
    const pet=readingPet(gardenMoment?'wave':welcome.pose);
    const speech=document.createElement('p');
    speech.className='bk-memory';
    speech.setAttribute('role','status');
    speech.textContent=gardenMoment||(welcome.far?welcome.hello:welcome.recall||welcome.hello);
    pet.addEventListener('click',()=>speech.textContent=welcome.reply);
    if(!document.hidden)meet();
    corner.append(pet,perks);
    const label=document.createElement('strong');
    label.textContent='Умения · '+rank+' из 3';
    perks.append(label);
    readerPrizes.forEach(({name},i)=>{
      const icon=prizeIcon(i);
      icon.alt=icon.title=name+(i<rank?' · открыто':' · нужно собрать карточек без помощи — '+(i+1)*3);
      if(i>=rank)icon.classList.add('bk-locked');
      perks.append(icon);
    });
    const lesson=add(plan.active?'Продолжить занятие':'Читать вместе',()=>location.assign('/skazki/moya-kniga/'));
    perks.append(document.createElement('br'),lesson);
    body.append(speech,corner);
    cinema.button(body,dialog);
    cinema.shelf(body);
    body.append(gardenCorner({
      onFlower:()=>{syncGarden();pet.react('cuddle');speech.textContent='Как уютно у окна!'},
      weather:()=>{dialog.close();wardrobe('weather')},
      post:()=>{dialog.close();mail.open('garden-quest')}
    }));
    const trip=add('Приключения Буквоши',()=>location.assign('/priklyucheniya/'));
    if(metOnMap('hare')){
      const photo=new Image(110,88);
      photo.src='/img/adventure/photo.webp';photo.alt='Пуша вернулся домой';
      trip.prepend(photo);
    }
    window.BukwoshaJourney?.shelf(add);
    nav('Книга на память','/kniga-na-pamyat/');
    const books=document.createElement('div');books.className='album-books';body.append(books);
    const buttons=new Map();
    for(const [url,name] of shelfTitles()){
      if(url===sproutUrl)continue;
      const b=add(name,()=>location.assign(url+'#read'));books.append(b);buttons.set(url,b);
    }
    if(buttons.size)fetch('/js/tales.json').then(r=>r.json()).then(tales=>{
      for(const tale of tales){
        const b=buttons.get(tale.path);
        if(!b)continue;
        const img=new Image();img.src=tale.cover;img.alt='';img.loading='lazy';b.prepend(img);
      }
    }).catch(()=>{});
    nav('Выбрать сказку','/skazki/');add('Мои рисунки',()=>showAlbum('art'));
  }else{
    title.textContent='Выбери картину для комнаты';
    for(const [id,pic] of Object.entries(read('artwork'))){
      if(!pic?.image?.startsWith('data:image/'))continue;
      const b=add(id==='★'?'Мой рисунок':id,()=>{write('frame',id);location.assign('/kot/')});
      const img=new Image();img.src=pic.image;img.width=90;img.alt='';b.append(img);
    }
    nav('Раскрасить ещё','/raskraski/');add('Мои книги',()=>showAlbum('shelf'));
  }
  nav('Карта мира','/#world');
  if(!dialog.open)dialog.showModal();
  if(showPrizes)body.querySelector('.career-prizes')?.scrollIntoView({block:'center'});
}
let mail,cinema,atlas,walk,wishes,curiosity,roomMenuUI,perch,windowWatch;
let places,area='hall',habitClock=0,habitIndex=0;
function roomMenu(){
  if(busy||catching||toyPointer.id!==null||mail.active||atlas.occupied||wishes.active)return;
  const dialog=byId('album'),body=byId('albumContent');
  body.replaceChildren();
  const title=document.createElement('h2');title.textContent='Куда пойдём?';body.append(title);
  const list=document.createElement('div');list.className='room-list';body.append(list);
  for(const [id,[,label]] of Object.entries(rooms)){
    const b=document.createElement('button');
    b.innerHTML=roomPicture(id);
    b.append(label);b.dataset.room=id;
    b.setAttribute('aria-pressed',String(!outdoors&&area===id));
    b.onclick=()=>{dialog.close();if(outdoors||id!==area)switchPlace(false,id)};
    list.append(b);
  }
  const links=document.createElement('div');links.className='room-links';body.append(links);
  cinema.button(links,dialog);
  for(const [key,text] of [['map','🗺️ Карта'],['sets','🛋️ Обустроить']]){
    const b=document.createElement('button');b.textContent=text;
    b.onclick=()=>{dialog.close();atlas.open(key)};links.append(b)
  }
  dialog.showModal();
  dialog.scrollTop=0;
}
function activity(){
  if(busy||catching)return;
  places.craft.react(area);
  if(area==='kitchen')return handleBowl();
  if(area==='bedroom')return restKitten();
  if(area==='attic')return wardrobe('all');
  if(area==='hall')return handlePet();
  markInteracted();stopToyPlay();cat.cancelWalk();
  if(area==='bath'){
    cat.gesture('Wash');audio.pop();showBubble('Моем лапки!');
    spawnSparkles(cat.getHeadWorldPosition(new THREE.Vector3()),9);
  }else if(rolling.ball.visible)roll();
  else{cat.celebrate(1.05);audio.squeak();showBubble('Лови помпон!')}
}
async function playground(id){
  if(busy||catching)return;
  panel().close();
  if(!outdoors)switchPlace(true);
  if(!outdoors)return;
  markInteracted();stopToyPlay();
  if(id==='plant'){
    if(places.grow(true)){showToast('🌱 Семечко посажено. Полей его три раза!');audio.pop(640)}
    else waterGarden();
    return;
  }
  const [x,z]=({swing:[-2.52,.53],slide:[2.48,-2.04],sand:[-.52,2.1]})[id];
  const ok=await cat.moveTo(x,z,{speed:2.9,faceYaw:id==='sand'?-1:.32});
  if(!ok||!outdoors||busy)return;
  places.start(id);audio.squeak(640);
  if(id==='sand'){cat.gesture('Wash');showBubble('Мой замок!');spawnStars(new THREE.Vector3(-1.43,1,2.59),6)}
}
function openParcel(items){
  parcel(items,()=>{
    markInteracted();cat.react('Surprise',1.3);audio.chime(true);
    spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()),15);
    remember('Подарок · '+items.map(item=>item[2]).join(', '));
  },()=>wardrobe());
}
function homeSetup(){
  places=buildPlaces(room,yard);
  cinema=homeCinema({
    screen:places.screen,
    display:list=>places.gallery.update(list,area==='hall'),
    muted:()=>!state.soundOn,
    ready:()=>!busy&&!catching&&!mail?.active&&!atlas?.occupied&&!document.querySelector('dialog[open]'),
    invite:()=>{
      showBubble('Премьера! Нажми на телевизор 📺',3500);
      pointOut('doors',places.tv.getWorldPosition(new THREE.Vector3()));
      if(!reduced.matches)cat.react('Joy',.74);
    },
    openRoom:()=>{
      stopWelcome();hideBubble();stopToyPlay();
      world.setPaused(true);
      audio.setEnabled(false);
    },
    closeRoom:finished=>{
      world.setPaused(panel().open);
      audio.setEnabled(state.soundOn);
      if(finished&&!document.hidden&&!cat.sleeping&&!cat.bedtime){
        showBubble('Снимаем ещё? ⭐',2600);
        if(!reduced.matches){
          cat.react('Joy');
          spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()),6);
        }
      }
    }
  });
  places.areas.hall.add(room.wardrobe,room.toybox);
  // Предложенный мяч остаётся на месте до проверки цели на pointerup.
  window.addEventListener('pointerdown',e=>{
    const early=curiosity?.fetching&&e.target===canvas&&pickInteractive(e.clientX,e.clientY)==='roll';
    stopWelcome(e.target===canvas&&curiosity?.offered||early);
  },true);
  window.addEventListener('keydown',stopWelcome,true);
  reduced.addEventListener?.('change',()=>{
    if(!reduced.matches)return;
    curiosity?.cancel();
    washAfterMeal=false;
    perch?.cancel();
    windowWatch?.cancel();
    world.releaseDetail(true);
    world.endTrick(true);
    if(cat.habit==='Jump'||cat.habit==='Catch')cat.habit=null;
    if(steps.length&&cat._move?.autonomous)cat.cancelWalk();
  });
  byId('roomSwitch').onclick=byId('doors').onclick=roomMenu;byId('doIt').onclick=activity;
  canvas.addEventListener('pointermove',e=>{
    if(e.buttons||e.pointerType==='touch'||windowWatch?.active||curiosity?.active)return;
    const rect=canvas.getBoundingClientRect();
    const p=worldToScreen(cat.getHeadWorldPosition(tmpHead));
    cat.gaze={x:clamp((e.clientX-rect.left-p.x)/220,-1,1),y:clamp((e.clientY-rect.top-p.y)/200,-1,1)};
  });
  canvas.addEventListener('pointerleave',()=>cat.gaze=null);
  window.addEventListener('pointerdown',()=>audio._unlock(),{once:true});
}
function habits(dt){
  audio.atmosphere(dt,cat.state==='walk',outdoors,life.weather,life.night);
  if(curiosity.active||cat.petting||pointerState?.onFur){habitClock=0;return}
  if(!roomVisible||steps.length||bubble.visible||busy||cat.sleeping||cat.bedtime||places.riding||cat.state!=='idle'||toy.isPlaying||cat.habit||document.hidden||document.querySelector('dialog[open]'))return;
  if(washAfterMeal){
    washAfterMeal=false;
    habitClock=0;
    cat.gesture('Wash');
    return;
  }
  habitClock+=dt;
  if(habitClock>8){
    habitClock=0;
    if(outdoors&&habitIndex%3===2&&!life.night){habitIndex++;catchFly(false);return}
    if(area==='games'&&rolling.ball.visible){roll();return}
    cat.gesture(habitIndex++%2?'Scratch':'Wash');
  }
}

function initWorlds(){
  // Do not show one child's memories in an old room tab after a profile change.
  const checkFamily=()=>{if(currentProfile()!==profile)location.reload()};
  window.addEventListener('storage',e=>{if(e.key==='bukwosha_family'||e.key===null)checkFamily()});
  window.addEventListener('pageshow',checkFamily);
  yard=createGarden(world.scene,room.group);
  putOnShelf();
  guests=windowGuests(room,yard.inside);
  syncGarden();
  function refreshGarden(){
    if(currentProfile()!==profile)return checkFamily();
    syncGarden();
    gardenChanged=!!gardenMoment;
    if(byId('album').open&&byId('albumContent').querySelector('.garden-corner'))showAlbum('shelf');
  }
  window.addEventListener('storage',e=>{
    if(e.key===adventureKey+suffix||e.key==='gardenWindow'+suffix)refreshGarden();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshGarden()});
  life=createLife(world,room,yard);
  homeSetup();
  perch=createPerch({cat, tower:room.tower, audio, reduced, release:()=>world.releaseDetail(reduced.matches)});
  windowWatch=createWindowWatch({cat,room,life,places,reduced});
  window.addEventListener('pet:parcel',e=>openParcel(e.detail));
  arrange();
  byId('sleepBtn').onclick=restKitten;
  byId('wardrobe').onclick=()=>wardrobe('wear');
  byId('houseBtn').onclick=()=>wardrobe(outdoors?'garden':'home');
  byId('tricksBtn').onclick=()=>wardrobe('play');
  byId('friendsBtn').onclick=()=>atlas.open('friends');
  byId('petBtn').onclick=()=>{if(!busy&&!catching)handlePet()};
  if (state.equipped.head === 'daisy') loadGardenHat();
  window.addEventListener('focus',()=>{
    if(roomVisible&&greeted&&!steps.length&&!bubble.visible&&!busy&&!cat.sleeping&&cat.state==='idle'&&!perch.active&&!windowWatch.active
      &&!mail?.active&&!atlas?.occupied&&!walk?.protects&&currentProfile()===profile&&!document.querySelector('dialog[open]'))celebrateLetters();
  });
  rolling=makeToy(world.scene);
  toy.original=[...toy.lureGroup.children];
  toy.star=new THREE.Group();
  toy.lureGroup.add(toy.star);
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    const ray=new THREE.Mesh(new THREE.ConeGeometry(.152,.3,6),lam(0xffc33c));
    ray.position.set(-Math.sin(a)*.14,Math.cos(a)*.14,0);
    ray.rotation.z=a;
    toy.star.add(ray);
  }
  toy.star.add(new THREE.Mesh(new THREE.SphereGeometry(.154,10,8),lam(0xffe88a)));
  decorate();
  mail=createPost({
    world,cat,audio,places,shadow:room.shadowMaterial,
    stage:on=>{
      toy.root.visible=!on;
      rolling.ball.visible=!on&&!!(state.extra.yarn||state.extra.ball||area==='games');
      yard.butterfly.visible=!on;
      places.frameGift(on);
    },
    canStart:()=>!busy&&!catching&&toyPointer.id===null,
    travel:zone=>switchPlace(zone==='garden',zone==='garden'?'hall':zone),
    roomNow:()=>outdoors?'garden':area,rest:()=>{stopToyPlay();markInteracted()},
    remember,stars:spawnStars,bubble:showBubble,hideBubble,layout:layoutHud,
  });
  let snapshot;
  atlas=buildAtlas({
    world,cat,canvas,room,yard,places,mail,life,audio,tip:showToast,stars:spawnStars,bubble:showBubble,
    remember,say:sayLetter,rooms:roomMenu,album:()=>wardrobe('album'),layout:layoutHud,
    zone:()=>outdoors?'garden':area,travel:id=>switchPlace(id==='garden',id==='garden'?'hall':id),
    weather:v=>life.choose('weather',v),
    ready:()=>!busy&&!catching&&!mail.active&&toyPointer.id===null,
    rest:()=>{stopToyPlay();chasing=0;cat.stopFollow();markInteracted();cat.cancelWalk();hideBubble()},
    dressed:()=>state.equipped,suit:id=>{setEquipped('head',id);setEquipped('neck',id?id+'Vest':null)},
    hide(){
      const hidden=[room.group,yard.garden,playProps.group,toy.root,rolling.ball,mail.dock,walk.scene,...atlas.isolated];
      snapshot={list:hidden.map(o=>[o,o.visible]),position:cat.group.position.clone(),out:cat.outdoors};
      hidden.forEach(o=>o.visible=false);world.controls.enabled=false;hideBubble()
    },
    restore(){
      if(!snapshot)return;
      snapshot.list.forEach(([o,v])=>o.visible=v);
      cat.group.position.copy(snapshot.position);cat.outdoors=snapshot.out;cat.faceYaw(.68);cat.gaze=null;
      cat.playTime=null;world.controls.enabled=true;hideBubble();markInteracted();snapshot=null
    },
    clap:()=>audio.applause()
  });
  walk=makeWalk({
    world,cat,room,yard,props:playProps,atlas,mail,rolling,bubble:showBubble,tip:showToast,stars:spawnStars,audio,
    zone:()=>outdoors?'garden':area,rooms:roomMenu,action:runAction,sleep:restKitten,
    greetBear:()=>places.craft.react('games'),
    jumpToPerch(){
      if(perch.start())inspectRoom('perch',null,7.3);
      else {audio.purr();showBubble('Точу коготки!')}
    },
    watchWindow(){
      const visitor=windowWatch.start();
      if(visitor==='bird')audio.squeak(847);
      if(visitor)inspectRoom('window',null,4.6);
    },
    rollName:()=>state.extra.yarn?'Клубок':'Мяч',roll,
    ready:()=>loaderHidden&&!busy&&!catching&&!mail.active&&!atlas.occupied&&toyPointer.id===null,
    prepare:()=>{stopToyPlay();markInteracted(true);cat.cancelWalk();hideBubble()}
  });
  curiosity=createCuriosity(cat,walk,{
    rolling,offer:createBallOffer(cat,rolling),offerDistance,
    peek:createPeekaboo(cat),hidingPlaces,
    invite:()=>showBubble(state.extra.yarn?'Поиграем? 🧶':'Поиграем? ⚽',3500)
  });
  entrance=enterByDoor(cat,walk,location.search,reduced.matches);
  prevCatPos.copy(cat.group.position);
  wishes=createWishes({
    world,cat,room,walk,bulbs:places.details.hallBulbs,life,reduced,audio,
    project:worldToScreen,unit:getPxPerUnit,layout:layoutHud,hearts:spawnHearts,
    top:()=>hudTop.getBoundingClientRect().bottom,
    ready:()=>loaderHidden&&!busy&&!catching&&!outdoors&&area==='hall'&&!mail.active&&!atlas.occupied&&toyPointer.id===null,
    prepare(keepWalk){
      roomMenuUI.close();stopToyPlay();markInteracted(keepWalk);cat.cancelWalk();hideBubble();
    },
    respond:need=>need==='food'?handleBowl():handlePet()
  });
  const zoom=factor=>{sleepClose=false;world.zoomBy(factor);audio.pop(factor>1?641:464)};
  byId('near').onclick=()=>zoom(1.235);
  byId('far').onclick=()=>zoom(1/1.235);
  byId('exit').onclick=()=>switchPlace(!outdoors);
  byId('kick').onclick=roll;
  byId('hunt').onclick=catchFly;
  if(!location.pathname.startsWith('/kot/'))byId('portal').href='https://bukwosha.ru/igry/';
  const query=new URLSearchParams(location.search);
  byId('albumBtn').onclick=()=>showAlbum(outdoors?'tree':'shelf');
  if(query.has('shelf'))queueMicrotask(()=>showAlbum('shelf',query.get('shelf')==='awards'));
  if(query.has('tree'))queueMicrotask(()=>showAlbum('tree'));
  if(query.has('pond')&&!state.extra.pond&&!read('artwork').Р)queueMicrotask(()=>starsPill.click());
  if(query.has('garden'))switchPlace(true);
  if(query.has('gifts'))queueMicrotask(()=>{
    const fresh=book().unlocked.filter(id=>!read('seenGifts',[]).includes(id));
    write('seenGifts',book().unlocked);
    if(fresh.length){cat.celebrate(1.2);spawnStars(cat.getHeadWorldPosition(new THREE.Vector3()),12);showBubble('Ура! Новые подарки!',2400)}
    starsPill.click();
  });
  window.addEventListener('focus',()=>{if(byId('collection').open)renderCollection();});
}
function updateWorlds(dt,t){
  if(roomVisible&&!outdoors&&area==='hall'&&!document.querySelector('dialog[open]'))guests.update(dt,t);
  if(outdoors)yard.update(t);
  if(!walk?.frozen&&!curiosity.carrying)rolling.update(dt);
  if(chasing>0){
    chasing-=dt;
    const p=rolling.ball.position;
    cat.follow(p.x,p.z,{speed:3.55});
    if(Math.hypot(p.x-cat.group.position.x,p.z-cat.group.position.z)<.83 || chasing<=0){
      cat.stopFollow();
      if(chasing>0){
        rolling.kick(cat);
        cat.celebrate(.62);
        spawnSparkles(p,6);
        audio.pop(660);
      }
      chasing=0;
    }
  }
}


function wireHud() {
  roomMenuUI=wireRoomMenu();
  initWorlds();
  panel().addEventListener('close', () => world.setPaused(panel().open||byId('homeCinema').open));
  starsPill.onclick = () => {
    if(busy||catching)return;
    if(earnedParcels.length){
      starsPill.classList.remove('has-gift');
      starsPill.setAttribute('aria-label','Мои подарки');
      openParcel(earnedParcels.splice(0));
      return;
    }
    wardrobe();
  };
  foodButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      handleFood(btn.dataset.food, btn);
    });
  });

  dressButtons.forEach((btn) => {
    btn.addEventListener('click', () => handleDress(btn));
  });

  soundBtn.addEventListener('click', handleSoundToggle);

  viewResetBtn.addEventListener('click', () => {
    sleepClose=false;world.resetCamera(reduced.matches);
    audio.pop(480);
  });

  toyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (busy) return;
      markInteracted();
      if(catching)return;
      chasing=0;
      if (toy.isPlaying) stopToyPlay();
      else {
        toy.grab(new THREE.Vector3(0, .42, 0));
        toy.release();
        audio.squeak(820);
      }
    });
  });
}

function wireLayout() {
  const onResize = () => scheduleLayoutHud();
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => {
    scheduleLayoutHud();
    window.setTimeout(scheduleLayoutHud, 250);
  });
  window.visualViewport?.addEventListener('resize', onResize);

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleLayoutHud);
    ro.observe(hudTop);
    ro.observe(hudDock);
  }
  document.fonts?.ready?.then(scheduleLayoutHud).catch(() => {});
  window.setTimeout(scheduleLayoutHud, 300);
}

/* ------------------------------------------------------------------ */
/*  Кадр и запуск                                                      */
/* ------------------------------------------------------------------ */

let loaderHidden = false;
let roomVisible = false;

function hideLoader() {
  if (loaderHidden) return;
  loaderHidden = true;
  window.dispatchEvent(new Event('kitten:ready'));
  loaderEl.querySelector('button')?.remove();
  loaderEl.classList.add('is-hidden');
  curtainGone(loaderEl).then(()=>{roomVisible=true});
  const q=new URLSearchParams(location.search);
  if(q.has('mail')&&mail)mail.open(q.get('mail'));
  else if(q.get('cinema')==='1')cinema.show();
  else atlas?.boot(q);
}

/**
 * Тихая загрузка основной модели котика при старте: без облачка, тоста, искр и звука.
 * Если файла нет или он не успел за CAT_MODEL_WAIT_MS — показываем комнату с процедурным
 * котёнком; модель, догрузившаяся позже, всё равно аккуратно встанет на его место.
 */
function autoLoadCatModel() {
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    // Не компилируем материалы временного котёнка под заставкой.
    // Убираем её только после первого отрисованного кадра.
    world.start(frame, hideLoader);
  };
  if (!cat) return finish();
  const timer = window.setTimeout(finish, CAT_MODEL_WAIT_MS);
  cat.loadModel(CAT_MODEL_URL)
    .catch((error) => {
      console.warn('[BukwoshaCatRoom] Модель котика не загрузилась, остаётся процедурный котёнок:', error);
    })
    .finally(() => {
      window.clearTimeout(timer);
      finish();
    });
}

function frame(dt, time) {
  if(atlas?.trip.active){
    atlas.tick(dt,time,false);cat.update(dt);updateParticles(dt);
    if(bubble.visible){bubble.timer+=dt;if(bubble.timer>=bubble.duration)hideBubble();else positionBubble()}
    return;
  }
  if(mail?.active){
    cat.idleTime=0;
    mail.update(dt);
    life.update(dt,time,outdoors);
  }else if(!byId('postOffice').open&&!atlas?.occupied&&!byId('atlas').open)companion(dt,time);
  const calm=!mail?.active&&!walk?.protects&&!perch.active&&!windowWatch.active&&!busy&&!catching&&!document.querySelector('dialog[open]')&&!toy.isPlaying&&!places.riding&&!wishes.active&&!roomMenuUI.visible;
  atlas?.tick(dt,time,calm&&!curiosity.active);
  cat.night=life.night;
  updateWorlds(dt,time);
  if(!outdoors){
    room.update(dt, time, life.prefs.time);
    room.updateFurniture(dt,!byId('dressTray').hidden,byId('pickToy').open,yard.shelf);
  }
  if (toy) {
    toy.update(dt);
    updateToyPlay(dt);
  }
  if(!roomVisible||steps.length||wishes.active||roomMenuUI.visible||curiosity.active)cat.idleTime=0;
  // В маленькой диораме силуэт должен читаться до первого нажатия.
  // Для сна, поездок и сцен с заданными позами сохраняем исходный размер рига.
  const atHome = !outdoors && !cat.sleeping && !cat.bedtime &&
    !wishes.active && !atlas.occupied && !mail.active;
  const size = atHome ? (window.innerWidth <= 760 || window.innerHeight <= 500 ? 1.21 : 1.12) : 1;
  cat.group.scale.setScalar(reduced.matches ? size : THREE.MathUtils.damp(cat.group.scale.x,size,9,dt));
  // Случайная прогулка не двигает камеру и не включает звук. Сохраняем
  // время покоя, чтобы котёнок мог после неё уйти на лежанку как обычно.
  const autoWindow=cat._move?.watchWindow;
  if(windowWatch.active){
    windowWatch.update(dt);
    cat.idleTime=Math.min(cat.idleTime,life.night?9:27);
    if(!windowWatch.active)cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
  }
  cat.update(dt);
  if(autoWindow && !cat._move && calm && !reduced.matches && area==='hall')windowWatch.start();
  perch.update(dt);
  if(!cat.habit)world.endTrick();
  places.tick(dt,time,cat,outdoors,life.dreaming,life.twilight);
  walk?.update(dt,time);
  const available=calm&&roomVisible&&!outdoors&&area==='hall'&&!atlas.occupied&&!steps.length
    &&greeted&&!cat.sleeping&&!cat.bedtime&&!chasing&&!windowWatch.active&&!document.hidden;
  const free=available&&!bubble.visible&&!cat.habit&&!cat.petting&&!pointerState?.onFur&&cat.state==='idle';
  const need=state.satiety<=35?'food':state.mood<=40?'pet':null;
  if(available&&(curiosity.active||free&&!need&&!washAfterMeal))curiosity.update(dt,reduced.matches);
  wishes.update(dt,free&&!curiosity.active,need);
  if(!sleepClose&&!mail?.active&&!atlas?.occupied)world.trackKitten(cat.group.position,dt);
  if (!mail?.active&&playProps && !outdoors&&area==='hall') {
    playProps.update(dt);
    updatePropKnock(dt);
  }
  updateFlights(dt);
  updateParticles(dt);

  if (bubble.visible) {
    bubble.timer += dt;
    if (bubble.timer >= bubble.duration) hideBubble();
    else positionBubble();
  }
}

function showBootError(error) {
  console.error('[BukwoshaCatRoom] Ошибка запуска:', error);
  if (!loaderEl) return;
  loaderEl.classList.remove('is-hidden');
  loaderEl.classList.add('is-error');
  const text = loaderEl.querySelector('.loader__text');
  if (text) text.textContent = 'Не удалось запустить 3D-комнату. Обновите страницу или включите WebGL.';
  const dots = loaderEl.querySelector('.loader__dots');
  if (dots) dots.style.display = 'none';
  loaderEl.classList.add('garden-fallback');
  const films=document.createElement('button');
  films.textContent='📺 Кинотеатр без 3D';
  films.onclick=()=>location.assign('/teatr/?cinema=1');
  loaderEl.append(films);
  loaderEl.append(readingPet('wave'),gardenCorner());
  const retry=document.createElement('button');
  retry.textContent='Повторить запуск 3D';retry.onclick=()=>location.reload();loaderEl.append(retry);
}

function init() {
  world = createScene(canvas);
  camera = world.camera;

  room = createRoom();
  world.scene.add(room.group);

  initParticleTextures();

  fxGroup = new THREE.Group();
  fxGroup.name = 'FX';
  fxGroup.userData.noHit = true;
  world.scene.add(fxGroup);

  cat = new Cat({ shadowTexture: room.shadowTexture });
  cat.group.position.set(ROOM_LAYOUT.catStart.x, CAT_GROUND_Y, ROOM_LAYOUT.catStart.z);
  cat.faceYaw(ROOM_LAYOUT.catFacingYaw);
  cat.setSad(state.satiety <= 25 || state.mood <= 25);
  prevCatPos.copy(cat.group.position);
  world.scene.add(cat.group);

  playProps = createPlayProps();
  world.scene.add(playProps.group);

  toy = new CatToy();
  world.scene.add(toy.root);

  audio = new CatAudio(state.soundOn);
  audio.setEnabled(state.soundOn);

  // Надеваем сохранённые наряды.
  ACCESSORY_SLOTS.forEach((slot) => {
    const item = state.equipped[slot];
    if (item) cat.equipItem(slot, item);
  });

  renderAllHud();
  wireCanvas();
  wireToy();
  wireHud();
  wireLayout();
  layoutHud();

  window.__bukwoshaCatRoomBooted = true;
  autoLoadCatModel();
}

function exposeApi() {
  window.addBukwoshaStars = addBukwoshaStars;
  window.BukwoshaCatRoom = {
    version: '1.0.0',
    storageKey: STORAGE_KEY,
    foods: FOODS,
    getState,
    addStars: addBukwoshaStars,
    loadCatModel,
    loadAccessoryModel,
    loadAccessoryModels,
    // Прямые ссылки для отладки/интеграции (не обязательны для игры).
    get cat() { return cat; },
    get room() { return room; },
    get world() { return world; },
    get audio() { return audio; },
    get toy() { return toy; },
    get props() { return playProps; },
  };
}

window.addBukwoshaStars = addBukwoshaStars;
exposeApi();

try {
  init();
} catch (error) {
  showBootError(error);
}

// Страховка: если сцена упала после запуска, не оставляем пустой экран без подсказки.
window.addEventListener('unhandledrejection', (event) => {
  if (!window.__bukwoshaCatRoomBooted) return;
  console.warn('[BukwoshaCatRoom] Необработанный промис:', event.reason);
});
