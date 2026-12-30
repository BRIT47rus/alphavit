import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';
import {bounds,furniture,route} from '../src/footpath.js';

test('Прятки V5 — подход к шкафчику, две лапки, один глазок, выход по касанию', async t=>{
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three'||name.startsWith('three/addons/')){
      const file=name==='three'?'three.module.js':name.slice(6);
      return {url:new URL('../vendor/'+file,import.meta.url).href,shortCircuit:true};
    }
    return next(name,ctx);
  }});
  t.after(()=>hooks.deregister());
  const media={matches:false};
  const context=new Proxy({}, {get:()=>()=>{}});
  const fake={self:globalThis,createImageBitmap:async()=>({}),matchMedia:()=>media,
    document:{createElement:()=>({getContext:()=>context})}};
  for(const [key,value] of Object.entries(fake)){
    const original=globalThis[key];
    globalThis[key]=value;
    t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original});
  }
  const {Cat}=await import('../src/cat.js');
  const {hidingPlaces,createPeekaboo}=await import('../src/peekaboo.js');
  const T=await import('three');
  const cat=new Cat({shadowTexture:new T.Texture()});
  const path=new URL('../assets/models/cast/Bukwosha.glb',import.meta.url);
  cat._loader.loadAsync=async url=>cat._loader.parseAsync(Uint8Array.from(await readFile(url)).buffer,'');
  const model=await cat.loadModel(path);
  t.after(()=>cat.dispose());

  const walls=furniture('hall').concat(bounds(-1.11,2.38,.63),bounds(1.68,-1.23,.63),
    bounds(-1.75,-2.15,.88),bounds(1.35,-2.62,.97),bounds(3.18,-1.42,.95));
  const [closet]=hidingPlaces;
  assert.deepEqual(route({x:-.05,z:.48},closet,walls),[{x:closet.x,z:closet.z}]);
  const peek=createPeekaboo(cat);
  const advance=n=>{
    for(let i=0;i<n;i++){cat.update(1/60);peek.update(1/60)}
    cat.group.updateMatrixWorld(true);
  };
  const point=(name,y=0)=>model.getObjectByName(name).localToWorld(new T.Vector3(0,y,0));
  const palm=side=>cat._head.worldToLocal(point('Wrist'+side,.12));
  const screenX=()=>{const p=point('Head');return p.x*Math.cos(.68)-p.z*Math.sin(.68)};
  const covered=()=>{
    for(const side of ['L','R']){
      const p=palm(side);
      assert.ok(Math.abs(Math.abs(p.x)-.23)<.03&&Math.abs(p.y-.1)<.03&&Math.abs(p.z-.5)<.03);
    }
    assert.ok(cat._lids.every(lid=>lid.mesh.visible));
  };
  for(const place of hidingPlaces){
    cat.group.position.set(place.x,.026,place.z);
    cat.group.scale.setScalar(1.21);
    cat.faceYaw(place.yaw);
    advance(48);
    const ground=point('FootL').y;
    assert.ok(peek.begin(place));
    advance(56);covered();
    const hidden=screenX();
    advance(40);
    assert.ok((screenX()-hidden)*place.side>.6);
    assert.ok(palm(place.side>0?'L':'R').x*place.side>.62);
    assert.ok(Math.abs(point('FootL').y-ground)<.01);
    advance(37);covered();
    advance(39);
    assert.ok(palm('L').x>.5&&palm('R').x<-.5);
    advance(70);
    assert.ok(!peek.active);
    assert.equal(cat._activeActionName,'Idle');
  }
  assert.equal(cat._clips.get('Sit').duration,3);
  const count=cat._actions.size;
  peek.begin(closet);advance(56);
  cat.moveTo(0,0);advance(12);peek.cancel();
  assert.ok(!peek.active);
  assert.equal(cat._activeActionName,'Run');
  assert.equal(cat._actions.size,count);
  cat.cancelWalk();media.matches=true;
  assert.ok(!peek.begin(closet));
});
