import { puppet } from './theatre-cast.js';
import { scenery } from './theatre-scenery.js';

// No clock, storage, network or user font loading. Playback and export can seek to any frame.
const ink='rgb(38 43 84)', white='rgb(255 255 255)', cream='rgb(255 250 222)';
const honey='rgb(255 206 57)', coral='rgb(252 105 112)', blush='rgb(248 129 139)';
const themes={
  sky:['rgb(218 245 255)','rgb(116 208 253)','rgb(40 101 187)'],
  peach:['rgb(255 238 208)','rgb(255 166 119)','rgb(201 72 56)'],
  mint:['rgb(216 255 232)','rgb(103 227 193)','rgb(12 134 121)'],
  lilac:['rgb(244 229 255)','rgb(200 163 252)','rgb(123 69 178)']
};
const paints=[themes.sky,[cream,honey,'rgb(173 86 15)'],themes.peach,themes.mint,themes.lilac,
  ['rgb(255 225 240)','rgb(255 148 196)','rgb(181 55 113)']];
const pi=Math.PI;
const unit=x=>Math.max(0,Math.min(1,x));
const phase=(t,a,b)=>unit((t-a)/(b-a));
const ease=t=>t*t*(3-2*t);
const rise=(t,a,b)=>ease(phase(t,a,b));
const hop=t=>4*t*(1-t);
const mix=(a,b,f)=>a+(b-a)*f;
const themeOf=brand=>Object.hasOwn(themes,brand?.tone)?themes[brand.tone]:themes.sky;
const headline='Nunito, "Arial Rounded MT Bold", sans-serif';

export function cleanName(input){
  if(typeof input!=='string'||input.length>64)return '';
  const text=input.trim().normalize('NFC').replace(/[‐‑]/g,'-');
  if(!/^[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)?$/.test(text)||text.replace('-','').length>14)return '';
  return text.toLowerCase().split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join('-');
}

function at(c,x,y,scale,angle,paint){
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(scale,scale);
  paint();
  c.restore();
}
function gradient(c,a,b,from,to){
  const g=c.createLinearGradient(0,a,0,b);
  g.addColorStop(0,from);g.addColorStop(1,to);
  return g;
}
function fill(c,color,border,width=3){
  if(color){c.fillStyle=color;c.fill();}
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke();}
}
function oval(c,x,y,w,h,color,border,width){
  c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);fill(c,color,border,width);
}
function box(c,x,y,w,h,r,color,border,width){
  c.beginPath();c.roundRect(x,y,w,h,r);fill(c,color,border,width);
}
function path(c,d,color,border,width=3){
  const p=new Path2D(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke(p);}
}
function spark(c,x,y,s,color){
  at(c,x,y,s,0,()=>path(c,'M0 -1Q.12 -.1 .78 0Q.12 .1 0 1Q-.12 .1 -.78 0Q-.12 -.1 0 -1',color));
}
function face(c,x,y,size,blink=1){
  at(c,x,y,size,0,()=>{
    for(const side of [-1,1]){
      oval(c,side*27,9,7,3.8,blush);
      if(blink<.22){
        at(c,side*18,0,1,0,()=>path(c,'M-5 0Q0 -7 5 0',null,ink,3.5));
      }else{
        oval(c,side*18,0,5.6,8*blink,ink);
        oval(c,side*18-1,-3*blink,2.1,2.2*blink,white);
      }
    }
    path(c,'M-5 6Q0 14 5 6',null,ink,3.5);
  });
}
function stamp(c,mark){
  if(mark==='planet'){
    oval(c,0,0,49,49,gradient(c,-45,45,themes.lilac[1],themes.lilac[2]),ink,4);
    oval(c,-15,-24,14,7,themes.lilac[0]);
    oval(c,19,-34,5,4,themes.lilac[0]);
    path(c,'M-49 -7C-100 35 -66 58 22 32Q97 10 54 -14L47 -17L49 -7C87 5 -34 39 -56 22Q-60 18 -48 4Z',honey,ink,3);
    oval(c,21,32,14,4,cream);
    face(c,1,-1,.91);
    spark(c,44,-44,12,cream);
  }else if(mark==='star'){
    path(c,'M-9-53Q0-72 9-53L23-27L54-22Q72-19 59-6L36 16L42 46Q45 64 28 56L0 41L-28 56Q-45 64-42 46L-36 16L-59-6Q-72-19-54-22L-23-27Z',
      gradient(c,-37,51,'rgb(255 244 112)','rgb(255 172 32)'),ink,4);
    path(c,'M-12 -26L-4 -41',null,cream,6);
    face(c,0,2,1);
  }else if(mark==='flower'){
    for(let i=0;i<6;i++)at(c,0,0,1,i*pi/3,()=>{
      oval(c,0,-37,23,26,gradient(c,-64,-27,'rgb(255 173 189)',coral),ink,3);
      oval(c,-9,-50,5,3,cream);
    });
    oval(c,0,0,38,38,gradient(c,-38,30,cream,honey),ink,4);
    face(c,0,0,.92);
  }else{
    const fur='M-53-10Q-62-69-41-55L-15-39Q0-43 15-39L41-55Q62-69 53-10C87 71-87 71-53-10Z';
    path(c,fur,gradient(c,-34,48,'rgb(255 152 47)',honey),ink,4);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      path(c,'M29 -31L46 -44L44 -21Z',blush);
      path(c,'M44 21L66 18M42 25L63 30',null,ink,3);
      path(c,'M12-37L9-25',null,themes.peach[2],4);
      oval(c,20,3,14,17,white,ink,2.8);
      oval(c,19,4,10,14,themes.sky[2]);
      oval(c,18,3,8,11,ink);
      oval(c,21,-4,4,4,white);
      oval(c,33,19,8,4,blush);
      oval(c,7,20,12,11,cream);
      c.restore();
    }
    path(c,'M0-39V-24M-10 22Q-5 26 0 21Q5 26 10 22',null,ink,2.5);
    oval(c,0,17,5,3.5,coral,ink,1.8);
  }
}

