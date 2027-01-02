// Run from the repository root with Node 24, without a browser, network or real player data.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {cards,cardFor,playUrl,roomUrl,zones} from '../src/post.js';

const cookies=new Map(),storage=new Map();
globalThis.window=new EventTarget();
globalThis.location=new URL('https://game.bukwosha.ru/');
globalThis.matchMedia=()=>({matches:false});
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
globalThis.document={
  createElement:()=>({getContext:()=>({fillText(){}})}),
  get cookie(){return [...cookies].map(([k,v])=>k+'='+v).join('; ')},
  set cookie(str){const [k,v]=str.split(';')[0].split('=');cookies.set(k,v)}
};
const {deliver,deliveries,unopened,openMail,deliverPath,mailboxProgress}=await import('../src/mailstore.js');
const {syncGameProfile,award,progress}=await import('../src/book.js');
const select=n=>{cookies.set('bukwosha_family',n);syncGameProfile()};
assert.equal(cards.length,36);
assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
assert.equal(new Set(cards.map(c=>c.model)).size,cards.length);
assert.deepEqual([0,1,2,3,4].map(section=>cards.filter(c=>c.section===section).length),[9,7,8,9,3]);
select(1);
assert.equal(deliver('unknown'),false);
assert.equal(openMail('study'),false);
assert.equal(deliver('study'),true);
assert.equal(deliver('study'),false);
award('letter','А',true);
assert.equal(progress().letters,1);
select(2);
assert.equal(progress().letters,0);
assert.deepEqual(deliveries(),[]);
assert.deepEqual(deliverPath(9),[]);
assert.deepEqual(deliverPath(10),['path10']);
assert.deepEqual(deliverPath(20),['path20']);
assert.deepEqual(deliverPath(33),['path33']);
assert.deepEqual(deliverPath(33),[]);
select(1);
for(const c of cards){
  assert.ok(c.title&&c.task&&c.effect&&zones[c.zone]);
  assert.equal(cardFor(c.id),c);
  if(c.section===4)continue;
  assert.equal(new URL(playUrl(c.id)).searchParams.get('postGame'),c.route);
  assert.equal(new URL(roomUrl(c.id)).searchParams.get('mail'),c.id);
  deliver(c.id);
}
assert.equal(mailboxProgress().count,33);
assert.ok(cookies.get('bukwosha_post_1').length<1024);
// Simulate a visit to the other origin, with shared cookies but fresh local storage.
storage.clear();
globalThis.location=new URL('https://bukwosha.ru/kot/');
cookies.set('bukwosha_post_1',cookies.get('bukwosha_post_1')+'.fake.study');
assert.deepEqual(mailboxProgress(),{count:33,pending:33});
assert.ok(!deliveries().includes('fake'));
assert.ok(!deliver('path33'));
assert.ok(openMail('study'));
assert.equal(unopened().length,32);
cookies.delete('bukwosha_post_1');
assert.deepEqual(mailboxProgress(),{count:33,pending:32});
select(2);
assert.deepEqual(deliveries(),['path10','path20','path33']);
assert.deepEqual(mailboxProgress(),{count:0,pending:3});
console.log('OK: receipts, journey, profiles, transfer and persistence');

