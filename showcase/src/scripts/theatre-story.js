// Paper props in stage coordinates. Every pose is evaluated directly from the
// scene clock, so seeking, the editor, TV, GIFs and video all see the same frame.
const ink={
  white:'rgb(255 255 255)',paper:'rgb(255 249 222)',cream:'rgb(255 233 164)',yellow:'rgb(255 224 66)',
  gold:'rgb(255 167 28)',orange:'rgb(240 113 35)',brown:'rgb(142 68 34)',ink:'rgb(72 35 56)',
  cherry:'rgb(180 44 66)',red:'rgb(240 41 61)',coral:'rgb(255 103 80)',pink:'rgb(255 174 163)',
  plum:'rgb(104 43 90)',purple:'rgb(139 87 209)',lilac:'rgb(199 166 248)',lavender:'rgb(238 220 255)',
  navy:'rgb(40 73 143)',blue:'rgb(46 140 221)',sky:'rgb(115 214 252)',ice:'rgb(206 243 255)',
  green:'rgb(33 176 129)',lime:'rgb(155 221 94)',fern:'rgb(35 118 92)',pine:'rgb(21 82 88)',
  shadow:'rgba(46,27,73,.21)',haze:'rgba(255,230,109,.56)',clear:'rgba(255,239,124,0)'
};
const pi=Math.PI;
const unit=v=>Math.min(1,Math.max(0,v));
const ease=(t,a,b)=>{
  const u=unit((t-a)/(b-a));
  return u*u*(3-2*u);
};
const lift=(t,a,b)=>Math.sin(pi*unit((t-a)/(b-a)));
const mix=(a,b,u)=>a+(b-a)*u;

// Left and right tracks use the same local coordinates, facing one another.
// The children can change either route after importing a book.
const poses=[
  [[250,392],[300,371],[342,399]],
  [[226,380],[272,379],[310,344],[343,355]],
  [[254,397],[309,399],[353,392]],
  [[253,370],[286,314],[310,293],[335,288],[354,307]],
  [[252,374],[294,353],[336,319]],
  [[218,325],[259,275],[292,266],[322,277],[354,340]],
  [[254,383],[290,402],[312,400]],
  [[221,395],[258,371],[300,374]],
  [[200,349],[229,286],[258,264],[296,270],[322,291]],
  [[246,394],[286,400],[323,393]],
  [[234,375],[272,362],[302,382]],
  [[222,326],[254,296],[277,301],[302,350]]
];
const response=[9,7,9,4,3,11,7,6,8,7,1,8];
export function storyPaths(phrase){
  if(!Number.isInteger(phrase)||!poses[phrase])throw new RangeError('Unknown story page');
  return [
    [[198,404],...poses[phrase].map(p=>p.slice())],
    [[762,404],...poses[response[phrase]].map(([x,y])=>[960-x,y])]
  ];
}

