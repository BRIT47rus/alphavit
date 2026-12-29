import * as THREE from 'three';
import { batchDecor } from './decor-batch.js';

/**
 * Уютная квадратная комната-диорама.
 * Всё построено из примитивов и процедурных CanvasTexture — внешних картинок нет.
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

/** Вертикальная панель со скруглёнными углами (для пледа, занавесок и т.п.). */
function roundedPanelGeometry(width, height, radius, depth, bevel = 0.02) {
  const b = Math.max(0, Math.min(bevel, depth / 2 - 0.002));
  const shape = roundedRectShape(width - b * 2, height - b * 2, Math.max(0.005, radius - b));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - b * 2),
    steps: 1,
    curveSegments: 5,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.translate(0, 0, depth / 2 - (depth - b * 2) / 2 - b);
  geo.computeBoundingBox();
  geo.translate(0, 0, -geo.boundingBox.min.z);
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

/* ------------------------------------------------------------------ */
/*  Текстуры комнаты                                                   */
/* ------------------------------------------------------------------ */

function makeFloorTexture() {
  const texture = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = rng(2024);
    const cols = 4;
    const rowH = h / 4;
    const cw = w / cols;
    const colors = ['#eba66b', '#e69d62', '#f0ad73', '#e8a066'];
    const offsets = [0, 64, 32, 96];
    ctx.fillStyle = '#d8935b';
    ctx.fillRect(0, 0, w, h);

    const fillWrapped = (x, y, pw, ph, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, pw, ph);
      if (x + pw > w) ctx.fillRect(x - w, y, pw, ph);
    };

    for (let row = 0; row < 4; row += 1) {
      const off = offsets[row];
      for (let k = 0; k < cols; k += 1) {
        const x = off + k * cw;
        fillWrapped(x, row * rowH, cw, rowH, colors[(row * 3 + k) % colors.length]);
        // Тёмный шов между досками (с переносом на соседнюю сторону тайла).
        fillWrapped(x, row * rowH, 3, rowH, 'rgba(128, 76, 44, 0.42)');
        fillWrapped(x + 3, row * rowH + 2, cw - 6, 2, 'rgba(255, 238, 210, 0.24)');
        // Волокна древесины.
        for (let g = 0; g < 4; g += 1) {
          const gx = x + 14 + rand() * (cw - 30);
          const gy = row * rowH + 18 + rand() * (rowH - 34);
          const glen = 18 + rand() * 34;
          fillWrapped(gx, gy, glen, 1.6, 'rgba(148, 87, 49, 0.16)');
        }
        // Сучек.
        if ((row + k) % 3 === 0) {
          const kx = x + cw * (0.3 + rand() * 0.4);
          const ky = row * rowH + rowH * (0.3 + rand() * 0.4);
          ctx.strokeStyle = 'rgba(140, 82, 48, 0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 10, 5, 0.2, 0, TAU);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(118, 68, 39, 0.34)';
      ctx.fillRect(0, row * rowH, w, 3);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  return texture;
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
  const texture = makeCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e8cfa4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(166, 124, 76, 0.55)';
    ctx.lineWidth = 5;
    for (let i = -h; i < w + h; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 4);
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

  const curtainShape = new THREE.Shape();
  const curtainPts = [
    [-0.3, 0], [0.3, 0], [0.275, -0.55], [0.2, -1.15], [0.1, -1.52],
    [0.2, -1.8], [0.27, -2.08], [-0.27, -2.08], [-0.2, -1.8],
    [-0.1, -1.52], [-0.2, -1.15], [-0.275, -0.55],
  ];
  curtainPts.forEach(([x, y], i) => (i === 0 ? curtainShape.moveTo(x, y) : curtainShape.lineTo(x, y)));
  curtainShape.closePath();
  const curtainGeo = new THREE.ExtrudeGeometry(curtainShape, {
    depth: 0.055,
    steps: 1,
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  curtainGeo.translate(0, 0, -0.0275);

  [-1, 1].forEach((side) => {
    const curtain = new THREE.Mesh(curtainGeo, M.coral);
    curtain.position.set(WX + side * 1.32, 3.6, -3.72);
    windowGroup.add(curtain);

    const tie = addBox(windowGroup, 0.3, 0.07, 0.115, M.sun, WX + side * 1.32, 3.6 - 1.52, -3.675);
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
  const secondHand = createClock(group, M, -3.89, 3.02, 0.72);
  createShelf(group, M, -3.7, 2.34, -2.18);
  batchDecor(group, unitBox);
  batchDecor(windowGroup, unitBox);

  // --- Растение в левом дальнем углу ---------------------------------
  createSnakePlant(group, M, shadowMaterial, -3.32, 0.013, -2.52);

  // --- Ковёр, лежанка, кошачий комплекс, миска -----------------------
  const rug = createRug(group, M, ROOM_LAYOUT.rug);
  const moonRug = makeMoonRug();
  moonRug.position.copy(rug.position);
  moonRug.position.y = .021;
  group.add(moonRug);
  const mobile = makeMobile(group, M);
  const sun = makeSunbeam(group);
  const lilac = new THREE.MeshLambertMaterial({color:0x967ad8});
  const bed = createBed(group, M, shadowMaterial, ROOM_LAYOUT.bed);
  createCatTree(group, M, shadowMaterial);
  const bowl = createBowl(group, M, shadowMaterial, ROOM_LAYOUT.bowl);

  const paints={wall:M.wall,panel:M.wainscot,floor:floorMaterial,curtains:M.coral.clone(),rug:M.mint.clone(),bed:M.mint.clone()};
  windowGroup.traverse(n=>{if(n.material===M.coral)n.material=paints.curtains});
  rug.traverse(n=>{if(n.material===M.mint)n.material=paints.rug});
  bed.traverse(n=>{if(n.material===M.mint)n.material=paints.bed});
  function update(dt, time) {
    bowl.update(dt);
    mobile.rotation.z = Math.sin(time * 1.25) * .055;
    sun.material.opacity = .29 + Math.cos(time * .65) * .025;
    // Секундная стрелка часов бежит по кругу.
    secondHand.rotation.z = Math.PI / 2 - time * (TAU / 60);
  }

  return {
    group,
    layout: ROOM_LAYOUT,paints,skyMaterial,sun,bed,carpets:[rug,moonRug],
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
  makeHand(0.05, 0.2, M.dark, -Math.PI * 0.35, 0.082); // часовой
  makeHand(0.04, 0.29, M.dark, Math.PI * 0.35, 0.088); // минутный

  const secondHand = makeHand(0.018, 0.32, M.coralDark, 0, 0.096);
  addSphere(g, 0.048, M.sun, 0, 0, 0.1, 1, 1, 0.6, 12, 8);

  parent.add(g);
  return secondHand;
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
  return g;
}

function createRug(parent, M, rug) {
  const g = new THREE.Group();
  g.name = 'Rug';
  g.position.set(rug.x, 0, rug.z);

  addCylinder(g, rug.radius - 0.02, rug.radius + 0.04, 0.032, 64, M.coral, 0, 0.017, 0);

  const addDisc = (radius, material, y) => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), material);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = y;
    g.add(disc);
  };
  addDisc(2.42, M.cream, 0.035);
  addDisc(2.08, M.mint, 0.0375);
  addDisc(1.48, M.coral, 0.04);
  addDisc(0.84, M.cream, 0.0425);

  // Круглые «пуговки» на кольцах.
  const dotGeo = new THREE.CircleGeometry(0.062, 12);
  const dotMats = [M.cream, M.sun];
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU;
    const dot = new THREE.Mesh(dotGeo, i % 2 ? dotMats[0] : dotMats[1]);
    dot.rotation.x = -Math.PI / 2;
    dot.rotation.z = a;
    dot.position.set(Math.cos(a) * 1.78, 0.045, Math.sin(a) * 1.78);
    g.add(dot);
  }
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU + 0.2;
    const dot = new THREE.Mesh(dotGeo, M.coralDark);
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(Math.cos(a) * 2.25, 0.043, Math.sin(a) * 2.25);
    dot.scale.setScalar(0.72);
    g.add(dot);
  }

  // Пушистая бахрома по краю.
  const tasselGeo = new THREE.SphereGeometry(0.058, 8, 6);
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * TAU;
    const tassel = new THREE.Mesh(tasselGeo, M.cream);
    tassel.position.set(Math.cos(a) * 2.65, 0.034, Math.sin(a) * 2.65);
    g.add(tassel);
  }
  batchDecor(g, dotGeo);
  batchDecor(g, tasselGeo);

  parent.add(g);
  return g;
}

function createBed(parent, M, shadowMaterial, bed) {
  const g = new THREE.Group();
  g.name = 'Bed';
  g.position.set(bed.x, 0, bed.z);

  g.add(makeShadowPlane(shadowMaterial, 2.55, 3.4, 0.055, 0.72));

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 36), M.mintDark);
  base.scale.set(0.9, 1, 1.34);
  base.position.y = 0.15;
  g.add(base);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 36), M.cream);
  cushion.scale.set(0.72, 1, 1.06);
  cushion.position.y = 0.39;
  g.add(cushion);

  const bolster = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 12, 44), M.mint);
  bolster.rotation.x = Math.PI / 2;
  bolster.scale.set(0.8, 1.16, 1);
  bolster.position.y = 0.44;
  g.add(bolster);

  // Плед: верхняя часть на подушке + свисающий край.
  addSlab(g, 1.04, 1.02, 0.17, 0.055, M.coral, M.coralDark, 0, 0.49, 0.64, 0.022);
  [-0.27, 0.27].forEach((sx) => {
    addBox(g, 0.11, 0.016, 1.02, M.cream, sx, 0.548, 0.64);
  });
  const flap = new THREE.Mesh(roundedPanelGeometry(1.04, 0.48, 0.12, 0.055, 0.02), [M.coral, M.coralDark]);
  flap.position.set(0, 0.43, 1.12);
  g.add(flap);
  [-0.27, 0.27].forEach((sx) => {
    addBox(g, 0.11, 0.42, 0.016, M.cream, sx, 0.42, 1.18);
  });
  [-0.42, -0.21, 0, 0.21, 0.42].forEach((sx) => {
    addSphere(g, 0.042, M.cream, sx, 0.185, 1.18, 1, 1.25, 1, 8, 6);
  });

  // Звёздочка-подушка.
  const star = new THREE.Mesh(createStarGeometry(0.25, 0.115, 0.09, 0.03), M.sun);
  star.position.set(-0.16, 0.63, -0.2);
  star.rotation.set(-0.95, 0.12, 0.35);
  g.add(star);

  parent.add(g);
  return g;
}

