// Transparent, orthographic plates from the same animated GLBs used by the room.
import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';

const heroes=['Bukwosha','Pusha','Bublik','Ryzhulya','Lyodik','Umka'];
const rows=['Idle','Walk','Run','Joy','Worried','Surprise','Hello','Curious','Jump','Sit'];
const cards='assets/reader/cast/';
const adventure='../showcase/src/assets/adventure/';
const home='../showcase/src/assets/cast/';
const faces={idle:['Idle',.33],happy:['Hello',1.22],sad:['Worried',1.18],
  hint:['Surprise',.91],win:['Laugh',1.17],thinking:['Curious',1.48],wink:['Shy',1.24]};
const byName=(list,make)=>Object.fromEntries(list.map(make));
export const jobs={
  cards:byName(heroes,(hero,i)=>[cards+hero+'.webp',{hero,px:384,clip:['Proud','Hello','Joy','Proud','Hello','Curious'][i],at:1.28,turn:i%2?.15:-.14,fit:true}]),
  guide:{[home+'guide.webp']:{portrait:true,cols:5,px:240,at:.15}},
  wardrobe:byName(['awake','asleep'],state=>['../showcase/src/assets/logogames/trip/wardrobe-'+state+'.webp',{prop:state}]),
  theatre:byName(heroes,hero=>[cards+hero+'-play.webp',{hero,px:232,cols:12,rows:['Hello','Catch','Jump','Joy'],theatre:true}]),
  photo:{[adventure+'photo.webp']:{hero:'Pusha',clip:'Hello',at:1.17,px:720,height:576,prop:'garden'}},
  stickers:{
    ...byName(['artist','pencil','numbers','star','beret','glasses'],prop=>[home+prop+'.webp',{px:prop==='artist'?448:260,at:.12,prop}]),
    [home+'wave.webp']:{clip:'Hello',px:230,at:1.16,turn:-.32},
    [home+'wink.webp']:{clip:'Shy',portrait:true,px:230,at:1.25},
    [home+'upside.webp']:{clip:'Idle',portrait:true,px:230,at:.12,prop:'upside'},
  },
  maze:byName(['Bukwosha','Bublik'],hero=>['../laberint-game/assets/images/'+hero+'-v5.webp',{hero,cols:8,px:192,rows,ground:true}]),
  mazeHome:{'../laberint-game/assets/images/Bukwosha-home-v5.webp':{px:192,cols:8,ground:true,rows:['Wash','Stretch','Sleep']}},
  faces:{
    ...byName(Object.keys(faces).filter(n=>n!=='wink'),n=>['../en-game/assets/images/mascot/v5-'+n+'.webp',{px:192,clip:faces[n][0],at:faces[n][1],portrait:true}]),
    ...byName(['happy','win','thinking','wink','sad'],n=>['../apps/risuyka/client/src/art/'+n+'.webp',{px:192,clip:faces[n][0],at:faces[n][1],portrait:true}]),
  },
  reader:{
    'assets/reader/frame00.webp':{px:384,prop:'book'},
    'assets/reader/book.webp':{px:272,cols:6,frames:36,prop:'book',reader:true},
    'assets/reader/cuddle.webp':{px:272,cols:4,frames:12,clip:'Hug',prop:'heart',reader:true},
  },
  home:{
    [home+'letter.webp']:{px:576,prop:'block'},
    [home+'gaze.webp']:{px:344,cols:3,frames:9,prop:'block',gaze:true},
    [home+'sleep.webp']:{px:416,clip:'Sleep',at:.47,fit:true},
    [home+'peek.webp']:{px:196,portrait:true,clip:'Idle',at:.15},
    [home+'finish.webp']:{px:400,clip:'Joy',at:1.13,fit:true},
    ...byName(['Hello','Joy','Surprise','Shy','Stretch'],clip=>[home+clip+'.webp',{px:328,cols:12,clip}]),
  },
  trail:{
    [adventure+'pusha.webp']:{hero:'Pusha',clip:'Hello',at:1.24,px:440,height:488,fit:true},
    [adventure+'pusha-hello.webp']:{hero:'Pusha',clip:'Hello',cols:16,px:220,height:244},
    [adventure+'idle00.webp']:{px:192,clip:'Idle',turn:.37,at:.35},
    [adventure+'walk.webp']:{px:192,clip:'Walk',cols:12,turn:.89},
  },
};

