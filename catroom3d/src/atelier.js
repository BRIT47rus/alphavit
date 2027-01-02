import * as T from 'three';
import {read,write} from './book.js';
import {cardFor} from './post.js';
import {deliveries,unopened} from './mailstore.js';
import {createToy} from './toymaker.js';
import {themes,playthings,passport,unlocked} from './passport.js';
import {makePiece,sets} from './craft.js';

const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
const colors=[0xfff0cc,0xffada0,0x93d9cb,0x9ec5fa,0xd4acdf,0xffcc79];
// Эти сочетания видны до первого выбора ребёнка в мастерской.
const finishes={
  kitchen:{wall:0xffe6a3,panel:0x81d0bf,curtains:0xfc8363},
  bath:{wall:0xb8efff,panel:0x5dc2cc,curtains:0x68bde8},
  bedroom:{wall:0xe6d7fc,panel:0xaa96d7,curtains:0xef99b6,floor:0xffede7},
  games:{wall:0xc2eedb,panel:0x68bdb6,curtains:0xffbc53},
  attic:{wall:0xffd294,panel:0xc37e50,curtains:0x58959e,floor:0xe0bb99}
};

function tiledFloor(bath){
  const tile=document.createElement('canvas');
  tile.width=tile.height=256;
  const pen=tile.getContext('2d');
  pen.fillStyle=bath?'#a1cbd2':'#e0c099';pen.fillRect(0,0,256,256);
  for(let col=0;col<2;col++)for(let row=0;row<2;row++){
    const x=col*128,y=row*128;
    pen.fillStyle=col===row?(bath?'#c5eff3':'#ffdfa8'):'#fffaf0';
    pen.fillRect(x+2,y+2,124,124);
    pen.fillStyle='#ffffffaa';pen.fillRect(x+3,y+3,122,4);pen.fillRect(x+3,y+7,4,117);
  }
  if(bath)for(const x of [0,128,256])for(const y of [0,128,256]){
    pen.fillStyle=(x+y)%256?'#bbebf0':'#8edce9';
    pen.beginPath();pen.moveTo(x,y+21);pen.lineTo(x+21,y);pen.lineTo(x,y-21);pen.lineTo(x-21,y);pen.fill();
  }
  const map=new T.CanvasTexture(tile);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(5,5);
  return map;
}
export function studio(ctx){
  const {world,room,yard,cat,canvas,mail,zone,tip}=ctx;
  const objects=new T.Group();world.scene.add(objects);
  const marker=new T.Mesh(new T.RingGeometry(.69,.743,48),new T.MeshBasicMaterial({color:0x088c7f,side:T.DoubleSide}));
  marker.rotation.x=-Math.PI/2;marker.visible=false;world.scene.add(marker);
  let layout=read('atelier2'),before=null,editing=false,choice,drag=null,items=[],stamp='';
  if(!layout||typeof layout!=='object'||Array.isArray(layout))layout={};
  const fixed=[
    {key:'bed',title:'Лежанка',node:room.bed},
    {key:'rug',title:'Ковёр',node:room.carpets[0]},
    {key:'shelf',title:'Полка',node:yard.shelf}
  ];
  const originals=fixed.map(x=>[x.node.position.x,x.node.position.z]);
  const surfaces=Object.keys(room.paints);
  const initial=Object.fromEntries(surfaces.map(k=>[k,room.paints[k].color.getHex()]));
  const wood=room.paints.floor.map,tiles={};
  const valid=new Set([...sets.flat(),...playthings.map(x=>x[0]),'goldhouse']);
  function data(){return layout[zone()]??={pins:[]}}
  function applyPaint(){
    const key=zone(),d=data(),row=themes.find(a=>a[0]===d.theme);
    const base=row?{wall:row[3],panel:row[4],curtains:row[5],floor:row[6],bed:row[4],rug:row[3]}:finishes[key]??initial;
    // Сохраняем исходную фактуру для уже оформленных комнат.
    const useTiles=!row&&d.colors?.floor==null&&(key==='kitchen'||key==='bath');
    room.paints.floor.map=useTiles?(tiles[key]??=tiledFloor(key==='bath')):wood;
    for(const key of surfaces)room.paints[key].color.setHex(d.colors?.[key]??base[key]??initial[key]);
  }
  function position(item,x,z){
    if(!Number.isFinite(x+z))return;
    if(item.key==='rug'){x=clamp(x,1.27);z=clamp(z,1.18)}
    else if(item.key==='bed'){x=clamp(x,2.9);z=clamp(z,2.43)}
    else if(item.key==='shelf'){x=-3.58;z=Math.max(-.15,Math.min(2.94,z))}
    else{x=clamp(x,3.32);z=clamp(z,3.32)}
    const p=item.node.position;p.x=x;p.z=z;
    if(item.key==='rug')for(const c of room.carpets){c.position.x=x;c.position.z=z}
    if(item.key==='bed')cat.bed={x,z};
    if(item.pin){item.pin.x=x;item.pin.z=z}
    else if(editing)(layout.fixed??={})[item.key]=[x,z];
    if(editing&&item===choice)marker.position.set(x,.081,z);
  }
  function build(){
    const d=data(),seen=new Set(unopened()),mine=new Set(deliveries());
    objects.clear();items=[];
    if(!Array.isArray(d.pins))d.pins=[];
    for(const [i,item] of fixed.entries()){
      const at=layout.fixed?.[item.key]||originals[i];position(item,at[0],at[1]);
      if(zone()==='hall'&&(item.key!=='shelf'||item.node.visible))items.push(item);
    }
    for(const pin of d.pins.slice(0,6)){
      const c=cardFor(pin?.key);
      if(!pin||!(c?mine.has(c.id)&&!seen.has(c.id):valid.has(pin.key)))continue;
      const model=c?createToy(c.model):makePiece(pin.key);
      const node=model.root;
      node.scale.setScalar(.54);node.rotation.y=.68+(pin.turn||0);node.position.y=.065;
      node.userData.interactive='pin:'+pin.key;objects.add(node);
      const item={pin,node,model,title:c?.name||pin.title,key:pin.key};
      position(item,pin.x,pin.z);items.push(item)
    }
    applyPaint();stamp=zone();refresh()
  }
  function refresh(){
    objects.visible=!mail.active;
    if(mail.active)return;
    const c=mail.displayed;
    if(c)mail.dock.visible=!editing&&!items.some(x=>x.key===c.id);
  }
  const bar=document.getElementById('editBar'),name=bar.querySelector('output');
  const select=bar.querySelector('select');
  function choose(x){
    choice=x;
    select.replaceChildren(...items.map((it,i)=>new Option(it.title,String(i))));
    marker.visible=!!choice;
    if(choice){
      select.value=String(items.indexOf(choice));
      marker.position.set(choice.node.position.x,.081,choice.node.position.z);
    }
    name.textContent=choice?'Тяни предмет или двигай стрелками':'Открой наборы и выбери предмет';
    for(const b of bar.querySelectorAll('[data-move]'))b.disabled=!choice;
    for(const b of bar.querySelectorAll('[data-pin]'))b.disabled=!choice?.pin
  }
  select.onchange=()=>choose(items[Number(select.value)]);
  function begin(){
    if(!editing){
      ctx.rest();before=JSON.stringify(layout);editing=true;world.controls.enabled=false;
      document.body.classList.add('arranging');bar.hidden=false;ctx.layout();
      world.resetCamera(true);
    }
    build();choose(items[0])
  }
  function close(save){
    if(!editing)return;
    if(!save)layout=JSON.parse(before);
    else {
      write('atelier2',layout);
      if(JSON.stringify(read('atelier2',null))!==JSON.stringify(layout)){
        name.textContent='Не хватает места для сохранения. Можно отменить изменения';return
      }
    }
    drag=null;editing=false;choice=null;world.controls.enabled=true;marker.visible=false;
    bar.hidden=true;document.body.classList.remove('arranging');
    build();ctx.layout();world.resetCamera(false);
    if(save)tip('Расстановка сохранена')
  }
  function add(key,title){
    const c=cardFor(key),p=passport();
    if(c&&(!p.prizes.includes(key)&&!deliveries().includes(key)||unopened().includes(key)))return;
    const ti=playthings.findIndex(x=>x[0]===key),si=sets.findIndex(a=>a.includes(key));
    if(!c&&(!valid.has(key)||(ti>=0&&!unlocked(ti,p,playthings))||(si>=0&&!unlocked(si,p,themes))||key==='goldhouse'&&p.letters<33))return;
    if(!editing)begin();
    const d=data();
    if(!d.pins.some(x=>x.key===key)){
      if(d.pins.length>=6){choose(items.at(-1));name.textContent='Шесть предметов · убери один, чтобы добавить новый';return}
      const points=[[1.66,.47],[-1.28,1.86],[2.67,1.76],[-1.64,-1.47],[.33,-1.54],[.1,2.86]];
      const [x,z]=points.find(([x,z])=>!d.pins.some(pin=>Math.hypot(pin.x-x,pin.z-z)<1.12))||points[0];
      d.pins.push({key,title,x,z,turn:0})
    }
    build();choose(items.find(x=>x.key===key))
  }
  function style(theme){
    if(!editing)begin();
    data().theme=theme;data().colors={};applyPaint()
  }
  function paint(field,n){
    if(!editing)begin();
    (data().colors??={})[field]=colors[n];applyPaint()
  }
  bar.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const action=b.dataset.act;
    if(action==='keep'||action==='cancel')return close(action==='keep');
    if(action==='more')return ctx.more();
    if(!choice)return;
    if(action==='drop'&&choice.pin){
      data().pins=data().pins.filter(p=>p!==choice.pin);build();choose(items.at(-1));return;
    }
    if(action==='turn'&&choice.pin){choice.pin.turn=(choice.pin.turn+Math.PI/4)%(2*Math.PI);choice.node.rotation.y=.68+choice.pin.turn}
    if(b.dataset.move){
      const [u,v]=b.dataset.move.split(',').map(Number),p=choice.node.position;
      position(choice,p.x+.174*(u+v),p.z+.174*(v-u));
    }
  };
  const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
  function project(e){
    const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
    ray.setFromCamera(ndc,world.camera);return ray.ray.intersectPlane(plane,point)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!editing)return;e.stopImmediatePropagation();e.preventDefault();
    if(drag||!project(e))return;
    const candidates=items.map(it=>({...it,hit:ray.intersectObject(it.key==='rug'?room.carpets.find(x=>x.visible)||it.node:it.node,true)[0]}))
      .filter(x=>x.hit).sort((a,b)=>a.hit.distance-b.hit.distance);
    const hit=candidates[0];
    if(hit)choose(items.find(x=>x.key===hit.key));
    if(!choice)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:choice.node.position.x-point.x,z:choice.node.position.z-point.z}
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!editing)return;e.stopImmediatePropagation();
    if(drag?.id===e.pointerId&&project(e))position(choice,point.x+drag.x,point.z+drag.z)
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
    if(!editing)return;e.stopImmediatePropagation();if(e.pointerId===drag?.id)drag=null
  },true);
  function tick(){
    if(stamp!==zone())build();refresh()
  }
  build();
  function relocate(pin,x,z){
    if(editing||!data().pins.includes(pin))return;
    pin.x=x;pin.z=z;write('atelier2',layout)
  }
  function quick(id){
    const index=fixed.findIndex(x=>x.key===id);
    if(index<0)return;
    const pos=fixed[index].node.position;
    originals[index]=[pos.x,pos.z];
    if(layout.fixed)delete layout.fixed[id];
    write('atelier2',layout);build()
  }
  return {begin,close,add,build,style,paint,colors,tick,objects,quick,relocate,get editing(){return editing},
    get pins(){return data().pins},get theme(){return data().theme},get selected(){return choice}}
}

