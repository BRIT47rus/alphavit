import { makeBookPdf } from './memory-pdf.js';
import { cover,sentence,themes } from './theatre-book-model.js';
import { scenery } from './theatre-scenery.js';
import { puppet } from './theatre-cast.js';

// The editor, reader and printed pages share the same 960 × 600 paper stage.
export function bookInk(node) {
  const style=getComputedStyle(node);
  return Object.fromEntries(['ink','teal','berry','bg','sky','mint','yellow','leaf','alt','petal','peach']
    .map(name=>[name,style.getPropertyValue('--paper-'+name).trim()]));
}

function panel(ctx,x,y,w,h,r,ink) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle=ink;
  ctx.fill();
}

function star(ctx,x,y,size,fill,edge) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  for(let i=0;i<10;i++) {
    const radius=i%2 ? size*.54 : size, a=i*Math.PI/5-Math.PI/2;
    ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
  }
  ctx.closePath();
  ctx.lineWidth=Math.max(2,size*.1);
  ctx.lineJoin='round';
  ctx.strokeStyle=edge;
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function prop(ctx,page,c) {
  const theme=themes[Math.floor(page.phrase/3)];
  const step=page.phrase%3;
  const x=[458,480,508][step], y=[355,216,135][step];
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate([-.14,.13,-.09][step]);
  ctx.lineWidth=6;
  ctx.lineJoin=ctx.lineCap='round';
  ctx.strokeStyle=c.ink;
  if(theme==='star' || page.phrase===11) {
    star(ctx,0,0,59,c.yellow,c.ink);
    ctx.beginPath();
    for(const i of [-1,1]) {
      ctx.moveTo(i*11,-5);
      ctx.lineTo(i*11,-1);
    }
    ctx.stroke();
    ctx.beginPath();ctx.arc(0,5,8,0,Math.PI);ctx.stroke();
  } else if(theme==='balloon') {
    ctx.beginPath();
    ctx.moveTo(0,50);
    ctx.bezierCurveTo(35,65,-32,102,18,119);
    ctx.strokeStyle=c.ink;ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,-7,47,56,0,0,Math.PI*2);
    ctx.fillStyle=c.petal;ctx.fill();ctx.strokeStyle=c.berry;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-26,-20);ctx.lineTo(-19,-34);ctx.strokeStyle=c.bg;ctx.lineWidth=8;ctx.stroke();
    if(step>0) {
      ctx.strokeStyle=c.ink;ctx.lineWidth=6;
      ctx.beginPath();ctx.moveTo(-9,-7);ctx.lineTo(-9,-4);ctx.moveTo(14,-7);ctx.lineTo(14,-4);
      ctx.moveTo(-9,9);ctx.quadraticCurveTo(2,25,15,9);ctx.stroke();
    }
  } else if(theme==='letter') {
    panel(ctx,-56,-39,112,78,10,c.alt);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-51,-31);ctx.lineTo(0,6);ctx.lineTo(51,-31);ctx.stroke();
    star(ctx,0,7,17,c.petal,c.berry);
  } else {
    panel(ctx,-48,-32,96,81,8,c.petal);ctx.stroke();
    panel(ctx,-54,-44,108,25,5,c.peach);ctx.stroke();
    panel(ctx,-9,-44,18,91,2,c.yellow);
    for(const side of [-1,1]) {
      ctx.beginPath();ctx.moveTo(0,-46);ctx.bezierCurveTo(44*side,-99,52*side,-50,0,-46);
      ctx.fillStyle=c.yellow;ctx.fill();ctx.stroke();
    }
  }
  for(const [a,b] of [[-80,-54],[68,47],[86,-35]]) star(ctx,a,b,12,c.yellow,c.bg);
  ctx.restore();
}

