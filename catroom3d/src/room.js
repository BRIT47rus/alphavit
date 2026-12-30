import * as THREE from 'three';
import { batchDecor } from './decor-batch.js';
import { friendsPhoto, sewingBasket } from './hall-keepsakes.js';
import { weave, joinPieces } from './soft-decor.js';

/**
 * Уютная квадратная комната-диорама.
 * Примитивы и процедурные CanvasTexture, на фото — портреты друзей из игры.
 * Две стены (задняя z = -4 и левая x = -4), открытый угол смотрит на камеру (+x, +z).
 */
export const ROOM_LAYOUT = Object.freeze({
  catStart: Object.freeze({ x: -0.05, z: 0.48 }),
  catAtBowl: Object.freeze({ x: 2.02, z: 0.95 }),
  bowl: Object.freeze({ x: 2.88, z: 1.72, topY: 0.68 }),
  bed: Object.freeze({ x: -2.88, z: 0.72 }),
  rug: Object.freeze({ x: 0.15, z: 0.28, radius: 2.6 }),
  /** Куда коту смотреть в покое (в сторону камеры). */
  catFacingYaw: 0.56,
});

const TAU = Math.PI * 2;
const WALL_H = 4.15;
const WALL_T = 0.26;
const WALL_CENTER = -4.05;
const FONT_ROUND = '"Arial Rounded MT Bold", "Nunito", "Segoe UI", Arial, sans-serif';

/* ------------------------------------------------------------------ */
/*  Процедурные текстуры и геометрические помощники                    */
/* ------------------------------------------------------------------ */

function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Мягкая круглая тень (используется вместо shadow maps). */
export function createSoftShadowTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(66, 36, 24, 0.62)');
    g.addColorStop(0.5, 'rgba(66, 36, 24, 0.32)');
    g.addColorStop(1, 'rgba(66, 36, 24, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function roundedRectShape(width, height, radius) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.max(0.001, Math.min(radius, hw, hh));
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/** Горизонтальная «плита» со скруглёнными углами и мягкой фаской; низ на y = 0. */
function roundedSlabGeometry(width, depth, radius, thickness, bevel = 0.03) {
  const b = Math.max(0, Math.min(bevel, thickness / 2 - 0.002, radius / 2 - 0.002));
  const shape = roundedRectShape(width - b * 2, depth - b * 2, Math.max(0.005, radius - b));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, thickness - b * 2),
    steps: 1,
    curveSegments: 5,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeBoundingBox();
  return geo;
}

function addSlab(parent, width, depth, radius, thickness, topMat, sideMat, x = 0, y = 0, z = 0, bevel = 0.025) {
  const mesh = new THREE.Mesh(roundedSlabGeometry(width, depth, radius, thickness, bevel), [topMat, sideMat]);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const unitBox = new THREE.BoxGeometry();
function addBox(parent, width, height, depth, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(unitBox, material);
  mesh.scale.set(width, height, depth);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radiusTop, radiusBottom, height, segments, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, radius, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, widthSeg = 18, heightSeg = 12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, widthSeg, heightSeg), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

function makeShadowPlane(shadowMaterial, scaleX, scaleZ, y, opacity = 0.8) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMaterial.clone());
  mesh.material.opacity = opacity;
  mesh.material.depthWrite = false;
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(scaleX, scaleZ, 1);
  mesh.position.y = y;
  mesh.renderOrder = 1;
  mesh.userData.noHit = true;
  return mesh;
}

// Поперечные ряды задают профиль ткани. Отдельная координата v сохраняет шаг рисунка.
function drape(columns, rows, place) {
  const geo = new THREE.PlaneGeometry(1, 1, columns, rows.length - 1);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    const row = rows[Math.floor(i / (columns + 1))];
    const [x, y, z, v] = place(u, ...row);
    position.setXYZ(i, x, y, z);
    uv.setY(i, 1 - v);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/*  Текстуры комнаты                                                   */
/* ------------------------------------------------------------------ */

function makeFloorTexture() {
  // Весь пол на одной текстуре. У задней и левой стен швы уходят в полутень.
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = rng(2024);
    const plank = 180, row = 64;
    const colors = ['#eba66b', '#e5a165', '#f0b37b', '#e9a46c', '#efab73'];
    ctx.fillStyle = '#ac6946';
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let y = 0; y < h; y += row) {
      for (let x = -(y / row * 73 % plank); x < w; x += plank) {
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.fillRect(x + 1, y + 1, plank - 1, row - 1);
        ctx.fillStyle = 'rgba(255, 238, 204, .5)';
        ctx.fillRect(x + 2, y + 1, plank - 3, 2);
        ctx.fillRect(x + 1, y + 2, 2, row - 4);
        const knot = 38 + rand() * 100;
        const bend = rand() > .66 ? 8 : 2;
        // Волокна огибают сучки с двух сторон.
        for (let i = 0; i < 6; i++) {
          const gy = y + 12 + i * 8 + rand() * 2;
          const peak = gy + (i < 3 ? -bend : bend);
          ctx.strokeStyle = i % 2 ? 'rgba(141,70,30,.19)' : 'rgba(255,236,190,.25)';
          ctx.lineWidth = 1 + rand() * 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 5 + rand() * 25, gy);
          ctx.bezierCurveTo(x + knot - 22, gy + 2, x + knot - 24, peak, x + knot, peak);
          ctx.bezierCurveTo(x + knot + 22, peak, x + knot + 21, gy, x + plank - 6 - rand() * 25, gy);
          ctx.stroke();
        }
        if (bend === 8) {
          ctx.fillStyle = 'rgba(167,82,39,.33)';
          ctx.beginPath();
          ctx.ellipse(x + knot, y + 33, 11, 4, 0, 0, TAU);
          ctx.fill();
        }
      }
    }
    for (const [x, y] of [[58, 0], [0, 58]]) {
      const shade = ctx.createLinearGradient(0, 0, x, y);
      shade.addColorStop(0, 'rgba(74, 34, 24, .61)');
      shade.addColorStop(.34, 'rgba(99, 53, 35, .17)');
      shade.addColorStop(1, 'rgba(99, 53, 35, 0)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    }
  });
}

// Свет от окна и лампы меняется, у стыков и под неподвижным декором всегда темнее.
// Одна полупрозрачная карта на стену сохраняет смену обоев в мастерской.
function shadeWall(group, left, fixtures) {
  const corner = WALL_CENTER + WALL_T / 2;
  const lower = 1.12, width = 8, height = 3;
  const map = makeCanvasTexture(320, 120, (ctx, w, h) => {
    ctx.translate(left ? w : 0, h);
    ctx.scale((left ? -1 : 1) * w / width, -h / height);
    ctx.translate(-corner, -lower);
    for (const [x, y] of [[.66, 0], [0, .22]]) {
      const fade = ctx.createLinearGradient(corner, lower, corner + x, lower + y);
      fade.addColorStop(0, 'rgba(86, 45, 37, .28)');
      fade.addColorStop(1, 'rgba(86, 45, 37, 0)');
      ctx.fillStyle = fade;
      ctx.fillRect(corner, lower, width, height);
    }
    ctx.fillStyle = '#724239';
    ctx.shadowColor = 'rgba(64, 31, 39, .45)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    for (const [x, y, span, rise] of fixtures) {
      ctx.beginPath();
      if (rise) ctx.rect(x - span / 2, y - rise / 2, span, rise);
      else ctx.arc(x, y, span / 2, 0, TAU);
      ctx.fill();
    }
  });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  const mid = corner + width / 2, face = corner + .006;
  shade.position.set(left ? face : mid, lower + height / 2, left ? mid : face);
  if (left) shade.rotation.y = Math.PI / 2;
  shade.userData.noHit = true;
  group.add(shade);
}

