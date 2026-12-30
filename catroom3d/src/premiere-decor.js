import * as T from 'three';
import {buildPrize,shelfPrizes} from './career-prizes.js';

// These are display copies, never a new collection. No textures are created for
// an empty album. The room holds at most one poster and four small book covers.
export function premiereDecor({hall,yard,group,box,ball}){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const gold=0xffbf43,pine=0x187970,ink=0x35356d,berry=0xdf405e,wood=0xb46a48;
  const copies=[];
  const awards=new Map();
  let sign,screen,plaques,selection,films=[],slide=0,elapsed=0;
  function panel(host,w,h){
    const paper=document.createElement('canvas');
    paper.width=320;paper.height=200;
    const texture=new T.CanvasTexture(paper);
    texture.colorSpace=T.SRGBColorSpace;
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
    host.add(face);
    return face;
  }
  function illustrate(face,item){
    const texture=face.material.map;
    const ctx=texture.image.getContext('2d');
    if(ctx&&item)ctx.drawImage(item.cover,0,0,320,200);
    else ctx?.clearRect(0,0,320,200);
    texture.needsUpdate=true;
  }
  function makeSign(){
    // Pusha's portrait and the child's framed drawing retain their own taps.
    // Replace the small fish print when the portrait occupies the large spot.
    const small=yard.hasPhoto;
    const g=group(hall,small?-1.57:3.1,small?2.74:3.18,-3.78);
    g.name='PremierePoster';
    if(small)g.scale.set(.55,.78,1);
    box(g,ink,0,0,0,1.71,1.18,.15);
    box(g,gold,0,0,.07,1.60,1.06,.08);
    screen=panel(g,1.46,.91);screen.position.z=.116;
    return g;
  }
  function nextPoster(index){
    slide=index;
    sign.userData.interactive='premiere:'+films[index].index;
    illustrate(screen,films[index]);
  }
  function volume(index){
    const g=group(yard.shelf,0,0,0);
    g.name='MyBook'+index;
    g.rotation.y=Math.PI/2;
    box(g,[berry,ink,pine,wood][index],0,.331,0,.391,.56,.14);
    box(g,0xffebbd,0,.537,.069,.235,.039,.013);
    const cover=panel(g,.359,.224);
    cover.position.set(0,.334,.075);
    return {g,cover};
  }
  function trophies(){
    // Fit between the wall postbox and the television, below the movable shelf.
    const rail=group(hall,-3.69,1.16,.48);
    rail.scale.setScalar(.77);
    rail.name='CreativeAwards';
    rail.rotation.y=Math.PI/2;
    rail.userData.interactive='careerPrizes';
    box(rail,wood,0,0,0,1.37,.09,.43);
    box(rail,gold,0,.018,.19,1.32,.046,.054);
    const camera=group(rail,0,0,0),star=group(rail,0,0,0),feather=group(rail,0,0,0);
    camera.name='DirectorCamera';star.name='EditingStar';feather.name='AuthorQuill';
    box(camera,berry,-.03,.22,0,.33,.298,.238);
    box(camera,ink,.167,.213,0,.09,.168,.184);
    for(const x of [-.125,.079]){
      ball(camera,ink,x,.425,0,.112,.112,.088);
      ball(camera,gold,x,.425,.08,.043);
    }
    box(star,pine,0,.098,0,.351,.129,.23);
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const angle=Math.PI*i/5,r=i%2?.124:.243;
      if(!i)shape.moveTo(0,r);
      else shape.lineTo(r*Math.sin(angle),r*Math.cos(angle));
    }
    shape.closePath();
    const gem=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.065,bevelSegments:1,bevelSize:.014,bevelThickness:.018}),
      new T.MeshStandardMaterial({color:gold,metalness:.1}));
    gem.position.set(0,.349,-.032);
    star.add(gem);
    box(feather,ink,0,.149,0,.327,.218,.221);
    box(feather,gold,0,.251,0,.208,.072,.16);
    ball(feather,0x65efda,.076,.443,0,.104,.23,.055).rotation.z=-.49;
    box(feather,0xfff7dc,.058,.401,.048,.025,.366,.022).rotation.z=-.49;
    for(const g of [camera,star,feather])awards.set(g.name,g);
    return rail;
  }
  function showPrizes(selected){
    if(!selected.length){
      if(plaques)plaques.visible=false;
      return;
    }
    plaques??=trophies();
    plaques.visible=true;
    for(const g of awards.values())g.visible=false;
    selected.forEach((id,i)=>{
      if(!awards.has(id)){
        const prize=group(plaques,0,0,0);
        prize.name=id;
        buildPrize(id,prize,box,ball);
        awards.set(id,prize);
      }
      const prize=awards.get(id);
      prize.visible=true;
      prize.position.x=(i-(selected.length-1)/2)*.451;
    });
  }
  function update(list,inHall){
    const {movies,books}=list;
    const changed=selection!==list.onDisplay;
    selection=list.onDisplay;
    showPrizes(selection??shelfPrizes(list).onDisplay);
    if(changed&&films===movies)return;
    films=movies;elapsed=0;
    if(movies.length){
      sign??=makeSign();
      sign.visible=true;nextPoster(0);
    }else if(sign){
      sign.visible=false;illustrate(screen,null);
    }
    yard.personalRow(books.length>0,inHall);
    for(let i=0;i<Math.max(copies.length,books.length);i++){
      const {g,cover}=copies[i]??=volume(i);
      const item=books[i];
      g.visible=!!item;
      if(item){
        g.position.z=((books.length-1)/2-i)*.43;
        g.userData.interactive='myBook:'+item.index;
      }
      illustrate(cover,item);
    }
  }
  function tick(dt){
    if(films.length<2||reduced?.matches)return;
    elapsed+=dt;
    if(elapsed>=8){elapsed=0;nextPoster((slide+1)%films.length)}
  }
  return {update,tick};
}
