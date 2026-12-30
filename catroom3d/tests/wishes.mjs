import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import * as T from '../vendor/three.module.js';
import {createWishes} from '../src/wishes.js';
import {createCuriosity} from '../src/curiosity.js';

const noop=()=>{};
const get=id=>document.getElementById(id);
const sceneAt=(x,y,z)=>{
  const group=new T.Group();
  group.position.set(x,y,z);
  return group;
};

async function setup(t){
  const {window}=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'https://example.org/kot/'});
  const globals={window,document:window.document,localStorage:window.localStorage,
    innerWidth:320,innerHeight:568,matchMedia:()=>({matches:true})};
  Object.assign(globalThis,globals);
  window.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>noop});
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three')return {url:new URL('../vendor/three.module.js',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  t.after(()=>{
    hooks.deregister();window.close();
    for(const key of Object.keys(globals))delete globalThis[key];
  });
  const {makeWalk}=await import('../src/walk.js');
  const group=new T.Group();
  for(const name of ['Window','CatTree']){const part=new T.Group();part.name=name;group.add(part)}
  const room={group,paints:{wall:{}},bed:sceneAt(-1.6,0,1.3),bowlGroup:sceneAt(2.88,0,1.72),shadowTexture:null};
  const cat={
    group:sceneAt(0,.026,.4),motion:new T.Group(),state:'idle',idleTime:0,
    getHeadWorldPosition:p=>p.copy(cat.group.position).setY(1.3),
    moveTo(x,z){cat.group.position.set(x,.026,z);return Promise.resolve(true)},
    faceYaw:noop,cancelWalk:noop,wake(){cat.sleeping=false}
  };
  cat.group.add(cat.motion);
  const world={scene:new T.Scene(),controls:{enabled:true,getAzimuthalAngle:()=>.55},resetCamera:noop,storyView:noop};
  const life={setDreaming(on){this.dreaming=on}};
  const common={world,cat,room,life,audio:{pop:noop,purr:noop},ready:()=>true,prepare:noop};
  const saved=JSON.stringify({hall:{bunny:[2.55,-.86]}});
  localStorage.setItem('pawToys',saved);
  const walk=makeWalk({...common,props:{props:[]},zone:()=>'hall',stars:noop,tip:assert.fail,
    mail:{dock:{visible:false}},rolling:{ball:{visible:false}},atlas:{editor:{pins:[]},trip:{}}});
  const wishes=createWishes({...common,walk,reduced:{matches:true},layout:noop,unit:()=>28,
    top:()=>100,project:p=>({x:160+p.x*28,y:290-p.y*28}),bulbs:Array.from({length:10},()=>new T.Group())});
  const toy=walk.starters().find(it=>it.type==='bunny');
  async function frames(){
    for(let i=0;i<15;i++){await Promise.resolve();walk.update(.04,i*.04);wishes.update(.04,false)}
  }
  function restored(){
    assert.equal(localStorage.getItem('pawToys'),saved);
    assert.deepEqual(toy.obj.position.toArray(),[2.55,.062,-.86]);
    assert.equal(toy.shadow.visible,true);
    assert.equal(toy.obj.scale.x,1);
    assert.equal(cat.hug,0);
    assert.ok(!walk.busy&&!wishes.active&&!cat.sleeping&&!life.dreaming);
    assert.ok(world.controls.enabled);
  }
  return {wishes,world,life,cat,room,frames,restored,toy,walk};
}

test('Буквоша обнимает переставленного зайку и отпускает при касании, не открывая панель',async t=>{
  const {cat,walk,toy,restored}=await setup(t);
  const curiosity=createCuriosity(cat,walk,{});
  assert.ok(curiosity.update(5.1,false));
  await Promise.resolve();
  curiosity.update(1.2,false);
  assert.equal(cat.hug,1);
  assert.equal(toy.shadow.visible,false);
  assert.ok(toy.obj.position.y>.1&&get('pawBar').hidden);
  curiosity.cancel();
  restored();
});

test('Зайка на переставленной лежанке, подсказка, сон, повтор и выход без изменения расстановки',async t=>{
  const {wishes,world,life,cat,room,frames,restored,toy}=await setup(t);
  get('bunnyStory').click();
  assert.ok(wishes.active&&!world.controls.enabled);
  assert.equal(wishes.touch('take:starter:fish',20,10),true);
  assert.equal(get('wishTrail').hidden,false);
  assert.equal(get('wishes').dataset.stage,'rabbit');
  get('wishTarget').click();
  wishes.touch('take:starter:bunny',20,10);
  await frames();
  assert.equal(get('wishes').dataset.stage,'bed');
  assert.equal(toy.shadow.visible,false);
  assert.ok(get('pawBar').hidden);
  get('wishTarget').click();
  await frames();
  assert.equal(get('wishes').dataset.stage,'lights');
  assert.ok(toy.obj.position.distanceTo(room.bed.position)<1);
  assert.ok(toy.obj.position.y>.49);
  get('wishTarget').click();
  await frames();
  assert.ok(cat.sleeping&&life.dreaming&&!get('storyAgain').hidden);
  get('storyAgain').click();
  assert.equal(get('wishes').dataset.stage,'rabbit');
  assert.ok(!life.dreaming&&!cat.sleeping);
  get('wishTarget').click();
  get('storyExit').click();
  await frames();
  restored();
});

test('Приглашение можно пропустить. Escape прерывает перенос игрушки',async t=>{
  const {wishes,frames,restored}=await setup(t);
  wishes.update(1,true);
  assert.equal(get('wishes').dataset.wish,'rabbit');
  assert.equal(wishes.touch('bowl',40,100),false);
  wishes.update(.1,false);
  assert.ok(get('wishes').hidden);
  get('bunnyStory').click();
  get('wishTarget').click();
  await frames();
  get('wishTarget').click();
  window.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));
  await frames();
  restored();
});

test('Котёнок уступает управление и не начинает прогулку ночью, при занятом проходе и уменьшенном движении',async()=>{
  const cat={group:new T.Group(),idleTime:0,state:'idle',restYaw:.68,
    moveTo(x,z,options){this._move={x,z,...options};return Promise.resolve(true)},
    cancelWalk(){this._move=null},faceYaw:noop};
  let clear=false;
  const walk={visitPath:goal=>clear?[goal]:[],cuddle:()=>({cancel:noop}),
    starters:()=>[{type:'bunny',obj:sceneAt(2,0,0)}]};
  const curiosity=createCuriosity(cat,walk,{
    rolling:{ball:sceneAt(.2,.36,.9),stop:noop},offer:{cancel:noop},offerDistance:1.33,hidingPlaces:[]
  });
  assert.equal(curiosity.update(6,false),false);
  curiosity.cancel();clear=true;
  assert.equal(curiosity.update(6,true),false);
  cat.night=true;assert.equal(curiosity.update(6,false),false);
  cat.night=false;assert.equal(curiosity.update(6,false),true);
  assert.ok(cat._move.autonomous);
  curiosity.cancel();assert.equal(cat._move,null);
  await Promise.resolve();
  assert.equal(curiosity.active,false);
  curiosity.update(6,false);
  const newPath=cat._move={x:-1,z:2};
  curiosity.cancel();
  assert.equal(cat._move,newPath);
});