function makeSkyTexture() {
  return makeCanvasTexture(384, 320, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#7fc8ff');
    sky.addColorStop(0.55, '#c7ebff');
    sky.addColorStop(1, '#ffefd8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Солнышко с мягким ореолом.
    const sunX = w * 0.77;
    const sunY = h * 0.22;
    const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 74);
    glow.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
    glow.addColorStop(0.45, 'rgba(255, 226, 140, 0.5)');
    glow.addColorStop(1, 'rgba(255, 226, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 80, sunY - 80, 160, 160);
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 25, 0, TAU);
    ctx.fill();

    // Облака из кружков.
    const cloud = (x, y, s) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(x, y, 18 * s, 0, TAU);
      ctx.arc(x + 22 * s, y - 9 * s, 22 * s, 0, TAU);
      ctx.arc(x + 48 * s, y, 17 * s, 0, TAU);
      ctx.arc(x + 24 * s, y + 9 * s, 20 * s, 0, TAU);
      ctx.fill();
    };
    cloud(36, 112, 1.05);
    cloud(232, 148, 0.8);
    cloud(120, 48, 0.55);

    // Дальние холмы и лужайка.
    ctx.fillStyle = '#a9dfb1';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - 56);
    ctx.quadraticCurveTo(w * 0.22, h - 108, w * 0.48, h - 62);
    ctx.quadraticCurveTo(w * 0.72, h - 30, w, h - 86);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7fcf9d';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - 26);
    ctx.quadraticCurveTo(w * 0.3, h - 64, w * 0.62, h - 30);
    ctx.quadraticCurveTo(w * 0.82, h - 12, w, h - 46);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Домик и деревце на холме.
    ctx.fillStyle = '#fff1dc';
    ctx.fillRect(272, h - 84, 30, 24);
    ctx.fillStyle = '#ff9b88';
    ctx.beginPath();
    ctx.moveTo(266, h - 84);
    ctx.lineTo(287, h - 104);
    ctx.lineTo(308, h - 84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1dc';
    ctx.fillRect(296, h - 62, 10, 18);
    ctx.fillStyle = '#6bb98a';
    ctx.beginPath();
    ctx.arc(60, h - 70, 22, 0, TAU);
    ctx.arc(78, h - 54, 16, 0, TAU);
    ctx.fill();
  });
}

function makePosterATexture() {
  return makeCanvasTexture(256, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fff8ea');
    bg.addColorStop(1, '#ffe7d1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Горошек по фону.
    ctx.fillStyle = 'rgba(255, 170, 143, 0.3)';
    for (let y = 26; y < h; y += 44) {
      for (let x = 26 + ((y / 44) % 2) * 22; x < w; x += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, TAU);
        ctx.fill();
      }
    }

    // Большая буква «А» с объёмной подложкой.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 196px ${FONT_ROUND}`;
    ctx.fillStyle = '#ffc94d';
    ctx.fillText('А', w / 2 + 7, 148 + 8);
    ctx.fillStyle = '#ff8a78';
    ctx.fillText('А', w / 2, 148);
    ctx.fillStyle = '#ff7a69';
    ctx.fillText('А', w / 2, 148);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(96, 98);
    ctx.lineTo(118, 56);
    ctx.stroke();

    // Звёздочки.
    const star = (cx, cy, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.45 : r;
        ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    };
    star(42, 62, 17, '#ffd166');
    star(212, 78, 14, '#8fd3c1');
    star(216, 218, 12, '#ffb3c1');

    // Подпись.
    ctx.fillStyle = '#b76b4d';
    ctx.font = `800 23px ${FONT_ROUND}`;
    ctx.fillText('БУКВОША', w / 2, 280);
  });
}

function makeFishArtTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#dcf2ff');
    bg.addColorStop(1, '#b5e1ff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Волны.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 5;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += 8) {
        const y = 196 + row * 22 + Math.sin(x * 0.055 + row) * 6;
        ctx[x === -10 ? 'moveTo' : 'lineTo'](x, y);
      }
      ctx.stroke();
    }

    // Рыбка.
    ctx.fillStyle = '#ff9a68';
    ctx.beginPath();
    ctx.ellipse(118, 112, 56, 36, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(166, 112);
    ctx.lineTo(212, 78);
    ctx.lineTo(206, 112);
    ctx.lineTo(212, 146);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(112, 122, 30, 15, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath();
    ctx.arc(90, 100, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#4b2e22';
    ctx.beginPath();
    ctx.arc(87, 100, 6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#e07d51';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(122, 112, 22, -0.9, 0.9);
    ctx.stroke();

    // Пузырьки.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 4;
    [[56, 78, 8], [42, 54, 5], [70, 46, 4]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
    });
  });
}

