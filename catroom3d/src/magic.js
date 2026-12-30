import * as T from 'three';
import {group,ball,star,ring,paw,makePiece,gold,white,ivory,blue,rose} from './craft.js';
const {sin,cos,PI}=Math;
export function ambience(ctx){
 const {world,cat,room,yard,life,places,audio,zone,tip,bubble}=ctx;
 const gentle=matchMedia('(prefers-reduced-motion: reduce)');
 const hall=places.areas.hall,sky=group(room.group,.55,2.58,-3.884);
 const win=document.createElement('canvas');win.width=320;win.height=254;
 const paint=win.getContext('2d'),texture=new T.CanvasTexture(win);texture.colorSpace=T.SRGBColorSpace;
 const pane=new T.Mesh(new T.PlaneGeometry(2.294,1.816),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
 sky.add(pane);
 const dust=new T.BufferGeometry(),dots=new Float32Array(126),colors=new Float32Array(42*4).fill(1);
 dust.setAttribute('position',new T.BufferAttribute(dots,3));
 dust.setAttribute('color',new T.BufferAttribute(colors,4));
 const light=new T.Points(dust,new T.PointsMaterial({color:0xfff2ae,vertexColors:true,transparent:true,toneMapped:false,depthWrite:false}));
 light.frustumCulled=false;room.group.add(light);
 const dream=group(world.scene),cloud=group(dream);
 for(let i=0;i<6;i++)ball(cloud,white,.49*cos(i*1.047),.261*sin(i*1.047),0,.41,.327,.122);
 for(let j=0;j<2;j++)ball(cloud,white,-.503+j*.231,-.782+j*.201,0,.066+.042*j);
 const wish=makePiece('ball');wish.root.position.set(0,-.331,.14);wish.root.scale.setScalar(.534);dream.add(wish.root);
 star(dream,.526,.188,.161,.136,gold);star(dream,-.551,.104,.161,.081,rose);
 const aurora=new T.Group();yard.garden.add(aurora);
 const veils=[0x4cfed5,0xb598ff,0x68bbff].map((c,i)=>{
   const geo=new T.PlaneGeometry(10,1.67,48,3),pos=geo.attributes.position;
   const fade=new Float32Array(pos.count*4);
   for(let j=0;j<pos.count;j++){
     const n=Math.floor(j/49),a=sin(PI*(j%49)/48)*(n===0||n===3?0:1);
     fade.set([1,1,1,a],j*4)
   }
   geo.setAttribute('color',new T.BufferAttribute(fade,4));
   const mat=new T.MeshBasicMaterial({color:c,vertexColors:true,transparent:true,opacity:.54,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
   const obj=new T.Mesh(geo,mat);obj.position.set(-2.51,3.763-i*.26,-2.681);obj.rotation.y=.72;
   aurora.add(obj);return pos
 });
 let shine=0,wet=0,pet=0,clock=0;
 const sunny=group(hall);sunny.userData.interactive='sun';
 const spot=ball(sunny,0xffef99,0,.067,0,.211,.017,.162);spot.material=new T.MeshBasicMaterial({color:0xffed96});
 star(sunny,0,.094,0,.129,ivory).rotation.x=-PI/2;
 const foot=group(world.scene),last=new T.Vector3(),prints=[];let seq=0;
 for(let i=0;i<12;i++){
   const o=group(foot);paw(o,blue,0,0,0,.065);o.rotation.x=-PI/2;o.visible=false;
   const m=new T.MeshBasicMaterial({color:0x5e99b0,transparent:true,depthWrite:false});o.children.forEach(c=>c.material=m);
   prints.push({o,m,age:9})
 }
 const bath=places.areas.bath;
 const frame=ring(bath,gold,-3.489,1.91,.42,.581,.057);frame.rotation.y=PI/2;
 for(let i=0;i<5;i++)star(bath,-3.421,1.91+.591*sin(i*1.256),.42+.591*cos(i*1.256),.066,ivory).rotation.y=PI/2;
 // A small live reflection. Only the kitten is drawn into this isolated target.
 const rt=new T.WebGLRenderTarget(192,192),camera=new T.OrthographicCamera(-1.06,1.06,1.06,-1.06,.04,24);
 const mirror=new T.Mesh(new T.CircleGeometry(.564,48),new T.MeshBasicMaterial({map:rt.texture,transparent:true,depthWrite:false}));
 mirror.position.set(-3.48,1.91,.42);mirror.rotation.y=PI/2;
 rt.texture.repeat.x=-1;rt.texture.offset.x=1;mirror.userData.interactive='mirror';bath.add(mirror);
 let reflected=-5;
 function reflect(t){
   if(t-reflected<.117)return;
   reflected=t;
   const pos=cat.group.position;
   camera.position.set(pos.x-5,1.36,pos.z);camera.lookAt(pos.x,.898,pos.z);
   const renderer=world.renderer,lastRT=renderer.getRenderTarget(),hide=[];
   try{
     for(const obj of world.scene.children)if(obj.visible&&obj!==cat.group&&!obj.isLight){obj.visible=false;hide.push(obj)}
     renderer.setRenderTarget(rt);renderer.render(world.scene,camera);
   }finally{renderer.setRenderTarget(lastRT);hide.forEach(obj=>obj.visible=true)}
 }
 // Draw precipitation on the existing pane. The 3D particles live outdoors.
 function precipitation(t,rain){
   if(rain){
     const shade=paint.createLinearGradient(0,0,0,254);
     shade.addColorStop(0,life.night?'rgba(26,35,79,.75)':'slategray');
     shade.addColorStop(.33,life.night?'rgba(42,49,98,.38)':'lightsteelblue');
     shade.addColorStop(1,'rgba(40,70,122,.24)');
     paint.fillStyle=shade;
     paint.beginPath();paint.moveTo(0,0);paint.lineTo(320,0);paint.lineTo(320,254);paint.lineTo(0,254);paint.fill();
     paint.fillStyle=life.night?'rgba(79,92,151,.84)':'rgba(115,142,176,.85)';
     for(let i=0;i<8;i++){
       paint.beginPath();paint.ellipse(i*52-20+11*sin(t*.4),5+9*cos(i*4),48,41,0,0,2*PI);paint.fill();
     }
   }else{
     paint.fillStyle=life.night?'lightsteelblue':'aliceblue';
     for(let i=0;i<5;i++){
       paint.beginPath();paint.ellipse(i*86,266+16*sin(i*5),98,48,0,0,2*PI);paint.fill();
     }
   }
   for(let layer=0;layer<2;layer++){
     paint.beginPath();
     for(let i=0;i<26;i++){
       const y=(i*167+layer*89+t*(rain?151+layer*85:26+layer*15))%288-18;
       const x=(i*79+layer*135+67)%369-18+(rain?-y*.18:12*sin(t+i));
       if(rain){
         const length=11+layer*7;
         paint.moveTo(x,y);paint.lineTo(x-length*.18,y+length);
       }else{
         const radius=2.3+layer*1.6;
         paint.moveTo(x+radius,y);paint.arc(x,y,radius,0,2*PI);
       }
     }
     if(rain){
       paint.lineCap='round';paint.lineWidth=2+layer;
       paint.strokeStyle=layer?'aliceblue':life.night?'steelblue':'rgba(48,93,154,.58)';paint.stroke();
     }else{
       paint.lineWidth=1.6;paint.strokeStyle='rgba(78,128,183,.5)';paint.stroke();
       paint.fillStyle=layer?'white':'rgba(241,250,255,.77)';paint.fill();
     }
   }
 }
 let lastWeather,lastNight,lastReduced;
 function windowView(t){
   paint.clearRect(0,0,320,254);
   if(life.weather==='rain'||life.weather==='snow'){
     precipitation(t,life.weather==='rain');
   }else if(life.night){
     const u=(t/6)%1;
     const x=346-u*391,y=27+114*u;
     const g=paint.createLinearGradient(x,y,x+72,y-24);
     g.addColorStop(0,'#fff7b2');g.addColorStop(1,'#fff0cc00');
     paint.strokeStyle=g;paint.lineWidth=4;paint.beginPath();paint.moveTo(x,y);paint.lineTo(x+72,y-24);paint.stroke();
     paint.fillStyle='#ffeca1';paint.beginPath();paint.arc(x,y,5,0,7);paint.fill();
   }else{
     for(let i=0;i<3;i++){
       const x=(t*8+i*167)%510-90;
       paint.fillStyle='#ffffffdf';
       for(let j=-1;j<2;j++){
         paint.beginPath();paint.ellipse(x+j*24,43+33*i+Math.abs(j)*8,27,19,0,0,7);paint.fill()
       }
     }
     paint.lineWidth=4;paint.strokeStyle='#525484';paint.lineCap='round';
     for(let i=0;i<3;i++){
       const x=(t*27+i*27)%461-85,y=97+i*16+sin(t*3)*11;
       paint.beginPath();paint.moveTo(x-12,y+sin(t*6)*8);paint.lineTo(x,y);paint.lineTo(x+12,y+sin(t*6)*8);paint.stroke()
     }
   }
   texture.needsUpdate=true
 }
 function playSun(){
   if(!sunny.visible)return;
   ctx.rest();const p=sunny.position;
   cat.moveTo(p.x,p.z,{speed:2.72,faceYaw:.68}).then(ok=>{
     if(!ok||zone()!=='hall'||!sunny.visible)return;
     cat.celebrate(.61);ctx.stars(cat.group.position.clone().setY(.34),5);audio.pop();bubble('Поймал лучик!')
   })
 }
 function touch(kind){
   if(kind==='mirror'){
     ctx.rest();cat.moveTo(-2.63,.43,{speed:2.14,faceYaw:-1.55}).then(ok=>{if(ok&&zone()==='bath'){cat.gesture('Wash');bubble('А кто это?');audio.meow()}});
     return true
   }
   if(kind==='sun'){playSun();return true}
   return false
 }
 function tick(dt,t,calm){
   const z=zone(),out=z==='garden',slow=gentle.matches?0:t;
   wet=Math.max(0,wet-dt);if(z==='bath'||out&&life.weather==='rain')wet=8;
   shine=Math.max(0,shine-dt);pet=Math.max(0,pet-dt);
   if(pet>0&&calm){cat.gaze={x:.65*sin(pet*5),y:-.48};cat.petLove=pet}
   else{if(cat.petLove>0&&calm)cat.gaze=null;cat.petLove=0}
   dream.visible=cat.sleeping&&!out&&calm;
   if(dream.visible){
     dream.position.copy(cat.group.position);dream.position.y=2.29+.061*sin(slow*2);
     dream.quaternion.copy(world.camera.quaternion);wish.pose(slow);
   }
   const snowy=out&&life.weather==='snow';
   if((wet||snowy||out&&life.weather==='rain')&&calm&&cat.state==='walk'&&last.distanceTo(cat.group.position)>.35){
     const mark=prints[seq++%12];mark.age=0;mark.m.color.setHex(snowy?0x7d9dbe:0x5493ae);
     mark.o.position.copy(cat.group.position);mark.o.position.x+=seq%2?.115:-.115;
     mark.o.position.y=.075;mark.o.rotation.z=cat.group.rotation.y+PI;last.copy(cat.group.position);
   }
   for(const print of prints){print.age+=dt;print.o.visible=calm&&print.age<3.4;print.m.opacity=.57*Math.max(0,1-print.age/3.4)}
   aurora.visible=life.night&&(life.weather==='snow'||shine>0);
   if(out&&aurora.visible)veils.forEach((v,j)=>{
     for(let i=0;i<v.count;i++){
       const x=(i%49)*.2083-5,n=Math.floor(i/49);
       v.setXYZ(i,x,.46*sin(x*1.54+slow*.72+j*.44)+(.59-n*.32)*(1+.36*cos(x*3+slow)),.23*cos(x+slow)+j*.086)
     }
     v.needsUpdate=true;
   });
   sunny.visible=calm&&!life.night&&!out&&life.weather==='clear'&&!gentle.matches;
   sunny.position.set(-.23+1.48*cos(slow*.87),0,-.248+1.131*sin(slow*1.14));
   if(out)return;
   clock-=dt;
   if(clock<=0||lastWeather!==life.weather||lastNight!==life.night||lastReduced!==gentle.matches){
     windowView(slow);
     lastWeather=life.weather;lastNight=life.night;lastReduced=gentle.matches;
     clock=gentle.matches?Infinity:life.weather==='rain'?.08:.117;
   }
   light.visible=room.sun.visible&&!gentle.matches;
   if(light.visible){
     // В ортокамере размер Points задаётся в пикселях. Пылинки появляются
     // внутри двух полос света и исчезают, не перескакивая через подоконник.
     light.material.size=Math.min(3,1.58*world.camera.zoom);
     light.material.opacity=Math.min(1,2*(room.sun.material?.opacity??.37));
     for(let n=0;n<colors.length/4;n++){
       const h=n%2?2.12:3.08,d=(n*.631+t*(.031+n%7*.002))%1;
       const y=d*h,i=n*3;
       dots[i]=-.48+(n*47%101)*.0205-.42*y+.073*sin(t+n);
       dots[i+1]=h-y;dots[i+2]=-3.76+1.33*y+.22*sin(n+t*.45);
       colors[4*n+3]=sin(PI*d)*(.67+.29*sin(n+t*1.23));
     }
     dust.attributes.position.needsUpdate=dust.attributes.color.needsUpdate=true
   }
   if(z==='bath')reflect(t);
 }
 return {tick,touch,sunny,foot,dream,love(){pet=1.98},aurora(){shine=90;life.choose('time','night');ctx.travel('garden');tip('Северное сияние над садом')}}
}

