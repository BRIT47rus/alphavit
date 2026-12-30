import { stageSet,sparkFriend } from './theatre-rewards.js';
import { scenery } from './theatre-scenery.js';
import { puppet } from './theatre-cast.js';
import { movement,sample,validFilm } from './theatre-film.js';
import { drawActor } from './theatre-drawing.js';
import { storyProps } from './theatre-story.js';

export function validScene(film){return validFilm(film);}

const colors = {
  star:'rgb(255,215,59)', white:'rgb(255,255,255)',
  heart:'rgb(250,91,129)', bubble:'rgb(161,247,255)', purple:'rgb(161,125,249)',
  tracks:['rgb(26,104,161)','rgb(151,57,98)'], shade:'rgb(52,42,58)'
};
function spark(ctx,effect) {
  ctx.lineWidth=.11;
  ctx.strokeStyle=colors.white;
  ctx.beginPath();
  if (effect==='stars') {
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5-Math.PI/2, r=i%2?.54:1;
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();
    ctx.fillStyle=colors.star;
  } else if(effect==='hearts'){
    ctx.moveTo(0,.82);
    ctx.bezierCurveTo(-1.9,-.35,-.65,-1.34,0,-.55);
    ctx.bezierCurveTo(.65,-1.34,1.9,-.35,0,.82);
    ctx.fillStyle=colors.heart;
  } else {
    ctx.arc(0,0,.9,0,Math.PI*2);
    const bubble=ctx.createLinearGradient(-1,-1,.6,1);
    bubble.addColorStop(0,colors.white);bubble.addColorStop(.4,colors.bubble);bubble.addColorStop(1,colors.purple);
    ctx.fillStyle=bubble;
  }
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-.28,-.35,.14,0,Math.PI*2);
  ctx.fillStyle=colors.white;
  ctx.fill();
}
function burst(ctx,film,t,heroes) {
  if (t<2.1||t>5.45) return;
  for(let i=0;i<32;i++){
    const u=(t-2.1-(i%8)*.127)/2.36;
    if (u<=0 || u>=1) continue;
    const h=heroes[i%2];
    const spread=Math.sin(i*54.5)*(170+(i%6)*48);
    const x=h.x+spread*u;
    const y=h.y-54-(185+(i*61)%275)*u+Math.pow(u,2)*105;
    const radius=(8+(i*5)%16)*Math.min(1,u*7);
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-u)*3);
    ctx.translate(x,y);
    ctx.rotate(.34*Math.sin(i+u*5));
    ctx.scale(radius,radius);
    spark(ctx,film.effect);
    ctx.restore();
  }
}
function trail(ctx,path,role) {
  ctx.save();
  ctx.lineWidth=7;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.setLineDash([3,18]);
  ctx.beginPath();
  for(const [x,y] of path)ctx.lineTo(x,y);
  ctx.strokeStyle=colors.white;ctx.lineWidth=11;ctx.stroke();
  ctx.strokeStyle=colors.tracks[role];ctx.lineWidth=6;ctx.stroke();
  ctx.setLineDash([]);
  const [x,y]=path.at(-1);
  ctx.translate(x,y);
  ctx.fillStyle=colors.tracks[role];
  ctx.strokeStyle=colors.white;
  ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.restore();
}

const routes=new WeakMap();
function route(path) {
  if(!routes.has(path))routes.set(path,sample(path,90));
  return routes.get(path);
}
export function frame(ctx,film,t,editing) {
  if(film.style==='stage')stageSet(ctx,t,false);
  else scenery(ctx,film.scene,t);
  const heroes=film.paths.map((path,i)=>{
    const held=editing?.drag?.index===i;
    const [x,y]=held?editing.drag.path.at(-1):path[0];
    if(editing) return {x,y,motion:held ? .58 : 0,facing:i?-1:1};
    return movement(route(path),i,t);
  });
  if(editing) {
    for (const i of [1-editing.active,editing.active]) {
      const held=editing.drag?.index===i;
      trail(ctx,held?editing.drag.path:film.paths[i],i);
    }
  }
  const order=editing?[1-editing.active,editing.active]:heroes[0].y>heroes[1].y?[1,0]:[0,1];
  if (film.phrase!==undefined) storyProps(ctx,film.phrase,t,heroes,false);
  else if (!editing) burst(ctx,film,t,heroes);
  for (const i of order){
    const {x,y,motion,facing}=heroes[i];
    const high=Math.max(0,(398-y)/290);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x,Math.max(500,y+90),75-26*high,13-5*high,0,0,2*Math.PI);
    ctx.fillStyle=colors.shade;
    ctx.globalAlpha=.22-.12*high;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    if(editing && editing.active===i && !editing.drag){
      ctx.beginPath();
      ctx.ellipse(0,99,81,12,0,0,Math.PI*2);
      ctx.strokeStyle=colors.white;ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle=colors.tracks[i];ctx.lineWidth=5;ctx.stroke();
    }
    if(film.drawSlot===i)drawActor(ctx,film.drawing,t,motion,facing);
    else if(film.friendSlot===i)sparkFriend(ctx,t,motion,facing);
    else puppet(ctx,film.actors[i],t,motion,facing,film.costumes?.[i]);
    ctx.restore();
  }
  if (film.phrase!==undefined) storyProps(ctx,film.phrase,t,heroes,true);
  if(film.style==='stage')stageSet(ctx,t,true);
  else scenery(ctx,film.scene,t,true);
}

