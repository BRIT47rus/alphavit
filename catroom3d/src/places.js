import {furnish,makeMat} from './homestyle.js';
import {createRoomCraft} from './room-craft.js';
import {treasureChest} from './treasure-chest.js';
import {premiereDecor} from './premiere-decor.js';
import * as T from 'three';
function rounded(w,h,d,r){
  const geo=new T.BoxGeometry(w,h,d,4,4,4),p=geo.attributes.position,n=geo.attributes.normal;
  const inner=new T.Vector3(w/2-r,h/2-r,d/2-r),low=inner.clone().negate(),q=new T.Vector3(),v=q.clone();
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i);v.copy(q).clamp(low,inner);q.sub(v).normalize();
    n.setXYZ(i,q.x,q.y,q.z);v.addScaledVector(q,r);p.setXYZ(i,v.x,v.y,v.z);
  }
  return geo
}
import {read,write} from './book.js';
export const rooms={
  hall:['🛋️','Гостиная','Погладить'], kitchen:['🍳','Кухня','Покормить'],
  bath:['🫧','Ванная','Умыться'], bedroom:['🌙','Спальня','Спать'],
  games:['🧸','Игровая','Играть'], attic:['🗝️','Чердак','Коллекция']
};
export function buildPlaces(room,yard){
  const cream=0xfff0cc,wood=0xb46a48,gold=0xffbf43,red=0xe95556,blue=0x488dcf,mint=0x42baa6,pink=0xf78eac;
  const paints=new Map(),geos=new Map(),sphere=new T.SphereGeometry(1,16,12);
  function put(g,m,x,y,z){g.add(m);m.position.set(x,y,z);return m}
  const group=(g,...p)=>put(g,new T.Group(),...p);
  function mesh(g,c,geo,...p){
    if(!paints.has(c))paints.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
    const m=put(g,new T.Mesh(geo,paints.get(c)),...p);m.castShadow=true;m.receiveShadow=true;return m
  }
  function box(g,c,x,y,z,w,h,d){
    const key=[w,h,d].join();
    if(!geos.has(key))geos.set(key,rounded(w,h,d,Math.min(.1,w/3,h/3,d/3)));
    return mesh(g,c,geos.get(key),x,y,z)
  }
  function ball(g,c,x,y,z,w,h=w,d=w){
    const m=mesh(g,c,sphere,x,y,z);m.scale.set(w,h,d);return m
  }
  function target(g,id){g.userData.interactive=id;return g}
  const home=room.group, garden=yard.garden;
  const door=target(group(home,-2.03,0,-3.78),'door');
  box(door,wood,0,1.04,0,1.22,2.1,.15);
  box(door,0x408f91,0,.98,.08,1.06,1.95,.13);
  for(let i=-2;i<=2;i++)box(door,0x60bfb0,i*.197,.96,.16,.18,1.85,.04);
  ball(door,gold,.34,.86,.24,.082);
  ball(door,cream,0,1.43,.2,.34,.34,.052);
  ball(door,blue,0,1.43,.23,.27,.27,.04);
  for(const a of [0,Math.PI/2])box(door,cream,0,1.43,.28,.52,.045,.02).rotation.z=a;
  const areas={};
  for(const key of Object.keys(rooms)){
    const g=areas[key]=group(home,0,0,0);
    if(key!=='hall')g.add(makeMat(key));
  }
  for(const g of Object.values(areas))g.children.forEach(child=>child.userData.noHit=true);
  for(const g of Object.values(areas))target(g,'activity');
  // Между призами и шкафом, под полкой и выше лежанки.
  const tv=target(group(areas.hall,-3.82,1.50,1.73),'cinema');
  tv.scale.setScalar(.74);
  tv.name='Cinema';
  tv.rotation.y=Math.PI/2;
  const poster=document.createElement('canvas');
  poster.width=320;poster.height=180;
  const screen=new T.CanvasTexture(poster);
  screen.colorSpace=T.SRGBColorSpace;
  box(tv,wood,0,0,0,1.86,1.1,.20);
  box(tv,gold,0,0,.095,1.81,1.055,.10);
  const display=new T.Mesh(new T.PlaneGeometry(1.40,.79),new T.MeshBasicMaterial({map:screen}));
  display.position.set(-.103,0,.158);tv.add(display);
  for(const [y,color] of [[.20,red],[-.15,mint]])ball(tv,color,.733,y,.158,.104,.104,.05);
  const gallery=premiereDecor({hall:areas.hall,yard,group,box,ball});
  const kitchen=areas.kitchen;
  for(let i=0;i<3;i++){
    const x=.25+i*1.12;
    box(kitchen,mint,x,.57,-3.23,1.1,1.1,1.01);
    box(kitchen,i===1?0x384566:0x94dfcb,x,.55,-2.71,.97,.85,.08);
    box(kitchen,cream,x,.84,-2.64,.52,.07,.07);
  }
  box(kitchen,cream,1.36,1.15,-3.23,3.54,.15,1.2);
  box(kitchen,red,1.38,1.46,-3.19,.86,.5,.75);
  ball(kitchen,cream,1.38,1.73,-3.19,.48,.12,.43);
  ball(kitchen,wood,1.38,1.86,-3.19,.1);
  for(let i=0;i<5;i++)ball(kitchen,i%2?gold:red,2.38+.17*i,1.36,-3+.19*Math.sin(i),.18);
  box(kitchen,0xffdb9c,-3.15,1.21,.45,1.12,2.4,1.47);
  for(const h of [.72,1.95])box(kitchen,cream,-2.56,h,.45,.12,h>1?.83:1.41,1.41);
  box(kitchen,wood,-2.46,1.25,0,.09,.63,.1);
  const bath=areas.bath;
  box(bath,cream,.86,.49,-2.74,3.5,.91,1.54);
  box(bath,0x6fd4ed,.86,.95,-2.74,3.28,.11,1.3);
  box(bath,gold,2.4,1.22,-3.27,.1,.79,.1);
  box(bath,gold,2.4,1.61,-3,.1,.1,.64);
  ball(bath,gold,.6,1.19,-2.6,.33,.23,.21);
  ball(bath,gold,.76,1.43,-2.6,.21);ball(bath,red,.97,1.4,-2.6,.12,.07,.11);
  ball(bath,wood,.81,1.5,-2.42,.037);
  const bubbles=Array.from({length:14},(_,i)=>ball(bath,i%2?0xd9fbff:0xabe7fa,Math.sin(i*7)*1.31+.8,1,-2.5+.23*Math.cos(i),.09+i%3*.043));
  const bed=areas.bedroom;
  box(bed,wood,1.35,.35,-2.6,3.56,.54,1.83);
  box(bed,0xe6a8ce,1.35,.74,-2.6,3.65,.41,1.92);
  box(bed,0x9480c7,1.78,.93,-2.6,2.73,.27,1.96);
  box(bed,cream,.06,1.04,-2.57,.79,.3,1.51);
  for(let i=0;i<7;i++)ball(bed,cream,.8+i*.32,1.068,-2.56+.51*Math.sin(2*i),.095,.015,.095);
  const lamp=group(home,-3.06,0,-1.24);
  box(lamp,wood,0,.09,0,.58,.17,.58);box(lamp,gold,0,.65,0,.11,1.2,.11);
  const shade=mesh(lamp,gold,new T.CylinderGeometry(.28,.5,.59,20),0,1.33,0);
  shade.material=shade.material.clone();shade.material.emissive.setHex(0xffbf57);
  const lampLight=put(lamp,new T.PointLight(0xffb345,3,3),0,1.15,.35);
  const games=areas.games;
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)box(games,[pink,mint,gold,blue][(i+j)%4],.4+(j+i*.5)*.64,.31+i*.62,-2.78,.61,.61,.61);
  const bear=group(games,-2.86,0,0);
  bear.rotation.y=.2;
  ball(bear,wood,0,.68,0,.61,.72,.54);ball(bear,wood,0,1.51,0,.7,.62,.56);
  for(const s of [-1,1]){
    ball(bear,wood,s*.49,1.94,0,.26);ball(bear,cream,s*.49,1.94,.13,.16);
    ball(bear,0x372343,s*.23,1.57,.53,.065);ball(bear,cream,s*.39,.27,.44,.28);
  }
  ball(bear,cream,0,1.34,.5,.27,.18,.13);ball(bear,0x372343,0,1.39,.62,.071);
  const attic=areas.attic,gems=[];
  const crystal=new T.OctahedronGeometry(.234);
  for(let i=0;i<3;i++){
    box(attic,wood,1.44,.28+i*.8,-3.05,3.8,.14,.95);
    for(let j=0;j<5;j++)gems.push(mesh(attic,[gold,blue,pink,mint,red][(i+j)%5],crystal,j*.69,.65+i*.8,-3));
  }
  for(const x of [-.47,3.35])box(attic,wood,x,1.18,-3,.15,2.36,1);
  const chest=treasureChest(attic);
  let current='hall';
  function enter(key){
    if(current!==key){chest.close();craft.react(key)}
    current=key;
    for(const [name,g] of Object.entries(areas))g.visible=name===key;
    room.group.getObjectByName('CatTree').visible=key==='hall';
    room.bed.visible=['hall','bedroom'].includes(key);
    room.bowlGroup.visible=['kitchen','hall'].includes(key);
    room.carpets.forEach(g=>g.visible=key==='hall'&&g.visible);
    yard.shelf.visible=key==='hall'&&yard.shelf.visible;
  }
  const swing=target(group(garden,-2.52,0,-.55),'swing');
  for(const x of [-.87,.87])box(swing,wood,x,1.55,0,.16,3.1,.21);
  box(swing,red,0,3.07,0,2.16,.19,.25);
  const seat=group(swing,0,2.96,0);
  for(const x of [-.6,.6])box(seat,cream,x,-1.18,0,.05,2.36,.05);
  box(seat,gold,0,-2.38,0,1.5,.16,.83);
  const slide=target(group(garden,2.48,0,-.96),'slide');
  for(const x of [-.56,.56]){
    box(slide,blue,x,.83,-1,.12,1.66,.14);
    box(slide,red,x,.97,.25,.13,.34,3.04).rotation.x=.54;
  }
  for(let i=0;i<5;i++)box(slide,cream,0,.26+i*.33,-1.11,1.08,.12,.31);
  box(slide,gold,0,.84,.25,1.08,.14,3.04).rotation.x=.54;
  const sand=target(group(garden,-1.43,0,2.59),'sand');
  box(sand,0xffda92,0,.1,0,1.83,.18,1.44);
  for(const s of [-1,1]){
    box(sand,red,s*.9,.16,0,.11,.31,1.58);box(sand,mint,0,.16,s*.73,1.9,.31,.11);
  }
  const castle=group(sand,0,.19,0);
  for(let i=-1;i<=1;i++)mesh(castle,0xf2b65c,new T.CylinderGeometry(.17,.26,i?.44:.75,12),.44*i,i?.22:.375,0);
  box(castle,wood,0,.96,0,.03,.5,.03);box(castle,red,.13,1.13,0,.26,.17,.055);
  castle.visible=read('castle',false);
  const plot=target(group(garden,.24,0,-2.38),'plant');
  box(plot,wood,0,.14,0,1.32,.28,.91);box(plot,0x744836,0,.29,0,1.22,.04,.8);
  const flower=group(plot,0,.31,0);
  box(flower,mint,0,.56,0,.08,1.13,.08);
  for(const s of [-1,1])ball(flower,mint,s*.19,.45,0,.26,.09,.11).rotation.z=s*.62;
  const petals=group(flower,0,1.13,0);
  for(let i=0;i<8;i++)ball(petals,gold,.24*Math.cos(i*.785),.24*Math.sin(i*.785),0,.147);
  ball(petals,wood,0,0,.08,.19);
  const details=furnish({areas,group,ball,box,mesh,bear,garden,sand,plot});
  const craft=createRoomCraft(areas);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const lampHalo=put(lamp,new T.Sprite(new T.SpriteMaterial({
    map:details.haloMap,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
  })),0,1.29,0);
  lampHalo.scale.set(2.4,2.4,1);lampHalo.userData.noHit=true;
  let stage=read('seed',0),ride='',elapsed=0;
  function grow(plant){
    if(plant&&stage!==0&&stage!==4)return false;
    if(!plant&&(!stage||stage===4))return false;
    stage=plant?1:stage+1;write('seed',stage);return true
  }
  function stop(cat){if(ride){if(ride==='swing')cat.group.position.z=.53;cat.group.position.y=.026;seat.rotation.x=0;ride='';cat.idleTime=0}}
  function tick(dt,t,cat,out,dreaming,twilight=cat.night?1:0){
    if(current==='hall'&&!out)gallery.tick(dt);
    if(!out)craft.update(current,dt,twilight,!!reduced?.matches);
    if(!out&&current==='attic')chest.update(dt,!!reduced?.matches);
    details.tick(t,dt,current,out,twilight,dreaming);
    if(lamp.visible&&!out){
      lampLight.intensity=.24+twilight*2.9;
      shade.material.emissiveIntensity=.08+twilight*1.14;
      lampHalo.visible=twilight>.01;lampHalo.material.opacity=twilight*.86;
    }
    if(current==='bath')bubbles.forEach((b,i)=>b.position.y=1+((t*.46+i*.72)%1.9));
    if(!out)return;
    flower.visible=stage>0;flower.scale.setScalar(stage/4);petals.visible=stage===4;
    flower.rotation.z=.07*Math.sin(t*2);
    if(!ride)return;
    elapsed+=dt;
    const u=Math.min(1,elapsed/(ride==='swing'?5:2.7)),p=cat.group.position;
    if(ride==='swing'){
      const a=seat.rotation.x=.52*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u);
      const board=Math.min(1,u*9,(1-u)*9);
      p.set(-2.52,.026+(3.02-2.38*Math.cos(a))*board+.19*Math.sin(Math.PI*board),-.55-2.38*Math.sin(a)+1.08*(1-board));
    }else if(ride==='slide'){
      const v=Math.max(0,(u-.32)/.68)**1.6;
      p.set(2.48,1.69*Math.min(1,u/.32)*(1-v)+.026,-2.04+v*2.85);
    }else castle.scale.setScalar(Math.min(1,u*2));
    if(u===1){stop(cat);cat.celebrate(.65)}
  }
  // Keep the sandbox canopy and the slide out of the close-up camera.
  function frameGift(on){sand.visible=slide.visible=!on}
  return {enter,door,areas,lamp,details,gems,tick,stop,grow,frameGift,tv,screen,gallery,craft,chest,get stage(){return stage},get riding(){return !!ride},
    targets:[plot,swing,slide,sand,details.bird],start(id){elapsed=0;ride=id;if(id==='sand'){castle.visible=true;write('castle',true)}}};
}
