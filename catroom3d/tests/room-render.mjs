import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createRenderDensity} from '../src/render-density.js';

test('Один рывок и пауза не меняют разрешение, 30 кадров/с остаются стабильными', () => {
  const d = createRenderDensity();
  for (let i=0; i<300; i++) d.sample(i === 40 ? 200 : 1000/30);
  assert.equal(d.cap, 1.5);
  d.reset();
  for (let i=0; i<39; i++) d.sample(50);
  d.sample(2000);
  for (let i=0; i<20; i++) d.sample(50);
  assert.equal(d.cap, 1.5);
});

test('При длительной просадке снижаем разрешение до 1, потом плавно восстанавливаем', () => {
  const d = createRenderDensity();
  const frames = (n,ms) => { for(let i=0; i<n; i++) d.sample(ms); };
  frames(44, 50);
  assert.equal(d.cap, 1.25);
  frames(440, 50);
  assert.equal(d.cap, 1);
  frames(330, 20);
  assert.equal(d.cap, 1);
  d.reset();
  frames(439, 20);
  assert.equal(d.cap, 1);
  frames(1, 20);
  assert.equal(d.cap, 1.25);
  frames(880, 20);
  assert.equal(d.cap, 1.5);
});

test('Повторяющийся декор сохраняет цвет, координаты, касания и движение родителя', async () => {
  const hooks = registerHooks({ resolve(name,ctx,next) {
    if(name === 'three') return {url:new URL('../vendor/three.module.js',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  try {
    const T = await import('three');
    const {batchDecor} = await import('../src/decor-batch.js');
    const group = new T.Group();
    group.position.set(1,2,-3);
    group.userData.interactive = 'water';
    const geo = new T.BoxGeometry();
    const mat = new T.MeshLambertMaterial();
    for(let i=0; i<5; i++) {
      const petal = new T.Mesh(geo,mat);
      petal.scale.set(0.65,0.5,0.4);
      petal.position.x = i;
      petal.rotation.y = 0.21;
      group.add(petal);
    }
    const button = new T.Mesh(geo,mat);
    button.userData.interactive = 'other';
    button.position.y = 3;
    group.add(button);
    const center = new T.Mesh(geo,mat.clone());
    center.position.y = -2;
    group.add(center);
    const ray = new T.Raycaster(new T.Vector3(4,2,4), new T.Vector3(0,0,-1));
    group.updateMatrixWorld(true);
    const distance = ray.intersectObject(group)[0].distance;
    batchDecor(group,geo);
    assert.equal(group.children.length,3);
    assert.ok(group.children.includes(button) && group.children.includes(center));
    const batch = group.children.find(child=>child.isInstancedMesh);
    assert.equal(batch.count,5);
    assert.notEqual(batch.material,mat);
    mat.color.setRGB(0.5, 0.6, 0.7);
    assert.ok(batch.material.color.equals(mat.color));
    group.updateMatrixWorld(true);
    const hit = ray.intersectObject(group)[0];
    assert.equal(hit.instanceId,3);
    assert.equal(hit.object.parent.userData.interactive,'water');
    assert.ok(Math.abs(distance-hit.distance)<1e-5);
    group.position.z += 1;
    group.updateMatrixWorld(true);
    assert.ok(Math.abs(distance-1-ray.intersectObject(group)[0].distance)<1e-5);
  } finally { hooks.deregister(); }
});
