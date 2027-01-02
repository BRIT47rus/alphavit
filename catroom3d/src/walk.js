import * as T from 'three';
import {read,write} from './book.js';
import {route,nearest,bounds,distance,furniture,clear} from './footpath.js';
import {toysByRoom,labels,plush,textile} from './cozy.js';
import {makePreviews,paw,ring} from './toymaker.js';
import {cardFor} from './post.js';
import {playthings} from './passport.js';
import {handCenter} from './offer-ball.js';

const $=id=>document.getElementById(id);
const up=new T.Vector3(0,1,0),floor=new T.Plane(up,-.05);
const free=new Set([...playthings.map(x=>x[0]),'candy','donut','shell','ship','wheel','glow','projector']);
const sideNames={block:'Кубик',flower:'Цветок',pyramid:'Пирамидка'};
const short=T.MathUtils.clamp;

export function makeWalk(ctx){
 const {world,cat,room,yard,props,atlas,mail,rolling,zone,bubble,audio,tip,stars}=ctx;
 const gentle=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=new T.Group(),loose=new T.Group(),mark=new T.Group();
 scene.add(loose,mark);world.scene.add(scene);mark.visible=false;
 const hang=textile(room);
 const saved=read('pawToys',{}),cache=new Map();
 let current='',job=0,held=null,step=null,bending=0,walking=false,age=0,phase=0,calm=0;
 const shadowGeo=new T.PlaneGeometry(1.48,1.08);
 const shadowMat=new T.MeshBasicMaterial({map:room.shadowTexture,transparent:true,opacity:.57,depthWrite:false,color:0x643635});
 const cursor=ring(mark,0x04af98,0,0,0,.369,.041);cursor.rotation.x=-Math.PI/2;
 const pad=new T.Group();pad.rotation.x=-Math.PI/2;mark.add(pad);
 paw(pad,0x036056,0,-.045,.013,.092);
 const dotMesh=new T.InstancedMesh(new T.SphereGeometry(.044,8,6),new T.MeshBasicMaterial({color:0x0ca68b}),34);
 dotMesh.frustumCulled=false;dotMesh.count=0;scene.add(dotMesh);
 const mat=new T.Matrix4(),target=new T.Vector3(),hand=new T.Vector3(),rot=new T.Quaternion(),offset=new T.Vector3();
 const preview=makePreviews(world.renderer,id=>{
   const it=items().find(it=>previewId(it)===id);
   if(!it)return;
   const root=new T.Group(),copy=it.obj.clone(true);
   copy.position.set(0,0,0);copy.rotation.set(0,.15,0);root.add(copy);
   const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());
   const scale=2.06/Math.max(.15,size.x,size.y,size.z);
   root.scale.setScalar(scale);
   box.getCenter(root.position).multiplyScalar(-scale);
   root.position.y+=.756;
   return {root}
 });
 const bar=$('pawBar'),chooser=$('pickToy'),list=$('pickList');
 function busy(){return !!(held||walking||step)}
 function validPosition(pos){
   return Array.isArray(pos)&&pos.length===2&&pos.every(n=>Number.isFinite(n)&&Math.abs(n)<3.6)
 }
 function sync(){
   const key=zone();if(key===current)return;
   cancel();current=key;loose.clear();
   const defs=toysByRoom[key]||toysByRoom.hall;
   if(!cache.has(key)){
     const items=defs.map(([type,x,z])=>{
       const obj=plush(type),pos=saved[key]?.[type];
       obj.position.set(x,.062,z);
       if(validPosition(pos)){
         obj.position.x=pos[0];obj.position.z=pos[1]
       }
       const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;
       return {key:'starter:'+type,type,title:labels[type],obj,shadow,home:[x,z],height:.062}
     });
     cache.set(key,items)
   }
   for(const item of cache.get(key)){
     item.obj.userData.interactive='take:'+item.key;loose.add(item.obj,item.shadow);
     item.shadow.position.copy(item.obj.position);item.shadow.position.y=.054;
   }
 }
 // Restoring moved blocks through setDown also settles any blocks above them.
 for(const p of props.props){
   p.object.userData.interactive='take:prop:'+p.id;
   const pos=saved.hall?.['prop:'+p.id];
   if(validPosition(pos))props.setDown(p,new T.Vector3(pos[0],.058+p.contactR,pos[1]))
 }
 room.bed.userData.interactive='nap';
 const tower=room.group.getObjectByName('CatTree');
 tower.userData.interactive='perch';
 const windowFrame=room.group.getObjectByName('Window');
 windowFrame.userData.interactive='window';
 function items(){
   const all=[...cache.get(zone())||[]];
   if(zone()==='hall')for(const prop of props.props){
     const letter=prop.label==='block'?' '+('АБВ'[prop.id-1]||''):'';
     all.push({obj:prop.object,key:'prop:'+prop.id,prop,title:sideNames[prop.label]+letter,height:.058+prop.contactR})
   }
   if(rolling.ball.visible)all.push({obj:rolling.ball,key:'roll',title:ctx.rollName(),height:.36});
   for(const pin of atlas.editor.pins){
     const obj=atlas.editor.objects.children.find(o=>o.userData.interactive==='pin:'+pin.key);
     const card=cardFor(pin.key);
     if(!obj||(!free.has(pin.key)&&!card))continue;
     all.push({obj,key:'pin:'+pin.key,pin,title:card?.name||pin.title,height:.065,play:true})
   }
   return all
 }
 function obstacles(except){
   const key=zone(),walls=furniture(key);
   if(key==='attic')walls.push(bounds(-2.8,0,1.086,1.35));
   if(key==='garden'&&yard.pond.visible)walls.push(bounds(2.68,2.6,1.39,1.16));
   if(key==='garden'&&yard.house?.visible)walls.push(bounds(-1.28,-3.08,1.042,.896));
   if(mail.dock.visible)walls.push(bounds(mail.dock.position.x,mail.dock.position.z,.637));
   for(const pin of atlas.editor.pins)if(pin!==except?.pin)walls.push(bounds(pin.x,pin.z,.56));
   return walls
 }
 function visitWalls(except){
   sync();
   const walls=obstacles();
   if(room.bed.visible)walls.push(bounds(room.bed.position.x,room.bed.position.z,.94,1.08));
   for(const {obj,prop,pin} of items()){
     if(pin||!obj.visible||obj===except)continue;
     const radius=prop?prop.hitRadius+(prop.label==='block'?.45:.55):.63;
     walls.push(bounds(obj.position.x,obj.position.z,radius));
   }
   return walls
 }
 function canVisit(goal){
   return zone()==='hall'&&!busy()&&calm<=0&&!chooser.open&&clear(cat.group.position,goal,visitWalls())
 }
 // Для самостоятельных прогулок точка назначения важна. Если она занята,
 // не подменяем её ближайшим местом, где лапки уже не достанут до игрушки.
 function visitPath(goal,from=cat.group.position,except){
   if(zone()!=='hall'||busy()||calm>0||chooser.open)return [];
   const walls=visitWalls(except);
   if(distance(nearest(goal,walls),goal)>.001)return [];
   return route(from,goal,walls)
 }
 function stopPath(){
   walking=false;job++;cat.cancelWalk();mark.visible=false;dotMesh.count=0
 }
 function cancel(){
   if(walking||step)stopPath();
   if(held){
     const {obj,orig,prop,shadow}=held;
     obj.position.copy(orig.pos);obj.quaternion.copy(orig.quat);obj.scale.copy(orig.scale);
     if(prop)prop.state=orig.state;
     if(shadow)shadow.visible=true;
   }
   held=null;step=null;cat.hug=cat.reach=0;bending=0;
   bar.hidden=true;document.body.classList.remove('carrying')
 }
 function display(path,end){
   mark.position.set(end.x,.102,end.z);pad.rotation.z=-world.controls.getAzimuthalAngle();
   mark.visible=true;age=0;let k=0,prev=cat.group.position;
   if(!gentle.matches)for(const p of path){
     const d=distance(prev,p);
     for(let j=.24;j<d&&k<34;j+=.315){
       const x=prev.x+(p.x-prev.x)*j/d,z=prev.z+(p.z-prev.z)*j/d;
       dotMesh.setMatrixAt(k++,mat.makeTranslation(x,.104,z))
     }
     prev=p
   }
   dotMesh.count=k;dotMesh.instanceMatrix.needsUpdate=true
 }
 function walkTo(goal,yaw,onArrive,avoidToys=false){
   stopPath();ctx.prepare();calm=4;
   const walls=obstacles(held);
   if(avoidToys)for(const {obj,pin} of items()){
     if(!pin&&obj.visible)walls.push(bounds(obj.position.x,obj.position.z,.68))
   }
   const path=route(cat.group.position,goal,walls);
   if(!path.length){cancel();tip('Выбери свободное место');return}
   const last=path.at(-1),token=job;
   display(path,last);walking=true;
   const next=i=>{
     const p=path[i],end=i===path.length-1;
     const speed=held?2.16:T.MathUtils.clamp(1.83+distance(cat.group.position,p)*.41,1.96,3.54);
     cat.moveTo(p.x,p.z,{speed,faceYaw:end?yaw:undefined}).then(ok=>{
       if(job!==token)return;
       if(!ok){cancel();return}
       if(!end){next(i+1);return}
       walking=false;dotMesh.count=0;age=1.6;calm=9;
       onArrive?.(last)
     })
   };
   next(0)
 }
 function approach(at,action,gap=.83,exclude){
   const walls=obstacles(exclude),here=cat.group.position;
   let best=Infinity,spot;
   const start=Math.atan2(here.x-at.x,here.z-at.z);
   for(let i=0;i<16;i++){
     const a=start+i*Math.PI/8;
     const v=nearest({x:at.x+gap*Math.sin(a),z:at.z+gap*Math.cos(a)},walls);
     const score=distance(here,v)+Math.abs(distance(at,v)-gap)*8;
     if(score<best){best=score;spot=v}
   }
   walkTo(spot,Math.atan2(at.x-spot.x,at.z-spot.z),action)
 }
 function grip(item){
   const {obj,prop}=item;
   if(item.key==='roll')rolling.stop();
   const orig={pos:obj.position.clone(),quat:obj.quaternion.clone(),scale:obj.scale.clone(),state:prop?.state};
   if(prop){
     prop.state='carried';
     if(prop.label==='block')obj.rotation.set(0,.64,0)
   }
   obj.updateWorldMatrix(true,true);
   const box=new T.Box3().setFromObject(obj),size=box.getSize(new T.Vector3());
   const center=obj.worldToLocal(box.getCenter(new T.Vector3()));
   const ratio=short(.59/Math.max(.1,size.x,size.y,size.z),.27,1.11);
   return {...item,center,orig,ratio}
 }
 function pick(item,onHold){
   if(!ctx.ready()||!item)return;
   cancel();ctx.prepare();
   held={...grip(item),stage:'approach',onHold};
   approach(held.orig.pos,()=>{
     if(!held)return;
     held.stage='lifting';phase=0;step={put:false};
     if(item.shadow)item.shadow.visible=false;
     audio.pop(511)
   },.73,item)
 }
 function holding(){
   held.stage='holding';step=null;cat.faceYaw(world.controls.getAzimuthalAngle());
   audio.pop(704);stars(held.obj.position.clone(),3);
   if(held.onHold)return held.onHold();
   bar.hidden=false;document.body.classList.add('carrying');
   $('pawTitle').textContent=held.title;
   bar.querySelector('small').textContent=holdingBunny()?'На лежанку или на пол':'Нажми на пол';
   $('pawPlay').hidden=!held.play&&held.key!=='roll';
   $('pawPlay').textContent=held.key==='roll'?'Катить':'Играть';
   if(!holdingBunny())bubble('Куда положить?',1680)
 }
 function starters(){sync();return cache.get(current)||[]}
 function holdingBunny(){return current==='hall'&&held?.type==='bunny'&&held.stage==='holding'}
 // На время истории игрушка остаётся в held. Отмена и пробуждение
 // восстанавливают её точную позу без записи временного места в pawToys.
 function tuckBunny(done){
   if(!holdingBunny())return;
   bar.hidden=true;document.body.classList.remove('carrying');
   held.stage='returning';
   const {x,z}=room.bed.position;
   const to=new T.Vector3(x-.17,.518,z+.62);
   const side=x>1.8?-1:1;
   walkTo({x:x+side*1.35,z:z+.14},-side*1.18,()=>{
     held.stage='lowering';phase=0;
     step={put:true,to,tuck:done}
   })
 }
 function put(at){
   if(!held||step||held.stage==='approach')return;
   const walls=obstacles(held);
   if(room.bed.visible&&['hall','bedroom'].includes(zone()))walls.push(bounds(cat.bed.x,cat.bed.z,.992,1.263));
   for(const it of items())if(it.obj!==held.obj)walls.push(bounds(it.obj.position.x,it.obj.position.z,.57));
   const p=nearest(at,walls);
   held.stage='returning';bar.hidden=true;document.body.classList.remove('carrying');
   approach(p,()=>{
     if(!held)return;
     held.stage='lowering';phase=0;
     step={put:true,to:new T.Vector3(p.x,held.height,p.z)}
   },.77,held);
   mark.position.set(p.x,.106,p.z)
 }
 function completeDrop(){
   const {obj,orig,type,pin,prop,shadow}=held;
   const at=step.to;
   if(step.tuck){
     const done=step.tuck;
     held.stage='tucked';step=null;cat.hug=cat.reach=bending=0;
     audio.pop(395);stars(at,4);done();
     return
   }
   obj.position.copy(at);obj.quaternion.copy(orig.quat);obj.scale.copy(orig.scale);
   if(type||prop){
     const key=zone();saved[key]={...saved[key],[type||held.key]:[at.x,at.z]};
     write('pawToys',saved)
   }
   if(type){
     shadow.visible=true;shadow.position.set(at.x,.054,at.z)
   }else if(pin)atlas.editor.relocate(pin,at.x,at.z);
   else if(prop)props.setDown(prop,at);
   else rolling.stop();
   audio.pop(360);stars(at,4);held=null;step=null;cat.hug=0;cat.reach=0;bending=0;
   cat.faceYaw(world.controls.getAzimuthalAngle());calm=9
 }
 function pose(dt){
   if(!held||held.stage==='approach'||held.stage==='tucked')return;
   let blend=1;
   if(step){
     phase=Math.min(1,phase+dt/(gentle.matches?.14:.716));
     const u=T.MathUtils.smoothstep(phase,.13,.935);
     blend=step.put?1-u:u;bending=gentle.matches?0:Math.sin(Math.PI*phase);
   }
   cat.reach=bending;cat.hug=step?Math.min(1,blend+bending*.655):1;
   inPaws(held,blend,bending,step?.put?step.to:held.orig.pos,step?.tuck);
   if(step&&phase===1){
     if(step.put)completeDrop();
     else{bending=0;cat.reach=0;holding()}
   }
 }
 function inPaws({obj,orig,ratio,center},blend,bend,from,tuck){
   handCenter(cat,hand,offset);
   const restScale=tuck ? .74 : 1;
   const poseScale=restScale+(ratio-restScale)*blend;
   obj.scale.copy(orig.scale).multiplyScalar(poseScale);
   rot.copy(cat.group.quaternion);
   if(tuck)obj.rotation.set(-.42,.42,.04);
   else obj.quaternion.copy(orig.quat);
   obj.quaternion.slerp(rot,blend);
   offset.copy(center).multiply(obj.scale).applyQuaternion(obj.quaternion);
   hand.sub(offset);
   obj.position.copy(from).lerp(hand,blend);
   if(!gentle.matches)obj.position.y+=.129*bend;
 }
 // Та же поза, что при ручном переносе, без панели и записи в профиль.
 function cuddle(item){
   const toy=grip(item),{obj,shadow,orig}=toy;
   shadow.visible=false;
   return {
     pose(blend){
       const bend=Math.sin(Math.PI*blend);
       cat.reach=bend;
       cat.hug=Math.min(1,blend+bend*.655);
       inPaws(toy,blend,bend,orig.pos,false)
     },
     cancel(){
       obj.position.copy(orig.pos);obj.quaternion.copy(orig.quat);obj.scale.copy(orig.scale);
       shadow.visible=true;
       cat.hug=cat.reach=0;
     }
   }
 }
 function update(dt,t){
   sync();
   scene.visible=!mail.active&&!atlas.trip.active;
   if(!scene.visible)return;
   if(!gentle.matches)hang(t);
   if(calm>0)calm-=dt;
   if(busy()||chooser.open||calm>0)cat.idleTime=0;
   if(mark.visible){
     age+=dt;
     mark.scale.setScalar(gentle.matches?1:1+.104*Math.sin(7*age));
     if(!walking&&age>1.92)mark.visible=false
   }
   if(!walking)dotMesh.count=0;
   pose(dt,t)
 }
 const fixedActions=new Set(['nap','activity','door','picture','tree','shelf','postbox','mail','playPost']);
 function touch(kind,ray,hit){
   if(!ctx.ready()||atlas.occupied||mail.active)return false;
   sync();
   const p=ray.ray.intersectPlane(floor,target);
   const onFloor=p&&Math.abs(p.x)<4.03&&Math.abs(p.z)<4.03;
   if(held&&held.stage!=='approach'){
     if(step)return true;
     if(onFloor&&kind!=='cat')put(p);
     else if(kind==='cat'||kind==='roll')putHere();
     else tip('Нажми на пол, чтобы положить игрушку');
     return true
   }
   if(kind==='roll'||kind?.startsWith('take:')||kind?.startsWith('pin:')){
     const key=kind.replace(/^take:/,'');
     const found=items().find(it=>it.key===key);
     if(found){pick(found);return true}
   }
   if(held||walking)cancel();
   if(kind==='window'){
     walkTo({x:.56,z:-2.22},Math.PI,ctx.watchWindow,true);
     return true
   }
   if(kind==='perch'){
     walkTo({x:2.27,z:-2.02},2.27,ctx.jumpToPerch,true);
     return true
   }
   if(kind==='treasure'){
     walkTo({x:-1.24,z:-.36},-1.35,()=>ctx.action('treasure'),true);
     return true
   }
   if(kind&&hit&&(fixedActions.has(kind)||kind.startsWith('pin:'))){
     if(kind==='nap'){ctx.sleep();return true}
     const pos=hit.point.clone();
     if(kind==='door'){walkTo({x:-2.03,z:-2.99},Math.PI,ctx.rooms);return true}
     if(kind==='activity'&&zone()==='bedroom'){ctx.sleep();return true}
     if(kind==='activity'&&zone()==='games'&&pos.x<-.8){
       walkTo({x:-1.25,z:-.36},-1.35,()=>{ctx.greetBear();cat.celebrate(.64);audio.purr();bubble('Привет, мишка!')});return true
     }
     approach(pos,()=>ctx.action(kind),.91);
     return true
   }
   if(!kind&&onFloor){
     walkTo(p,world.controls.getAzimuthalAngle(),()=>audio.pop(487));return true
   }
   return false
 }
 function putHere(){
   if(!held||step)return;
   const p=cat.group.position,a=cat.group.rotation.y;
   put({x:p.x+.79*Math.sin(a),z:p.z+.79*Math.cos(a)})
 }
 function previewId(it){return it.key==='roll'?'roll:'+it.title:it.key}
 function chooseToy(fromChest=false){
   if(!ctx.ready())return;
   chooser.classList.toggle('from-chest',fromChest);
   sync();list.replaceChildren();
   for(const it of items()){
     const btn=document.createElement('button');btn.type='button';
     const img=new Image();img.src=preview(previewId(it));img.alt='';btn.append(img);
     const name=document.createElement('b');name.textContent=it.title;btn.append(name);
     btn.onclick=()=>{chooser.close();pick(it)};list.append(btn)
   }
   chooser.showModal()
 }
 $('chooseToy').onclick=()=>chooseToy();
 $('closePick').onclick=()=>chooser.close();
 $('pawDrop').onclick=putHere;
 $('pawCancel').onclick=()=>{cancel();bubble('Вернул на место!')};
 $('pawPlay').onclick=()=>{
   if(!held)return;
   const key=held.key;cancel();
   if(key==='roll')ctx.roll();else ctx.action(key)
 };
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&busy()&&!document.querySelector('dialog[open]'))cancel()});
 return {touch,update,cancel,canVisit,visitPath,cuddle,scene,starters,chooseToy,tuckBunny,holdingBunny,
   pickBunny:onHold=>pick(starters().find(it=>it.type==='bunny'),onHold),
   get busy(){return busy()},get protects(){return busy()||chooser.open||calm>0},
   get frozen(){return held?.key==='roll'},
   get targets(){return [loose,...(zone()==='hall'?[props.group,tower]:[]),...(zone()==='garden'?[]:[windowFrame,room.bed])]}
 }
}