function makeRopeTexture() {
  const texture = makeCanvasTexture(128, 64, (ctx, w, h) => {
    // Витки сизаля и отдельные скрученные волокна.
    for (let y = 0; y < h; y += 16) {
      const coil = ctx.createLinearGradient(0, y, 0, y + 16);
      coil.addColorStop(0, '#a66738');
      coil.addColorStop(.24, '#ffe4b4');
      coil.addColorStop(.68, '#dfad6e');
      coil.addColorStop(1, '#955634');
      ctx.fillStyle = coil;
      ctx.fillRect(0, y, w, 16);
    }
    weave(ctx, w, h, rng(227), 4);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2);
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Материалы                                                          */
/* ------------------------------------------------------------------ */

function createMaterials() {
  const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  return {
    wall: lam(0xffe3c8),
    trim: lam(0xfff5e6),
    trimShade: lam(0xecd6bd),
    wainscot: lam(0xb7dccb),
    batten: lam(0xc9e7d9),
    wood: lam(0xd59c67),
    woodDark: lam(0xb97b4d),
    woodLight: lam(0xe7b783),
    floorRim: lam(0xd49a65),
    floorSide: lam(0xb37349),
    mint: lam(0x8fd3c1),
    mintDark: lam(0x62b7a5),
    coral: lam(0xff9787),
    coralDark: lam(0xef7e6e),
    pink: lam(0xffb1c2),
    sun: lam(0xffd166),
    sunDark: lam(0xf2b23f),
    cream: lam(0xfff1dc),
    sky: lam(0x8bc9f5),
    leaf: lam(0x6fbf8f),
    leafDark: lam(0x57a67c),
    leafLight: lam(0x8fd3a3),
    soil: lam(0x73503f),
    dark: lam(0x4e3a33),
    white: lam(0xfffaf2),
  };
}

/* ------------------------------------------------------------------ */
/*  Комната                                                            */
/* ------------------------------------------------------------------ */

export function createRoom() {
  const group = new THREE.Group();
  group.name = 'BukwoshaRoom';

  const shadowTexture = createSoftShadowTexture();
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    color: 0x5b3a2a,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });

  const M = createMaterials();

  // --- Основание-диорама и пол -------------------------------------
  addSlab(group, 8.36, 8.36, 0.32, 0.52, M.floorRim, M.floorSide, 0, -0.52, 0, 0.06);
  const baseShadow = makeShadowPlane(shadowMaterial, 13.5, 13.5, -.59, .4);
  baseShadow.position.x = .18;
  baseShadow.position.z = .22;
  group.add(baseShadow);

  const floorTexture = makeFloorTexture();
  const floorMaterial = new THREE.MeshLambertMaterial({ map: floorTexture, color: 0xffffff });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.86, 7.86), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.013, 0);
  group.add(floor);

  // --- Стены ---------------------------------------------------------
  addBox(group, 8.36, WALL_H, WALL_T, M.wall, 0, WALL_H / 2, WALL_CENTER);
  addBox(group, WALL_T, WALL_H, 8.36, M.wall, WALL_CENTER, WALL_H / 2, 0);

  // Торцевые и верхние наличники, чтобы стены выглядели аккуратно срезанными.
  addBox(group, 8.5, 0.11, 0.35, M.trim, 0, WALL_H + 0.03, WALL_CENTER);
  addBox(group, 0.35, 0.11, 8.5, M.trim, WALL_CENTER, WALL_H + 0.03, 0);
  addBox(group, 0.1, WALL_H + 0.085, 0.33, M.trim, 4.15, WALL_H / 2 + 0.04, WALL_CENTER);
  addBox(group, 0.33, WALL_H + 0.085, 0.1, M.trim, WALL_CENTER, WALL_H / 2 + 0.04, 4.15);
  addBox(group, 0.13, WALL_H, 0.31, M.trim, WALL_CENTER, WALL_H / 2, WALL_CENTER);

  // --- Стеновые панели (нижняя часть стен) ---------------------------
  addBox(group, 7.86, 0.98, 0.035, M.wainscot, 0, 0.55, -3.902);
  addBox(group, 7.9, 0.085, 0.085, M.trim, 0, 1.085, -3.868);
  addBox(group, 7.9, 0.12, 0.075, M.trim, 0, 0.06, -3.872);

  addBox(group, 0.035, 0.98, 7.86, M.wainscot, -3.902, 0.55, 0);
  addBox(group, 0.085, 0.085, 7.9, M.trim, -3.868, 1.085, 0);
  addBox(group, 0.075, 0.12, 7.9, M.trim, -3.872, 0.06, 0);

  const battenPositions = [-3.5, -2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8, 3.5];
  battenPositions.forEach((p) => {
    addBox(group, 0.026, 0.9, 0.026, M.batten, p, 0.56, -3.882);
    addBox(group, 0.026, 0.9, 0.026, M.batten, -3.882, 0.56, p);
  });

  // --- Окно с видом на лужайку ---------------------------------------
  const WX = 0.55;
  const WY = 2.58;
  const WW = 2.3;
  const WH = 1.82;
  const windowGroup = new THREE.Group();
  windowGroup.name = 'Window';
  group.add(windowGroup);

  const skyMaterial = new THREE.MeshBasicMaterial({ map: makeSkyTexture() });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), skyMaterial);
  skyPlane.position.set(WX, WY, -3.9);
  windowGroup.add(skyPlane);

  const FRAME_Z = -3.842;
  addBox(windowGroup, WW + 0.26, 0.13, 0.18, M.trim, WX, WY + WH / 2 + 0.065, FRAME_Z);
  addBox(windowGroup, WW + 0.26, 0.13, 0.18, M.trim, WX, WY - WH / 2 - 0.065, FRAME_Z);
  addBox(windowGroup, 0.13, WH + 0.02, 0.18, M.trim, WX - WW / 2 - 0.065, WY, FRAME_Z);
  addBox(windowGroup, 0.13, WH + 0.02, 0.18, M.trim, WX + WW / 2 + 0.065, WY, FRAME_Z);
  addBox(windowGroup, 0.065, WH, 0.115, M.trim, WX, WY, FRAME_Z);
  addBox(windowGroup, WW, 0.065, 0.115, M.trim, WX, WY + 0.1, FRAME_Z);

  const sillY = WY - WH / 2 - 0.12;
  addBox(windowGroup, WW + 0.62, 0.11, 0.38, M.trim, WX, sillY, -3.75);
  addBox(windowGroup, WW + 0.5, 0.06, 0.26, M.trimShade, WX, sillY - 0.085, -3.79);

  // Карниз и занавески.
  const rodY = 3.76;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.36, 12), M.woodDark);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(WX, rodY, -3.64);
  windowGroup.add(rod);
  addSphere(windowGroup, 0.085, M.woodDark, WX - 1.68, rodY, -3.64, 1, 1, 1, 12, 10);
  addSphere(windowGroup, 0.085, M.woodDark, WX + 1.68, rodY, -3.64, 1, 1, 1, 12, 10);
  addSphere(windowGroup, 0.14, M.woodDark, WX - 1.68, rodY, -3.64, 0.35, 1.5, 1.5, 10, 8);
  addSphere(windowGroup, 0.14, M.woodDark, WX + 1.68, rodY, -3.64, 0.35, 1.5, 1.5, 10, 8);

  const curtainGeo = drape(18, [
    [0, .74], [.46, .71], [.94, .61], [1.32, .39], [1.52, .22], [1.76, .39], [2.08, .58],
  ], (u, drop, width) => {
    const fold = -Math.cos(u * TAU * 3);
    const hem = drop === 2.08 ? .034 * fold : 0;
    return [(u - .5) * width, -drop - hem, fold * width * .054, drop / 2.08];
  });
  // Общая геометрия обеих половинок. Верхний шов и подхваты остаются на месте.
  const cloth = curtainGeo.attributes.position;
  const rest = cloth.array.slice();
  cloth.setUsage(THREE.DynamicDrawUsage);
  const wind = [.0, .35, .55, .28, 0, .45, 1];
  const curtains = M.coral.clone();
  curtains.side = THREE.DoubleSide;
  curtains.map = makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f1ded6';
    for (let y = 16; y < h - 18; y += 24) {
      for (let x = (y % 48 ? 16 : 0); x <= w; x += 32) {
        ctx.beginPath();
        ctx.ellipse(x, y, 4, 1.5, 0, 0, TAU);
        ctx.ellipse(x, y, 1.5, 4, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.fillRect(0, h - 12, w, 3);
    ctx.fillRect(0, h - 6, w, 2);
  });
  [-1, 1].forEach((side) => {
    const x = WX + side * 1.32;
    const curtain = new THREE.Mesh(curtainGeo, curtains);
    curtain.position.set(x, 3.6, -3.69);
    windowGroup.add(curtain);
    for (const dx of [-.245, 0, .245]) {
      addBox(windowGroup, .072, .21, .061, M.sun, x + dx, 3.695, -3.641);
    }
    const tie = addBox(windowGroup, 0.3, 0.087, 0.115, M.sun, x, 3.6 - 1.52, -3.675);
    tie.rotation.z = side * -0.05;
    addSphere(windowGroup, 0.045, M.sunDark, WX + side * 1.24, 3.6 - 1.52, -3.61, 1, 1, 0.7, 10, 8);
  });

  // Небольшой суккулент на подоконнике.
  const sillPlant = createSucculent(M, 0.9);
  sillPlant.position.set(WX + 0.93, sillY + 0.055, -3.69);
  windowGroup.add(sillPlant);

  // --- Гирлянда флажков над окном ------------------------------------
  createBunting(group, M);

  // --- Картинная галерея слева от окна -------------------------------
  createFramedArt(group, {
    x: -2.62,
    y: 2.84,
    width: 0.96,
    height: 1.18,
    texture: makePosterATexture(),
    frameMat: M.wood,
    matMat: M.cream,
    border: 0.09,
  });
  createFramedArt(group, {
    x: -1.58,
    y: 2.68,
    width: 0.64,
    height: 0.74,
    texture: makeFishArtTexture(),
    frameMat: M.woodLight,
    matMat: M.white,
    border: 0.075,
  });

  // --- Часы и полка на левой стене -----------------------------------
  const {clock, tick} = createClock(group, M, -3.89, 3.02, 0.72);
  createShelf(group, M, -3.7, 2.34, -2.18);
  shadeWall(group, true, [[.72, 3.02, .94], [-2.18, 2.34, 1.9, .07]]);
  shadeWall(group, false, [
    [-2.62, 2.84, .93, 1.15], [-1.58, 2.68, .61, .71],
    [WX, WY, WW + .22, WH + .22], [WX, sillY, WW + .57, .17],
  ]);
  batchDecor(group, unitBox);
  batchDecor(windowGroup, unitBox);

  // --- Растение в левом дальнем углу ---------------------------------
  const leaves = createSnakePlant(group, M, shadowMaterial, -3.32, 0.013, -2.52);
  const sprout = sillPlant.getObjectByName('Sprout');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function breeze(time) {
    const sway = .72 * Math.sin(time * 1.34) + .28 * Math.sin(time * 2.47);
    leaves.rotation.z = .079 * sway;
    leaves.rotation.x = .023 * Math.sin(time * 1.41);
    sprout.rotation.z = -.16 * sway;
    const billow = .5 + .5 * Math.sin(time * 1.34 + .8);
    for (let row = 1; row < wind.length; row++) {
      const dx = .095 * sway * wind[row], dz = .089 * billow * wind[row];
      for (let i = row * 19; i < (row + 1) * 19; i++) {
        cloth.setX(i, rest[i * 3] + dx);
        cloth.setZ(i, rest[i * 3 + 2] + dz);
      }
    }
    cloth.needsUpdate = true;
  }

  // --- Ковёр, лежанка, кошачий комплекс, миска -----------------------
  const rug = createRug(group, M, ROOM_LAYOUT.rug);
  const moonRug = makeMoonRug();
  moonRug.position.copy(rug.position);
  moonRug.position.y = .021;
  group.add(moonRug);
  const rugShadow = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const edge = ctx.createRadialGradient(64, 64, 59, 64, 64, 64);
    edge.addColorStop(0, 'rgba(63, 24, 16, .42)');
    edge.addColorStop(1, 'rgba(63, 24, 16, 0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  });
  const shade = new THREE.MeshBasicMaterial({ map: rugShadow, transparent: true, depthWrite: false });
  for (const carpet of [rug, moonRug]) {
    const shadow = makeShadowPlane(shade, 5.62, 5.62, .017 - carpet.position.y);
    shadow.raycast = () => {}; // В мастерской перетаскивают ковёр только за ткань.
    carpet.add(shadow);
  }
  const mobile = makeMobile(group, M);
  const sun = makeSunbeam(group);
  const lilac = new THREE.MeshLambertMaterial({color:0x967ad8});
  const bed = createBed(group, M, shadowMaterial, ROOM_LAYOUT.bed);
  const tower = createCatTree(group, M, shadowMaterial);
  const bowl = createBowl(group, M, shadowMaterial, ROOM_LAYOUT.bowl);
  const { wardrobe, toybox, updateFurniture } = createHallFurniture(group, M, shadowMaterial);

  const paints={wall:M.wall,panel:M.wainscot,floor:floorMaterial,curtains,rug:rug.getObjectByName('RugPile').material,bed:M.mint.clone()};
  bed.traverse(n=>{if(n.material===M.mint)n.material=paints.bed});
  function update(dt, time, phase) {
    bowl.update(dt);
    if (!reduced.matches) {
      mobile.rotation.z = Math.sin(time * 1.25) * .055;
      breeze(time);
    }
    tick(time, phase, reduced.matches);
  }

  return {
    group,
    layout: ROOM_LAYOUT,paints,skyMaterial,sun,bed,wardrobe,toybox,tower,clock,updateFurniture,carpets:[rug,moonRug],
    shadowTexture,
    shadowMaterial,
    decorate(items) {
      bed.children.forEach(m=>{
        if(m.material===paints.bed || m.material===lilac)m.material=items.bed?lilac:paints.bed;
      });
      mobile.visible = items.mobile;
      rug.visible = !items.rug;
      moonRug.visible = items.rug;
      bowl.body.material.color.setHex(items.bowl ? 0xffaa32 : 0x62bcae);
      bowl.rim.material = items.bowl ? M.sun : M.cream;
      bowl.band.visible = items.bowl;
    },
    bowlGroup: bowl.group,
    bowlHit: bowl.hit,
    bounceBowl: bowl.bounce,
    update,
  };
}

/* ------------------------------------------------------------------ */
/*  Декор стен                                                         */
/* ------------------------------------------------------------------ */

function createBunting(parent, M) {
  const startX = -3.5;
  const endX = 3.5;
  const baseY = 4.04;
  const sag = 0.23;
  const z = -3.872;
  const curveY = (t) => baseY - sag * (1 - (2 * t - 1) ** 2);

  const points = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    points.push(new THREE.Vector3(startX + (endX - startX) * t, curveY(t), z));
  }
  const string = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0xb98a63 }),
  );
  parent.add(string);

  const flagColors = [M.coral.color, M.sun.color, M.mint.color, M.sky.color, M.pink.color];
  const flagMats = flagColors.map((color) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  const count = 13;
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = startX + (endX - startX) * t;
    const y = curveY(t);
    const halfW = 0.12;
    const h = 0.23;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-halfW, 0, 0, 0, -h, 0, halfW, 0, 0], 3),
    );
    geo.computeVertexNormals();
    const flag = new THREE.Mesh(geo, flagMats[i % flagMats.length]);
    flag.position.set(x, y - 0.012, z + 0.014);
    flag.rotation.z = ((i % 3) - 1) * 0.035;
    parent.add(flag);
  }
}

