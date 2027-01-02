// Standalone integration checks with in-memory progress. Run with Node 24.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const base=new URL('../',import.meta.url);
registerHooks({resolve(name,ctx,next){
 if(name==='three')return {url:new URL('vendor/three.module.js',base).href,shortCircuit:true};
 return next(name,ctx)
}});
const db=new Map(),elements=new Map();
globalThis.window=new EventTarget();
globalThis.location=new URL('http://127.0.0.1:8000/');
globalThis.matchMedia=()=>({matches:false});
globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const node=()=>({children:[],classList:{add(){},remove(){},toggle(){}},getContext:()=>({fillText(){}}),append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}});
const get=id=>{if(!elements.has(id))elements.set(id,node());return elements.get(id)};
globalThis.document={createElement:node,getElementById:get,cookie:'',body:node()};
const T=await import('three');
const {write,read}=await import('../src/book.js');
const {passport,lands,gardenTrips,condition,suits,playthings,friends,recordScene,echoes,classify,today,unlocked}=await import('../src/passport.js');
const {friend,sets,outfit,bib,makePiece}=await import('../src/craft.js');
const {createJourneys}=await import('../src/journeys.js');
await import('../src/atlas.js');
function check(root,id){
 root.updateMatrixWorld(true);
 let size=0;
 root.traverse(n=>{size+=n.isMesh?1:0;assert.ok(n.matrixWorld.elements.every(Number.isFinite),id)});
 assert.ok(size>0,id)
}
assert.equal(lands.filter(l=>!condition(l,passport())).length,3);
assert.equal(unlocked(1,passport(),suits),false);
for(const collection of [suits,playthings]){
 for(let i=1;i<collection.length;i++){
   assert.equal(unlocked(i,{count:i-1},collection),false);
   assert.equal(unlocked(i,{count:i},collection),true);
 }
}
assert.equal(classify('build-word','мяч').type,'ball');
assert.equal(classify('bad','МЯЧ'),null);
for(const s of ['рыба','мяч','солнце','луна','машина','дождь','поезд','поезд'])recordScene('build-word',s);
assert.equal(echoes().length,6);
assert.equal(echoes()[0].type,'train');
const parts=[...new Set([...sets.flat(),...playthings.map(x=>x[0]),'cake','goldhouse','book','bloom','home','ball','puzzle','sun','rocket'])];
for(const id of parts){
 const m=makePiece(id);for(let i=0;i<32;i++){m.pose(i/6,i/32,1);check(m.root,id)}
}
for(const [id] of suits){check(outfit(id),id);check(bib(id),id)}
for(const [id] of friends){const o=friend(id);o.pose(3,.5);check(o.root,id)}
console.log('Models OK',parts.length,'objects,',suits.length,'outfits,',friends.length,'friends');
write('bukwosha_pet_v1',{letters:'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',words:20,read:1,puzzles:1});
write('petBirthday',today());
const noop=()=>{};
const world={scene:new T.Scene(),setInsets:noop,focusTrip:noop,resetCamera:noop};
const cat={group:new T.Group(),faceYaw:noop,cancelWalk:noop,wake:noop,celebrate:noop};
const trip=createJourneys({world,cat,audio:{pop:noop,chime:noop,purr:noop},ready:()=>true,editing:()=>false,stars:noop,remember:noop,rest:noop,go:noop,clap:noop,diploma:noop,say:noop,layout:noop,isolate:noop});
const stages=new Set([...lands,...gardenTrips].map(x=>x[0]).filter(id=>id!=='home'&&id!=='garden'));
for(const id of stages){
 trip.start(id);assert.ok(trip.active,id);
 for(let i=0;i<12&&!read('tripsDone')[id];i++){
  const answer=get('travelTask').textContent.match(/\[(.)\]/)?.[1];
  const choices=get('travelActions').children;
  const b=answer?choices.find(n=>n.textContent===answer):choices[0];
  assert.ok(b,id);b.onclick();trip.tick(.14);check(world.scene,id)
 }
 assert.ok(read('tripsDone')[id],id);trip.stop();
}
assert.equal(passport().activities.size,stages.size);
assert.equal(new Set(sets.flat()).size,18);
assert.equal(playthings.some(([id])=>sets.flat().includes(id)),false);
assert.equal(passport().met,5);
for(const [id,opt] of [['birthday'],['festival'],['guest',{id:'hare'}],...playthings.map(([id])=>['play',{id}]),...['РЫБА','ДОЖДЬ','ДОМ','РАДУГА','КОТ','СНЕГ','РАКЕТА','МАШИНА','ЯБЛОКО','БАБОЧКА','СОН','ПОЕЗД','ПЁС СПИТ'].map(s=>['show',classify('build-sentence',s)])]){
 trip.start(id,opt);assert.ok(trip.active,id);
 for(let i=0;i<20;i++){trip.tick(.12);check(world.scene,id)}
 trip.stop();assert.ok(!trip.active)
}
console.log('OK',stages.size,'activities, friends, toys, words, celebration and birthday');

