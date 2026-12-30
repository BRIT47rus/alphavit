import * as T from 'three';
import {read,write} from './book.js';
import {dayCycle} from './day-cycle.js';

// Одна текстура окна. Готовые слои смешиваются только при смене света.
function skyPainter(texture){
  const {width:w,height:h}=texture.image,ctx=texture.image.getContext('2d');
  const layers={};
  for(const name of ['day','morning','evening','night']){
    const canvas=layers[name]=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    c.drawImage(texture.image,0,0);
    if(name==='day')continue;
    const dark=name==='night',dusk=name==='evening';
    const sky=c.createLinearGradient(0,0,0,h);
    const colors=dark?['#172354','#464380','#a377a7','#27275799']:
      dusk?['#6856a5','#f89790','#ffd88a','#cb6b6955']:['#7abced','#ffcfba','#ffedb9','#ffc47a33'];
    [0,.49,.68,.82].forEach((stop,i)=>sky.addColorStop(stop,colors[i]));
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const x=(dusk?.25:.76)*w,y=(dark?.24:.58)*h;
    const halo=c.createRadialGradient(x,y,6,x,y,93);
    halo.addColorStop(0,dark?'#ffebc5cc':'#fff0accf');
    halo.addColorStop(1,'#fce4c200');
    c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.fillStyle=dark?'#fff5ce':'#ffeba0';
    c.beginPath();c.arc(x,y,dark?35:27,0,Math.PI*2);c.fill();
    if(dark){
      for(let i=0;i<38;i++){
        c.beginPath();c.arc((i*137)%w,((i+1)*161)%(h*.7),i%3+.6,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#ffe594';c.fillRect(280,h-81,8,10);
    }
  }
  return weights=>{
    ctx.save();ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for(const key in layers)if(weights[key]>0){
      ctx.globalAlpha=Math.min(1,weights[key]);ctx.drawImage(layers[key],0,0);
    }
    ctx.restore();texture.needsUpdate=true;
  };
}

export function createLife(world,room,yard){
  const prefs=read('climate'),day=new Date(),month=day.getMonth();
  const automatic=['winter','spring','summer','autumn'][Math.floor(((month+1)%12)/3)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const g=yard.garden;
  const flakes=new T.BufferGeometry(),points=new Float32Array(210*3);
  flakes.setAttribute('position',new T.BufferAttribute(points,3));
  const drops=new T.Points(flakes,new T.PointsMaterial({color:0xffffff,size:.061,transparent:true,opacity:.85,depthWrite:false}));
  drops.frustumCulled=false;g.add(drops);
  const fireflies=new T.Group();g.add(fireflies);
  const geo=new T.SphereGeometry(.041,8,6),glow=new T.MeshBasicMaterial({color:0xffef80});
  for(let i=0;i<16;i++)fireflies.add(new T.Mesh(geo,glow));
  const paintSky=skyPainter(room.skyMaterial.map);
  const lamp=new T.PointLight(0xffaf63,5,6);lamp.position.set(-2.2,2.4,.36);room.group.add(lamp);
  const {hemi,key,fill,rim}=world.lights;
  const grass=yard.grass;grass.material=grass.material.clone();
  const keyColors={morning:new T.Color(0xffdfa6),day:new T.Color(0xfff0d2),evening:new T.Color(0xffb179),night:new T.Color(0xaac7ff)};
  const skyBlue=new T.Color(0xbdd4ff),skyCream=new T.Color(0xfff5e4);
  const rimGold=new T.Color(0xffbd6f),rimBlue=new T.Color(0xc2e3ff);
  const weights={};
  let night,weather,refresh=60,dreaming=false,twilight=0;
  let start,goal,elapsed=1,skyTimer=0;
  function light(dt){
    elapsed=reduced.matches?1:Math.min(1,elapsed+dt/1.2);
    const u=elapsed*elapsed*(3-2*elapsed);
    key.color.setScalar(0);
    for(const k in keyColors){
      const a=weights[k]=T.MathUtils.lerp(start[k],goal[k],u);
      key.color.r+=a*keyColors[k].r;key.color.g+=a*keyColors[k].g;key.color.b+=a*keyColors[k].b;
    }
    const {morning,day,evening,night:n}=weights;
    twilight=n+.67*evening;
    hemi.intensity=1.55-.16*morning-.4*evening-.62*n;
    hemi.color.lerpColors(skyCream,skyBlue,n+.34*evening);
    key.intensity=1.79*morning+2.05*day+1.66*evening+.84*n;
    if(weather==='rain')key.intensity*=.73+.27*n;
    fill.intensity=.7+.22*twilight;
    // Вечером тёплый свет падает спереди, чтобы были видны глаза и мордочка.
    fill.position.set(-7+9*twilight,5-2*twilight,5+4*twilight);
    rim.intensity=.42+.42*morning+.58*evening+.7*n;
    rim.color.lerpColors(rimBlue,rimGold,.56*morning+evening);
    lamp.intensity=5*twilight;lamp.visible=twilight>0;
    const sun=room.sun;
    sun.material.opacity=(weather==='rain'?0:weather==='snow'?.58:1)*(.46*morning+.37*day+.42*evening);
    sun.visible=sun.material.opacity>.001;
    sun.material.color.setRGB(1,1-.16*evening,1-.44*evening-.18*morning);
    skyTimer-=dt;
    if(skyTimer<=0||elapsed===1){paintSky(weights);skyTimer=.09}
  }
  function apply(){
    const season=prefs.season&&prefs.season!=='auto'?prefs.season:automatic;
    const cycle=dayCycle(dreaming?'night':prefs.time);
    night=cycle.phase==='night';
    document.body.dataset.time=cycle.phase;
    weather=prefs.weather&&prefs.weather!=='auto'?prefs.weather:season==='winter'?'snow':season==='autumn'?'rain':'clear';
    document.body.classList.toggle('night',night);
    if(!goal||Object.keys(goal).some(k=>goal[k]!==cycle.weights[k])){
      start=goal?{...weights}:cycle.weights;
      elapsed=goal?0:1;goal=cycle.weights;
    }
    light(0);
    drops.material.color.setHex(weather==='snow'?0xffffff:0x76bcff);
    drops.material.size=weather==='snow'?.061:.043;
    grass.material.color.setHex(weather==='snow'?0xdce9fd:season==='autumn'?0xeac472:season==='spring'?0xb3df7b:0x93ce65);
    fireflies.visible=night&&weather!=='rain';
    yard.snow.visible=weather==='snow';
  }
  function choose(field,value){prefs[field]=value;write('climate',prefs);apply()}
  apply();
  function update(dt,t,outdoors){
    refresh-=dt;if(refresh<=0){refresh=60;apply()}
    if(elapsed<1)light(dt);
    if(!outdoors)return;
    const rain=weather==='rain';
    drops.visible=weather!=='clear'&&!reduced.matches;
    if(drops.visible){
      for(let i=0;i<points.length;i+=3){
        points[i]=((i*71)%831)/100-4.15+Math.sin(i+t)*.16;
        points[i+1]=4.6-(i*1.117+t*(rain?5.8:.61+(i%11)*.03))%4.6;
        points[i+2]=((i*341)%807)/100-4;
      }
      flakes.attributes.position.needsUpdate=true;
    }
    if(fireflies.visible)fireflies.children.forEach((f,i)=>{
      const x=reduced.matches?0:t;f.position.set(3.2*Math.sin(i*12+x*.23),.58+.45*Math.sin(i+x*1.3),3.2*Math.cos(i*17+x*.31));f.scale.setScalar(.78+.46*Math.sin(i+x*2));
    });
  }
  return {prefs,choose,update,setDreaming(on){dreaming=on;apply()},
    get twilight(){return twilight},
    get dreaming(){return dreaming},get weather(){return weather},get night(){return night}};
}