function createFramedArt(parent, { x, y, width, height, texture, frameMat, matMat, border, artWidth, artHeight }) {
  const g = new THREE.Group();
  g.position.set(x, y, -3.9);

  const openingW = width - border * 2;
  const openingH = height - border * 2;
  addBox(g, openingW + 0.01, openingH + 0.01, 0.04, matMat, 0, 0, 0.02);

  const aw = artWidth ?? openingW - 0.07;
  const ah = artHeight ?? openingH - 0.07;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(aw, ah), new THREE.MeshLambertMaterial({ map: texture, color: 0xffffff }));
  art.position.z = 0.0435;
  g.add(art);

  const depth = 0.085;
  const zFrame = 0.05;
  addBox(g, width, border, depth, frameMat, 0, height / 2 - border / 2, zFrame);
  addBox(g, width, border, depth, frameMat, 0, -height / 2 + border / 2, zFrame);
  addBox(g, border, height - border * 2, depth, frameMat, -width / 2 + border / 2, 0, zFrame);
  addBox(g, border, height - border * 2, depth, frameMat, width / 2 - border / 2, 0, zFrame);
  batchDecor(g, unitBox);

  parent.add(g);
  return g;
}

function createClock(parent, M, x, y, z) {
  const g = new THREE.Group();
  g.userData.interactive = 'clock';
  g.position.set(x, y, z);
  g.rotation.y = Math.PI / 2;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.09, 32), M.coral);
  body.rotation.x = Math.PI / 2;
  body.position.z = 0.02;
  g.add(body);

  const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 36), M.cream);
  face.position.z = 0.067;
  g.add(face);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.032, 8, 36), M.sun);
  ring.position.z = 0.072;
  g.add(ring);

  // Четыре крупные метки вместо мелких цифр.
  [0, 1, 2, 3].forEach((i) => {
    const a = (i * Math.PI) / 2;
    const tick = addBox(g, 0.055, 0.085, 0.02, M.woodDark, Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0.075);
    tick.rotation.z = -a;
  });

  const makeHand = (width, length, color, angle, zPos) => {
    const geo = new THREE.BoxGeometry(width, length, 0.022);
    geo.translate(0, length / 2 - 0.025, 0);
    const hand = new THREE.Mesh(geo, color);
    hand.position.z = zPos;
    hand.rotation.z = angle;
    g.add(hand);
    return hand;
  };
  const hourHand = makeHand(.05, .2, M.dark, 0, .082);
  const minuteHand = makeHand(.04, .29, M.dark, 0, .088);

  const secondHand = makeHand(0.018, 0.32, M.coralDark, 0, 0.096);
  addSphere(g, 0.048, M.sun, 0, 0, 0.1, 1, 1, 0.6, 12, 8);

  parent.add(g);
  const hours = {morning:8, day:13, evening:18, night:22};
  let lastPhase, refresh = 0;
  function tick(time, phase, still) {
    if (time >= refresh || lastPhase !== phase) {
      const now = new Date();
      const manual = Object.hasOwn(hours, phase);
      const minute = manual ? 0 : now.getMinutes();
      const hour = manual ? hours[phase] : now.getHours();
      hourHand.rotation.z = -(hour + minute / 60) * TAU / 12;
      minuteHand.rotation.z = -minute * TAU / 60;
      lastPhase = phase;
      refresh = time + 60 - now.getSeconds();
    }
    if (!still) secondHand.rotation.z = -time * TAU / 60;
  }
  return {clock:g, tick};
}

function createStarGeometry(outer = 0.25, inner = 0.115, depth = 0.09, bevel = 0.03) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? inner : outer;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createShelf(parent, M, x, y, z) {
  const topY = y + 0.035;
  addBox(parent, 0.4, 0.07, 1.92, M.wood, x, y, z);
  addBox(parent, 0.42, 0.028, 1.94, M.woodLight, x, y + 0.012, z);

  [-0.74, 0.74].forEach((off) => {
    addBox(parent, 0.07, 0.24, 0.07, M.woodDark, x - 0.17, y - 0.135, z + off);
    addBox(parent, 0.26, 0.055, 0.07, M.woodDark, x - 0.09, y - 0.252, z + off);
  });

  // Книжки стоят корешками к комнате (+X).
  const books = [
    { z: z - 0.76, h: 0.43, t: 0.085, mat: M.coral },
    { z: z - 0.65, h: 0.36, t: 0.08, mat: M.sky },
    { z: z - 0.54, h: 0.48, t: 0.09, mat: M.sun },
    { z: z - 0.42, h: 0.39, t: 0.075, mat: M.mint },
    { z: z - 0.31, h: 0.32, t: 0.07, mat: M.pink },
  ];
  books.forEach((book) => {
    addBox(parent, 0.24, book.h, book.t, book.mat, x, topY + book.h / 2, book.z);
    addBox(parent, 0.012, 0.055, book.t * 0.72, M.cream, x + 0.124, topY + book.h * 0.68, book.z);
    addBox(parent, 0.012, 0.03, book.t * 0.72, M.cream, x + 0.124, topY + book.h * 0.22, book.z);
  });

  const plant = createSucculent(M, 0.78);
  plant.position.set(x, topY, z + 0.28);
  parent.add(plant);

  const star = new THREE.Mesh(createStarGeometry(0.135, 0.062, 0.05, 0.02), M.sun);
  star.position.set(x + 0.02, topY + 0.16, z + 0.72);
  star.rotation.y = Math.PI / 2;
  star.rotation.z = 0.12;
  parent.add(star);
}