const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.toneMapping=T.NeutralToneMapping;
r.toneMappingExposure=1.09;
r.shadowMap.enabled=true;
r.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
scene.add(new T.HemisphereLight(0xfffcfa,0xffdbc1,1.50));
function sun(x,y,z,c,p){
  const light=new T.DirectionalLight(c,p);
  light.position.set(x,y,z);light.target.position.y=1;
  scene.add(light,light.target);
  return light;
}
const key=sun(-4,6,5,0xfff0e2,2.2);
key.castShadow=true;
Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:16});
key.shadow.mapSize.set(1536,1536);
key.shadow.radius=6;key.shadow.bias=-.00023;key.shadow.normalBias=.006;
sun(3,2,4,0xc0e2ff,.85);
sun(2,3,-4,0xffdfb2,3.8);
const actor=new T.Group();
scene.add(actor);
function paintCover(kind){
  const c=canvas(512,512),g=c.getContext('2d');
  g.fillStyle=kind==='block'?'#ffcd53':'#228785';g.fillRect(0,0,512,512);
  g.lineWidth=13;g.strokeStyle=kind==='block'?'#e98b30':'#f9d984';
  g.beginPath();g.roundRect(24,24,464,464,51);g.stroke();
  g.fillStyle=kind==='block'?'#d93032':'#fff4c9';
  if(kind==='star'){
    g.beginPath();
    for(let i=0;i<10;i++){
      const d=(i%2?78:172),ang=i*Math.PI/5;
      g.lineTo(256+Math.sin(ang)*d,256-Math.cos(ang)*d);
    }
    g.fill();
  }else{
    g.textAlign='center';g.font='900 399px Arial';g.fillText(kind.length===1?kind:'А',256,395);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:tex,roughness:.65});
}
function box(group,x,y,z,w,h,d,color,cover){
  const body=new T.MeshStandardMaterial({color});
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),cover?[body,body,body,body,paintCover(cover),body]:body);
  o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);
  return o;
}
function garden(){
  const land=new T.Group();
  function mesh(geo,color,x,y,z){
    const o=new T.Mesh(geo,new T.MeshStandardMaterial({color}));
    o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;land.add(o);return o;
  }
  function round(x,y,z,size,color){
    const o=mesh(new T.SphereGeometry(1,24,16),color,x,y,z);
    o.scale.set(...size);return o;
  }
  box(land,0,-.076,0,9,.14,9,0xc0e579);
  const back=box(land,0,1.3,-4,.1+8,5,.05,0x88dafa);
  back.material=new T.MeshBasicMaterial({color:0x9fe0ff,toneMapped:false});
  for(const x of [-1.7,-.3,1.55])round(x,.07,-3,[1.6,.93,.6],0x64bf8a);
  for(const x of [-1.39,-1.02]){
    round(x,.7,-1,[.078,.62,.077],0x96532c);
    round(x,1.3,-1,[.4,.74,.36],0x549f57);
    round(x-.13,1.52,-.89,[.3,.48,.28],0x8bc956);
  }
  const x=.91;
  box(land,x,.58,-1.27,1.11,1.2,1.14,0xffddb0);
  box(land,x+.36,1.65,-1.43,.17,.48,.2,0xb64d38);
  box(land,x+.36,1.88,-1.43,.22,.07,.23,0xffcb76);
  mesh(new T.ConeGeometry(1.05,.77,4),0xff613d,x,1.5,-1.24).rotation.y=Math.PI/4;
  box(land,x-.22,.42,-.652,.36,.78,.08,0x128787);
  round(x-.12,.41,-.58,[.038,.038,.038],0xffcc30);
  box(land,x+.21,.6,-.65,.35,.37,.075,0xeb9145);
  for(const dx of [-1,1])for(const dy of [-1,1])box(land,x+.21+.076*dx,.61+.078*dy,-.60,.124,.129,.036,0xfff3a5);
  for(const d of [-1,1])for(let i=0;i<5;i++){
    const x=d*(.71+i*.155),y=.15+.061*Math.cos(i*3),z=-.47+.228*i;
    round(x,.028,z,[.16,.22,.13],0x64ae3b);
    for(let n=0;n<5;n++)round(x+.081*Math.sin(1.257*n),y+.081*Math.cos(1.257*n),z+.135,[.049,.049,.043],i%2?0xff94a0:0xfff9dc);
    round(x,y,z+.166,[.051,.051,.041],0xffba24);
  }
  return land;
}
function decorations(){
  const artist=new T.Group(),pencil=new T.Group(),numbers=new T.Group(),star=new T.Group(),glasses=new T.Group(),beret=new T.Group();
  function form(root,geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.43}));
    obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;root.add(obj);return obj;
  }
  const stick=(root,r,h,c,y)=>form(root,new T.CylinderGeometry(r,r,h,18),c,0,y,0);
  const oval=(root,c,x,y,z,w,h,d)=>form(root,new T.SphereGeometry(1,32,18),c,x,y,z).scale.set(w,h,d);
  const red=0xf84156,yellow=0xffbc22,blue=0x2488de,purple=0x8752ac,cream=0xffdda1,green=0x159c82;
  for(let i=0;i<3;i++){
    const block=box(numbers,(i-1)*.52,.29+(i===1?.06:0),.89,.50,.50,.43,[red,blue,yellow][i],String(i+1));
    block.rotation.set(.13,-.09*(i-1),.065*(i-1));
    block.material[4].color.set([0xffc7cf,0xfffcdd,0xc3ebff][i]);
  }
  stick(pencil,.10,1.3,yellow,.07);
  stick(pencil,.108,.13,0xa0c0cd,-.61);
  stick(pencil,.1,.14,red,-.737);
  form(pencil,new T.ConeGeometry(.10,.31,18),cream,0,.87,0);
  form(pencil,new T.ConeGeometry(.028,.085,18),0x24243f,0,.995,0);
  pencil.position.set(-.56,.86,.89);pencil.rotation.z=.47;
  const board=new T.Group();artist.add(board);board.position.set(-.41,.4,.87);
  oval(board,0xf5c17a,0,0,0,.50,.32,.077);
  [blue,green,yellow,red,purple].forEach((color,i)=>oval(board,color,-.32+.16*i,.12-.058*(i-2)**2,.074,.077,.071,.02));
  oval(board,0x844120,.04,-.136,.056,.09,.062,.015);
  board.rotation.z=.26;
  for(let i=0;i<2;i++){
    const brush=new T.Group();artist.add(brush);
    stick(brush,.043,.82,i?blue:green,0);
    stick(brush,.062,.18,0xffbd42,.44);
    oval(brush,i?red:purple,0,.63,0,.085,.15,.06);
    brush.rotation.z=i?-.43:-.12;brush.position.set(.56+.078*i,.64+.1*i,.86);
  }
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,d=i%2?.19:.339;
    shape[i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d);
  }
  shape.closePath();
  form(star,new T.ExtrudeGeometry(shape,{depth:.07,bevelSegments:6,bevelSize:.038,bevelThickness:.038}),yellow,0,.61,.96);
  for(const d of [-1,1])form(glasses,new T.TorusGeometry(.181,.024,12,42),0x32294c,d*.225,1.448,.93);
  box(glasses,0,1.45,.93,.115,.04,.034,0x32294c);
  oval(beret,blue,0,0,0,.47,.132,.376);
  oval(beret,0x16387e,0,-.074,0,.36,.065,.331);
  oval(beret,red,0,.143,0,.052,.045,.047);
  beret.position.set(-.106,1.963,.29);beret.rotation.z=.24;
  scene.add(artist,pencil,numbers,star,glasses,beret);
  return {artist,pencil,numbers,star,glasses,beret};
}
function props(){
  const block=new T.Group(),book=new T.Group();
  box(block,0,0,0,.60,.60,.60,0xea8935,'block');
  block.position.set(-.58,.33,.79);block.rotation.set(.095,.22,-.035);
  book.position.set(0,.39,.87);book.rotation.x=.175;
  for(const d of [-1,1]){
    const leaf=new T.Group();leaf.rotation.y=d*.39;book.add(leaf);
    box(leaf,d*.33,.036,-.045,.65,.656,.077,0xffefcd);
    box(leaf,d*.35,0,.011,.693,.68,.054,0x126561,d>0?'star':'book');
    if(d===1)box(leaf,.45,-.35,-.018,.085,.14,.012,0xf26255);
  }
  box(book,0,0,.035,.075,.687,.068,0x194462);
  const heart=new T.Shape();
  heart.moveTo(0,-.17);
  heart.bezierCurveTo(-.45,.15,-.12,.28,0,.116);
  heart.bezierCurveTo(.12,.28,.45,.15,0,-.17);
  const love=new T.Mesh(new T.ExtrudeGeometry(heart,{depth:.07,bevelThickness:.045,bevelSize:.034,bevelSegments:6}),new T.MeshStandardMaterial({color:0xf43655,roughness:.33}));
  love.position.set(0,.81,.94);
  scene.add(block,book,love);
  return {block,book,heart:love,...decorations()};
}
const cache=new Map();
async function puppet(id){
  if(cache.has(id))return cache.get(id);
  const {scene:model,animations}=await new GLTFLoader().loadAsync('/assets/models/cast/'+id+'.glb');
  model.traverse(o=>{
    if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}
    if(/Ball$/.test(o.name))o.visible=false;
  });
  const mixer=new T.AnimationMixer(model);
  const actions=new Map(animations.map(a=>[a.name,mixer.clipAction(a)]));
  const result={model,mixer,actions};
  cache.set(id,result);
  return result;
}
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const items=props();
function shoot(cx,cy,width,aspect){
  camera.left=-width/2;camera.right=width/2;
  camera.top=width/(2*aspect);camera.bottom=-camera.top;
  camera.position.set(cx,cy,8);
  camera.updateProjectionMatrix();
  r.render(scene,camera);
}
// Measure the rendered alpha, not the rest pose. A skinned mesh includes
// invisible blink and grip nodes and cannot be framed by its bounding box.
function measure(aspect){
  shoot(0,1.25,4,aspect);
  const {width:w,height:h}=r.domElement;
  const g=canvas(w,h).getContext('2d');
  g.drawImage(r.domElement,0,0);
  const image=g.getImageData(0,0,w,h).data;
  let l=w,b=0,t=h,u=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(image[(y*w+x)*4+3]<25)continue;
    l=Math.min(l,x);u=Math.max(u,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(b<=t)throw Error('Empty frame');
  return [(l+u-w)*2/w,1.25+(h/2-b)*4/w,Math.max((u-l)*4/w,(b-t)*4/h)/.90];
}
// Register the pupils and feet with the six accessory plates of the 960 × 824 room.
async function wardrobe(eye){
 const size=136,pose="Sit",at=1.45,angle=.17;
 const {model,mixer,actions}=await puppet('Bukwosha');
 actor.clear();actor.add(model);actor.rotation.y=0;actor.position.x=0;camera.rotation.z=0;
 for(const entry of Object.values(items))entry.visible=false;
 mixer.stopAllAction();const action=actions.get(pose);action.play();action.time=at;mixer.update(0)
 if(eye)for(const lid of ['BlinkL','BlinkR'])model.getObjectByName(lid).scale.setScalar(1);
 camera.rotation.x=-angle;
 camera.position.set(0,1,8);camera.position.applyAxisAngle(new T.Vector3(1,0,0),-angle);
 camera.updateMatrixWorld(true);
 model.updateMatrixWorld(true);
 const loc=name=>{
   const focus=model.getObjectByName(name)?.getWorldPosition(new T.Vector3())||new T.Vector3()
   return focus.applyMatrix4(camera.matrixWorldInverse)
 }
 const l=loc('Eye_L'),rt=loc('Eye_R'),mid=(l.x+rt.x)*.5
 const w=960,h=824;
 const f=new T.Box3()
 model.traverse(o=>{if(o.isMesh&&o.visible){
    const c=new T.Vector3()
    for(let i=0;i<o.geometry.attributes.position.count;i+=3){
      o.getVertexPosition(i,c);c.applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);f.expandByPoint(c)
    }
 }})
 camera.left=mid-483/size;camera.right=camera.left+w/size;
 camera.bottom=f.min.y-(h-484)/size;camera.top=camera.bottom+h/size
 const oval=new T.Mesh(new T.PlaneGeometry(1.3,.28),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.27,.12,.19,.57*pow(max(0.,1.-dot(p,p)),1.6));}'
 }))
 oval.position.set(mid,f.min.y+.049,-10).applyMatrix4(camera.matrixWorld)
 oval.quaternion.copy(camera.quaternion)
 scene.add(oval)
 r.setSize(w*2,h*2,false);camera.updateProjectionMatrix();r.render(scene,camera)
 scene.remove(oval)
 const surface=canvas(w,h),g=surface.getContext('2d')
 g.imageSmoothingQuality='high';g.drawImage(r.domElement,0,0,w,h);
 return surface.toDataURL('image/webp',.98)
}
export async function render({hero='Bukwosha',px,height=px,clip='Idle',rows=[clip],cols=1,frames=rows.length*cols,turn=0,at,ground,fit,portrait,reader,gaze,prop,theatre}){
  if(prop==='awake'||prop==='asleep')return wardrobe(prop==='asleep');
  const {model,mixer,actions}=await puppet(hero);
  const ball=model.getObjectByName(hero+'Ball');
  if(prop==='garden'&&!items.garden){items.garden=garden();scene.add(items.garden)}
  actor.position.x=prop==='garden'?-.18:0;
  camera.rotation.x=prop==='garden'?-.09:0;
  camera.rotation.z=prop==='upside'?Math.PI:0;
  for(const [name,item] of Object.entries(items))item.visible=prop===name;
  actor.clear();actor.add(model);actor.rotation.y=turn;
  const aspect=px/height;
  const sheet=canvas(cols*px,Math.ceil(frames/cols)*height);
  const g=sheet.getContext('2d');
  g.imageSmoothingQuality='high';
  r.setSize(px*2,height*2,false);
  for(let i=0;i<frames;i++){
    let name=rows[Math.floor(i/cols)%rows.length],phase=(i%(frames/rows.length))/(frames/rows.length);
    if(reader&&prop==='book'){
      name=i<16?'Idle':i<30?'Hello':'Curious';
      phase=i<16?i/16:i<30?(i-16)/14:(i-30)/11;
      items.book.rotation.y=.048*Math.sin(Math.PI*phase*2);
    }else if(reader){
      phase=i/24;
      items.heart.scale.setScalar(Math.max(.001,Math.sin(phase*Math.PI)));
    }
    mixer.stopAllAction();
    const action=actions.get(name);
    // Sample one full stride. The 3 s GLB contains several strides.
    const cycles=name==='Walk'?3:name==='Run'?(hero==='Bukwosha'?5:4):1;
    action.play();action.time=at??(gaze?0:phase*action.getClip().duration/cycles);
    mixer.update(0);
    if(ball)ball.visible=name==='Catch';
    if(hero==='Bukwosha'&&name==='Sleep'){
      for(const lid of ['BlinkL','BlinkR'])model.getObjectByName(lid).scale.setScalar(1);
    }
    actor.rotation.y=ground&&['Walk','Run'].includes(name)?.65:turn;
    if(gaze){
      const head=model.getObjectByName('Head');
      const side=i%3-1,up=Math.floor(i/3)-1;
      head.rotateY(side*.235);head.rotateX(up*.14);
    }
    if(portrait){
      // Fold the tail behind the body so its end doesn't enter the close-up.
      const tail=model.getObjectByName('Tail1');
      const axis=tail.parent.getWorldQuaternion(new T.Quaternion());
      const tuck=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.84);
      tail.quaternion.premultiply(axis.clone().invert().multiply(tuck).multiply(axis));
      if(name==='Shy')model.getObjectByName('BlinkL').scale.setScalar(1);
      if(cols===5){
        model.traverse(o=>{
          const index=o.morphTargetDictionary?.Chew;
          if(index!=null)o.morphTargetInfluences[index]=i===4?0:i/3;
        });
        if(i===4)for(const lid of ['BlinkL','BlinkR'])model.getObjectByName(lid).scale.setScalar(1);
      }
      shoot(0,1.43,1.54,1);
      g.drawImage(r.domElement,i*px,0,px,px);continue;
    }
    let cx=hero==='Bukwosha'?-.098:0,base=0,width=2.39*aspect;
    if(hero==='Bukwosha'&&['Walk','Run'].includes(name))cx=-.18;
    if(fit)[cx,base,width]=measure(aspect);
    if(theatre){
      width=hero==='Ryzhulya'?3.48:3.04;
      if(hero==='Ryzhulya')cx=.48;
      if(name==='Catch')actor.rotation.y=-.58;
    }
    if(prop==='garden')base+=.71;
    if(['artist','numbers','star','glasses','pencil','beret'].includes(prop))cx=0;
    if(prop==='glasses')items.book.visible=true;
    if(name==='Sleep'&&!ground)width*=1.08;
    if(ground&&['Sleep','Wash','Stretch'].includes(name)){
      const [x,y,w]=measure(aspect);
      cx=x;base=y;width=Math.max(width,w);
    }
    if(ground&&name==='Jump')base=measure(aspect)[1];
    shoot(cx,base+.45*width/aspect,width,aspect);
    g.drawImage(r.domElement,(i%cols)*px,Math.floor(i/cols)*height,px,height);
  }
  return sheet.toDataURL('image/webp',frames>1?.89:.96);
}
