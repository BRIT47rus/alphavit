import * as T from 'three';
import {letter,star as charm,paw} from './toymaker.js';
const star=(g,c,x,y,z,r)=>charm(g,x,y,z,r,c);

// One painted surface per room keeps the embroidery to a single draw call.
export function makeMat(key){
  const palette={
    kitchen:['#ffbd66','#ffdf94','#fff2c7','#e67f47'],bath:['#57b4cf','#9ee5eb','#e7ffff','#69ccc9'],
    bedroom:['#9672c1','#d4b8ef','#fff0d6','#b396d6'],games:['#45b39c','#a0e2d5','#ffefc2','#68c9b0'],
    attic:['#cb724b','#ffca90','#fff0c4','#e89d6a']
  };
  const [trim,center,ivory,accent]=palette[key];
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const c=cv.getContext('2d');
  c.translate(256,256);
  function dot(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
  dot(0,0,256,trim);dot(0,0,247,accent);dot(0,0,211,ivory);dot(0,0,205,center);
  c.beginPath();c.arc(0,0,195,0,Math.PI*2);c.setLineDash([6,7]);c.lineWidth=3;c.strokeStyle=ivory;c.stroke();
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);
    if(i%2===0){dot(0,228,5,ivory);continue}
    if(key==='bath'){
      dot(0,228,12,ivory);dot(0,228,9,trim);dot(-4,224,3,ivory)
    }else if(key==='bedroom'||key==='attic'){
      c.beginPath();
      for(let j=0;j<10;j++){const a=j*Math.PI/5,r=j%2?7:15;c.lineTo(Math.sin(a)*r,228-Math.cos(a)*r)}
      c.fillStyle=ivory;c.fill();
    }else{
      dot(0,232,8,ivory);
      for(const j of [-1,0,1])dot(j*9,217+Math.abs(j)*4,4,ivory)
    }
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.Mesh(new T.CircleGeometry(1,80),new T.MeshLambertMaterial({map}));
  mat.rotation.x=-Math.PI/2;mat.scale.set(2.42,1.98,1);mat.position.set(0,.026,.1);return mat
}