const drawings=new Map();
function cut(c,d,fill,stroke,width=3){
  if(!drawings.has(d))drawings.set(d,new Path2D(d));
  const path=drawings.get(d);
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path);}
}
function brush(c,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function oval(c,x,y,w,h,fill,outline,width=3){
  c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);c.fillStyle=fill;c.fill();
  if(outline)brush(c,outline,width);
}
function box(c,x,y,w,h,r,fill,stroke,width=3){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke)brush(c,stroke,width);
}
function shade(c,top,bottom,...colors){
  const g=c.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function place(c,x,y,scale,angle,fn){
  if(scale<=0)return;
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  fn();
  c.restore();
}
function glow(c,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink.paper);g.addColorStop(.38,ink.haze);g.addColorStop(1,ink.clear);
  oval(c,x,y,r,r,g);
}
function glint(c,x,y,r,a=0){
  place(c,x,y,r/12,a,()=>cut(c,'M0 -15 Q2 -2 12 0 Q2 2 0 15 Q-2 2 -12 0 Q-2 -2 0 -15Z',ink.yellow,ink.white,2));
}
function twinkle(c,x,y,t,r,count=8){
  for(let i=0;i<count;i++){
    const angle=i*2*pi/count+.08*Math.sin(t+i);
    const d=r*(1+.12*Math.cos(4*i+t*3));
    glint(c,x+d*Math.cos(angle),y+d*Math.sin(angle),6+5*Math.sin(5*t+i*3.4),angle/3);
  }
}
function surprise(c,t,x,y){
  for(let i=0;i<24;i++){
    const f=unit((t-(i%4)*.085)/2.3);
    if(f===0||f===1)continue;
    const dx=Math.sin(i*7.31)*360, height=235+(i%7)*51;
    const u=f*(2-f);
    const s=1-f**3;
    place(c,x+u*dx,y-height*u+370*f*f,s,i+8*f,()=>{
      const color=[ink.coral,ink.sky,ink.green,ink.lilac,ink.yellow][i%5];
      box(c,-4,-9,8,18,3,color,ink.paper,2);
    });
  }
}
function wonder(c,x,y,amount,flip=1){
  place(c,x,y,amount,0,()=>{
    oval(c,flip*-36,61,6,6,ink.paper,ink.navy,2);
    oval(c,flip*-23,49,10,9,ink.paper,ink.navy,2);
    oval(c,0,0,41,40,ink.paper,ink.navy,3);
    cut(c,'M-13 -11 C-11 -29 18 -25 13 -10 Q12 -6 6 -2 Q0 2 0 7',null,ink.purple,9);
    oval(c,0,21,5,5,ink.purple);
  });
}
function face(c,t,joy){
  for(const s of [-1,1]){
    const x=16*s;
    oval(c,24*s,9,8,4,ink.pink);
    if(joy)cut(c,s<0?'M-23 0 Q-16 -12 -9 0':'M9 0 Q16 -12 23 0',null,ink.ink,5);
    else{
      const h=7*Math.max(.1,Math.min(1,Math.abs(Math.cos(t*1.83))*12));
      oval(c,x,-3,5,h,ink.ink);
      oval(c,x-1,-3-h*.4,1.9,h*.25,ink.white);
    }
  }
  cut(c,'M-8 9 Q0 21 8 9',null,ink.ink,4);
}
const starShape='M-10 -47 Q0 -71 10 -47 L20 -28 L46 -24 Q66 -21 51 -6 L33 12 L37 37 Q41 59 20 48 L0 37 L-20 48 Q-41 59 -37 37 L-33 12 L-51 -6 Q-66 -21 -46 -24 L-20 -28Z';
function star(c,x,y,t,size,joy=false){
  place(c,x,y,size,.12*Math.sin(3*t),()=>{
    glow(c,0,0,114);
    cut(c,starShape,ink.paper,ink.paper,11);
    cut(c,starShape,shade(c,-56,53,ink.cream,ink.yellow,ink.gold),ink.brown,3.8);
    cut(c,'M-42 -16 L-14 -20 L-3 -42',null,ink.white,6);
    cut(c,'M-27 40 L0 27 L26 40',null,ink.orange,4);
    face(c,t,joy);
  });
}
function breeze(c,h,sign,t){
  for(let i=0;i<3;i++){
    const u=unit((t-.38*i)/1);
    if(!u||u===1)continue;
    const x=h.x+sign*44;
    const y=h.y-4;
    c.save();c.globalAlpha*=Math.sin(pi*u);
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(mix(x,480,.52),y-13-i*7,mix(x,480,.38+u*.62),y-80*u-i*11);
    brush(c,ink.sky,8);brush(c,ink.white,4);
    c.restore();
  }
}
function drift(u){
  return (21+52*u)*Math.sin(u*pi*2);
}
function starlight(c,n,t,h){
  let x=480,y=360+6*Math.cos(3*t),size=1;
  if(n===0){
    // A falling star hits the stage, then settles in two smaller arcs.
    const fall=unit(t/1.76);
    x+=160*(1-fall);
    y=183+201*fall*fall-48*lift(t,1.76,2.54)-17*lift(t,2.54,3.1)-24*ease(t,3.1,4.2);
    for(let i=1;i<=8;i++){
      const u=fall-.048*i;
      if(u>0)glint(c,640-160*u,183+201*u*u,(10-i)*(1-ease(t,1.58,2.1)),.2*i);
    }
  }else if(n===1){
    const u=lift(t,1,5.4);
    y-=u*78;
    for(const [i,p] of h.entries())wonder(c,p.x+(i?-36:36),p.y-195,lift(t,.24+1.5*i,3.88+1.5*i),i?-1:1);
  }else{
    for(const [i,p] of h.entries())breeze(c,p,i?-1:1,t-1.42-.16*i);
    const up=ease(t,2.23,4.78);
    x+=drift(up);
    y-=up*245;
    size-=up*.21;
    for(let i=1;i<=10;i++){
      const u=ease(t-i*.086,2.23,4.78);
      glint(c,480+drift(u),360-u*245,(12-i)*Math.sin(pi*u),i*.25);
    }
  }
  oval(c,480,464,48*size,9*size,ink.shadow);
  twinkle(c,x,y,t,83*size);
  star(c,x,y,t,size,n===2&&t>3.1);
}
function crayon(c,x,y,angle,color){
  place(c,x,y,1,angle,()=>{
    cut(c,'M0 0 L6 -21 V-86 Q6 -92 12 -92 H21 Q26 -92 26 -86 V-21 L10 0Z',color,ink.ink,3);
    cut(c,'M6 -24 H26 L10 0 H0Z',ink.cream,ink.ink,2);
    cut(c,'M3 -10 H17 L10 0 H0Z',color,ink.ink,2);
    box(c,5,-74,22,44,2,ink.paper,ink.ink,2);
    box(c,10,-67,12,29,4,color);
  });
}
function balloon(c,n,t,h){
  const approach=n===3?1-ease(t,0,2.77):0;
  const away=n===5?ease(t,3.3,5.75):0;
  const x=480+Math.sin(2.6*t)*12+approach*114-away*83;
  const y=211+Math.cos(3*t)*9-36*approach-105*away;
  const left=h[0];
  const grip=n===3?ease(t,1.48,2.75):n===5?1-ease(t,2.92,4.2):ease(t,0,1.9);
  const endX=mix(x+28*Math.cos(2*t),left.x+53,grip);
  const endY=mix(y+176,left.y+33,grip);
  c.beginPath();c.moveTo(x,y+64);
  c.bezierCurveTo(x-25,y+99,endX+32,endY-26,endX,endY);
  brush(c,ink.paper,7);brush(c,ink.plum,3.4);
  oval(c,x,472,45-16*away,8,ink.shadow);
  place(c,x,y,1,.09*Math.sin(t*2.7),()=>{
    const shape='M0 71 C-47 60 -85 2 -52 -55 C-29 -91 35 -90 55 -50 C82 2 44 59 0 71Z';
    cut(c,'M0 60 L-10 80 Q0 83 11 80Z',ink.red,ink.cherry,4);
    const g=c.createRadialGradient(-26,-47,3,-14,-21,94);
    g.addColorStop(0,ink.pink);g.addColorStop(.33,ink.coral);g.addColorStop(.76,ink.red);g.addColorStop(1,ink.cherry);
    cut(c,shape,ink.paper,ink.paper,10);
    cut(c,shape,g,ink.plum,3.6);
    cut(c,'M-49 -24 Q-44 -52 -18 -58',null,ink.paper,10);
    oval(c,-50,-9,4,5,ink.white);
    cut(c,'M46 -8 Q44 22 17 42',null,ink.coral,5);
    if(n===4){
      const amount=ease(t,1.12,3.7);
      const hand=lift(t,.3,4.72);
      const a=pi*(.88-amount*.76);
      if(amount){
        c.beginPath();c.arc(0,6,26,a,pi*.88);
        brush(c,ink.ink,5);
      }
      if(hand){
        c.save();c.globalAlpha*=Math.min(1,hand*2.5);
        crayon(c,26*Math.cos(a)-4+30*(1-ease(t,.3,1.1)),6+26*Math.sin(a)-43*(1-ease(t,.3,1.1)),.6+amount*.25,ink.plum);
        c.restore();
      }
    }
    if(n>3){
      const grin=n===5&&Math.cos(3*t)<.35;
      for(const s of [-1,1]){
        if(grin)cut(c,s<0?'M-28 -5 Q-21 -18 -14 -5':'M14 -5 Q21 -18 28 -5',null,ink.ink,5);
        else{oval(c,s*21,-9,6,8,ink.ink);oval(c,s*21-1,-12,2,3,ink.white);}
      }
      if(n===5){
        c.beginPath();c.arc(0,6,26,pi*.12,pi*.88);brush(c,ink.ink,5);
        for(const s of [-1,1])oval(c,34*s,7,8,4,ink.pink);
      }
    }
  });
  if(n===5)twinkle(c,x,y,t,93,9);
  else if(n===3)glint(c,endX,endY,17*lift(t,2.3,3.12));
}