// Draw at any scale, including the small badge on a movie shelf or a printable diploma.
export function logo(c,brand,x,y,size){
  const [pale,light,deep]=themeOf(brand);
  at(c,x,y,size/200,0,()=>{
    c.lineJoin='round';c.lineCap='round';
    oval(c,0,0,99,99,cream);
    oval(c,0,0,92,92,deep,ink,3);
    oval(c,0,-4,89,87,gradient(c,-82,79,light,deep),ink,2);
    oval(c,0,-4,76,76,gradient(c,-77,70,white,pale),cream,2.5);
    for(let i=0;i<24;i++){
      const a=pi*i/12;
      oval(c,83*Math.cos(a),81*Math.sin(a)-4,2.35,2.35,cream);
    }
    at(c,0,-3,1,0,()=>stamp(c,brand?.mark));
  });
}

function rays(c,x,y,t){
  at(c,x,y,1,t*.07,()=>{
    c.fillStyle='rgba(255,255,255,.22)';
    for(let i=0;i<16;i++){
      c.rotate(pi/8);
      c.beginPath();c.moveTo(0,0);c.lineTo(-53,790);c.lineTo(53,790);c.fill();
    }
  });
}
function label(c,text,x,y,size,width,color=ink){
  c.font='900 '+size+'px '+headline;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.fillText(text,x,y,width);
}
function party(c,t,x,y){
  for(let i=0;i<48;i++){
    const u=(t-.021*(i%13))/(1.45+.13*(i%8));
    if(u<=0||u>=1)continue;
    const dx=(i%2?1:-1)*(110+((i*149)%536));
    const dy=350+(i*157)%305;
    const px=x+dx*u,py=y-dy*u+812*u*u;
    const a=1-rise(u,.64,1);
    at(c,px,py,a,11*u+i,()=>{
      const color=paints[i%paints.length][1];
      if(i%3===0)spark(c,0,0,14,color);
      else box(c,-5,-9,10,18,3,color,cream,1.5);
    });
  }
}
export function studioIntro(c,brand,t){
  const [pale,light,deep]=themeOf(brand);
  const title=String(brand?.title||'Буквоша').slice(0,24);
  c.save();
  c.fillStyle=gradient(c,0,600,light,pale);
  c.fillRect(0,0,960,600);
  rays(c,480,206,t);
  for(let i=0;i<18;i++){
    const a=2*pi*i/18;
    const k=1+.1*Math.sin(t*4+i);
    spark(c,480+346*Math.cos(a),212+158*Math.sin(a),k*(i%3?11:21),i%4?cream:deep);
  }
  party(c,t-.34,480,238);
  const f=rise(t,0,.52);
  const size=268*(.35+.65*f+.113*hop(phase(t,.26,.81)));
  at(c,480,216+54*(1-f)-5*Math.sin(t*4),1,-.28*(1-f),()=>logo(c,brand,0,0,size));
  const open=rise(t,.18,.7);
  c.globalAlpha=open;
  at(c,480,426+60*(1-open),1,0,()=>{
    box(c,-402,-48,804,101,49,deep);
    box(c,-402,-54,804,101,49,cream,ink,4);
    label(c,title,0,-2,61,742);
  });
  c.globalAlpha=rise(t,.56,1);
  label(c,'представляет',480,527,34,400);
  c.restore();
}

