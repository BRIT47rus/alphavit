import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {curtainGone,enterByDoor,takeStep,welcomeSteps} from '../src/arrival.js';
import {greeting} from '../src/pet-memory.js';
import {clear,furniture,bounds,route,nearest,distance} from '../src/footpath.js';

test('От двери к ковру вокруг кубиков. Занятый проход, целевые ссылки и уменьшенное движение',()=>{
  const walls=[...furniture('hall'),bounds(-1.75,-2.15,.77)];
  const cat={state:'idle',group:{position:{x:-.05,z:.48}},moveTo(x,z,options){
    assert.ok(options.autonomous);
    assert.ok(clear(this.group.position,{x,z},walls));
    this.group.position={x,z};
  }};
  const walk={visitPath:(to,from)=>distance(nearest(to,walls),to)>.001?[]:route(from,to,walls)};
  const start={...cat.group.position};
  assert.deepEqual(enterByDoor(cat,walk,'?mail=garden',false),[]);
  assert.deepEqual(enterByDoor(cat,walk,'?cinema=1',false),[]);
  assert.deepEqual(enterByDoor(cat,walk,'',true),[]);
  assert.deepEqual(cat.group.position,start);
  const steps=enterByDoor(cat,walk,'',false);
  assert.ok(steps.length>=2);
  const door={...cat.group.position};
  assert.ok(door.z<-3&&Math.abs(door.x+2.03)<.55);
  while(steps.length)takeStep(steps,cat,walk,false);
  assert.deepEqual(cat.group.position,start);
  walls.push(bounds(door.x,door.z,.63));
  assert.deepEqual(enterByDoor(cat,walk,'',false),[]);
  assert.deepEqual(cat.group.position,start);
});

test('Реплика ждёт исчезновения загрузчика. Вечная анимация внутри не блокирует встречу',async()=>{
  let end,visible=false;
  const fade={transitionProperty:'opacity',finished:new Promise(done=>{end=done})};
  const bounce={finished:new Promise(()=>{})};
  const shown=curtainGone({getAnimations:()=>[fade,bounce]}).then(()=>{visible=true});
  await Promise.resolve();
  assert.equal(visible,false);
  end();await shown;
  assert.equal(visible,true);
  await curtainGone({getAnimations:()=>[{transitionProperty:'visibility',finished:Promise.reject(new Error('cancel'))}]});
  await curtainGone({});
});

test('Первое знакомство, возвращение и целевые ссылки в комнату',()=>{
  assert.deepEqual(welcomeSteps(greeting({},{})),['notice']);
  const familiar=greeting({},{day:'2026-12-29'},new Date(2026,11,29)).familiar;
  assert.deepEqual(welcomeSteps({familiar}),['hello','notice']);
  assert.deepEqual(welcomeSteps({familiar,parcel:true}),['hello','hug','post','notice']);
  assert.deepEqual(welcomeSteps({familiar,garden:true,parcel:true}),['hello','hug','window','notice']);
  assert.deepEqual(welcomeSteps({familiar,garden:true,reduced:true}),['notice']);
  for(const search of ['?mail=garden-quest','?garden&pond','?shelf','?tree','?gifts','?adventure=album','?art','?drawing']){
    assert.deepEqual(welcomeSteps({search,familiar,garden:true}),[]);
  }
});

test('Подсказка про посылки одноразовая, по профилям и без распаковки',async()=>{
  const storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  globalThis.document={cookie:'bukwosha_post=study'};
  const {newParcelWaiting,rememberParcels,unopened}=await import('../src/site-post.js');
  const {syncGameProfile,write}=await import('../src/book.js');
  const {adventureKey}=await import('../src/map-friends.js');
  try{
    assert(newParcelWaiting());
    rememberParcels();
    assert(!newParcelWaiting());
    assert.deepEqual(unopened(),['study']);
    const visit={garden:{found:5,results:Array(6).fill('solo')}};
    write(adventureKey,visit);assert(newParcelWaiting());
    rememberParcels();assert(!newParcelWaiting());
    assert.deepEqual(unopened(),['study','garden-quest']);
    storage.set('bukwosha_family','2');
    rememberParcels();assert(!storage.has('metParcels_2'));
    syncGameProfile();write(adventureKey,visit);assert(newParcelWaiting());
    assert.deepEqual(unopened(),['garden-quest']);
  }finally{
    delete globalThis.localStorage;delete globalThis.document;syncGameProfile();
  }
});

test('Котёнок подбегает, показывает окно и не перехватывает движение ребёнка',async()=>{
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three'||name.startsWith('three/addons/')){
      const file=name==='three'?'three.module.js':name.slice(6);
      return {url:new URL('../vendor/'+file,import.meta.url).href,shortCircuit:true};
    }
    return next(name,ctx);
  }});
  try{
    const {Cat}=await import('../src/cat.js');
    const {Group}=await import('three');
    const cat=Object.assign(Object.create(Cat.prototype),{group:new Group(),state:'idle'});
    cat.group.position.set(-.05,0,.48);
    const walls=furniture('hall');
    const walk={canVisit:goal=>clear(cat.group.position,goal,walls)};
    const steps=welcomeSteps({familiar:true,garden:true});
    takeStep(steps,cat,walk,false);
    assert.equal(cat.state,'walk');
    assert.equal(cat._move.autonomous,true);
    assert(cat._move.z>.5);
    assert.equal(takeStep(steps,cat,walk,false),undefined);
    cat.group.position.set(cat._move.x,0,cat._move.z);
    cat._finishMove(true);
    assert.equal(takeStep(steps,cat,walk,false),'hug');
    takeStep(steps,cat,walk,false);
    assert(cat._move.z<0);
    cat.wake();
    assert.equal(cat.state,'idle');
    const child=cat.moveTo(1,1);
    cat.wake();assert.equal(cat.state,'walk');
    assert.equal(takeStep(steps,cat,walk,false),undefined);
    cat._finishMove(true);assert(await child);
    assert.equal(takeStep(steps,cat,walk,false),'notice');
    assert.equal(steps.length,0);
    walls.push(bounds(-2,.1,.7));
    assert.equal(takeStep(welcomeSteps({parcel:true}),cat,walk,false),'notice');
    assert.equal(takeStep(welcomeSteps({familiar:true,garden:true}),cat,walk,true),'notice');
    assert.equal(cat.state,'idle');
    const {windowGuests}=await import('../src/window-guests.js');
    globalThis.window={matchMedia:()=>({matches:true})};
    const guests=windowGuests({group:new Group()},[]);
    guests.sync({});assert.equal(guests.atWindow(),undefined);
    guests.sync({flower:'mak'});const flower=guests.atWindow();
    guests.landFlower();assert.deepEqual(guests.atWindow(),flower);
    globalThis.window.matchMedia=()=>({matches:false});
    const motion=windowGuests({group:new Group()},[]);
    motion.sync({flower:'mak'});
    motion.landFlower();
    assert(motion.atWindow().x<flower.x);
    motion.update(.62);
    assert(motion.atWindow().y>flower.y);
    motion.update(.65);
    assert.deepEqual(motion.atWindow(),flower);
    guests.sync({flower:'mak',owl:true});const bird=guests.atWindow();
    assert(flower.x<bird.x&&flower.z<0&&bird.z<0);
  }finally{hooks.deregister();delete globalThis.window}
});