/* ------------------------------------------------------------------ */
/*  Растения, ковёр, лежанка, комплекс, миска                          */
/* ------------------------------------------------------------------ */

function createSnakePlant(parent, M, shadowMaterial, x, groundY, z) {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);

  const shadow = makeShadowPlane(shadowMaterial, 1.9, 1.9, 0.007, 0.55);
  g.add(shadow);

  addCylinder(g, 0.33, 0.25, 0.5, 18, M.coralDark, 0, 0.25, 0);
  addCylinder(g, 0.36, 0.36, 0.085, 18, M.coral, 0, 0.505, 0);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.29, 18), M.soil);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.552;
  g.add(soil);

  const leaves = new THREE.Group();
  leaves.position.y = 0.55;
  g.add(leaves);

  const defs = [
    { h: 1.2, x: -0.08, z: -0.02, rz: 0.17, rx: -0.1, r: 0.115, mat: M.leaf },
    { h: 1.03, x: 0.11, z: 0.03, rz: -0.22, rx: 0.05, r: 0.105, mat: M.leafLight },
    { h: 1.36, x: 0.02, z: -0.11, rz: -0.04, rx: -0.16, r: 0.12, mat: M.leafDark },
    { h: 0.9, x: -0.15, z: 0.08, rz: 0.32, rx: 0.12, r: 0.1, mat: M.leafLight },
    { h: 0.99, x: 0.17, z: -0.08, rz: -0.36, rx: -0.1, r: 0.1, mat: M.leaf },
    { h: 0.82, x: 0.02, z: 0.15, rz: 0.08, rx: 0.3, r: 0.095, mat: M.leafDark },
  ];
  defs.forEach((d) => {
    const pivot = new THREE.Group();
    pivot.position.set(d.x, 0, d.z);
    pivot.rotation.set(d.rx, 0, d.rz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(d.r, d.h, 10), d.mat);
    cone.scale.z = 0.42;
    cone.position.y = d.h / 2;
    pivot.add(cone);
    leaves.add(pivot);
  });

  parent.add(g);
  return leaves;
}

// Один раппорт вышивки на кайме. Цвет середины по-прежнему выбирают в мастерской.
function makeRugBorder() {
  const map = makeCanvasTexture(240, 100, (ctx, w, h) => {
    ctx.fillStyle = '#e76c54';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff2d6';
    ctx.fillRect(0, 19, w, 64);
    ctx.fillStyle = '#ffb84c';
    ctx.fillRect(0, 87, w, 13);
    for (let x = 0; x < w; x += 20) {
      ctx.fillStyle = '#ffeac2';
      ctx.fillRect(x + 4, 8, 12, 4);
    }
    ctx.fillStyle = '#d96049';
    for (const [x, y, rx, ry] of [[60, 44, 18, 12], [41, 58, 6, 8], [53, 65, 6, 8], [67, 65, 6, 8], [79, 58, 6, 8]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#efa33b';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, r = i % 2 ? 10 : 22;
      ctx.lineTo(180 + r * Math.cos(a), 51 + r * Math.sin(a));
    }
    ctx.fill();
    weave(ctx, w, h, rng(310), 4);
  });
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

function createRug(parent, M, rug) {
  const g = new THREE.Group();
  g.name = 'Rug';
  g.position.set(rug.x, 0, rug.z);

  const segments = 96;
  addCylinder(g, rug.radius, rug.radius + 0.04, .037, segments, M.coralDark, 0, .019, 0);
  const center = 1.88;
  const pile = M.mint.clone();
  pile.map = makeCanvasTexture(384, 384, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, w * .42, w / 2, h / 2, w / 2);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(.7, '#ecf4f3');
    glow.addColorStop(1, '#c2cacd');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    weave(ctx, w, h, rng(92));
  });
  const field = new THREE.Mesh(new THREE.CircleGeometry(center, segments), pile);
  field.name = 'RugPile';
  // Выпуклая тесьма ниже тени игрушек (y = .054).
  const profile = [0, .009, .004, .011, -.002];
  const border = new THREE.RingGeometry(center, rug.radius, segments, profile.length - 1);
  const { uv, position } = border.attributes;
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (segments + 1));
    uv.setXY(i, (i % (segments + 1)) * 8 / segments, row / (profile.length - 1));
    position.setZ(i, profile[row]);
  }
  border.computeVertexNormals();
  const edge = new THREE.Mesh(border, new THREE.MeshLambertMaterial({ map: makeRugBorder() }));
  for (const part of [field, edge]) {
    part.rotation.x = -Math.PI / 2;
    part.position.y = .0425;
    g.add(part);
  }

  // Пушистая бахрома по краю.
  const tasselGeo = new THREE.SphereGeometry(1, 7, 4);
  const rand = rng(215);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU;
    const tassel = new THREE.Mesh(tasselGeo, M.cream);
    tassel.position.set(Math.cos(a) * 2.65, .036, Math.sin(a) * 2.65);
    tassel.scale.set(.088 + rand() * .028, .029, .081);
    tassel.rotation.y = -a + .2;
    g.add(tassel);
  }
  batchDecor(g, tasselGeo);

  parent.add(g);
  return g;
}

function addBlanket(g, M) {
  const map = makeCanvasTexture(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#e96355';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,244,209,.46)';
    for (let x = 8; x < w; x += 32) ctx.fillRect(x, 0, 16, h);
    for (let y = 8; y < h; y += 32) ctx.fillRect(0, y, w, 16);
    ctx.fillStyle = '#fff4d1';
    ctx.fillRect(0, h - 14, w, 7);
    weave(ctx, w, h, rng(148), 3);
    ctx.strokeStyle = '#fff4d1';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  // Радиус на овальной лежанке, высота над полом, длина по ткани.
  // Край огибает валик сверху и опускается за внешней стенкой.
  const columns = 28;
  const geo = drape(columns, [
    [0, .52, 0], [.71, .52, .33], [.80, .577, .4], [.875, .654, .47],
    [1, .693, .57], [1.13, .664, .67], [1.255, .555, .76], [1.29, .405, .85], [1.27, .175, 1],
  ], (u, r, y, v) => {
    const x = (u - .5) * 1.04;
    const fold = Math.cos((u * 3.5 + .21 * v) * TAU) + .42 * Math.sin(u * TAU * 7);
    const z = r ? 1.16 * Math.sqrt(r * r - (x / .8) ** 2) : .15;
    return [x, y + .017 * fold, z + .032 * fold * v, v];
  });
  const blanket = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }));
  g.add(blanket);
  const tasselGeo = new THREE.SphereGeometry(.039, 7, 4);
  const hem = geo.attributes.position.count - (columns + 1);
  for (let column = 2; column < columns; column += 4) {
    const tassel = new THREE.Mesh(tasselGeo, M.cream);
    tassel.position.fromBufferAttribute(geo.attributes.position, hem + column);
    tassel.scale.y = 1.65;
    g.add(tassel);
  }
  batchDecor(g, tasselGeo);
}

