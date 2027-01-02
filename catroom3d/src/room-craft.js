import * as T from 'three';
import {joinPieces} from './soft-decor.js';

const cream=0xffefcf, milk=0xfffbec, honey=0xffbd42, toast=0xb86038, cocoa=0x613a45;
const coral=0xf4665c, mint=0x57caba, pine=0x217f80, lilac=0xc4a1ef, blue=0x508ad4;
const halfPi=Math.PI/2;

// Две партии на комнату — неподвижные детали и одна подвижная часть.
// Промежуточные кусочки после объединения не попадают в сцену.
function workshop(area){
  const paint=new Map();
  const sphere=new T.SphereGeometry(1,10,6), cube=new T.BoxGeometry();
  const fixed=new T.Group(), moving=new T.Group();
  function add(host,color,shape,x,y,z){
    if(!paint.has(color))paint.set(color,new T.MeshLambertMaterial({color}));
    const piece=new T.Mesh(shape,paint.get(color));
    piece.position.set(x,y,z);
    host.add(piece);
    return piece;
  }
  function oval(g,c,x,y,z,w,h=w,d=w){
    const o=add(g,c,sphere,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  function box(g,c,x,y,z,w,h,d){
    const o=add(g,c,cube,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  function relief(g,c,x,y,z,shape,depth,bevel=0){
    const geo=new T.ExtrudeGeometry(shape,{
      depth,curveSegments:5,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,
    });
    return add(g,c,geo,x,y,z);
  }
  function face(g,c,x,y,z,points){
    return relief(g,c,x,y,z,new T.Shape(points.map(([u,v])=>new T.Vector2(u,v))),.018);
  }
  function finish(part,name,x,y,z){
    const mesh=joinPieces(part);
    mesh.name=name;
    mesh.position.set(x,y,z);
    mesh.userData.noHit=true;
    // Указатель по-прежнему попадает на мебель или котёнка позади украшения.
    mesh.raycast=()=>{};
    area.add(mesh);
    return mesh;
  }
  return {fixed,moving,oval,box,relief,face,finish};
}

function kitchen(area){
  const {fixed:f,moving:m,oval,box,relief,finish}=workshop(area);
  // Тостер слева от кастрюли. Буханка и корочка вырезаны по одному контуру.
  oval(f,0xd1a166,0,.001,0,.48,.016,.37);
  const arch=new T.Shape();
  arch.moveTo(-.39,.075).lineTo(-.39,.32);
  arch.quadraticCurveTo(-.39,.48,-.22,.48).lineTo(.22,.48);
  arch.quadraticCurveTo(.39,.48,.39,.32).lineTo(.39,.075).closePath();
  relief(f,pine,0,0,-.214,arch,.432,.043);
  relief(f,mint,0,.044,-.223,arch,.446,.048);
  oval(f,cocoa,0,.572,0,.32,.014,.127);
  oval(f,cream,0,.285,.27,.198,.143,.029);
  oval(f,coral,0,.282,.299,.081,.067,.017);
  for(const s of [-1,0,1])oval(f,coral,.079*s,.355-Math.abs(s)*.022,.298,.029,.033,.014);
  box(f,cream,.452,.228,0,.12,.064,.109);
  oval(f,honey,.523,.228,0,.077,.055,.071);
  const bread=new T.Shape();
  bread.moveTo(-.224,-.06).lineTo(-.224,.23);
  bread.bezierCurveTo(-.36,.41,-.162,.45,0,.45);
  bread.bezierCurveTo(.162,.45,.36,.41,.224,.23);
  bread.lineTo(.224,-.06).closePath();
  relief(m,toast,0,0,-.068,bread,.136,.021);
  relief(m,0xffd48c,0,.017,.087,bread,.009).scale.set(.89,.88,1);
  for(let i=0;i<3;i++)oval(m,0xdf9d5a,i*.095-.095,.303+.031*Math.sin(i*3),.099,.024,.021,.011);
  // Полотенце свисает с ручки, не перекрывая духовку.
  box(f,cream,.087,-.612,.571,.377,.473,.067);
  for(const y of [-.769,-.701])box(f,coral,.087,y,.608,.38,.034,.014);
  for(const x of [-.063,.237])box(f,honey,x,-.612,.618,.024,.473,.01);
  finish(f,'Breakfast',.16,1.228,-3.15);
  const slice=finish(m,'Toast',.16,1.475,-3.15);
  return (time,p)=>{
    const jump=Math.min(1,p*2);
    slice.position.y=1.475+.39*4*jump*(1-jump)+.026*Math.sin(p*8*Math.PI)*(1-p);
    slice.rotation.z=-.16*Math.sin(jump*Math.PI);
  };
}

function bath(area){
  const {fixed:f,moving:m,oval,box,face,finish}=workshop(area);
  // Светлые гребни волн и пенка у основания крана.
  for(const [x,z,r] of [[-.939,.15,.13],[-.767,.129,.091],[-.577,.091,.156],[.556,-.23,.128],[.681,-.143,.161],[.474,-.097,.087]]){
    oval(f,0xace6ed,x,0,z,r*1.35,r*.47,r);
    oval(f,milk,x,.033,z,r*.96,r*.75,r*.91);
  }
  for(const s of [-1,1]){
    oval(f,0x46b1ce,.077*s,.006,.132*s,.49,.008,.077);
    oval(f,0xdfffff,.062*s,.017,.165*s,.42,.008,.041);
  }
  face(m,pine,0,0,-.125,[[-.459,.161],[.459,.161],[.294,0],[-.31,0]]).scale.z=13;
  box(m,cream,0,.163,-.009,.908,.05,.284);
  box(m,toast,0,.5,0,.036,.69,.038);
  face(m,coral,0,0,.012,[[-.4,.225],[-.033,.758],[-.033,.225]]);
  face(m,milk,0,0,.012,[[.036,.685],[.036,.225],[.338,.225]]);
  face(m,honey,0,0,.015,[[0,.864],[.237,.81],[0,.733]]);
  for(const x of [-.202,0,.202])oval(m,honey,x,.086,.117,.034,.034,.015);
  finish(f,'BoatWake',1.598,1.006,-2.445);
  const sail=finish(m,'Sailboat',1.598,1.006,-2.445);
  return (time,p)=>{
    const roll=Math.sin(p*Math.PI*4)*(1-p);
    sail.rotation.y=.35;
    sail.rotation.z=.049*Math.sin(time*1.74)+.289*roll;
    sail.position.y=1.008+.015*Math.sin(time*2.15)+.061*Math.abs(roll);
  };
}

function bedroom(area){
  const {fixed:f,moving:m,oval,box,relief,finish}=workshop(area);
  // Две простроченные ленты по краям покрывала.
  for(const x of [.688,2.938]){
    box(f,lilac,x,1.065,-2.60,.115,.013,1.84);
    for(let i=0;i<8;i++)box(f,cream,x,1.075,-3.392+.224*i,.024,.009,.121);
  }
  const moon=new T.Shape();
  moon.moveTo(.139,.402);
  moon.bezierCurveTo(-.544,.551,-.644,-.354,-.046,-.39);
  moon.bezierCurveTo(.199,-.402,.359,-.268,.394,-.106);
  moon.bezierCurveTo(.01,-.267,-.217,.125,.139,.402);
  relief(m,0xda743e,0,0,-.146,moon,.124,.066);
  relief(m,honey,0,0,-.103,moon,.194,.047);
  // Опущенные веки, румянец и вышитый ротик.
  for(const s of [-1,1]){
    oval(m,coral,-.226+s*.105,.019,.136,.054,.032,.018);
    for(const j of [-1,1])oval(m,cocoa,-.226+s*.078+j*.02,.082,.14,.033,.016,.014).rotation.z=j*.41;
    oval(m,cocoa,-.226+s*.015,.023,.141,.026,.012,.014).rotation.z=s*.48;
  }
  finish(f,'QuiltBinding',0,0,0);
  const cushion=finish(m,'MoonCushion',.024,1.69,-2.095);
  cushion.scale.setScalar(1.18);
  cushion.rotation.set(-.31,.69,0,'YXZ');
  cushion.material.emissive.setHex(0xf48c22);
  return (time,p,twilight)=>{
    cushion.material.emissiveIntensity=.08+.46*twilight;
    cushion.rotation.z=.095+.028*Math.sin(time*1.32)+.279*Math.sin(p*Math.PI*3)*(1-p);
    cushion.position.y=1.69+.022*Math.sin(time*1.32);
  };
}

function games(area){
  const {fixed:f,moving:m,box,oval,face,finish}=workshop(area);
  // Палочка тянется из левой лапки мишки вперёд, в сторону от мордочки.
  box(f,toast,.055,-.31,-.355,.068,.95,.068).rotation.set(.853,0,.115);
  const pivot=[-3.47,1.53,1.03];
  finish(f,'PinwheelStick',...pivot);
  for(const [i,c] of [coral,honey,mint,blue].entries()){
    const a=halfPi*i;
    face(m,c,0,0,.021,[[-.012,0],[.021,.39],[.268,.355],[.152,.104]]).rotation.z=a;
    face(m,cream,0,0,.042,[[0,0],[.153,.103],[.268,.355]]).rotation.z=a;
  }
  oval(m,honey,0,0,.091,.107,.107,.057);
  const pin=finish(m,'Pinwheel',...pivot);
  const shoulder=area.getObjectByName('BearShoulder');
  pin.rotation.y=.658;
  return (_,p)=>{
    pin.rotation.z=.22+Math.PI*2*(1-(1-p)**3);
    if(shoulder)shoulder.rotation.z=Math.sin(Math.PI*p)*(1.77+.39*Math.sin(6*Math.PI*p));
  };
}

function attic(area){
  const {fixed:f,moving:m,box,oval,face,finish}=workshop(area);
  box(f,0xffd28e,0,0,0,1.035,1.35,.034);
  for(const s of [-1,1])oval(f,cream,.506*s,0,.043,.063,.713,.059);
  for(const j of [-1,1])box(f,coral,-.21,.38,.026+j*.001,.287,.066,.015).rotation.z=j*.795;
  for(let i=0;i<6;i++)oval(f,toast,.128*Math.sin(i)-.219,.205-i*.143,.025,.048,.045,.009);
  oval(f,honey,.188,-.161,.057,.298,.298,.057);
  oval(f,pine,.188,-.161,.103,.257,.257,.018);
  for(const s of [-1,1]){
    oval(f,cream,.188+s*.224,-.161,.118,.016,.036,.009);
    face(m,s>0?coral:milk,0,0,0,[[-.073,0],[0,s*.227],[.073,0]]);
  }
  oval(m,honey,0,0,.024,.04,.04,.027);
  const chart=finish(f,'TreasureMap',-2.8,1.134,0);
  chart.rotation.x=-halfPi;
  const needle=finish(m,'Compass',-2.612,1.264,.161);
  needle.rotation.x=-halfPi;
  const lid=area.getObjectByName('TreasureLid');
  if(lid){lid.attach(chart);lid.attach(needle)}
  return (_,p)=>{needle.rotation.z=.735+1.671*Math.sin(p*4*Math.PI)*(1-p)**2};
}

const make={kitchen,bath,bedroom,games,attic};
export function createRoomCraft(areas){
  const scenes=new Map();
  let time=0,progress=1,pending,current;
  return {
    react(key){pending=key},
    update(key,dt,twilight=0,reduced=false){
      if(current!==key)progress=1;
      current=key;
      if(pending===key)progress=0;
      pending=null;
      if(!Object.hasOwn(make,key))return;
      if(!scenes.has(key))scenes.set(key,make[key](areas[key]));
      const still=reduced?.matches??reduced;
      if(!still)time+=dt;
      progress=still?1:Math.min(1,progress+dt/1.82);
      scenes.get(key)(still?0:time,progress,twilight);
    }
  };
}