export function furnish({areas,group,ball,box,mesh,bear,garden,sand,plot}){
  const {hall,kitchen,bath,bedroom:bed,games,attic}=areas;
  const milk=0xfff0cf,white=0xfffcf8,berry=0xdd494f,gold=0xffbc38,navy=0x453359,teal=0x2eae9d,
    mint=0x83ddbc,blue=0x5495d7,peach=0xffad74,pink=0xf992a2,wood=0xb46a48;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // The wall postbox stays in the hall. Only an unopened parcel makes the letter fly.
  // Leave the three book positions clear, including the cover nearest the clock.
  const post=group(hall,-3.78,1.88,-.65);
  post.rotation.y=Math.PI/2;post.userData.interactive='postbox';
  box(post,wood,0,0,0,1.1,.78,.22);
  box(post,berry,0,0,.14,1.07,.75,.22);
  box(post,gold,0,-.35,.17,1.13,.086,.25);
  for(const s of [-1,1])box(post,teal,.29*s,.48,.1,.76,.14,.5).rotation.z=-s*.48;
  box(post,navy,0,.2,.26,.81,.083,.045);
  paw(post,milk,0,-.14,.257,.131);
  const letterBox=group(post,0,.95,.58);
  box(letterBox,milk,0,0,0,1.02,.68,.092);
  const wings=[];
  for(const s of [-1,1]){
    box(letterBox,peach,.235*s,.15,.058,.59,.041,.032).rotation.z=s*.62;
    box(letterBox,peach,s*.37,-.185,.052,.32,.035,.03).rotation.z=-s*.68;
    const wing=group(letterBox,.49*s,.04,-.04);wings.push(wing);
    for(let i=0;i<3;i++)ball(wing,white,s*(.22-.044*i),.13-i*.119,0,.29-i*.044,.102,.069).rotation.z=s*(.47-i*.19);
  }
  ball(letterBox,berry,0,-.023,.085,.155,.155,.057);paw(letterBox,milk,0,-.063,.144,.063);
  const sparks=[-1,1,1].map((s,i)=>star(letterBox,gold,s*(i===2?.76:.6),i===2?-.46:.45,.08,.113));
  letterBox.visible=false;
  // Magnets, stove knobs, rising steam and a bowl of apples.
  const magnets=group(kitchen,-2.478,1.93,.48);magnets.rotation.y=Math.PI/2;
  for(let i=0;i<3;i++){
    const block=group(magnets,(i-1)*.377,.08*Math.sin(i*4),0);
    block.rotation.z=.16*(i-1);box(block,[pink,mint,gold][i],0,0,0,.344,.39,.066);
    letter(block,'МЯУ'[i],0,0,.04,.37)
  }
  box(magnets,white,.24,-.88,0,.63,.76,.023).rotation.z=.15;
  ball(magnets,berry,.25,-.57,.026,.079,.077,.034);paw(magnets,teal,.225,-.95,.02,.114);
  for(let i=0;i<4;i++)ball(kitchen,gold,1.04+i*.218,1.005,-2.64,.06,.06,.04);
  box(kitchen,0x754760,1.37,.54,-2.66,.8,.39,.048);
  box(kitchen,0xffbd67,1.37,.46,-2.63,.69,.072,.036);
  for(const s of [-1,1])box(kitchen,navy,1.38+s*.49,1.56,-3.18,.24,.135,.38);
  ball(kitchen,teal,2.69,1.26,-3,.58,.137,.397);
  for(let i=0;i<4;i++)ball(kitchen,0x64b25b,2.44+i*.17,1.54,-2.98+.19*Math.sin(i),.105,.058,.046).rotation.z=.4+i;
  const steam=Array.from({length:5},()=>ball(kitchen,white,1.4,2,-3,.1));
  steam[0].material=steam[0].material.clone();Object.assign(steam[0].material,{transparent:true,opacity:.54,depthWrite:false});
  steam.forEach(m=>m.material=steam[0].material);
  // Towel ladder, porthole mirror, tiny bottles and trim around the bath.
  const wash=group(bath,-3.68,0,.42);wash.rotation.y=Math.PI/2;
  ball(wash,teal,0,1.91,0,.72,.72,.12);ball(wash,milk,0,1.91,.039,.65,.65,.11);
  ball(wash,0x9fe5f4,0,1.91,.087,.58,.58,.089);
  for(const j of [0,1])box(wash,white,.11-j*.17,2.09-j*.073,.181,j?.165:.403,.047,.024).rotation.z=.811;
  box(wash,wood,0,1.08,.12,1.78,.09,.38);
  for(let j=0;j<3;j++){
    box(wash,[peach,teal,pink][j],.48-j*.48,.668,.277,.44,.79,.146);
    box(wash,milk,.48-j*.48,.41,.352,.44,.07,.031)
  }
  for(const s of [-1,1]){
    box(bath,milk,.85+s*1.692,.97,-2.74,.19,.16,1.63);
    box(bath,milk,.85,.97,-2.74+s*.74,3.54,.16,.18)
  }
  box(bath,mint,.86,.54,-1.96,3.23,.54,.04);
  for(let i=0;i<6;i++)ball(bath,white,-.43+i*.51,.51+.066*Math.sin(3*i),-1.93,.065+(i%3)*.035,.068+(i%3)*.035,.026);
  for(let j=0;j<3;j++){
    const x=-.61+j*.264,h=.24+.129*(j%2);
    box(bath,[blue,pink,teal][j],x,1.05+h/2,-3.46,.21,h,.18);
    box(bath,gold,x,1.11+h,-3.46,.128,.09,.13);
  }
  // Star mobile and luminous stars over the pillow.
  const mobile=group(bed,-.08,3.05,-2.47);mobile.rotation.y=.56;
  box(mobile,wood,0,.13,0,1.69,.062,.066);
  const hanging=[];
  for(let i=0;i<5;i++){
    const h=.34+.18*(i%3),x=(i-2)*.366;
    box(mobile,milk,x,.13-h/2,0,.021,h,.023);
    hanging.push(star(mobile,i%2?pink:gold,x,.13-h,0,i===2?.255:.137))
  }
  const moonGlow=new T.MeshStandardMaterial({color:gold,emissive:0xff9f28,roughness:.5});
  hanging[2].material=moonGlow;
  box(bed,wood,-.472,.86,-2.6,.18,1.35,1.88);
  for(const z of [-3.48,-1.72])ball(bed,gold,-.472,1.58,z,.105);
  box(bed,0xe6c6ef,.507,.942,-2.6,.214,.277,1.983);
  for(let i=0;i<6;i++)star(bed,milk,.79+i*.388,.906,-1.598,.077);
  // Teddy has a scarf, paws and button highlights. Read the pyramid from the front.
  for(const s of [-1,1]){
    ball(bear,white,s*.23+.015,1.599,.592,.023);
    ball(bear,0xf09184,s*.388,1.416,.467,.112,.062,.039);
    const shoulder=group(bear,s*.497,1.016,.113);
    if(s>0)shoulder.name='BearShoulder';
    ball(shoulder,wood,s*.066,-.173,0,.195,.345,.216).rotation.z=s*.472;
    paw(bear,peach,s*.39,.223,.715,.085);
    ball(bear,berry,s*.159,1.022,.506,.19,.127,.097).rotation.z=s*.37;
  }
  ball(bear,gold,0,1.021,.561,.103);
  let k=0;
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
    const x=.4+(j+i*.5)*.64,y=.31+i*.62;
    box(games,milk,x,y,-2.466,.47,.47,.027);
    letter(games,'АБВГДЕЁЖЗИ'[k++],x,y,-2.448,.485)
  }
  // A small wooden stall with striped fabric and a perched bird by the sandbox.
  for(const x of [-.8,.8])box(sand,wood,x,1.18,-.642,.111,2.23,.12);
  for(let i=0;i<7;i++){
    const x=-.894+i*.298,c=i%2?milk:0xee6961;
    box(sand,c,x,2.25,-.423,.302,.094,.915).rotation.x=.219;
    ball(sand,c,x,2.108,.031,.148,.143,.044);
  }
  const bird=group(garden,.55,.42,-1.971);
  bird.rotation.y=.92;
  ball(bird,blue,0,.164,0,.222,.21,.252);
  ball(bird,milk,0,.159,.079,.183,.18,.193);
  ball(bird,blue,0,.398,.074,.211);
  for(const s of [-1,1]){
    ball(bird,navy,s*.093,.415,.253,.039);
    ball(bird,white,s*.093+.01,.426,.289,.012);
    const wing=ball(bird,teal,s*.191,.216,-.062,.062,.116,.19);
    wing.rotation.x=.472;
    wing.name='Wing';
  }
  ball(bird,gold,0,.344,.277,.087,.046,.09);
  ball(bird,blue,0,.23,-.241,.097,.052,.214).rotation.x=.64;
  bird.userData.interactive='bird';
  box(plot,wood,0,.12,.475,.59,.31,.069);paw(plot,milk,0,.071,.524,.078);
  // Decorative bulbs light up after dusk, with no extra real-time lights.
  const bulbs=[],halos=new Map(),haloCanvas=document.createElement('canvas');
  haloCanvas.width=haloCanvas.height=64;
  const paint=haloCanvas.getContext('2d'),glow=paint.createRadialGradient(32,32,1,32,32,32);
  glow.addColorStop(0,'rgba(255,244,185,.97)');
  glow.addColorStop(.32,'rgba(255,215,145,.58)');
  glow.addColorStop(.68,'rgba(255,182,114,.14)');
  glow.addColorStop(1,'rgba(255,164,88,0)');
  paint.fillStyle=glow;paint.fillRect(0,0,64,64);
  const haloMap=new T.CanvasTexture(haloCanvas);haloMap.colorSpace=T.SRGBColorSpace;
  const haloGeometry=new T.PlaneGeometry(.76,.76);
  const haloMaterial=new T.MeshBasicMaterial({map:haloMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const offset=new T.Matrix4(),tint=new T.Color();
  for(const parent of [hall,attic,bed,games]){
    const string=group(parent,-3.84,3.77,.54);string.rotation.y=Math.PI/2;
    const halo=new T.InstancedMesh(haloGeometry,haloMaterial,10);
    halo.userData.noHit=true;string.add(halo);halos.set(parent,halo);
    let last;
    for(let i=0;i<10;i++){
      const x=-3.09+i*.65,y=.093*Math.cos(i*Math.PI/4.5);
      if(last)box(string,wood,x-.325,(last.y+y)/2,0,Math.hypot(.65,y-last.y),.023,.023).rotation.z=Math.atan2(y-last.y,.65);
      const bulb=ball(string,[gold,pink,teal,milk][i%4],x,y-.08,.012,.079,.108,.073);
      bulb.material=bulb.material.clone();bulb.material.emissive.copy(bulb.material.color);
      halo.setMatrixAt(i,offset.makeTranslation(x,y-.08,.003));
      halo.setColorAt(i,tint.setScalar(1).lerp(bulb.material.color,.48));
      last={y};bulbs.push(bulb);
    }
  }
  let hop=0;
  const hallBulbs=bulbs.filter(m=>m.parent.parent===hall);
  return {bird,letterBox,hallBulbs,haloMap,chirp(){hop=1},tick(t,dt,current,out,twilight,dreaming){
    const time=reduced.matches?0:t;
    if(out){
      hop=Math.max(0,hop-dt*.72);
      bird.position.y=.42+(reduced.matches?0:hop?.95*Math.sin(Math.PI*hop):.15*Math.pow(Math.max(0,Math.cos(time*2)),8));
      bird.rotation.y=.92+.57*Math.sin(time*(hop?4:1));
      bird.rotation.z=.12*Math.sin(time*2);return
    }
    const string=halos.get(areas[current]);
    if(string){
      string.visible=!dreaming&&twilight>.01;
      haloMaterial.opacity=.88*twilight;
      for(const [i,m] of bulbs.entries())if(m.parent.parent===areas[current]){
        m.material.emissiveIntensity=dreaming?0:.08+twilight*(1.34+.16*Math.sin(time+i));
      }
    }
    if(current==='kitchen')steam.forEach((m,i)=>{
      const p=(time*.52+i*.2)%1;m.position.set(1.37+.156*Math.sin(i+time),1.92+p*.93,-3.18);
      m.scale.setScalar(.117*Math.sin(Math.PI*p));
    });
    if(current==='bedroom'){
      moonGlow.emissiveIntensity=.13+.87*twilight;
      mobile.rotation.z=.089*Math.sin(time*1.41);
      hanging.forEach((m,i)=>m.rotation.y=.69*Math.sin(time*1.24+i));
    }
    if(current==='hall'&&letterBox.visible){
      letterBox.position.y=.97+.116*Math.sin(time*2.52);
      letterBox.rotation.z=.088*Math.sin(time*2.52);letterBox.rotation.y=-.49;
      wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*.37*Math.sin(time*7.2));
      sparks.forEach((s,i)=>s.scale.setScalar(.093+.044*Math.sin(time*4+i*2)))
    }
  }}
}

