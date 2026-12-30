import {progress,read} from './book.js';
import {metOnMap} from './map-friends.js';
import {sproutUrl,shelfTitles} from './garden-keepsakes.js';
import {readerPrizes,readingAsset,readingRank,readingKey} from './reader-pet.js';
import * as T from 'three';
import {batchDecor} from './decor-batch.js';

const colors=new Map();
function mesh(group,geo,color,x,y,z) {
  if(!colors.has(color)) colors.set(color,new T.MeshLambertMaterial({color}));
  const m=new T.Mesh(geo,colors.get(color));
  m.position.set(x,y,z);
  group.add(m);
  return m;
}
const sphere=new T.SphereGeometry(1,16,10), cube=new T.BoxGeometry();
function oval(g,c,x,y,z,a,b=a,d=a){
  const m=mesh(g,sphere,c,x,y,z);m.scale.set(a,b,d);return m;
}
function box(g,c,x,y,z,a,b,d){
  const m=mesh(g,cube,c,x,y,z);m.scale.set(a,b,d);return m;
}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
export function createGarden(scene,room){
  const garden=group(scene);
  const art=read('artwork');
  garden.visible=false;
  const wood=0xb36a44, cream=0xffefcd, leaf=0x65b65b, yellow=0xffc346;
  box(garden,wood,0,-.34,0,8.35,.53,8.35);
  const grass=box(garden,0xa7d86d,0,-.08,0,8.4,.15,8.4);
  for(let i=0;i<2;i++){
    const fence=group(garden);fence.rotation.y=i*Math.PI/2;
    for(let j=-9;j<=9;j++){
      box(fence,cream,j*.439,.61,-3.98,.37,1.22,.13);
      oval(fence,cream,j*.439,1.22,-3.98,.185,.16,.065);
    }
    for(const y of [.29,.92])box(fence,0xe3aa70,0,y,-3.87,8.25,.12,.1);
    batchDecor(fence,cube);
    batchDecor(fence,sphere);
  }
  for(const [x,z,h] of [[-3.1,-2.95,2.52],[3.32,-3.47,2.38],]){
    oval(garden,0x86bd58,x,0,z,1.02,.022,.78);
    mesh(garden,new T.CylinderGeometry(.13,.25,h,10),wood,x,h/2,z);
    for(const [dx,dy,dz,r,c] of [[0,.5,0,.85,0x9ad547],[-.47,0,.1,.76,leaf],[.48,0,0,.75,0x75c741],[0,.06,.47,.74,0x8dd556]])
      oval(garden,c,x+dx,h+dy,z+dz,r,r*.94,r);
    for(let n=0;n<6;n++)oval(garden,art.Я?.colors?.[0]??(n%2?0xfb6854:yellow),x+Math.sin(n*2)*.73,h-.27+n*.166,z+.98-Math.abs(Math.sin(n*2))*.29,.14);
  }
  const blossoms=[];
  for(let i=0;i<18;i++){
    const x=i<9?-3.63:-2.5+(i-9)*.6,z=i<9?-2.25+i*.55:-3.56;
    const h=.29+.18*Math.sin(i*3.4)**2;
    box(garden,0x499651,x,h/2,z,.046,h,.046);
    oval(garden,leaf,x+.09,.15,z,.14,.075,.09);
    const bloom=group(garden,x,h,z);blossoms.push(bloom);bloom.rotation.set(-.35,.58,0);
    for(let p=0;p<5;p++) oval(bloom,[0xff7796,cream,0xbb92e9][i%3],.108*Math.cos(p*1.257),.108*Math.sin(p*1.257),0,.085);
    oval(bloom,yellow,0,0,.066,.074);
    batchDecor(bloom,sphere);
  }
  for(let i=0;i<7;i++)oval(garden,0xf5d4a0,Math.sin(i*.8)*.46,.006,3.8-i*.66,.5,.023,.28);
  // Стебли, кроны, плоды и дорожка. Подвижные предметы добавляются ниже.
  batchDecor(garden,cube);
  batchDecor(garden,sphere);
  const house=group(garden,-1.28,0,-3.08);
  box(house,0xffb46f,0,.62,0,1.55,1.24,1.26);
  for(const sign of [-1,1])box(house,0xe35f52,sign*.46,1.47,0,1.22,.16,1.56).rotation.z=-sign*.57;
  oval(house,0x68434a,0,.44,.642,.426,.563,.02);
  box(house,wood,0,.09,.78,1.24,.15,.46);
  const pond=group(garden,2.68,0,2.6);
  oval(pond,0x4ab8d8,0,.025,0,1.22,.066,.94);
  for(let i=0;i<15;i++)oval(pond,i%2?0xbcab95:0xe2cdab,1.17*Math.cos(i*.419),.075,.91*Math.sin(i*.419),.247,.15,.203);
  const fish=[0,1].map(i=>{
    const f=group(pond);oval(f,i?yellow:0xff7442,0,.104,0,.2,.05,.083);
    oval(f,cream,-.205,.108,0,.063,.034,.105);return f;
  });
  const lights=group(garden);
  for(let i=0;i<11;i++){
    const x=-2.7+.54*i,y=2.22+.122*x*x;
    if(i<10)box(lights,wood,x+.27,y+.122*(x+.27)*.54,-3.65,.67,.025,.025).rotation.z=Math.atan(.244*(x+.27));
    oval(lights,[0xff8667,yellow,0xffb2dd][i%3],x,y-.14,-3.65,.119,.162,.119);
  }
  const butterfly=group(garden);
  butterfly.userData.interactive='fly';
  const wings=[-1,1].map(s=>{
    const wing=group(butterfly);
    oval(wing,0x954ed3,s*.21,.086,0,.226,.237,.06);
    oval(wing,0xff8fc8,s*.154,-.143,.01,.15,.138,.053);
    oval(wing,cream,s*.26,.137,.057,.082);
    return wing;
  });
  oval(butterfly,0x47324d,0,0,0,.05,.208,.063);
  const hit=oval(butterfly,cream,0,0,0,.6);hit.material=new T.MeshBasicMaterial({visible:false});
  const shelf=group(room,-3.58,1.98,2.59);
  box(shelf,wood,0,0,0,.52,.09,1.8);
  const rows=[group(shelf),group(shelf),group(shelf)];
  // Everything below belongs to this child's local room.
  const frame=art[read('frame','')],papers=Object.keys(read('works')).length;
  const paint=(letter,fallback,n=0)=>art[letter]?.colors?.[n]??fallback;
  function tint(m,c){m.material=new T.MeshLambertMaterial({color:c})}
  if(art.Б)for(const w of wings){
    tint(w.children[0],paint('Б',0x954ed3));tint(w.children[1],paint('Б',0xff8fc8,1));
  }
  if(art.Р)for(const f of fish){tint(f.children[0],paint('Р',yellow));tint(f.children[1],paint('Р',cream,1))}
  if(art.Д){
    tint(house.children[0],paint('Д',cream));
    for(const roof of house.children.slice(1,3))tint(roof,paint('Д',0xe35f52,1));
  }
  const outside=[],inside=[];
  function target(g,id,list=outside){g.userData.interactive=id;list.push(g);return g}
  const mail=target(group(garden,1.56,0,-2.85),'mail');
  box(mail,wood,0,.49,0,.16,.98,.16);
  box(mail,0xd95146,0,1.15,0,.72,.56,.52);
  oval(mail,0xd95146,0,1.42,0,.36,.19,.26);
  box(mail,0x552d43,0,1.23,.27,.54,.08,.04);
  box(mail,cream,0,1.12,.33,.41,.19,.025).rotation.z=.15;
  box(mail,yellow,.41,1.59,0,.08,.51,.08);
  box(mail,yellow,.55,1.78,0,.24,.14,.08);
  const localDay=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  read('seeds',[]).slice(-12).forEach((date,i)=>{
    const g=group(garden,1.32+(i%6)*.43,0,-2.03+Math.floor(i/6)*.54);
    const h=date<localDay ? .56 : .26;
    oval(g,wood,0,0,0,.24,.07,.2);box(g,leaf,0,h/2,0,.045,h,.045);
    for(const s of [-1,1])oval(g,0x429552,s*.087,.18,0,.118,.053,.085).rotation.z=s*.62;
    if(date<localDay){
      for(let j=0;j<6;j++)oval(g,[0xf56491,0x8263dc,0xf59036][i%3],.116*Math.sin(j*1.047),h+.116*Math.cos(j*1.047),0,.085);
      oval(g,yellow,0,h,.06,.085);
    }
  });
  const letters=progress().known,n=letters.length;
  const tree=target(group(garden,-3.22,0,2.52),'tree');
  tree.rotation.y=.72;
  const h=n===0?0:n<5?.45:n<10?1.12:1.75;
  oval(tree,wood,0,0,0,.7,.11,.5);
  if(n){
    mesh(tree,new T.CylinderGeometry(.067,.16,h,10),wood,0,h/2,0);
    for(const side of [-1,1]){
      if(n>=5)box(tree,wood,side*.26,h-.16,0,.12,.87,.12).rotation.z=-side*.76;
      oval(tree,leaf,side*(n>=5?.41:.15),h+.12,0,n>=5?.51:.23,n>=5?.38:.095,.23).rotation.z=side*.51;
    }
    if(n>=10){
      oval(tree,0x74bb48,0,h+.42,-.07,1.18,.92,.79);
      oval(tree,0x91ce50,0,h+.86,0,.86,.75,.66);
    }
    if(n>=15)for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      oval(tree,n>=25?paint('Я',0xff6863):0xffc7ea,Math.cos(a)*.94,h+.58+.85*Math.sin(a),.34,n>=25?.143:.1);
    }
    if(n===33)for(let k=0;k<5;k++){
      const a=k*1.257,ray=mesh(tree,new T.ConeGeometry(.15,.38,5),yellow,-.16*Math.sin(a),h+1.81+.16*Math.cos(a),0);
      ray.rotation.z=a;ray.material=new T.MeshBasicMaterial({color:0xffe871});
    }
    letters.forEach((l,i)=>{
      const cv=document.createElement('canvas');cv.width=cv.height=96;
      const ctx=cv.getContext('2d');ctx.fillStyle=i%2?'#fff5cd':'#e0ffab';
      ctx.beginPath();ctx.ellipse(48,48,47,44,-.4,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#27573e';ctx.font='bold 62px Arial';ctx.textAlign='center';ctx.fillText(l,48,70);
      const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
      const leafTag=new T.Sprite(new T.SpriteMaterial({map:tex,alphaTest:.2}));
      const cols=n<5?n:n<10?5:7;
      const width=n<5?.23:n<10?.27:.294;
      leafTag.scale.setScalar(width);
      leafTag.position.set((i%cols-(Math.min(cols,n-Math.floor(i/cols)*cols)-1)/2)*width,h+(n>=10?1.21:.35)-Math.floor(i/cols)*width,n<5?.26:n<10?.34:.86);
      leafTag.userData.interactive='say:'+l;tree.add(leafTag);
    });
  }
  if(n>=20||art.В){
    const bird=group(garden,.24,1.51,-3.96);
    oval(bird,paint('В',0x519ee6),0,0,0,.29,.21,.18);
    oval(bird,paint('В',0x498ada),.12,.19,.04,.176);
    oval(bird,0x332045,.2,.24,.183,.034);
    oval(bird,yellow,.3,.16,.114,.092,.047,.05);
    oval(bird,paint('В',cream,1),-.09,.02,.15,.181,.105,.05);
  }
  if(art.Г){
    oval(tree,cream,.49,.21,.25,.13,.24,.13);
    oval(tree,paint('Г',0xd74151),.49,.42,.25,.29,.16,.29);
    for(let i=0;i<4;i++)oval(tree,cream,.36+i*.084,.52,.33+i%2*.085,.042);
  }
  const snail=group(garden,0,.1,1.3);
  snail.visible=!!art.У;
  if(art.У){
    oval(snail,cream,0,0,0,.32,.096,.125);
    oval(snail,paint('У',yellow),-.06,.16,0,.21);
    for(const z of [-.055,.055])oval(snail,0x472544,.27,.17,z,.036);
  }
  if(art.Ш)for(let i=0;i<3;i++){
    const g=group(room,2.5+i*.38,0,-2.94);
    const y=2.44+.48*Math.sin(i*2);
    box(g,cream,0,y/2,0,.012,y,.012);oval(g,paint('Ш',yellow,i%2),0,y,0,.31,.392,.31);
  }
  const hasPhoto=metOnMap('hare');
  if(hasPhoto){
    const memory=group(room,2.99,3.00,-3.83);
    box(memory,wood,0,0,0,1.06,.9,.08);
    box(memory,cream,0,0,.046,.96,.8,.02);
    const tex=new T.TextureLoader().load('/img/adventure/photo.webp');
    tex.colorSpace=T.SRGBColorSpace;
    const photo=new T.Mesh(new T.PlaneGeometry(.88,.704),new T.MeshBasicMaterial({map:tex}));
    photo.position.z=.062;memory.add(photo);target(memory,'pusha',inside);
  }
  if(frame?.image?.startsWith('data:image/')){
    const tex=new T.TextureLoader().load(frame.image);tex.colorSpace=T.SRGBColorSpace;
    const picture=new T.Mesh(new T.PlaneGeometry(.77,.77),new T.MeshBasicMaterial({map:tex}));
    picture.position.set(-2.62,2.84,-3.84);room.add(picture);target(picture,'picture',inside);
  }
  const titles=shelfTitles().map(([url])=>url);
  if(titles.length){
    // Face the most recent covers towards the room. Open the full shelf from the HUD.
    const shown=titles.slice(-9).reverse();
    const books=shown.map((url,i)=>{
      const k=i%3,y=Math.floor(i/3)*.65,row=rows[Math.floor(i/3)];
      if(k===0&&i)box(row,wood,0,y,0,.52,.06,1.8);
      const b=box(row,[0xeb755d,yellow,0x689ee5,leaf][i%4],0,y+.336,-.56+k*.56,.13,.56,.47);
      b.userData.interactive='story:'+url;
      return b;
    });
    const covers=shown.some(url=>url!==sproutUrl)?fetch('/js/tales.json').then(r=>r.json()).catch(()=>[]):Promise.resolve([]);
    covers.then(list=>{
      shown.forEach((url,i)=>{
        const page=url===sproutUrl?{cover:'/img/adventure/photo.webp'}:list.find(t=>t.path===url);
        if(!page)return;
        const map=new T.TextureLoader().load(page.thumb||page.cover);
        map.colorSpace=T.SRGBColorSpace;
        const cover=new T.Mesh(new T.PlaneGeometry(.45,.32),new T.MeshBasicMaterial({map}));
        cover.rotation.y=Math.PI/2;
        cover.position.copy(books[i].position);cover.position.x+=.069;cover.position.y+=.038;
        cover.userData.interactive='story:'+url;books[i].parent.add(cover);
      });
    }).catch(()=>{});
  }else{
    for(let i=0;i<6;i++)box(rows[0],[0xeb755d,yellow,0x689ee5,leaf][i%4],0,.3, -.64+i*.24,.39,.5+.18*Math.sin(i)**2,.208);
  }
  // Pendants follow the movable shelf. Only earned prizes request a texture.
  const rank=readingRank(read(readingKey));
  target(shelf,'shelf',inside);
  let customBooks=false,bookGift=false;
  const divider=box(shelf,wood,0,.65,0,.52,.06,1.8);
  divider.visible=false;
  // Keep the most recent stories when a child adds a personal row. Older
  // stories remain in the full shelf menu, with their original ordering.
  function personalRow(hasBooks,inHall){
    customBooks=hasBooks;
    for(const row of rows)row.position.y=hasBooks?.65:0;
    rows[0].visible=!hasBooks||!!titles.length;
    rows[2].visible=!hasBooks;
    divider.visible=hasBooks&&!!titles.length;
    shelf.visible=inHall&&(hasBooks||bookGift||!!titles.length||rank>0);
  }
  for(let i=0;i<rank;i++){
    // Keep the award in reach without covering the TV play button below it.
    const hook=group(shelf,.11,0,(i-1)*.55);
    const length=i===1?.23:.17;
    oval(hook,yellow,0,0,0,.065);
    box(hook,wood,0,-length/2,0,.025,length,.025);
    const icon=new T.TextureLoader().load(readingAsset(readerPrizes[i].id));
    icon.colorSpace=T.SRGBColorSpace;
    const charm=new T.Sprite(new T.SpriteMaterial({map:icon,depthWrite:false,alphaTest:.05}));
    charm.position.set(.03,-length,0);
    charm.scale.setScalar(.53);
    hook.add(charm);
  }
  if(titles.length>=5){
    oval(room,0xffd760,-3.41,1.76,.01,.094,.36,.36);
    oval(room,0xffe3c8,-3.39,1.85,.135,.099,.272,.272);
    const glow=new T.PointLight(0xffc34a,2.3,2.8);glow.position.set(-3.1,1.76,.01);room.add(glow);
  }
  if(titles.length>=10){
    const chair=group(room,-1.45,0,-2.71);
    oval(chair,0xa38add,0,.4,0,.79,.38,.66);
    oval(chair,0xc0adf7,0,.86,-.4,.74,.72,.34);
    for(const s of [-1,1])oval(chair,0x9176cb,s*.62,.69,0,.18,.28,.59);
  }
  if(papers){
    // У художника шкафчик становится тумбой под столом.
    const wardrobe=room.getObjectByName('Wardrobe');
    const desk=group(room,-3.29,0,3.04);
    if(wardrobe){
      wardrobe.position.set(-3.13,.02,desk.position.z);
      wardrobe.rotation.y=Math.PI/2;
      wardrobe.scale.set(.93,.47,1);
    }
    box(desk,wood,0,.77,0,1.02,.12,1.63);
    for(const x of [-.39,.39])for(const z of [-.68,.68])box(desk,wood,x,.37,z,.11,.74,.11);
    for(let i=0;i<Math.min(papers,7);i++)oval(desk,[yellow,0xfd927a,leaf][i%3],.517,.77,-.61+i*.199,.01,.059,.059);
    if(papers>=5){
      for(const s of [-1,1])box(desk,wood,0,1.26,s*.24,.06,.93,.06).rotation.x=-s*.32;
      box(desk,cream,.07,1.33,0,.058,.61,.79);oval(desk,yellow,.11,1.38,0,.023,.18,.18);
    }
  }


  const season=new Date().getMonth();
  const snow=group(garden);
  {
    for(let i=0;i<13;i++)oval(snow,0xfffcf4,i*.59-3.56,.024,-3.76,.46,.12,.36);
    batchDecor(snow,sphere);
  }
  let spot=0;
  const points=[[-1,1],[1.84,-1.45],[-1.88,-1.6],[.51,2.07],[1.46,.46]];
  const drops=Array.from({length:24},()=>oval(garden,0x68cfff,0,0,0,.048,.095,.048));
  const crumbs=Array.from({length:9},()=>oval(pond,0xe89c41,0,0,0,.052));
  let splash=0,dinner=0,clock=0;
  target(pond,'pond');
  blossoms.forEach(b=>target(b,'water'));
  return {garden,grass,shelf,snow,pond,house, outside, inside, butterfly,hasPhoto,personalRow,
    water(){splash=2.7},
    feed(){dinner=4.2}, next(){spot=(spot+1)%points.length;},
    decorate(items){for(const [id,g] of Object.entries({shelf,house,lights,pond}))g.visible=!!items[id==='shelf'?'books':id];
      bookGift=!!items.books;
      shelf.visible ||= !!titles.length||rank>0||customBooks;pond.visible ||= !!art.Р;house.visible ||= !!art.Д;
    },
    update(t){
      const dt=Math.min(.06,t-clock);clock=t;splash=Math.max(0,splash-dt);dinner=Math.max(0,dinner-dt);
      drops.forEach((d,i)=>{
        d.visible=splash>0;
        if(!d.visible)return;
        const v=(i*.397+t*1.6)%1;
        d.position.set(-3.48+Math.sin(i)*.27,1.88-1.6*v*v,-1.7+(i%8)*.48);
      });
      blossoms.forEach((b,i)=>b.scale.setScalar(1+Math.sin(Math.PI*splash/2.7)*(.48+.19*Math.sin(i+t*7))));
      crumbs.forEach((d,i)=>{
        d.visible=dinner>i*.32;d.position.set(.4*Math.cos(i*2),.15+Math.max(0,dinner-3.5)**2*2,.4*Math.sin(i*2));
      });
      const [x,z]=points[spot];
      butterfly.position.set(x+.26*Math.sin(t),1.2+.22*Math.sin(2*t),z+.15*Math.cos(t));
      butterfly.rotation.y=.62;
      if(snail.visible)snail.position.x=1.27*Math.sin(t*.23);
      wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*Math.sin(t*9)*.93);
      fish.forEach((f,i)=>{const a=t*(.96+i*.2)+i*3;const w=Math.min(1,dinner,Math.max(0,4.2-dinner));f.position.set((.56-.24*w)*Math.cos(a),.052*w*Math.abs(Math.sin(t*7)),(.43-.16*w)*Math.sin(a));f.rotation.y=-a-Math.PI/2;});
    }};
}