function openBook(c,t){
  at(c,480,521,1,0,()=>{
    oval(c,0,11,166,19,'rgba(22,28,61,.38)');
    const open=rise(t,0,.62);
    c.scale(.81+.19*open,1);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      path(c,'M0 13Q41-8 131 4L107-44Q58-60 0-33Z',themes.peach[2],ink,5);
      path(c,'M0 5Q39-15 123-3L103-49Q55-63 0-37Z',honey,ink);
      c.save();
      c.transform(1,.17*(1-open),0,1.08,0,-4);
      path(c,'M0 6Q56-18 119-8L105-46Q62-71 0-39Z',gradient(c,-60,14,white,'rgb(255 235 167)'),ink);
      for(let i=0;i<3;i++)at(c,0,8*i,1,0,()=>path(c,'M22 -34Q63 -49 93 -39',null,themes.peach[1],3));
      c.restore();c.restore();
    }
    path(c,'M59-11L75 14L86 3L101 12L84-15Z',coral,ink,2.4);
    path(c,'M-24 8Q0 24 24 8L22 20Q0 32-22 20Z',themes.sky[2],ink,3);
  });
}
function bookMagic(c,t){
  const light=rise(t,0,.49)*(1-rise(t,6.1,7.6));
  if(!light)return;
  c.save();
  c.globalAlpha=light;
  const g=c.createLinearGradient(0,240,0,500);
  g.addColorStop(0,'rgba(255,244,146,0)');g.addColorStop(.55,'rgba(255,244,146,.12)');
  g.addColorStop(1,'rgba(255,244,146,.63)');
  path(c,'M447 507L258 241H712L513 507Q480 522 447 507Z',g);
  for(let i=0;i<22;i++){
    const u=(i*.417+t*.54)%1;
    const spread=(i%2?1:-1)*(.4+(i*29%64)/100);
    const x=480+spread*(20+144*u+14*Math.sin(i+u*5));
    const y=503-u*225;
    spark(c,x,y,hop(u)*(6+i%10),i%3?cream:honey);
  }
  c.restore();
}
function tile(c,ch,i,t,px,py,size,tilt,energy){
  const [pale,light,deep]=paints[i%paints.length];
  const swing=Math.sin(t*7+i*2);
  const dash=ch==='-';
  at(c,px,py,size/140,tilt,()=>{
    const k=1+energy*.082;
    c.scale(1/k,k);
    if(dash){
      box(c,-36,-4,72,29,14,deep,cream,6);
      box(c,-36,-9,72,28,14,honey,ink,3);
      return;
    }
    for(const side of [-1,1]){
      at(c,side*27,62,1,side*.13+swing*.32*energy*side,()=>{
        path(c,'M0 0V22',null,ink,6);
        oval(c,side*2,22,14,8,cream,ink);
      });
      // Compact arms keep the faces readable once letters join hands.
      const wx=side*(60+6*energy),wy=16+8*side*swing-18*energy;
      c.beginPath();c.moveTo(side*41,25);c.quadraticCurveTo(side*56,44,wx,wy);
      fill(c,null,ink,5);
      oval(c,wx,wy,7.6,8.5,cream,ink);
    }
    box(c,-54,-71,108,143,25,deep,cream,8);
    box(c,-54,-71,108,143,25,deep,ink,3);
    box(c,-54,-77,108,141,25,gradient(c,-74,63,pale,light),ink,3.8);
    path(c,'M-42 -53Q-39 -68-22 -68H13',null,white,5);
    // The full cap metrics include both dots of Ё and the breve of Й.
    c.font='900 96px '+headline;c.textAlign='center';c.textBaseline='alphabetic';
    const m=c.measureText(ch);
    const h=(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)||75;
    const width=(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)||m.width;
    const zoom=Math.min(1.11,84/width,76/h);
    at(c,0,-22,zoom,0,()=>{
      const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      c.lineWidth=7;c.strokeStyle=cream;c.strokeText(ch,0,y);
      c.fillStyle=ink;c.fillText(ch,0,y);
    });
    face(c,0,34,1.08,Math.min(1,Math.abs(Math.cos(t*1.1+i*3.71))*13));
  });
}