const base=new URL('../',import.meta.url);
registerHooks({resolve(name,ctx,next){
  if(name==='three')return {url:new URL('vendor/three.module.js',base).href,shortCircuit:true};
  if(name.startsWith('three/addons/'))return {url:new URL('vendor/'+name.slice(6),base).href,shortCircuit:true};
  return next(name,ctx)
}});
const T=await import('three');
const {rooms}=await import('../src/places.js');
await import('../src/mailroom.js');
assert.deepEqual(Object.keys(rooms).sort(),Object.keys(zones).filter(z=>z!=='garden').sort());
const {createToy,makeEffects,giftBox}=await import('../src/toymaker.js');
const dock=new T.Group(),effects=makeEffects(dock);
dock.add(giftBox().g);
for(const card of cards){
  const toy=createToy(card.model);dock.add(toy.root);
  for(let i=0;i<45;i++){
    const p=i/44;
    toy.pose(p*5.6,p,1);effects(card.model,p,p*5.6);dock.updateMatrixWorld(true);
    dock.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite),card.id));
  }
  const extent=new T.Box3().setFromObject(toy.root).getSize(new T.Vector3());
  assert.ok(Math.max(extent.x,extent.y,extent.z)>.5,card.id);
  dock.remove(toy.root)
}
console.log('OK: '+cards.length+' toys × 45 poses');
const {GLTFLoader}=await import('../vendor/addons/loaders/GLTFLoader.js');
const {makePaws}=await import('../src/softpaws.js');
const file=readFileSync(new URL('assets/models/cast/Bukwosha.glb',base));
const loader=new GLTFLoader();
// Only the skeleton and clips are needed. Image decoding requires a browser.
loader.register(parser=>({name:'metrics',beforeRoot(){parser.json.materials=parser.json.materials.map(()=>({}))}}));
const {scene,animations}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
const mixer=new T.AnimationMixer(scene),paws=makePaws(scene);
const names=['UpperArmL','UpperArmR','LowerArmL','LowerArmR','EarL','EarR','Spine','Chest'];
const joints=names.map(n=>scene.getObjectByName(n));
for(const suffix of ['L','R']){
  const wrist=scene.getObjectByName('Wrist'+suffix);
  assert.equal(wrist.parent.name,'LowerArm'+suffix);
  joints.push(wrist);
  for(let i=1;i<=3;i++){
    const toe=scene.getObjectByName('Toe'+i+suffix);
    assert.equal(toe.parent,wrist);
    joints.push(toe);
  }
}
for(const clipName of ['Idle','Walk','Curl','Sleep','Stretch','Scratch','Wash']){
  mixer.stopAllAction();
  const clip=animations.find(a=>a.name===clipName);assert.ok(clip);
  mixer.clipAction(clip).play();
  for(let i=0;i<120;i++){
    mixer.update(1/30);
    const original=joints.map(n=>n.quaternion.clone());
    paws.pose(1/30,i/30,clipName==='Idle',i/30,.05,0,0,false,clipName==='Walk'?i/24:null);
    if(clipName==='Walk'&&i===30)assert.ok(joints[6].quaternion.angleTo(original[6])>.01);
    if(clipName==='Idle'&&i===53)assert.ok(joints[9].quaternion.angleTo(original[9])>.001);
    for(const n of joints)assert.ok(Math.abs(n.quaternion.length()-1)<1e-4);
    if(clipName==='Idle'&&i===80)assert.ok(joints[0].quaternion.angleTo(original[0])>.01);
    paws.restore();
    joints.forEach((n,j)=>assert.ok(n.quaternion.equals(original[j])));
  }
}
console.log('OK: paw movement and exact restoration across 7 kitten clips');
// Extending the paws during a hug must change the contact point even without a toy.
const hugAt=reach=>{
  const result=new T.Vector3();
  paws.pose(1/30,1,false,null,0,1,reach);
  assert.ok(paws.contact(result));
  paws.restore();
  return result;
};
assert.ok(hugAt(0).distanceTo(hugAt(1))>.04);
const cheeks=scene.getObjectsByProperty('isSkinnedMesh',true)
  .filter(m=>m.morphTargetDictionary?.Cheeks!=null);
assert.ok(cheeks.length,'У Буквоши должен быть ключ формы Cheeks');
let lateral=0,vertical=0;
for(const mesh of cheeks){
  const deltas=mesh.geometry.morphAttributes.position[mesh.morphTargetDictionary.Cheeks];
  assert.ok(deltas.count>0);
  for(let i=0;i<deltas.count;i++){
    lateral=Math.max(lateral,Math.abs(deltas.getX(i)));
    vertical=Math.max(vertical,Math.abs(deltas.getY(i)));
  }
}
// V5 separates whiskers and nose and confines the smile to the mouth.
assert.ok(lateral<.00002&&vertical>.0001&&vertical<.0004);