export function paint(canvas,draw) {
  const ctx=canvas.getContext('2d');
  ctx.save();
  try {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.scale(canvas.width/960,canvas.height/600);
    draw(ctx);
  } finally {ctx.restore();}
}
// A printable invitation drawn locally from the selected scene, without credits or account details.
export function premiereTicket(film,title,seconds) {
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=640;
  const c=canvas.getContext('2d');
  const ink='rgb(30 39 85)', gold='rgb(255 204 79)', cream='rgb(255 249 228)';
  function box(x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function label(text,x,y,size,color=ink,width=540){
    c.font='900 '+size+'px Nunito, sans-serif';
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y,width);
  }
  box(0,0,1440,640,44,ink);
  box(14,14,1412,612,33,gold);
  box(28,28,1250,584,24,cream);
  box(58,94,640,452,23,ink);
  for(let i=0;i<16;i++){
    for(const y of [106,524])box(81+38*i,y,23,10,3,cream);
  }
  c.save();
  c.translate(69,127);c.scale(618/960,386/600);
  c.beginPath();c.rect(0,0,960,600);c.clip();frame(c,film,0);
  c.restore();
  for(const x of [761,1219]){
    c.save();c.translate(x,116);c.scale(27,27);spark(c,'stars');c.restore();
  }
  label('ДОМАШНЯЯ ПРЕМЬЕРА',990,118,32,ink,370);
  // Balance long Russian titles over two lines. Keep long, unbroken words intact.
  c.font='900 53px Nunito, sans-serif';
  const words=title.split(/\s+/);
  if(words.length>1&&c.measureText(title).width>486){
    let split=1, score=Infinity;
    for(let i=1;i<words.length;i++){
      const diff=Math.abs(c.measureText(words.slice(0,i).join(' ')).width-c.measureText(words.slice(i).join(' ')).width);
      if(diff<score){score=diff;split=i;}
    }
    label(words.slice(0,split).join(' '),990,231,53,ink,502);
    label(words.slice(split).join(' '),990,294,53,ink,502);
  }else label(title,990,262,53,ink,502);
  box(791,369,398,70,35,ink);
  label('Первый ряд  ·  '+seconds+' сек',990,406,31,cream,356);
  label('Начало',835,518,34);
  box(925,533,261,4,2,ink);
  c.save();c.translate(1352,320);c.rotate(-Math.PI/2);
  label('Б И Л Е Т    •    Б У К В О Ш А',0,0,36,ink,512);c.restore();
  c.globalCompositeOperation='destination-out';
  for(let y=0;y<=640;y+=32){
    c.beginPath();c.arc(1278,y,y===0||y===640?27:6,0,Math.PI*2);c.fill();
  }
  return canvas;
}

export function thumb(canvas,type,id,costume,drawing) {
  paint(canvas,ctx=>{
    if (type==='scene'&&id==='stage'){stageSet(ctx,0,false);stageSet(ctx,0,true);return;}
    if (type==='scene') return scenery(ctx,id,0);
    ctx.translate(480,307);
    if(type==='actor') {
      ctx.scale(2.78,2.78);
      if(drawing)drawActor(ctx,drawing,0,0,1);
      else if(id==='spark')sparkFriend(ctx,0,0,1);
      else puppet(ctx,id,0,0,1,costume);
    } else {
      ctx.scale(245,245);
      spark(ctx,id);
    }
  });
}
