import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';

test('Буквоша V5 подставляет щёку под руку и возвращается в исходную позу клипа', async t => {
  const hooks = registerHooks({resolve(name, ctx, next) {
    if (name === 'three' || name.startsWith('three/addons/')) {
      const file = name === 'three' ? 'three.module.js' : name.slice(6);
      return {url: new URL('../vendor/' + file, import.meta.url).href, shortCircuit: true};
    }
    return next(name, ctx);
  }});
  t.after(() => hooks.deregister());
  const media = {matches: false};
  const context = new Proxy({}, {get: () => () => {}});
  const fake = {self: globalThis, createImageBitmap: async () => ({}), matchMedia: () => media,
    document: {createElement: () => ({getContext: () => context})}};
  for (const [key, value] of Object.entries(fake)) {
    const original = globalThis[key];
    globalThis[key] = value;
    t.after(() => { if (original === undefined) delete globalThis[key]; else globalThis[key] = original; });
  }
  const {Cat} = await import('../src/cat.js');
  const T = await import('three');
  const path = new URL('../assets/models/cast/Bukwosha.glb', import.meta.url);
  const glb = await readFile(path);
  // Сравниваем с тем же кадром Idle на втором экземпляре настоящей модели.
  const cat = new Cat({shadowTexture: new T.Texture()});
  const idle = new Cat({shadowTexture: new T.Texture()});
  assert.equal(cat.stroke(1), false);
  for (const kitten of [cat, idle]) {
    kitten._loader.loadAsync = () => kitten._loader.parseAsync(Uint8Array.from(glb).buffer, '');
    await kitten.loadModel(path);
    t.after(() => kitten.dispose());
  }
  idle.outdoors = true;
  const frames = count => {
    for (let i = 0; i < count; i++) {
      cat.update(1 / 60);
      idle.update(1 / 60);
    }
  };
  const rotation = (kitten, name) => kitten.model.getObjectByName(name).quaternion;
  const samePose = () => {
    for (const name of ['Head','Neck','EarL','EarR','Tail2','Tail3','Tail4','Tail5']) {
      assert.ok(rotation(cat, name).equals(rotation(idle, name)), name);
    }
  };
  const forehead = kitten => kitten.group.worldToLocal(kitten._head.localToWorld(new T.Vector3(0, .45, .35)));
  const pleased = () => {
    assert.ok(cat._lids.every(l => l.mesh.visible && l.mesh.material.opacity > .9));
    for (const face of cat._faces) assert.ok(face.morphTargetInfluences[face.morphTargetDictionary.Smile] > .8);
  };
  frames(30);
  cat.idleTime = 11.99;
  assert.equal(cat.stroke(NaN), false);
  for (const side of [-1, 1]) {
    assert.ok(cat.stroke(side));
    frames(16);
    assert.ok(cat.petting);
    assert.equal(cat._activeActionName, 'Idle');
    assert.ok(side * (forehead(cat).x - forehead(idle).x) > .09);
    const ear = side > 0 ? 'EarL' : 'EarR';
    assert.ok(rotation(cat, ear).angleTo(rotation(idle, ear)) > .15);
    assert.ok(rotation(cat, 'Tail5').angleTo(rotation(idle, 'Tail5')) > .02);
    assert.ok(rotation(cat, 'FootL').equals(rotation(idle, 'FootL')));
    pleased();
  }
  for (let i = 0; i < 80; i++) {
    assert.ok(cat.stroke(Math.sin(i)));
    frames(10);
  }
  assert.equal(cat.idleTime, 0);
  frames(16);
  assert.ok(cat.petting);
  frames(25);
  assert.equal(cat.petting, false);
  samePose();
  assert.deepEqual(cat._face.morphTargetInfluences, idle._face.morphTargetInfluences);
  media.matches = true;
  assert.ok(cat.stroke(1));
  frames(16);
  pleased();
  samePose();
  media.matches = false;
  cat.moveTo(0, 2);
  frames(1);
  assert.equal(cat.petting, false);
  assert.equal(cat.stroke(-1), false);
  assert.equal(cat._activeActionName, 'Run');
  cat.cancelWalk();
  cat.stroke(1);
  frames(12);
  const meal = cat.eat(.5);
  frames(1);
  assert.equal(cat.petting, false);
  assert.equal(cat.stroke(-1), false);
  assert.equal(cat._activeActionName, 'Eat');
  frames(35);
  assert.equal(await meal, true);
  cat.sleeping = true;
  assert.equal(cat.stroke(0), false);
  frames(150);
  assert.equal(cat._activeActionName, 'Sleep');
  cat.wake();
  cat.reactToTouch('ear');
  frames(5);
  assert.equal(cat._activeActionName, 'Curious');
  for(const part of ['ear','belly','tail','head']){
    cat.reactToTouch(part);
    frames(8);
    assert.ok(cat.stroke(.4));
    frames(5);
    assert.ok(cat.petting);
    assert.equal(cat.habit,null);
  }
  cat.gesture('Wash');
  frames(1);
  assert.equal(cat.petting,false);
  assert.equal(cat.stroke(0),false);
});