// Восемь цветных долек и светлые полюса. Общая геометрия без текстуры,
// при качении полосы показывают направление вращения даже на общем плане.
function beachBall(){
  const shape=new T.SphereGeometry(.317,32,16).toNonIndexed();
  const uv=shape.attributes.uv,paint=new Float32Array(uv.count*3);
  const palette=[0xfff3ce,0xfa635e,0xfff3ce,0x32b8c2,0xfff3ce,0xffaf24,0xfff3ce,0x459cde].map(c=>new T.Color(c));
  for(let i=0;i<uv.count;i+=3){
    const u=(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3;
    const v=(uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/3;
    const color=v<.08||v>.92?palette[0]:palette[Math.floor(u*8)];
    for(let n=i;n<i+3;n++)color.toArray(paint,n*3);
  }
  shape.setAttribute('color',new T.BufferAttribute(paint,3));
  return new T.Mesh(shape,new T.MeshPhongMaterial({vertexColors:true,shininess:24}));
}

export function makeToy(scene){
  const ball=group(scene);ball.visible=false;
  const yarn=group(ball);
  let striped;
  oval(yarn,0xf77898,0,0,0,.305);
  for(let i=0;i<9;i++){
    const loop=mesh(yarn,new T.TorusGeometry(.298,.019,6,32),0xffd49e,0,0,0);
    loop.rotation.set(i*.27,i*.56,.8);
  }
  ball.userData.interactive='roll';
  const velocity=new T.Vector3(), delta=new T.Vector3();
  return {ball,stop(){velocity.set(0,0,0)},reset(id){
    ball.visible=!!id;ball.position.set(1.34,.36,1.86);
    if(id==='ball'&&!striped){
      striped=beachBall();
      striped.rotation.z=-.49;
      ball.add(striped);
    }
    if(striped)striped.visible=id==='ball';
    yarn.visible=id==='yarn';
    velocity.set(0,0,0);
  },kick(cat){
    delta.subVectors(ball.position,cat.group.position);delta.y=0;
    if(delta.lengthSq()<.01)delta.set(1,0,1);
    velocity.copy(delta.normalize()).multiplyScalar(5.5);
    velocity.y=1.65;
  },update(dt){
    if(!ball.visible)return;
    const p=ball.position;
    p.addScaledVector(velocity,dt);
    if(p.y>.36||velocity.y)velocity.y-=9*dt;
    if(p.y<.36){p.y=.36;velocity.y=Math.abs(velocity.y)>.65?-velocity.y*.48:0;}
    for(const k of ['x','z']){
      velocity[k]*=Math.exp(-1.3*dt);
      if(Math.abs(p[k])>3.36){p[k]=Math.sign(p[k])*3.36;velocity[k]*=-.76;}
    }
    ball.rotation.z-=velocity.x*dt*3;ball.rotation.x+=velocity.z*dt*3;
  }};
}
