import * as T from 'three';
import {read,write} from './book.js';
export function createLife(world,room,yard){
  const prefs=read('climate'),day=new Date(),month=day.getMonth();
  const automatic=['winter','spring','summer','autumn'][Math.floor(((month+1)%12)/3)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g=yard.garden;
  const flakes=new T.BufferGeometry(),points=new Float32Array(210*3);
  flakes.setAttribute('position',new T.BufferAttribute(points,3));
  const drops=new T.Points(flakes,new T.PointsMaterial({color:0xffffff,size:.061,transparent:true,opacity:.85,depthWrite:false}));
  drops.frustumCulled=false;g.add(drops);
  const fireflies=new T.Group();g.add(fireflies);
  const geo=new T.SphereGeometry(.041,8,6),glow=new T.MeshBasicMaterial({color:0xffef80});
  for(let i=0;i<16;i++)fireflies.add(new T.Mesh(geo,glow));
  const cv=document.createElement('canvas');cv.width=512;cv.height=400;
  const ctx=cv.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,400);
  grad.addColorStop(0,'#1b225b');grad.addColorStop(1,'#7164b7');ctx.fillStyle=grad;ctx.fillRect(0,0,512,400);
  for(let i=0;i<54;i++){
    ctx.fillStyle='#ffefb0';ctx.beginPath();ctx.arc((i*177)%512,((i+1)*283)%400,i%3+1,0,Math.PI*2);ctx.fill();
  }
  ctx.beginPath();ctx.arc(362,103,54,0,2*Math.PI);ctx.fill();
  const moon=new T.CanvasTexture(cv);moon.colorSpace=T.SRGBColorSpace;
  const original=room.skyMaterial.map;
  const lamp=new T.PointLight(0xffaf63,5,6);lamp.position.set(-2.2,2.4,.36);room.group.add(lamp);
  const {hemi,key,fill,rim}=world.lights;
  const grass=yard.grass;grass.material=grass.material.clone();
  let night,weather,refresh=0;
  function apply(){
    const season=prefs.season&&prefs.season!=='auto'?prefs.season:automatic;
    const hour=new Date().getHours();
    night=prefs.time==='night'||(prefs.time!=='day'&&(hour>=20||hour<7));
    weather=prefs.weather&&prefs.weather!=='auto'?prefs.weather:season==='winter'?'snow':season==='autumn'?'rain':'clear';
    document.body.classList.toggle('night',night);
    hemi.intensity=night?.87:1.55;key.intensity=night?.78:weather==='rain'?1.5:2.05;
    key.color.setHex(night?0xaac7ff:0xfff0d2);fill.intensity=night?.45:.7;rim.intensity=night?1.12:.42;
    lamp.visible=night;room.skyMaterial.map=night?moon:original;room.sun.visible=!night&&weather!=='rain';
    drops.visible=weather!=='clear'&&!reduced;drops.material.color.setHex(weather==='snow'?0xffffff:0x76bcff);
    drops.material.size=weather==='snow'?.061:.043;
    grass.material.color.setHex(weather==='snow'?0xdce9fd:season==='autumn'?0xeac472:season==='spring'?0xb3df7b:0x93ce65);
    fireflies.visible=night&&weather!=='rain';
    yard.snow.visible=weather==='snow';
  }
  function choose(field,value){prefs[field]=value;write('climate',prefs);apply()}
  apply();
  function update(dt,t,outdoors){
    refresh-=dt;if(refresh<=0){refresh=60;apply()}
    if(!outdoors)return;
    const rain=weather==='rain';
    if(drops.visible){
      for(let i=0;i<points.length;i+=3){
        points[i]=((i*71)%831)/100-4.15+Math.sin(i+t)*.16;
        points[i+1]=4.6-(i*1.117+t*(rain?5.8:.61+(i%11)*.03))%4.6;
        points[i+2]=((i*341)%807)/100-4;
      }
      flakes.attributes.position.needsUpdate=true;
    }
    if(fireflies.visible)fireflies.children.forEach((f,i)=>{
      const x=reduced?0:t;f.position.set(3.2*Math.sin(i*12+x*.23),.58+.45*Math.sin(i+x*1.3),3.2*Math.cos(i*17+x*.31));f.scale.setScalar(.78+.46*Math.sin(i+x*2));
    });
  }
  return {prefs,choose,update,get weather(){return weather},get night(){return night}};
}
