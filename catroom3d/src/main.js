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

const STORAGE_KEY = 'bukwosha_cat_room_v1';
const CAT_GROUND_Y = 0.026;
const TAU = Math.PI * 2;
// Основная модель котика (лежит в catroom3d/assets/models). Если не загрузилась —
// остаётся процедурный котёнок.
const CAT_MODEL_URL = 'assets/models/cat.glb';
// Сколько ждём модель при старте, прежде чем показать комнату с процедурным котёнком.
const CAT_MODEL_WAIT_MS = 4500;

/* ------------------------------------------------------------------ */
/*  DOM                                                                */
/* ------------------------------------------------------------------ */

const byId = (id) => document.getElementById(id);

const canvas = byId('scene-canvas');
const appEl = byId('app');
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

const BOWL_PHRASES = Object.freeze([
  'Мяу! Бегу к мисочке! 🐾',
  'Мурр, я слышу миску! 🥣',
  'Мяу-мяу! Уже иду! 🐱',
  'Вкусненькое? Бегу! 🏃',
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

function sanitizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const equippedSrc = src.equipped && typeof src.equipped === 'object' ? src.equipped : {};
  const equipped = { head: null, neck: null };
  ACCESSORY_SLOTS.forEach((slot) => {
    const item = equippedSrc[slot];
    if (typeof item === 'string' && ACCESSORY_ITEMS[item]?.slot === slot) equipped[slot] = item;
  });
  return {
    version: 1,
    stars: clampInt(src.stars, 0, 999999, DEFAULT_STATE.stars),
    satiety: clampInt(src.satiety, 0, 100, DEFAULT_STATE.satiety),
    mood: clampInt(src.mood, 0, 100, DEFAULT_STATE.mood),
    equipped,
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
    const spread = 0.25 + Math.random() * 0.4;
    spawnParticle({
      kind: 'heart',
      position: new THREE.Vector3(
        origin.x + (Math.random() - 0.5) * 0.4,
        origin.y + 0.05 + Math.random() * 0.25,
        origin.z + (Math.random() - 0.5) * 0.4,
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

    const rect = btn.getBoundingClientRect();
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

function showBubble(text, duration = 1600) {
  catBubble.textContent = text;
  catBubble.classList.add('is-visible');
  bubble.visible = true;
  bubble.timer = 0;
  bubble.duration = duration / 1000;
  positionBubble();
}

function hideBubble() {
  bubble.visible = false;
  bubble.timer = 0;
  catBubble.classList.remove('is-visible');
}

function positionBubble() {
  if (!cat) return;
  cat.getHeadWorldPosition(tmpHead);
  tmpHead.y += 0.38;
  const p = worldToScreen(tmpHead);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const topRect = hudTop.getBoundingClientRect();
  const dockRect = hudDock.getBoundingClientRect();
  const bw = catBubble.offsetWidth || 170;
  const bh = catBubble.offsetHeight || 42;

  const half = Math.min(bw / 2, w / 2 - 8);
  const x = clamp(p.x, half + 8, Math.max(half + 8, w - half - 8));

  const minY = Math.min(h - bh - 8, topRect.bottom + bh + 14);
  const maxY = Math.max(minY, dockRect.top - 12);
  const y = clamp(p.y, minY, maxY);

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

function layoutHud() {
  layoutQueued = false;
  if (!hudTop || !hudDock || !world) return;
  const h = window.innerHeight;
  const topRect = hudTop.getBoundingClientRect();
  const dockRect = hudDock.getBoundingClientRect();
  const topH = Math.round(Math.max(0, topRect.bottom));
  const dockH = Math.round(Math.max(0, h - dockRect.top));
  document.documentElement.style.setProperty('--top-h', `${topH}px`);
  document.documentElement.style.setProperty('--dock-h', `${dockH}px`);
  world.setInsets({
    top: Math.round(topRect.bottom + 6),
    bottom: Math.round(h - dockRect.top + 6),
  });
  viewResetBtn.style.bottom = `${Math.round(h - dockRect.top + 12)}px`;
}

function scheduleLayoutHud() {
  if (layoutQueued) return;
  layoutQueued = true;
  window.requestAnimationFrame(layoutHud);
}

function markInteracted() {
  cat?.wake?.();
  if (hasInteracted) return;
  hasInteracted = true;
  hintEl?.classList.add('is-hidden');
}

function setDockBusy(on) {
  hudDock.classList.toggle('is-busy', Boolean(on));
}

/* ------------------------------------------------------------------ */
/*  Действия: покормить, погладить, подозвать, нарядить, звук          */
/* ------------------------------------------------------------------ */

function setEquipped(slot, itemId) {
  state.equipped[slot] = itemId;
  cat.equipItem(slot, itemId);
  saveState();
  renderDressButtons();
}

async function handleFood(foodId, btn) {
  if (busy) return;
  const food = FOODS[foodId];
  if (!food || !btn) return;
  markInteracted();
  stopToyPlay();

  busy = true;
  setDockBusy(true);
  btn.classList.add('is-flying');
  audio.pop(food.pitch);

  const pos = cat.group.position;
  const target = ROOM_LAYOUT.catAtBowl;
  const faceYaw = Math.atan2(ROOM_LAYOUT.bowl.x - pos.x, ROOM_LAYOUT.bowl.z - pos.z);

  try {
    const movePromise = cat.moveTo(target.x, target.z, { speed: 3.2, faceYaw });
    const flightPromise = launchFlight(btn, foodId);
    await Promise.all([flightPromise, movePromise]);
    if (busy === false) return;

    room.bounceBowl();
    audio.pop(food.pitch * 1.22);
    spawnCrumbs(bowlMouthPoint, food.crumb);

    audio.chomp(1.3);
    showBubble(pick(food.sounds), 1400);
    await cat.eat(1.3);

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

    cat.celebrate(satietyGain > 0 ? 1 : 0.7);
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
  audio.meow();

  const target = ROOM_LAYOUT.catAtBowl;
  const pos = cat.group.position;
  const faceYaw = Math.atan2(ROOM_LAYOUT.bowl.x - pos.x, ROOM_LAYOUT.bowl.z - pos.z);
  const atBowl = Math.hypot(target.x - pos.x, target.z - pos.z) < 0.08;

  if (atBowl) {
    cat.faceYaw(faceYaw);
    showBubble('Мяу! Я уже у мисочки! 🐾', 1500);
    return;
  }
  cat.moveTo(target.x, target.z, { speed: 3.0, faceYaw });
  showBubble(pick(BOWL_PHRASES), 1500);
}

function handlePet() {
  if (!cat) return;
  markInteracted();
  audio.purr();
  cat.celebrate(1);

  const head = cat.getHeadWorldPosition(new THREE.Vector3());
  spawnHearts(head, 7);
  spawnStars(head, 3);

  state.mood = clamp(state.mood + 6, 0, 100);
  saveState();
  renderMeters({ bumpMood: true });
  showBubble(pick(PET_PHRASES), 1600);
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

  const head = cat.getHeadWorldPosition(new THREE.Vector3());
  if (next) {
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
  if (toy?.isPlaying) toy.stop();
  if (cat?.state === 'play') cat.stopFollow();
  playSwipeTimer = 0;
}

function updateToyPlay(dt) {
  if (!cat) return;
  if (playSwipeTimer > 0) playSwipeTimer = Math.max(0, playSwipeTimer - dt);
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
  if (moved < 0.008 || dt <= 0 || cat._eat) return;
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

function pickInteractive(clientX, clientY) {
  if (!world || !cat || !room) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  pointerNdc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  camera.updateMatrixWorld();
  raycaster.setFromCamera(pointerNdc, camera);
  const targets = [cat.group, room.bowlHit];
  if (toy) targets.push(toy.hitGroup);
  const hits = raycaster.intersectObjects(targets, true);
  for (const hit of hits) {
    if (hit.object.userData?.noHit) continue;
    let node = hit.object;
    while (node) {
      const interactive = node.userData?.interactive;
      if (interactive) return interactive;
      node = node.parent;
    }
  }
  return null;
}

function handleTap(clientX, clientY) {
  const kind = pickInteractive(clientX, clientY);
  if (kind === 'cat') handlePet();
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
    soundOn: state.soundOn,
  };
}

/* ------------------------------------------------------------------ */
/*  События                                                            */
/* ------------------------------------------------------------------ */

let pointerState = null;
let hovering = false;
let lastHoverAt = 0;

function wireCanvas() {
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerState = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      time: performance.now(),
    };
    canvas.classList.add('is-dragging');
    canvas.classList.remove('is-hovering');
    hovering = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (pointerState) {
      if (event.pointerId === pointerState.id) {
        const dist = Math.hypot(event.clientX - pointerState.x, event.clientY - pointerState.y);
        if (dist > 9) pointerState.moved = true;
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
    pointerState = null;
    canvas.classList.remove('is-dragging');
    if (cancelled || down.moved) return;
    if (performance.now() - down.time > 700) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    handleTap(event.clientX, event.clientY);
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
  if (!toy || !cat || event.target !== canvas) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (busy || toyPointer.id !== null) return;
  if (!setToyPointerNdc(event)) return;
  if (!toy.hitTest(toyRaycaster)) return;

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

function wireHud() {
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
    world.resetCamera(false);
    audio.pop(480);
  });

  toyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (toy.state === 'rest') {
        // Вынимаем удочку из меню в игру
        toy.release(); // Сброс любых автоматических режимов
        toy.state = 'playing';
        toy.held = true;
        toy.autoTime = 0;
        // Устанавливаем приманку перед кота
        const target = new THREE.Vector3(0, 0.42, 0);
        toy.grab(target);
        busy = true;
        setDockBusy(true);
        btn.classList.add('is-flying');
        audio.squeak(820);
      } else {
        // Возвращаем удочку в меню
        stopToyPlay();
        busy = false;
        setDockBusy(false);
        btn.classList.remove('is-flying');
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
let startupVisualsReady = false;

function hideLoader() {
  if (loaderHidden) return;
  loaderHidden = true;
  loaderEl.classList.add('is-hidden');
}

function settleStartupVisuals() {
  if (startupVisualsReady) return;
  startupVisualsReady = true;
  hideLoader();
}

/**
 * Тихая загрузка основной модели котика при старте: без облачка, тоста, искр и звука.
 * Если файла нет или он не успел за CAT_MODEL_WAIT_MS — показываем комнату с процедурным
 * котёнком; модель, догрузившаяся позже, всё равно аккуратно встанет на его место.
 */
function autoLoadCatModel() {
  if (!cat) {
    settleStartupVisuals();
    return;
  }
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    settleStartupVisuals();
  };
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
  room.update(dt, time);
  if (toy) {
    toy.update(dt);
    updateToyPlay(dt);
  }
  cat.update(dt);
  if (playProps) {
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

  if (!loaderHidden && startupVisualsReady) hideLoader();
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

  world.start(frame);
  window.__bukwoshaCatRoomBooted = true;
  // Сцена уже крутится под сплэшем; loader снимется, когда модель кота загрузится
  // (или по таймауту — тогда стартуем с процедурным котёнком).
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