export function paintStory(ctx,page,c) {
  const step=page.phrase%3;
  const time=[0,1.04,2.25][step];
  scenery(ctx,page.scene,time);
  for(const [i,id] of page.actors.entries()) {
    const side=i ? -1 : 1;
    const x=480-side*[222,174,225][step], y=step===2 ? [350,378][i] : [390,398][i];
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle=c.ink;
    ctx.globalAlpha=.16;
    ctx.beginPath();ctx.ellipse(0,522-y,97,14,0,0,2*Math.PI);ctx.fill();
    ctx.globalAlpha=1;
    ctx.rotate(side*[.02,.08,-.075][step]);
    ctx.scale(1.3,1.3);
    puppet(ctx,id,time,step*.4,side);
    ctx.restore();
  }
  prop(ctx,page,c);
  scenery(ctx,page.scene,time,true);
}

function sheet(canvas,book,n,c) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const page=book.pages[Math.max(0,n-1)], heading=cover(book);
  ctx.setTransform(canvas.width/740,0,0,canvas.height/1050,0,0);
  function label(text,y,size,color,weight=900) {
    ctx.font=weight+' '+size+'px Nunito, sans-serif';
    ctx.fillStyle=color;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(text,370,y,620);
  }
  ctx.fillStyle=n===0?c.mint:c.bg;
  ctx.fillRect(0,0,740,1050);
  panel(ctx,24,24,692,1002,34,n===0?c.alt:c.bg);
  ctx.lineWidth=3;ctx.strokeStyle=n===0?c.teal:c.sky;ctx.stroke();
  if(n===0) {
    panel(ctx,173,79,394,64,32,c.yellow);
    label('МОЯ ПЕРВАЯ КНИГА',112,25,c.ink);
    label(heading.title,221,52,c.ink);
    label(heading.duo,819,40,c.teal);
    for(const j of [-1,0,1]) star(ctx,370+54*j,892,j===0?21:15,c.yellow,c.ink);
  } else {
    label(heading.title,105,30,c.teal);
    const lines=[''];
    ctx.font='900 43px Nunito, sans-serif';
    for(const word of sentence(page).split(' ')) {
      const proposed=(lines.at(-1)+' '+word).trim();
      if(ctx.measureText(proposed).width>593)lines.push(word);
      else lines[lines.length-1]=proposed;
    }
    lines.forEach((s,i)=>label(s,725+(i-(lines.length-1)/2)*57,43,c.ink));
    panel(ctx,327,869,86,64,32,c.mint);
    label(String(n),903,30,c.ink);
  }
  ctx.save();
  ctx.translate(50,n===0?311:175);
  ctx.beginPath();ctx.roundRect(0,0,640,400,24);ctx.clip();
  ctx.scale(2/3,2/3);
  paintStory(ctx,page,c);
  ctx.restore();
  label('Буквоша  ·  bukwosha.ru',974,22,c.teal,700);
}

async function printSheets(images) {
  const print=document.createElement('div'), urls=images.map(img=>URL.createObjectURL(img));
  print.dataset.fbPages='';
  print.hidden=true;
  const cleanup=()=>{
    print.remove();
    document.body.classList.remove('fb-printing');
    urls.forEach(url=>URL.revokeObjectURL(url));
    window.removeEventListener('afterprint',cleanup);
  };
  try {
    await Promise.all(urls.map(url=>{
      const img=new Image();
      img.src=url;img.alt='';
      print.append(img);
      return img.decode();
    }));
    document.body.append(print);
    document.body.classList.add('fb-printing');
    window.addEventListener('afterprint',cleanup,{once:true});
    window.print();
  } catch(error) {
    cleanup();throw error;
  }
}

// Reuse one canvas across all A5 pages and keep only compressed JPEG sheets.
export async function storyOutput(book,ink,print,onPage) {
  const canvas=document.createElement('canvas'),images=[];
  canvas.width=1480;canvas.height=2100;
  try {
    if(document.fonts)await Promise.all([700,900].map(n=>document.fonts.load(n+' 42px Nunito','Буквоша').catch(()=>{})));
    for(let i=0;i<=book.pages.length;i++) {
      onPage(i+1,book.pages.length+1);
      sheet(canvas,book,i,ink);
      const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
      if(!jpeg || jpeg.type!=='image/jpeg')throw Error('JPEG');
      images.push(jpeg);
    }
    if(print)await printSheets(images);
    else return makeBookPdf(images,canvas.width,canvas.height);
  } finally { canvas.width=canvas.height=1; }
}