// Construct ambience and verify render state and editor persistence, even on cancellation.
const {ambience}=await import('../src/magic.js');
const {studio}=await import('../src/atelier.js');
const group=()=>new T.Group();
let here='hall',draws=0,target=null;
const room={group:group(),carpets:[group(),group()],bed:group(),sun:group(),paints:{wall:new T.MeshBasicMaterial({color:0xffeedd})}};
const wood=new T.Texture();
room.paints.floor=new T.MeshBasicMaterial({map:wood});
const yard={shelf:group(),garden:group()},places={areas:{hall:group(),bath:group()}};
Object.assign(world,{camera:new T.OrthographicCamera(),controls:{},renderer:{
 getRenderTarget:()=>target,setRenderTarget:t=>target=t,render:()=>draws++
}});
world.scene.add(cat.group,room.group,yard.garden);
globalThis.document.createElement=()=>({getContext:()=>({fillText:noop,fillRect:noop,clearRect:noop,beginPath:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,stroke:noop,arc:noop,createLinearGradient:()=>({addColorStop:noop})})});
const context={world,room,cat,yard,places,zone:()=>here,life:{night:false,weather:'clear'},canvas:new EventTarget(),mail:{active:false},layout:noop,tip:noop,rest:noop};
const sky=ambience(context);
cat.state='idle';sky.love();sky.tick(.02,1,true);assert.ok(cat.petLove>0);
here='bath';sky.tick(.04,1.3,true);assert.equal(draws,1);assert.equal(target,null);assert.ok(room.group.visible);
here='garden';context.life.night=true;context.life.weather='snow';sky.tick(.04,1.6,true);
here='hall';cat.sleeping=true;sky.tick(.03,1.7,true);assert.ok(sky.dream.visible);
check(world.scene,'ambience');
globalThis.Option=class {constructor(title,value){this.title=title;this.value=value}};
Object.assign(get('editBar'),{querySelector:get,querySelectorAll:()=>[]});
const editor=studio(context);
editor.add('robot','Робот');editor.paint('wall',2);editor.close(true);
assert.equal(read('atelier2').hall.pins.length,1);
assert.equal(room.paints.wall.color.getHex(),editor.colors[2]);
editor.add('mouse','Мышка');editor.close(false);assert.equal(editor.pins.length,1);
here='garden';editor.tick();assert.equal(editor.pins.length,0);
for(const [id,title] of playthings)editor.add(id,title);
editor.close(true);
assert.equal(editor.pins.length,6);here='hall';editor.tick();
assert.equal(editor.pins[0].key,'robot');
here='bath';editor.tick();
const bathTiles=room.paints.floor.map;
assert.notEqual(bathTiles,wood);
assert.equal(room.paints.wall.color.getHex(),0xb8efff);
here='kitchen';editor.tick();
assert.notEqual(room.paints.floor.map,bathTiles);
here='bath';editor.tick();
assert.equal(room.paints.floor.map,bathTiles);
editor.paint('floor',3);
editor.close(true);
assert.equal(room.paints.floor.map,wood);
assert.equal(room.paints.floor.color.getHex(),editor.colors[3]);
here='hall';editor.tick();
assert.equal(room.paints.wall.color.getHex(),editor.colors[2]);
assert.equal(room.paints.floor.map,wood);
console.log('OK: mirror, weather, dream, paint, layout save, cancel, area separation and capacity');
