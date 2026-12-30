import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';
import {Group, Vector3} from '../vendor/three.module.js';
import {createBallOffer, offerDistance} from '../src/offer-ball.js';

test('Отмена при подъёме, переносе и выкатывании точно возвращает исходную позу мяча', () => {
  const cat = {group:new Group(), motion:new Group(), restYaw:.58};
  cat.group.add(cat.motion);
  const ball = new Group();
  ball.position.set(1.34,.36,1.86);
  ball.rotation.set(.23,.18,-.34);
  const start = ball.clone();
  const offer = createBallOffer(cat, {ball,stop(){}});
  ball.visible = false;
  assert.equal(offer.begin(), false);
  ball.visible = true;
  for (const [lift,roll] of [[.28,0],[.7,0],[.7,.19],[.7,.79]]) {
    assert.ok(offer.begin());
    assert.ok(!offer.begin() && !offer.present());
    offer.update(lift);
    if (roll) {
      assert.ok(offer.present());
      assert.ok(!offer.present());
      offer.update(roll);
    }
    assert.ok(offer.active && !offer.delivered);
    assert.ok(!ball.position.equals(start.position));
    offer.cancel();
    offer.cancel();
    offer.update(2);
    assert.ok(!offer.active && !offer.delivered);
    assert.ok(ball.position.equals(start.position));
    assert.ok(ball.quaternion.equals(start.quaternion));
    assert.ok(ball.scale.equals(start.scale));
    assert.equal(cat.hug + cat.reach, 0);
  }
});

test('Буквоша V5 несёт мяч двумя лапками и катит его в направлении ребёнка', async t => {
  const hooks = registerHooks({resolve(name,ctx,next) {
    if (name==='three' || name.startsWith('three/addons/')) {
      const file = name==='three' ? 'three.module.js' : name.slice(6);
      return {url:new URL('../vendor/'+file,import.meta.url).href,shortCircuit:true};
    }
    return next(name,ctx);
  }});
  t.after(()=>hooks.deregister());
  const context = new Proxy({}, {get:()=>()=>{}});
  const fake = {self:globalThis, createImageBitmap:async()=>({}), matchMedia:()=>({matches:false}),
    document:{createElement:()=>({getContext:()=>context})}};
  for (const [key,value] of Object.entries(fake)) {
    const original = globalThis[key];
    globalThis[key] = value;
    t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original});
  }
  const {Cat} = await import('../src/cat.js');
  const {makeToy} = await import('../src/garden.js');
  const {Texture} = await import('three');
  const cat = new Cat({shadowTexture:new Texture()});
  t.after(()=>cat.dispose());
  cat._loader.loadAsync = async url=>cat._loader.parseAsync(Uint8Array.from(await readFile(url)).buffer,'');
  const model = await cat.loadModel(new URL('../assets/models/cast/Bukwosha.glb',import.meta.url));
  const rolling = makeToy(new Group()), {ball} = rolling;
  const offer = createBallOffer(cat,rolling);
  function frames(count) {
    for (let i=0;i<count;i++) {
      cat.update(1/60);
      offer.update(1/60);
      assert.ok(ball.position.y >= .36 - 1e-6);
    }
  }
  for (const [scale,type] of [[1.12,'ball'],[1.21,'yarn']]) {
    rolling.reset(type);
    cat.group.scale.setScalar(scale);
    cat.group.position.set(1.34,.026,1.13);
    cat.faceYaw(0);
    frames(60);
    const rotation = ball.quaternion.clone();
    assert.ok(offer.begin());
    frames(36);
    const yaw = .56;
    const walk = cat.moveTo(-.15,.88,{speed:1.55,faceYaw:yaw});
    for (let i=0;i<60;i++) {
      frames(1);
      for (const wrist of ['WristL','WristR']) {
        const pad = model.getObjectByName(wrist).localToWorld(new Vector3(0,.113,0));
        const distance = pad.distanceTo(ball.position);
        assert.ok(distance>.18 && distance<.36);
      }
    }
    assert.ok(await walk);
    assert.ok(offer.present());
    frames(31);
    const near = ball.position.clone();
    assert.equal(near.y,.36);
    frames(20);
    const far = ball.position.clone();
    frames(24);
    assert.ok(!offer.active && offer.delivered);
    assert.ok(far.distanceTo(near)>far.distanceTo(ball.position));
    const expected = new Vector3(-.15 + offerDistance*Math.sin(yaw), .36, .88 + offerDistance*Math.cos(yaw));
    assert.ok(expected.distanceTo(ball.position)<1e-6);
    assert.ok(ball.quaternion.angleTo(rotation)>2);
    assert.equal(cat.hug+cat.reach,0);
    offer.cancel();
    rolling.update(1/60);
    assert.ok(expected.distanceTo(ball.position)<1e-6);
  }
});