function createBed(parent, M, shadowMaterial, bed) {
  const g = new THREE.Group();
  g.name = 'Bed';
  g.position.set(bed.x, 0, bed.z);

  g.add(makeShadowPlane(shadowMaterial, 2.55, 3.4, 0.055, 0.72));

  const upholstery = new THREE.Group();
  function pad(points, material) {
    const section = points.map(([r, h]) => new THREE.Vector2(r, h));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(section, 40), material);
    mesh.scale.set(.8, 1, 1.16);
    upholstery.add(mesh);
  }
  pad([[.92, .018], [1.08, .045], [1.145, .145], [1.17, .245], [1.11, .33], [.8, .33]], M.mintDark);
  pad([[.87, .3], [.85, .413], [.72, .481], [.4, .499], [0, .493]], M.cream);
  // Кант между основанием и присборенным валиком.
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.158, .023, 5, 48), M.cream);
  trim.rotation.x = Math.PI / 2;
  trim.scale.set(.8, 1.16, 1);
  trim.position.y = .269;
  upholstery.add(trim);

  const roll = new THREE.TorusGeometry(1, .22, 12, 96);
  const { position, uv } = roll.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * TAU, b = uv.getY(i) * TAU;
    // Утяжки стягивают ткань сильнее на внешней стороне.
    const seam = Math.pow(.5 + .5 * Math.cos(a * 12 + .45 * Math.sin(b)), 6);
    const padding = .22 - seam * (.024 + .012 * Math.cos(b)) + .005 * Math.sin(a * 27);
    const radius = 1 + padding * Math.cos(b);
    position.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), padding * Math.sin(b));
  }
  roll.computeVertexNormals();
  const bolster = new THREE.Mesh(roll, M.mint);
  bolster.rotation.x = Math.PI / 2;
  bolster.scale.set(0.8, 1.16, 1);
  bolster.position.y = 0.44;
  g.add(bolster);

  addBlanket(g, M);

  // Звёздочка-подушка.
  const star = new THREE.Mesh(createStarGeometry(0.25, 0.115, 0.09, 0.03), M.sun);
  star.position.set(-0.16, 0.63, -0.2);
  star.rotation.set(-0.95, 0.12, 0.35);
  upholstery.add(star);
  g.add(joinPieces(upholstery));

  parent.add(g);
  return g;
}

// Статичные детали разного цвета рисуются вместе. Каждая группа остаётся
// одной целью для касания, включая нос мишки и пуговицу на рубашке.
function createHallFurniture(parent, M, shadowMaterial) {
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  // По одному вызову рисования на каждую подвижную часть.
  function parts(group, geometry, pieces) {
    for (const [material, x, y, z, w, h, d, tilt = 0, turn = 0] of pieces) {
      const piece = new THREE.Mesh(geometry, material);
      piece.position.set(x, y, z);
      piece.rotation.set(tilt, 0, turn);
      piece.scale.set(w, h, d);
      group.add(piece);
    }
  }

  const photo = friendsPhoto(M);
  const wardrobe = new THREE.Group();
  wardrobe.name = 'Wardrobe';
  wardrobe.userData.interactive = 'wardrobe';
  wardrobe.position.set(-3.35, .02, 3.1);
  wardrobe.rotation.y = Math.PI / 2 - .18;
  wardrobe.add(makeShadowPlane(shadowMaterial, 1.94, 1.32, .011));
  const cabinet = new THREE.Group();
  parts(cabinet, unitBox, [
    [M.woodDark, 0,.72,-.29, 1.14,1.22,.07],
    [M.mintDark, 0,.115,0, 1.21,.13,.67],
    [M.mint, 0,.25,.02, 1.09,.21,.65],
    [M.cream, 0,.385,0, 1.12,.06,.65],
    [M.mint, -.56,.74,0, .1,1.19,.62],
    [M.mint, .56,.74,0, .1,1.19,.62],
    [M.mintDark, 0,1.31,0, 1.25,.085,.67],
    [M.mint, 0,1.385,0, 1.3,.09,.7],
    [M.cream, 0,1.22,.115, 1.07,.046,.048],
    [M.sun, 0,1.175,.15, .044,.14,.045],
    [M.sun, -.184,1.058,.15, .415,.06,.063,0,.37],
    [M.sun, .184,1.058,.15, .415,.06,.063,0,-.37],
  ]);
  const shirt = new THREE.Shape();
  shirt.moveTo(-.21,.47);
  shirt.lineTo(-.21,.78);
  shirt.lineTo(-.34,.71);
  shirt.lineTo(-.44,.9);
  shirt.lineTo(-.13,1.045);
  shirt.quadraticCurveTo(0,.91,.13,1.045);
  shirt.lineTo(.44,.9);
  shirt.lineTo(.34,.71);
  shirt.lineTo(.21,.78);
  shirt.lineTo(.21,.47);
  shirt.closePath();
  const cloth = new THREE.ExtrudeGeometry(shirt, {
    depth:.067, bevelThickness:.02, bevelSize:.02, bevelSegments:2, curveSegments:4,
  });
  cloth.translate(0,0,.16);
  cabinet.add(new THREE.Mesh(cloth, M.coralDark));
  parts(cabinet, sphere, [
    [M.sun, 0,.25,.364, .092,.069,.061],
    [M.white, -.079,.966,.249, .092,.049,.024,0,-.52],
    [M.white, .079,.966,.249, .092,.049,.024,0,.52],
    [M.cream, 0,.797,.249, .034,.034,.022],
    [M.cream, 0,.647,.249, .034,.034,.022],
  ]);
  const basket = sewingBasket(M);
  basket.position.y = 1.43;
  wardrobe.add(joinPieces(cabinet), basket);
  // Сквозные окошки оставляют видимой рубашку даже при закрытых дверцах.
  const doors = [-1, 1].map(side => {
    const door = new THREE.Group();
    const x = -side * .275;
    parts(door, unitBox, [
      [M.mintDark, 0,.84,0, .065,.85,.063],
      [M.mintDark, 1.92*x,.84,0, .045,.85,.063],
      [M.mint, .94*x,1.21,.004, .486,.106,.065],
      [M.mint, .94*x,.483,.004, .486,.137,.065],
      [M.cream, .94*x,.49,.038, .408,.037,.014],
      [M.sun, 0,1.1,.035, .078,.088,.022],
      [M.sun, 0,.583,.035, .078,.088,.022],
    ]);
    parts(door, sphere, [[M.sun, 1.8*x,.815,.066, .053,.064,.057]]);
    const panel = joinPieces(door);
    panel.name = side < 0 ? 'LeftDoor' : 'RightDoor';
    panel.position.set(side * .56, 0, .352);
    wardrobe.add(panel);
    return panel;
  });

  const toybox = new THREE.Group();
  toybox.name = 'ToyChest';
  toybox.userData.interactive = 'toybox';
  toybox.position.set(.2, .02, -3.30);
  toybox.add(makeShadowPlane(shadowMaterial, 2.3, 1.47, .011));
  const trunk = new THREE.Group();
  parts(trunk, unitBox, [
    [M.woodDark, 0,.09,0, 1.52,.14,.83],
    [M.sky, 0,.31,.356, 1.46,.4,.068],
    [M.sky, 0,.33,-.356, 1.46,.44,.068],
    [M.sky, -.696,.31,0, .068,.4,.69],
    [M.sky, .696,.31,0, .068,.4,.69],
    [M.sun, 0,.53,.392, 1.52,.09,.084],
    [M.sun, -.722,.53,0, .082,.09,.78],
    [M.sun, .722,.53,0, .082,.09,.78],
    [M.sun, 0,.53,-.372, 1.52,.09,.084],
    [M.cream, -.57,.301,.398, .081,.373,.04],
    [M.cream, .57,.301,.398, .081,.373,.04],
  ]);
  const clasp = new THREE.Mesh(createStarGeometry(.162,.091,.055,.01), M.sun);
  clasp.position.set(0,.319,.422);
  trunk.add(clasp);
  const cover = new THREE.Group();
  parts(cover, unitBox, [
    [M.wood, 0,.052,.408, 1.54,.101,.835],
    [M.sun, 0,.006,.408, 1.34,.039,.65],
    [M.sky, 0,.107,.408, 1.41,.03,.731],
    [M.cream, -.57,.124,.408, .081,.024,.731],
    [M.cream, .57,.124,.408, .081,.024,.731],
  ]);
  // Медвежонок на крышке подсказывает, что в сундуке спрятаны игрушки.
  parts(cover, sphere, [
    [M.woodDark, -.209,.126,.227, .101,.034,.102],
    [M.woodDark, .209,.126,.227, .101,.034,.102],
    [M.wood, 0,.131,.419, .292,.05,.255],
    [M.dark, -.106,.176,.387, .033,.015,.038],
    [M.dark, .106,.176,.387, .033,.015,.038],
    [M.cream, 0,.177,.502, .12,.02,.093],
    [M.dark, 0,.194,.474, .049,.015,.034],
  ]);
  const lid = joinPieces(cover);
  lid.name = 'ToyLid';
  lid.position.set(0,.576,-.39);
  const plush = new THREE.Group();
  parts(plush, sphere, [
    [M.coral, .358,.646,.01, .294,.294,.294,0,.45],
    [M.cream, .358,.646,.01, .303,.132,.303,0,.45],
    [M.wood, -.298,.572,.043, .234,.241,.205],
    [M.woodDark, -.298,.821,.016, .297,.279,.247],
    [M.woodDark, -.51,1.016,0, .118,.118,.098],
    [M.woodDark, -.086,1.016,0, .118,.118,.098],
    [M.woodLight, -.51,1.016,.057, .072,.073,.059],
    [M.woodLight, -.086,1.016,.057, .072,.073,.059],
    [M.dark, -.403,.875,.242, .031,.038,.029],
    [M.dark, -.193,.875,.242, .031,.038,.029],
    [M.cream, -.298,.773,.245, .115,.092,.057],
    [M.dark, -.298,.813,.296, .047,.034,.022],
    [M.woodDark, -.467,.604,.337, .099,.105,.114],
    [M.woodDark, -.129,.604,.337, .099,.105,.114],
  ]);
  const toys = joinPieces(plush);
  toys.visible = false;
  toybox.add(joinPieces(trunk), lid, toys);
  parent.add(wardrobe, toybox, photo);

  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let dress = 0, play = 0;
  const ease = t => t * t * (3 - 2 * t);
  function updateFurniture(dt, wardrobeOpen, toyboxOpen, shelf) {
    const books = shelf?.visible && shelf.position.z > 1;
    photo.visible = wardrobe.parent.visible && !books && photo.children.length > 0;
    // У художника шкаф становится тумбой под столом. Не протыкаем столешницу
    // или подвески с наградами на передвижной книжной полке.
    basket.visible = wardrobe.scale.y === 1 && !books;
    if (dress === Number(wardrobeOpen) && play === Number(toyboxOpen)) return;
    const step = reduced?.matches ? 1 : dt / .48;
    dress = THREE.MathUtils.clamp(dress + (wardrobeOpen ? step : -step), 0, 1);
    play = THREE.MathUtils.clamp(play + (toyboxOpen ? step : -step), 0, 1);
    doors[0].rotation.y = -2.13 * ease(dress);
    doors[1].rotation.y = 2.13 * ease(dress);
    // Сначала освобождаем место под крышкой. При закрытии движение обратное.
    lid.rotation.x = -1.4 * ease(Math.min(1, play * 1.45));
    const lift = ease(Math.max(0, (play - .31) / .69));
    toys.visible = play > 0;
    toys.scale.setScalar(.5 + .5 * lift);
    toys.position.y = -.014 * (1 - lift);
  }
  return { wardrobe, toybox, updateFurniture };
}