// Individual letters launch from the book, bob at different heights, then take
// their places in spelling order. The tangent at each landing is damped.
function placeLetter(c,ch,i,count,t){
  const id=count>1?i/(count-1):.5;
  const start=i===0?.73:2.86+(count===2?0:2.35*(i-1)/(count-2));
  if(t<start)return;
  const first=i===0;
  const flight=phase(t,start,start+(first?1.08:1.04));
  const meet=first?rise(t,2.76,3.83):1;
  const arrive=phase(t,6.34+1.12*id,7.47+1.12*id);
  const beat=hop(arrive);
  const bounce=hop(phase(t,8.94+id*.53,9.52+id*.53));
  const spacing=Math.min(156,855/count);
  const dispersed=Math.min(224,823/count);
  const width=Math.min(147,spacing*.99);
  const heightGain=width<92?1+(92-width)*.008:1;
  const end=480+spacing*(i-(count-1)/2);
  const middle=480+dispersed*(i-(count-1)/2);
  const sway=Math.sin(t*3+i*1.93);
  const drift= Math.min(20,dispersed*.115)*Math.sin(t*2.35+i);
  const alternate=i%2===0?-1:1;
  const floater=158+alternate*31+12*sway;
  const firstHeight=347+9*sway-32*hop(phase(t,1.81,2.43));
  const fromX=mix(337,middle+drift,meet), fromY=mix(firstHeight,floater,meet);
  const finalY=151+2.3*Math.sin((t-9)*2+i*.81);
  const f=ease(flight), a=ease(arrive);
  const x=mix(mix(480,fromX,f)+alternate*37*hop(flight),end,a);
  const y=mix(mix(491,fromY,f)-90*hop(flight),finalY,a)-beat*23-bounce*29;
  const widthNow=mix(mix(148,width*.80,meet),width,a)*(.08+.92*f+.10*hop(flight));
  const tilt=mix(alternate*(1-f)*.70+.14*sway,.018*sway,a)+alternate*(beat+bounce)*.105;
  const stretch=mix(1,heightGain,meet)*(.98+.02*sway);
  if(flight<1){
    for(let j=1;j<=6;j++){
      const u=unit(flight-j*.047),su=ease(u);
      spark(c,mix(480,fromX,su)+alternate*37*hop(u),
        mix(491,fromY,su)-90*hop(u),(1-u)*(16-j),j%2?white:honey);
    }
  }
  at(c,x,y,1,0,()=>{
    c.scale(1,stretch);
    tile(c,ch,i,t,0,0,widthNow,tilt,Math.max(beat,bounce,hop(flight)));
  });
}

function lead(c,t){
  const move=rise(t,.52,1.52)-rise(t,3.02,4.52);
  const x=480+143*move;
  const happy=hop(phase(t,1.73,2.57));
  const cheer=hop(phase(t,8.6,9.43))+.45*hop(phase(t,9.44,10.05));
  const stride=hop(phase(t,.52,1.52))+hop(phase(t,3.02,4.52));
  const y=390-38*happy-32*cheer-10*stride*Math.abs(Math.sin(t*7));
  const size=1.3+.06*happy;
  oval(c,x,508,97-17*cheer,14,'rgba(24,22,61,.28)');
  at(c,x,y,size,move*(.024+.06*happy),()=>{
    puppet(c,'cat',t,Math.min(1,stride+happy+cheer),-1);
  });
}
export function nameFrame(c,name,t){
  const word=cleanName(name).toUpperCase();
  c.save();
  c.lineCap='round';c.lineJoin='round';
  scenery(c,'night',t);
  const shade=c.createLinearGradient(0,0,0,356);
  shade.addColorStop(0,'rgba(24,20,71,.52)');shade.addColorStop(1,'rgba(24,20,71,0)');
  c.fillStyle=shade;c.fillRect(0,0,960,356);
  const welcome=1-rise(t,.8,1.46);
  if(welcome){
    c.save();c.globalAlpha=welcome;
    at(c,480,135-56*(1-welcome),1,0,()=>{
      box(c,-240,-48,480,99,47,ink,honey,4);
      label(c,'Чьё это имя?',0,4,58,423,cream);
      for(const dir of [-1,1])spark(c,dir*270,0,21+4*Math.sin(t*4),honey);
    });
    c.restore();
  }
  lead(c,t);
  openBook(c,t);
  bookMagic(c,t);
  party(c,t-8.26,480,98);
  const finish=rise(t,8.36,8.92);
  if(finish){
    for(let i=0;i<13;i++){
      const x=55+850*(i/12);
      const y=i%2?29:38;
      spark(c,x,y,finish*(9+5*Math.sin(i+t*4)),i%3?honey:cream);
    }
  }
  for(let i=word.length-1;i>=0;i--)placeLetter(c,word[i],i,word.length,t);
  scenery(c,'night',t,true);
  c.restore();
}