function createCatTree(parent, M, shadowMaterial) {
  const g = new THREE.Group();
  g.name = 'CatTree';
  g.position.set(3.28, 0, -3.14);

  g.add(makeShadowPlane(shadowMaterial, 2.05, 2.05, 0.022, 0.58));

  const ropeMat = new THREE.MeshLambertMaterial({ map: makeRopeTexture(), color: 0xffffff });

  // Основание и домик.
  addCylinder(g, 0.66, 0.71, 0.12, 24, M.woodLight, 0, 0.06, 0);
  addBox(g, 0.8, 0.7, 0.72, M.mint, 0, 0.47, 0);
  addBox(g, 0.86, 0.06, 0.78, M.mintDark, 0, 0.84, 0);
  addBox(g, 0.82, 0.05, 0.74, M.cream, 0, 0.125, 0);

  // Входы в домик: спереди (+Z) и сбоку (+X), чтобы было видно с любого ракурса.
  const holeFront = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), M.dark);
  holeFront.position.set(0, 0.47, 0.366);
  g.add(holeFront);
  const rimFront = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.034, 8, 24), M.cream);
  rimFront.position.set(0, 0.47, 0.374);
  g.add(rimFront);

  const holeSide = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), M.dark);
  holeSide.rotation.y = Math.PI / 2;
  holeSide.position.set(0.406, 0.47, 0);
  g.add(holeSide);
  const rimSide = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 24), M.cream);
  rimSide.rotation.y = Math.PI / 2;
  rimSide.position.set(0.414, 0.47, 0);
  g.add(rimSide);

  // Первая площадка на верёвочной стойке.
  addCylinder(g, 0.1, 0.1, 0.62, 12, ropeMat, 0.02, 1.15, -0.1);
  addCylinder(g, 0.7, 0.7, 0.12, 28, M.woodLight, 0.02, 1.5, -0.1);
  addCylinder(g, 0.55, 0.58, 0.055, 28, M.coral, 0.02, 1.588, -0.1);

  // Вторая площадка-лежанка наверху.
  addCylinder(g, 0.1, 0.1, 0.68, 12, ropeMat, 0.22, 1.96, -0.08);
  addCylinder(g, 0.52, 0.52, 0.11, 28, M.woodLight, 0.22, 2.33, -0.08);
  addCylinder(g, 0.39, 0.42, 0.06, 24, M.cream, 0.22, 2.415, -0.08);
  const topBolster = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.082, 9, 30), M.pink);
  topBolster.rotation.x = Math.PI / 2;
  topBolster.position.set(0.22, 2.455, -0.08);
  g.add(topBolster);

  // Игрушка-помпон на верёвочке.
  const toyTop = new THREE.Vector3(-0.5, 1.45, 0.2);
  const toyBottom = new THREE.Vector3(-0.5, 0.93, 0.2);
  const string = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([toyTop, toyBottom]),
    new THREE.LineBasicMaterial({ color: 0xfff3df }),
  );
  g.add(string);
  addSphere(g, 0.1, M.sun, toyBottom.x, toyBottom.y - 0.07, toyBottom.z, 1, 1, 1, 12, 10);

  parent.add(g);
  return g;
}

