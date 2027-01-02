import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

async function setup(t) {
  const hooks = registerHooks({resolve(name,ctx,next) {
    if (name==='three') return {url:new URL('../vendor/three.module.js',import.meta.url).href,shortCircuit:true};
    if (name.startsWith('three/addons/')) return {url:new URL('../vendor/'+name.slice(6),import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  const T = await import('three');
  const {createWindowWatch} = await import('../src/window-watch.js');
  const {buildPlaces} = await import('../src/places.js');
  const reduced = {matches:false};
  const gradient = {addColorStop(){}};
  const drawing = new Proxy({}, {get:()=>()=>gradient});
  globalThis.document = {createElement:()=>({getContext:()=>drawing})};
  globalThis.matchMedia = ()=>reduced;
  globalThis.window = {matchMedia:globalThis.matchMedia};
  t.after(()=>{
    hooks.deregister();
    delete globalThis.document;
    delete globalThis.matchMedia;
    delete globalThis.window;
  });
  const cat = {group:new T.Group(),state:'idle',restYaw:Math.PI,faceYaw(y){this.restYaw=y}};
  cat.group.position.set(.56,.026,-2.336);
  const room = {group:new T.Group()};
  const places = buildPlaces(room,{garden:new T.Group()});
  const life = {night:false,weather:'clear'};
  const watch = createWindowWatch({room,cat,life,places,reduced});
  const get = kind=>room.group.getObjectByName('WindowVisitor-'+kind);
  return {watch,get,cat,life,reduced,places};
}

test('Буквоша следит за птичкой в обе стороны. Полёт не меняет модель в саду',async t=>{
  const {watch,get,cat,places} = await setup(t);
  const previous = cat.gaze = {x:.15,y:.42};
  const origin = cat.group.position.clone();
  const source = places.details.bird;
  source.updateMatrixWorld(true);
  const before = source.children.map(part=>part.matrix.clone());
  assert.equal(watch.start(),'bird');
  const bird = get('bird'), mesh = bird.children[0];
  assert.ok(mesh.isInstancedMesh);
  const wing = source.children.findIndex(part=>part.name==='Wing');
  const wingPose = ()=>mesh.instanceMatrix.array.slice(wing*16,(wing+1)*16);
  watch.update(.48);
  assert.ok(cat.gaze.x<0 && cat.gaze.y<0);
  const first = wingPose();
  watch.update(1.05);
  assert.ok(cat.gaze.x>0);
  assert.notDeepEqual(wingPose(),first);
  watch.update(3.1);
  assert.ok(!watch.active && !bird.visible);
  assert.equal(cat.gaze,previous);
  assert.equal(cat.restYaw,Math.PI);
  assert.ok(cat.group.position.equals(origin));
  source.updateMatrixWorld(true);
  assert.deepEqual(source.children.map(part=>part.matrix),before);
  watch.start();
  assert.ok(bird.visible);
});

test('Ночью летит звезда, в дождь стекает капля. Новое действие перехватывает взгляд',async t=>{
  const {watch,get,cat,life} = await setup(t);
  life.night = true;
  assert.equal(watch.start(),'star');
  life.weather = 'rain';
  assert.equal(watch.start(),'drop');
  assert.ok(!get('star').visible);
  const drop = get('drop');
  watch.update(.5);
  const y = drop.position.y;
  watch.update(3);
  assert.ok(drop.position.y<y);
  const mouse = cat.gaze = {x:.5,y:.25};
  cat.faceYaw(1.1);
  cat.state='walk';
  watch.update(.02);
  assert.ok(!watch.active && !drop.visible);
  assert.equal(cat.gaze,mouse);
  assert.equal(cat.restYaw,1.1);
});

test('Уменьшенное движение оставляет одну позу без поворота героя',async t=>{
  const {watch,get,cat,reduced} = await setup(t);
  watch.start();
  watch.update(.55);
  reduced.matches = true;
  watch.update(.02);
  assert.ok(!watch.active);
  watch.start();
  const bird = get('bird');
  const pose = bird.position.clone();
  watch.update(2);
  assert.ok(bird.visible && bird.position.equals(pose));
  assert.equal(cat.gaze,undefined);
  assert.equal(cat.restYaw,Math.PI);
  watch.cancel();
  assert.ok(!bird.visible);
});
