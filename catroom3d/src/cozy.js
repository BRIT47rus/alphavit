import * as T from 'three';
import {group,ball,cyl,ring,star,eyes,paw,gold,rose,ink,blue,jade,mint,ivory,white,plum} from './craft.js';

const melon=0xff794a,lemon=0xffd24b,teal=0x108e8e;
export const toysByRoom={
 hall:[['fish',-1.11,2.38],['bunny',1.68,-1.23]],
 kitchen:[['pear',-1.04,1.94],['fish',1.05,-.89]],
 bedroom:[['moon',-.75,2.16],['bunny',1.86,.47]],
 bath:[['duck',-1.05,1.96],['fish',1.86,.55]],
 games:[['bunny',-1.02,2.21],['moon',1.86,-.65]],
 attic:[['moon',-.91,2.04],['duck',1.76,-.77]],
 garden:[['duck',1.04,2.37],['pear',-1.19,.51]]
};
export const labels={fish:'Рыбка',bunny:'Зайка',moon:'Звёздочка',pear:'Груша',duck:'Утёнок'};

export function plush(type){
 const root=new T.Group(),body=group(root);
 if(type==='fish'){
   ball(body,mint,-.418,.42,0,.191,.144,.103).rotation.z=.62;
   ball(body,jade,-.418,.175,0,.199,.128,.103).rotation.z=-.62;
   ball(body,teal,0,.543,0,.16,.104,.06);
   ball(body,0x1dbabc,.024,.299,0,.421,.291,.235);
   for(const s of [-1,1]){
     ball(body,ivory,.222,.367,s*.184,.09);
     ball(body,ink,.244,.371,s*.237,.056);
     ball(body,white,.261,.401,s*.284,.015);
     ball(body,rose,.205,.251,s*.202,.07,.029,.021);
     ball(body,teal,-.074,.271,s*.233,.132,.066,.027).rotation.z=.31;
   }
   for(const x of [-.21,-.135])ring(body,lemon,x,.299,0,.201,.026).rotation.y=Math.PI/2;
   ball(body,gold,.428,.291,0,.047,.046,.09)
 }else if(type==='duck'){
   ball(body,lemon,0,.25,0,.401,.241,.326);
   ball(body,gold,-.289,.342,-.14,.187,.109,.21).rotation.z=-.69;
   ball(body,lemon,.106,.57,.046,.285);
   ball(body,melon,.21,.53,.297,.167,.057,.131);
   eyes(group(body,.09,0,0),.116,.62,.261,.044);
   ball(body,gold,-.068,.274,.261,.197,.115,.107).rotation.z=-.22
 }else if(type==='bunny'){
   ball(body,plum,0,.255,0,.284,.254,.251);
   for(const s of [-1,1]){
     ball(body,ivory,s*.186,.819,0,.107,.232,.111).rotation.z=-s*.237;
     ball(body,rose,s*.186,.844,.062,.059,.15,.057).rotation.z=-s*.237;
     ball(body,ivory,s*.206,.111,.134,.116,.118,.139)
   }
   ball(body,ivory,0,.561,0,.331,.274,.261);eyes(body,.124,.574,.239,.038);
   for(const s of [-1,1])ball(body,rose,s*.196,.49,.204,.059,.038,.029);
   ball(body,0xbd6476,0,.516,.271,.039,.028,.022);paw(body,ivory,0,.195,.25,.066)
 }else if(type==='pear'){
   ball(body,0x98ce44,0,.268,0,.325,.28,.293);
   ball(body,0xa1d644,0,.496,0,.226,.237,.207);
   cyl(body,0x825342,.02,.78,0,.031,.208).rotation.z=-.251;
   ball(body,jade,.147,.805,0,.147,.056,.075).rotation.z=.476;
   eyes(body,.108,.334,.261,.044);
   for(const s of [-1,1])ball(body,rose,s*.156,.25,.261,.052,.034,.024)
 }else{
   star(body,0,.432,0,.51,lemon);
   ball(body,gold,0,.432,0,.284,.268,.093);eyes(body,.108,.479,.092,.037);
   for(const s of [-1,1])ball(body,rose,s*.166,.379,.079,.048,.03,.021)
 }
 root.rotation.y=type==='duck'?.32:.68;return root
}

export function textile(room){
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const c=cv.getContext('2d');
 c.fillStyle='#fffcf6';c.fillRect(0,0,256,256);
 c.fillStyle='#fff5ed';c.fillRect(0,0,64,256);c.fillRect(128,0,64,256);
 // A repeating, low-contrast print on the plaster, underneath all mounted objects.
 for(const [x,y,a] of [[32,61,-.32],[160,189,.32]]){
   c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#ffe2db';
   for(const [u,v,w,h] of [[0,5,14,10],[-13,-7,4,6],[0,-12,5,7],[13,-7,4,6]]){
     c.beginPath();c.ellipse(u,v,w,h,0,0,2*Math.PI);c.fill()
   }
   c.restore()
 }
 for(const [x,y] of [[160,61],[32,189]]){
   c.fillStyle='#ffdfce';c.beginPath();c.moveTo(x,y-13);c.lineTo(x+4,y-4);c.lineTo(x+10,y);c.lineTo(x+4,y+4);c.lineTo(x,y+13);c.lineTo(x-4,y+4);c.lineTo(x-10,y);c.lineTo(x-4,y-4);c.fill()
 }
 const print=new T.CanvasTexture(cv);print.colorSpace=T.SRGBColorSpace;print.wrapS=print.wrapT=T.RepeatWrapping;print.repeat.set(5,2.5);
 room.paints.wall.map=print;room.paints.wall.needsUpdate=true;
 const win=room.group.getObjectByName('Window');
 const chain=group(win,-.373,3.54,-3.552);
 cyl(chain,ivory,0,-.309,0,.009,.618);
 const crystal=star(chain,0,-.691,0,.115,gold);
 for(let i=0;i<3;i++)ball(chain,i===1?rose:blue,0,-.172-i*.118,0,.041);
 const mat=new T.MeshBasicMaterial({color:0x754459,transparent:true,opacity:.23,map:room.shadowTexture,depthWrite:false});
 const halo=new T.Mesh(new T.PlaneGeometry(13.69,13.69),mat);
 halo.rotation.x=-Math.PI/2;halo.position.set(0,-.574,0);room.group.add(halo);
 return t=>{chain.rotation.z=.074*Math.sin(t*1.76);crystal.rotation.y=.56*Math.sin(t*1.46)}
}

