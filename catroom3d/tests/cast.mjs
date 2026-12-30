import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';

test('Пять друзей V5 играют независимо, в кэше остаются две последние модели',async t=>{
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three')return {url:new URL('../vendor/three.module.js',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  const media={matches:false};
  const requests=[];
  const fake={Image:class {},document:{createElementNS:()=>new EventTarget()},
    matchMedia:()=>media,fetch:async(url,{signal})=>{
      requests.push({url,signal});
      return new Response(await readFile(url,{signal}));
    }};
  for(const [key,value] of Object.entries(fake)){
    const original=globalThis[key];
    globalThis[key]=value;
    t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original});
  }
  t.after(()=>hooks.deregister());
  const T=await import('three');
  const {friend,friendPortrait}=await import('../src/cast.js');
  const scene=new T.Scene();
  const cameo=friend('owl',{flat:true});
  assert.equal(requests.length,0);
  const late=cameo.promote();cameo.dispose();await late;
  assert(requests[0].signal.aborted);assert(!cameo.live);
  for(const kind of ['hare','pup','squirrel','penguin','owl']){
    const image=await readFile(new URL(friendPortrait(kind)));
    assert.equal(image.toString('ascii',8,12),'WEBP');
    const a=friend(kind,{flat:true}),b=friend(kind,{flat:true});
    const before=requests.length;
    scene.add(a.root,b.root);
    await Promise.all([a.promote(),b.promote()]);
    assert(a.live&&b.live);assert.equal(requests.length,before+1);
    const model=a.root.children.at(-1),other=b.root.children.at(-1);
    const ball=model.getObjectByProperty('name',a.root.name+'Ball');
    assert.notEqual(model,other);
    model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model,true);
    assert(Math.abs(bounds.min.y)<.02,kind);
    assert(bounds.max.y>1.45&&bounds.max.y<1.96,kind);
    for(const clip of ['Idle','Hello','Joy','Jump','Hug','Laugh','Curious','Proud','Sit','Walk',
      'Run','Surprise','Hop','Worried','Upset','Shy','Catch']){
      a.play(clip);
      for(let i=0;i<15;i++)a.pose(1/12);
      model.updateMatrixWorld(true);
      model.traverse(n=>{
        assert(n.matrixWorld.elements.every(Number.isFinite),n.name);
        if(n.name.endsWith('Ball'))assert.equal(n.visible,clip==='Catch');
      });
    }
    assert(ball);
    assert.equal(other.getObjectByName(ball.name).visible,false);
    media.matches=true;a.play('Jump');a.pose(.1);
    model.updateMatrixWorld(true);
    const pose=new T.Box3().setFromObject(model,true);
    a.pose(.5);model.updateMatrixWorld(true);
    assert(pose.equals(new T.Box3().setFromObject(model,true)));
    media.matches=false;a.dispose();b.dispose();
    assert.equal(scene.children.length,0);
    const again=friend(kind,{flat:true});await again.promote();
    assert.equal(requests.length,before+1);again.dispose();
  }
  const evicted=friend('hare',{flat:true}),count=requests.length;
  await evicted.promote();assert.equal(requests.length,count+1);evicted.dispose();
});
