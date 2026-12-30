import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Два мазка на петлю, один путь на весь слой. Текстура запекается один раз.
export function weave(ctx, width, height, random, step = 6) {
  ctx.save();
  const loops = new Path2D();
  for (let i = 0; i < width * height / (step * step); i++) {
    const x = random() * width, y = random() * height;
    const slant = (random() - .5) * step;
    loops.moveTo(x, y);
    loops.quadraticCurveTo(x + step * .12, y - step * .63, x + slant + step * .55, y - step);
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(57,30,18,.105)';
  ctx.lineWidth = step * .65;
  ctx.stroke(loops);
  ctx.translate(0, -step * .26);
  ctx.strokeStyle = 'rgba(255,255,248,.27)';
  ctx.lineWidth = step * .38;
  ctx.stroke(loops);
  ctx.restore();
}

// У однотонных частей общая геометрия, цвета записаны в вершинах.
// Тени, окрашиваемую ткань и подвижные детали оставляем снаружи группы.
export function joinPieces(group) {
  const pieces = group.children.map(mesh => {
    mesh.updateMatrix();
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrix);
    const count = geo.attributes.position.count;
    const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    const { r, g, b } = mesh.material.color;
    for (let i = 0; i < count; i++) colors.setXYZ(i, r, g, b);
    geo.setAttribute('color', colors);
    if (!geo.index) geo.setIndex(Array.from({ length: count }, (_, i) => i));
    return geo;
  });
  return new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshLambertMaterial({ vertexColors: true }));
}
