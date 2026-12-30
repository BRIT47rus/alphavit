import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';

test('Буквоша V5 умывается, встаёт после сна и прерывает жест при движении', async t=>{
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three'||name.startsWith('three/addons/')){
      const file=name==='three'?'three.module.js':name.slice(6);
      return {url:new URL('../vendor/'+file,import.meta.url).href,shortCircuit:true};
    }
    return next(name,ctx);
  }});
  t.after(()=>hooks.deregister());
  // В Node подменяем только отрисовку текстур, риг и клипы настоящие.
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
  const T=await import('three');
  const cat=new Cat({shadowTexture:new T.Texture()});
  const path=new URL('../assets/models/cast/Bukwosha.glb',import.meta.url);
  cat._loader.loadAsync=async url=>cat._loader.parseAsync(Uint8Array.from(await readFile(url)).buffer,'');
  const model=await cat.loadModel(path);
  const frames=n=>{
    for(let i=0;i<n;i++)cat.update(1/60);
    cat.group.updateMatrixWorld(true);
  };
  const point=(name,y=0)=>model.getObjectByName(name).localToWorld(new T.Vector3(0,y,0));
  const paw=()=>cat._head.worldToLocal(point('WristL',.12));
  const cheek=()=>{
    const p=paw();
    assert.ok(p.x>.29 && p.x<.37 && p.y>.025 && p.y<.09 && p.z>.37 && p.z<.45);
    assert.ok(cat._squint>.7);
  };
  frames(30);
  const foot=point('FootL');
  cat.gesture('Wash');
  frames(45);cheek();
  frames(20);assert.ok(paw().y<-.1);
  frames(24);cheek();
  frames(88);assert.equal(cat._activeActionName,'Idle');
  cat.sleeping=true;frames(153);assert.equal(cat._activeActionName,'Sleep');
  cat.wake();cat.gesture('Stretch');frames(50);
  assert.ok(point('FootL').distanceTo(foot)<.001);
  assert.ok(point('WristL').y>point('WristR').y+.05);
  frames(44);
  assert.ok(point('WristR').y>point('WristL').y+.05);
  assert.ok(point('FootL').distanceTo(foot)<.001);
  cat.moveTo(0,2);frames(15);
  assert.equal(cat.habit,null);
  assert.equal(cat._activeActionName,'Run');
  frames(60);
  media.matches=true;
  for(const name of ['Wash','Stretch']){
    cat.gesture(name);frames(25);
    const frozen=paw();frames(30);
    assert.ok(paw().distanceTo(frozen)<.001);
    frames(40);assert.equal(cat._activeActionName,'Idle');
  }
  cat.dispose();
});