function cloud(c,x,y){
  place(c,x,y,1,0,()=>{
    cut(c,'M-45 0 C-70 -4 -66 -41 -35 -37 C-30 -77 27 -70 29 -41 C61 -46 76 0 36 0Z',ink.white,ink.navy,3);
    cut(c,'M-49 -13 Q-33 -5 -18 -12 Q-2 -3 13 -12 Q30 -4 47 -15',null,ink.ice,9);
  });
}
const stripes=[ink.red,ink.coral,ink.gold,ink.yellow,ink.lime,ink.sky,ink.purple];
function rainbow(c,t){
  const u=ease(t,.4,4.55);
  const a=pi*(1+u);
  const x=480+234*Math.cos(a),y=342+234*Math.sin(a);
  for(const [i,color] of stripes.entries()){
    c.beginPath();c.arc(480,342,270-12*i,pi,a);brush(c,color,13);
  }
  cloud(c,244,360);cloud(c,718,360);
  if(t<4.96){
    c.save();c.globalAlpha*=1-ease(t,4.48,4.96);
    crayon(c,x,y-5,.74-.45*Math.cos(a),ink.purple);
    c.restore();
  }
  for(let i=0;i<13;i++){
    const p=(i+.5)/13;
    if(p<u)glint(c,480-234*Math.cos(p*pi),342-234*Math.sin(p*pi),7+5*Math.sin(5*t+i));
  }
}
function picture(c,x,y,scale,angle,kind){
  place(c,x,y,scale,angle,()=>{
    box(c,-84,-60,168,120,8,ink.paper,ink.navy,3);
    box(c,-73,-49,146,96,5,kind===1?ink.navy:ink.sky);
    if(kind===1){
      oval(c,26,-18,20,20,ink.yellow);
      oval(c,35,-24,18,18,ink.navy);
      for(const [u,v] of [[-50,-30],[-12,-7],[50,11],[-28,10]])glint(c,u,v,8);
    }else{
      oval(c,-36,-15,21,21,ink.yellow);
      cut(c,'M-73 26 L-11 -32 L42 23 L73 -8 V47 H-73Z',ink.green);
      cut(c,'M-37 -8 L-11 -32 L10 -10 L-8 -15 L-15 -9 L-19 -14Z',ink.paper);
      cut(c,'M-73 23 Q-21 6 73 22 V46 H-73Z',ink.lime);
      if(kind===2)for(const [i,pigment] of [ink.coral,ink.yellow,ink.purple].entries()){
        c.save();c.translate(0,i*6);cut(c,'M-59 8 Q0 -84 59 8',null,pigment,6);c.restore();
      }
    }
  });
}
function post(c,n,t){
  const x=480,y=385;
  const opening=n===6?ease(t,.68,2.47):1;
  const insert=n===6?ease(t,2.3,4.34):n===7?1:ease(t,4.24,5.55);
  const unpack=n===7?ease(t,.28,2.75):0;
  const flap=-55+72*Math.cos(pi*opening);
  oval(c,x,y+78,100,14,ink.shadow);
  place(c,x,y,1,.05*lift(t,0,2.4)*Math.sin(7*t),()=>{
    box(c,-99,-60,198,120,12,ink.ice,ink.paper,11);
    box(c,-99,-60,198,120,12,ink.blue,ink.navy);
    function fold(){
      c.beginPath();c.moveTo(-97,-55);c.lineTo(-7,flap-4);c.quadraticCurveTo(0,flap+2,7,flap-4);c.lineTo(97,-55);
      c.fillStyle=shade(c,-145,27,ink.white,ink.sky);
      c.fill();brush(c,ink.navy,3);
    }
    if(opening>=.5)fold();
    if(insert){
      if(unpack){
        picture(c,151*unpack,-76-96*unpack,.78,-.08+unpack*.29,2);
        picture(c,0,-118*insert-89*unpack,.83+.17*unpack,.05*Math.cos(t*2),1);
      }
      picture(c,-151*unpack,-118*insert-54*unpack,.83-.05*unpack,.05*Math.cos(t*2)-.29*unpack,n===8?2:0);
    }
    cut(c,'M-99 -52 L-5 9 Q0 13 5 9 L99 -52 V49 Q99 60 88 60 H-88 Q-99 60 -99 49 Z',shade(c,-45,60,ink.white,ink.ice),ink.navy,3);
    cut(c,'M-95 54 L-23 -2 M95 54 L23 -2',null,ink.blue,3);
    if(opening<.5)fold();
    oval(c,0,14,23,23,ink.coral,ink.cherry);
    glint(c,0,14,12);
  });
  if(n===7&&unpack)twinkle(c,480,180,t,110*unpack);
}
function bush(c,x,y,side){
  place(c,x,y,1,0,()=>{
    c.scale(side,1);
    cut(c,'M-79 0 C-111 -35 -84 -72 -53 -69 C-62 -122 -10 -144 20 -101 C74 -111 79 -67 68 -53 C111 -51 114 0 69 0Z',
      shade(c,-113,1,ink.lime,ink.green,ink.fern),ink.pine,3);
    cut(c,'M-69 -20 Q-67 -38 -48 -40 M-30 -85 Q-24 -102 -7 -103 M31 -82 Q50 -78 51 -68',null,ink.lime,7);
    for(const [a,b] of [[-33,-35],[26,-26],[1,-56]]){
      oval(c,a,b,8,7,ink.coral,ink.cherry,2);oval(c,a-3,b-3,2,2,ink.paper);
    }
  });
}
function gift(c,n,t){
  const reveal=n===11?ease(t,1.28,2.4):0;
  const pop=n===11?ease(t,1.67,3.54):0;
  const shake=n===10?Math.sin(11*t)*lift(t,.71,4.7):0;
  const x=480+4*shake, y=398-7*Math.abs(shake);
  oval(c,x,y+68,93,15,ink.shadow);
  place(c,x,y,1,.08*shake,()=>{
    box(c,-80,-49,160,103,10,ink.paper,ink.paper,12);
    box(c,-80,-49,160,103,10,shade(c,-24,52,ink.coral,ink.cherry),ink.plum,3);
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)oval(c,side*(36+i*15),i%2?25:1,5,5,ink.pink);
    }
    box(c,-14,-44,28,98,2,ink.yellow,ink.brown,2);
    box(c,-80,-49,160,19,7,ink.plum,ink.plum);
    if(pop)star(c,0,-38-159*pop,t,pop*(1+.28*pop),true);
    place(c,75*reveal,-50-266*reveal,.99-.28*reveal,.46*reveal,()=>{
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        cut(c,'M0 -13 C40 -94 118 -16 0 -12Z',ink.yellow,ink.brown,4);
        cut(c,'M15 -24 Q40 -49 47 -30 Q31 -30 15 -24Z',ink.gold);
        c.restore();
      }
      box(c,-89,-18,178,38,7,ink.paper,ink.paper,11);
      box(c,-89,-18,178,38,7,shade(c,-17,20,ink.pink,ink.red),ink.plum);
      box(c,-15,-18,30,38,2,ink.yellow,ink.brown,2);
      oval(c,0,-22,17,13,ink.gold,ink.brown);
      oval(c,-4,-27,6,3,ink.paper);
    });
  });
  if(n===10)wonder(c,480,184,.9+.2*Math.sin(4*t));
  if(n===11){
    if(pop)twinkle(c,480,199,t,111*pop,11);
  }
  const cover=n===9?ease(t,1.16,3.78):n===10?1-ease(t,0,1.92):0;
  if(cover){
    const shift=122*(1-cover);
    for(const side of [-1,1])bush(c,480+side*(42+shift),477+163*(1-cover),side);
  }
}

export function storyProps(ctx,phrase,t,heroes,foreground){
  if(!Number.isInteger(phrase)||!poses[phrase])return;
  ctx.save();
  try{
    ctx.lineJoin='round';ctx.lineCap='round';
    if(!foreground){
      if(phrase===8)rainbow(ctx,t);
      if(phrase===5)surprise(ctx,t-2.41,480,295);
      if(phrase===11)surprise(ctx,t-1.82,480,350);
      return;
    }
    if(phrase<3)starlight(ctx,phrase,t,heroes);
    else if(phrase<6)balloon(ctx,phrase,t,heroes);
    else if(phrase<9)post(ctx,phrase,t);
    else gift(ctx,phrase,t);
  }finally{ctx.restore();}
}
