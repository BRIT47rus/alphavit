import * as THREE from 'three';
import { friendPortrait } from './cast.js';
import { joinPieces } from './soft-decor.js';

// Одна фотография друзей из тех же портретов, что у читателя. До загрузки
// обоих снимков (или при ошибке сети) на стене не остаётся пустой рамы.
export function friendsPhoto(M) {
  const frame = new THREE.Group();
  frame.rotation.y = Math.PI / 2;
  frame.position.set(-3.896, 2.85, 2.62);
  frame.visible = false;
  const loader = new THREE.ImageLoader();
  Promise.all(['pup', 'hare'].map(kind => loader.loadAsync(friendPortrait(kind)))).then(([pup, hare]) => {
    const canvas = document.createElement('canvas');
    canvas.width = 328;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = M.sky.color.getStyle();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = M.leafLight.color.getStyle();
    ctx.beginPath();
    ctx.ellipse(175, 207, 240, 98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(pup, -56, 6, 259, 259);
    ctx.drawImage(hare, 106, 0, 251, 251);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const mount = new THREE.Group();
    mount.add(new THREE.Mesh(new THREE.BoxGeometry(1.59, 1.04, .065), M.wood));
    const paper = new THREE.Mesh(new THREE.BoxGeometry(1.49, .94, .018), M.cream);
    paper.position.z = .034;
    mount.add(paper);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .8), new THREE.MeshLambertMaterial({ map }));
    photo.position.z = .045;
    frame.add(joinPieces(mount), photo);
  }).catch(() => {});
  return frame;
}

// Нитки, плетёная корзинка и стопка книг опираются на крышу шкафа.
export function sewingBasket(M) {
  const parts = new THREE.Group();
  const hoop = new THREE.TorusGeometry(1, .07, 4, 16);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const box = new THREE.BoxGeometry();
  function put(geometry, material, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parts.add(mesh);
    return mesh;
  }
  put(new THREE.CylinderGeometry(.31, .245, .23, 16), M.wood, -.264, .115, 0, 1, 1, .82);
  for (let i = 0; i < 5; i++) {
    const r = .255 + i * .014;
    put(hoop, M.woodLight, -.264, .019 + i * .052, 0, r, r * .82, r).rotation.x = Math.PI / 2;
  }
  for (const [x, y, z, color, thread, slant] of [
    [-.265, .322, -.09, M.sunDark, M.sun, -.51],
    [-.409, .272, .067, M.coralDark, M.pink, .54],
    [-.127, .265, .083, M.mintDark, M.mint, -.33],
  ]) {
    put(ball, color, x, y, z, .137, .137, .137);
    for (const offset of [-.04, 0, .04]) {
      const r = Math.sqrt(.137 ** 2 - offset ** 2);
      const loop = put(hoop, thread, x - Math.sin(slant) * offset, y + Math.cos(slant) * offset, z, r, r, r);
      loop.rotation.set(Math.PI / 2, 0, slant, 'ZXY');
    }
  }
  for (const [i, color] of [M.sky, M.coralDark, M.sun].entries()) {
    const x = .357 - i * .02, y = .043 + i * .087;
    put(box, color, x, y, 0, .49, .086, .34);
    put(box, M.cream, x, y, .011, .462, .05, .331);
  }
  return joinPieces(parts);
}
