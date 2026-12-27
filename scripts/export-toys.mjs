// Node 24. From AlphabetKids, run node scripts/export-toys.mjs <output-directory>
import { registerHooks } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const path = resolve(process.argv[2]);
mkdirSync(path, { recursive: true });
const inRoom = name => pathToFileURL(resolve('catroom3d/src', name)).href;
registerHooks({resolve(name, ctx, next) {
  return name === 'three' ? {url: inRoom('../vendor/three.module.js'), shortCircuit: true} : next(name,ctx);
}});
// Capture each canvas inscription as vector text for Blender.
globalThis.document = {createElement() {
  const canvas = { getContext: () => ({ fillText(value) { canvas.caption = value; } }) };
  return canvas;
}};
const { cards } = await import(inRoom('post.js'));
const { createToy } = await import(inRoom('toymaker.js'));
const geometry = {}, toys = {};
for (const { id, model } of cards) {
  const toy = createToy(model);
  toy.pose(0,0,0);
  toy.root.updateMatrixWorld(true);
  const items = [];
  toy.root.traverseVisible(obj => {
    if (!obj.isMesh) return;
    const g = obj.geometry;
    const pos = g.getAttribute('position');
    const idx = g.getIndex();
    geometry[g.id] ??= {
      verts: [...pos.array],
      idx: idx ? [...idx.array] : Array.from({length:pos.count},(_,i)=>i),
    };
    items.push({ g: g.id, matrix: obj.matrixWorld.toArray(), rgb: obj.material.color.toArray(),
      text: obj.material.map?.image?.caption });
  });
  if (!items.length) throw Error('Empty reward ' + id);
  toys[id] = items;
}
writeFileSync(join(path, 'toys.json'), JSON.stringify({geometry,toys}));
console.log(Object.keys(toys).length, 'models,', Object.keys(geometry).length, 'geometries');