function createBowl(parent, M, shadowMaterial, bowlPos) {
  const g = new THREE.Group();
  g.name = 'Bowl';
  g.position.set(bowlPos.x, 0, bowlPos.z);

  // Коврик-подложка.
  addSlab(g, 1.95, 1.6, 0.34, 0.05, M.mint, M.mintDark, 0, 0.012, 0, 0.018);
  addBox(g, 1.36, 0.012, 0.055, M.cream, 0, 0.063, -0.5);
  addBox(g, 1.36, 0.012, 0.055, M.cream, 0, 0.063, 0.5);
  g.add(makeShadowPlane(shadowMaterial, 1.95, 1.8, 0.067, 0.6));

  const bounceRoot = new THREE.Group();
  const REST_Y = 0.064;
  bounceRoot.position.y = REST_Y;
  g.add(bounceRoot);

  const profile = [
    [0.05, 0], [0.28, 0.015], [0.5, 0.075], [0.64, 0.21], [0.72, 0.37], [0.725, 0.43],
  ].map(([r, h]) => new THREE.Vector2(r, h));
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 36),
    new THREE.MeshLambertMaterial({ color: 0x62bcae, side: THREE.DoubleSide }),
  );
  bounceRoot.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.704,.027,8,48), M.cream);
  band.rotation.x = Math.PI / 2;
  band.position.y = .325;
  bounceRoot.add(band);

  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshLambertMaterial({ color: 0xecd2a8 }));
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.385;
  bounceRoot.add(fill);

  // Лёгкая внутренняя тень у бортика, чтобы миска читалась объёмной.
  const innerShade = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.635, 32),
    new THREE.MeshBasicMaterial({ color: 0x9b6b45, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  innerShade.rotation.x = -Math.PI / 2;
  innerShade.position.y = 0.39;
  bounceRoot.add(innerShade);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.715, 0.062, 10, 40), M.cream);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.435;
  bounceRoot.add(rim);

  // Лапка на боку миски — маленькая деталь для узнаваемости.
  const pawMat = M.cream;
  const paw = new THREE.Group();
  paw.position.set(0, 0.235, 0.655);
  paw.rotation.x = -0.2;
  addSphere(paw, 0.07, pawMat, 0, 0, 0, 1.15, 0.85, 0.3, 12, 8);
  [-0.1, -0.035, 0.035, 0.1].forEach((px, i) => {
    addSphere(paw, 0.033, pawMat, px, 0.095 - Math.abs(i - 1.5) * 0.01, -0.022 + Math.abs(px) * 0.12, 1, 1.15, 0.3, 10, 6);
  });
  bounceRoot.add(paw);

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
  const leafAngles = [
    [0, 0, 0.15], [0.9, 0.15, 0.18], [1.8, -0.1, 0.14], [2.7, 0.12, 0.17], [3.6, -0.12, 0.15], [4.5, 0.1, 0.16],
  ];
  leafAngles.forEach(([angle, lean, len], i) => {
    const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, len, 4, 8), i % 2 ? M.leaf : M.leafLight);
    leaf.position.set(Math.sin(angle) * 0.055, 0.3, Math.cos(angle) * 0.055);
    leaf.rotation.set(Math.cos(angle) * lean * 1.4, 0, -Math.sin(angle) * lean * 1.4);
    g.add(leaf);
  });
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.pink);
  bud.position.set(0, 0.41, 0);
  g.add(bud);
  g.scale.setScalar(scale);
  return g;
}

function makeSunbeam(parent) {
  const map = makeCanvasTexture(512,512,ctx => {
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = '#fff6b8';
    for (const x of [38,268]) for (const y of [38,268]) ctx.fillRect(x,y,206,206);
  });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(2.8,3.8),
    new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false}));
  patch.rotation.order = 'YXZ';
  patch.rotation.set(-Math.PI/2,-.32,0);
  patch.position.set(.04,.052,-1.77);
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
  });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.63,.036,80),
    [new THREE.MeshLambertMaterial({color:0x594798}),new THREE.MeshLambertMaterial({map}),new THREE.MeshLambertMaterial({color:0x594798})]);
  return rug;
}