function createCatTree(parent, M, shadowMaterial) {
  const tree = new THREE.Group();
  tree.name = 'CatTree';
  tree.position.set(3.28, 0, -3.14);
  tree.add(makeShadowPlane(shadowMaterial, 2.12, 2.12, .022, .76));

  const g = new THREE.Group();
  const ropeMat = new THREE.MeshLambertMaterial({ map: makeRopeTexture() });

  // Основание и домик.
  addCylinder(g, 0.66, 0.71, 0.12, 24, M.woodLight, 0, 0.06, 0);
  addCylinder(g, .66, .67, .044, 24, M.coral, 0, .117, 0);
  const box = new THREE.Mesh(roundedSlabGeometry(.8, .72, .095, .7), M.mint);
  box.position.y = .12;
  g.add(box);
  const roof = new THREE.Mesh(roundedSlabGeometry(.89, .81, .14, .09), M.mintDark);
  roof.position.y = .782;
  g.add(roof);
  addBox(g, 0.82, 0.05, 0.74, M.cream, 0, 0.125, 0);

  // Входы в форме кошачьих головок с мягкими ушками.
  for (const turn of [0, Math.PI / 2]) {
    const distance = turn ? .406 : .366;
    const face = (geo, mat, x, y, z) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, distance + z);
      mesh.rotateY(turn);
      mesh.position.applyQuaternion(mesh.quaternion);
      g.add(mesh);
      return mesh;
    };
    for (const side of [-1, 1]) {
      face(new THREE.ConeGeometry(.078, .144, 6), M.cream, side * .144, .666, .012).rotateZ(-side * .31);
    }
    face(new THREE.CircleGeometry(.197, 24), M.dark, 0, .451, 0);
    face(new THREE.TorusGeometry(.197, .041, 6, 24), M.cream, 0, .451, .023);
  }

  // Первая площадка на верёвочной стойке.
  for (const [x, y, z, height] of [[.02, 1.15, -.1, .62], [.14, 1.96, .18, .68]]) {
    addCylinder(tree, .158, .158, height, 16, ropeMat, x, y, z);
    for (const end of [-1, 1]) {
      addCylinder(g, .192, .192, .061, 16, M.woodDark, x, y + end * (height / 2 - .034), z);
    }
  }
  addCylinder(g, 0.7, 0.7, 0.12, 28, M.woodLight, 0.02, 1.5, -0.1);
  addSphere(g, .61, M.coral, .02, 1.565, -.1, 1, .14, 1, 24, 6);

  // Верхний круг вынесен вперёд, чтобы за спинкой осталось место для мобиля.
  const seat = new THREE.Object3D();
  seat.name = 'PerchSeat';
  seat.position.set(.14, 2.445, .18);
  tree.add(seat);
  addCylinder(g, .62, .62, .11, 28, M.woodLight, .14, 2.33, .18);
  addCylinder(g, .55, .57, .06, 24, M.cream, .14, 2.415, .18);
  const topBolster = new THREE.Mesh(new THREE.TorusGeometry(.51, .074, 9, 30), M.pink);
  topBolster.rotation.x = Math.PI / 2;
  topBolster.position.copy(seat.position);
  g.add(topBolster);

  // Игрушка-помпон на верёвочке.
  addCylinder(g, .016, .016, .426, 6, M.cream, -.355, 1.233, .342);
  addSphere(g, .125, M.sun, -.355, 1.008, .342, 1, 1, 1, 12, 8);
  addCylinder(g, .127, .127, .05, 12, M.coral, -.355, 1.008, .342);

  tree.add(joinPieces(g));
  parent.add(tree);
  return tree;
}

function createBowl(parent, M, shadowMaterial, bowlPos) {
  const g = new THREE.Group();
  g.name = 'Bowl';
  g.position.set(bowlPos.x, 0, bowlPos.z);

  // Коврик-подложка.
  addSlab(g, 1.95, 1.6, 0.34, 0.05, M.mint, M.mintDark, 0, 0.012, 0, 0.018);
  const stitch = new THREE.BoxGeometry(.081, .006, .027);
  for (const point of roundedRectShape(1.75, 1.4, .265).getSpacedPoints(44).slice(1)) {
    const seam = new THREE.Mesh(stitch, M.cream);
    seam.position.set(point.x, .064, point.y);
    const dx = Math.sign(point.x) * Math.max(0, Math.abs(point.x) - .61);
    const dz = Math.sign(point.y) * Math.max(0, Math.abs(point.y) - .435);
    seam.rotation.y = Math.atan2(dx, dz);
    g.add(seam);
  }
  batchDecor(g, stitch);
  g.add(makeShadowPlane(shadowMaterial, 1.95, 1.8, .069, .78));

  const bounceRoot = new THREE.Group();
  const REST_Y = 0.064;
  bounceRoot.position.y = REST_Y;
  g.add(bounceRoot);

  const profile = [
    [0, 0], [.442, 0], [.476, .019], [.476, .058], [.59, .093],
    [.691, .183], [.723, .275], [.726, .37], [.714, .43],
  ].map(([r, h]) => new THREE.Vector2(r, h));
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 36),
    new THREE.MeshPhongMaterial({ color: 0x62bcae, specular: 0x675342, shininess: 28 }),
  );
  bounceRoot.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.59, .023, 6, 36), M.cream);
  band.rotation.x = Math.PI / 2;
  band.position.y = .102;
  bounceRoot.add(band);

  // Вогнутая белая глазурь и рыбка на дне.
  const inside = new THREE.Group();
  const lining = [[.683, .447], [.65, .347], [.614, .271], [.53, .222], [.42, .203], [0, .203]];
  inside.add(new THREE.Mesh(new THREE.LatheGeometry(lining.map(([r, h]) => new THREE.Vector2(r, h)), 36), M.cream));
  addSphere(inside, .166, M.coral, .04, .204, -.02, 1.36, .05, .75, 18, 4);
  addSphere(inside, .029, M.dark, .176, .212, -.045, 1, .2, 1, 8, 4);
  const tail = new THREE.Mesh(new THREE.CircleGeometry(.135, 3), M.coral);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(-.248, .207, -.02);
  inside.add(tail);
  const glaze = joinPieces(inside);
  glaze.rotation.y = .56;
  bounceRoot.add(glaze);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.715, 0.062, 10, 40), M.cream);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.435;
  bounceRoot.add(rim);

  // Лапка на боку миски — маленькая деталь для узнаваемости.
  const paw = new THREE.Group();
  addSphere(paw, .079, M.cream, 0, .231, .717, 1.19, .79, .37, 12, 6);
  for (const x of [-.118, -.044, .044, .118]) {
    addSphere(paw, .036, M.cream, x, .359 - .35 * Math.abs(x), .728 - x * x, 1, 1.14, .54, 9, 5);
  }
  const relief = joinPieces(paw);
  relief.rotation.y = .66;
  bounceRoot.add(relief);

  // Невидимая зона нажатия (чуть шире самой миски, но не перекрывает кота).
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.95, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
  );
  hit.position.y = 0.48;
  hit.name = 'BowlHit';
  hit.userData.interactive = 'bowl';
  g.add(hit);

  let bounceTime = 0;
  const BOUNCE_DURATION = 0.38;

  function update(dt) {
    if (bounceTime > 0) {
      bounceTime = Math.max(0, bounceTime - dt);
      const progress = 1 - bounceTime / BOUNCE_DURATION;
      const s = Math.sin(Math.PI * progress);
      bounceRoot.position.y = REST_Y + 0.06 * s;
      bounceRoot.scale.set(1 + 0.05 * s, 1 - 0.04 * s, 1 + 0.05 * s);
      if (bounceTime === 0) {
        bounceRoot.position.y = REST_Y;
        bounceRoot.scale.set(1, 1, 1);
      }
    }
  }

  parent.add(g);
  return {
    group: g,
    hit, body, band, rim,
    bounce() {
      bounceTime = BOUNCE_DURATION;
    },
    update,
  };
}

function createSucculent(M, scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.095, 0.22, 14), M.coral);
  pot.position.y = 0.11;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 6, 16), M.coralDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), M.soil);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.225;
  g.add(soil);
  const sprout = new THREE.Group();
  sprout.name = 'Sprout';
  sprout.position.y = .225;
  g.add(sprout);
  const leafAngles = [
    [0, 0, 0.15], [0.9, 0.15, 0.18], [1.8, -0.1, 0.14], [2.7, 0.12, 0.17], [3.6, -0.12, 0.15], [4.5, 0.1, 0.16],
  ];
  leafAngles.forEach(([angle, lean, len], i) => {
    const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, len, 4, 8), i % 2 ? M.leaf : M.leafLight);
    leaf.position.set(Math.sin(angle) * 0.055, .075, Math.cos(angle) * 0.055);
    leaf.rotation.set(Math.cos(angle) * lean * 1.4, 0, -Math.sin(angle) * lean * 1.4);
    sprout.add(leaf);
  });
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.pink);
  bud.position.set(0, .185, 0);
  sprout.add(bud);
  g.scale.setScalar(scale);
  return g;
}

function makeSunbeam(parent) {
  // Левая половина текстуры — свет сквозь переплёт на полу, правая —
  // полупрозрачные лучи. Два ряда окна и проекция рисуются одним мешем.
  const map = makeCanvasTexture(512, 256, ctx => {
    ctx.filter = 'blur(4px)';
    const glow = ctx.createLinearGradient(0,0,0,256);
    glow.addColorStop(0, 'rgba(255,244,183,.12)');
    glow.addColorStop(.12, 'rgba(255,244,183,.52)');
    glow.addColorStop(1, 'rgba(255,244,183,0)');
    ctx.fillStyle = glow;
    for (const [x,w] of [[278,15],[304,68],[395,43],[446,47]]) ctx.fillRect(x,0,w,256);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'destination-in';
    const streaks = ctx.createLinearGradient(256,0,512,0);
    for (const [u,a] of [[0,0],[.12,.8],[.18,.4],[.32,1],[.5,.1],[.68,.7],[.78,.39],[.84,.85],[1,0]]) {
      streaks.addColorStop(u, 'rgba(255,255,255,'+a+')');
    }
    ctx.fillStyle = streaks;
    ctx.fillRect(256,0,256,256);
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'blur(6px)';
    ctx.fillStyle = '#fff4af';
    for (const x of [16,135]) for (const y of [16,135]) ctx.fillRect(x,y,105,105);
  });
  const positions=[], uvs=[], indices=[];
  function band(y, left, z, end, u) {
    const i = positions.length/3, dx = -.42*end - .73, dz = -3.76 + 1.33*end;
    positions.push(dx,.053,dz, dx+2.56,.053,dz, left+2.56,y,z, left,y,z);
    uvs.push(u,0, u+.5,0, u+.5,1, u,1);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  band(.053,-.73-.42*1.52,-3.76+1.33*1.52,3.62,0);
  band(2.12,-.73,-3.76,2.12,.5);
  band(3.08,-.73,-3.76,3.08,.5);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  const patch = new THREE.Mesh(geometry,
    new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, toneMapped:false}));
  patch.userData.noHit=true;
  parent.add(patch);
  return patch;
}

function makeMobile(parent, M) {
  const g = new THREE.Group();
  g.position.set(3.02,4.14,-3.48);
  for (const [x,len,r] of [[-.52,.81,.15],[0,1.08,.24],[.52,.62,.18]]) {
    addCylinder(g,.012,.012,len,6,M.cream,x,-len/2,0);
    const star = new THREE.Mesh(createStarGeometry(r,r*.54,.054,.012),x ? M.sun : M.coral);
    star.position.set(x,-len,0);
    star.rotation.y = .4;
    g.add(star);
  }
  parent.add(g);
  return g;
}

function makeMoonRug() {
  const map = makeCanvasTexture(768,768,ctx => {
    ctx.translate(384,384);
    function disc(x,y,r,color) {
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.arc(x,y,r,0,TAU);
      ctx.fill();
    }
    disc(0,0,384,'#594798');
    disc(0,0,367,'#ffcf76');
    disc(0,0,356,'#7662be');
    disc(0,0,278,'#584b9a');
    disc(0,0,266,'#494680');
    for(let i=0;i<24;i++) {
      ctx.rotate(TAU/24);
      disc(0,316,15,'#ffdf95');
      disc(7,311,14,'#7662be');
    }
    const rand = rng(17);
    for(let i=0;i<80;i++) {
      ctx.rotate(2.4);
      const y = Math.sqrt(rand())*242;
      disc(0,y,2+rand()*3,'#fff6dc');
      if(i%5===0) {
        ctx.fillRect(-12,y-1,24,2);
        ctx.fillRect(-1,y-12,2,24);
      }
    }
    ctx.resetTransform();
    weave(ctx, 768, 768, rand, 8);
  });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.63,.036,80),
    [new THREE.MeshLambertMaterial({color:0x594798}),new THREE.MeshLambertMaterial({map}),new THREE.MeshLambertMaterial({color:0x594798})]);
  return rug;
}
