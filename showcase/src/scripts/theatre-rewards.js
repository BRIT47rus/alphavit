// A pop-up moonlit stage, drawn at the same 960 × 600 coordinates as the puppets.
// The scenery has separate wings, so actors can move behind the foreground.
const P={
  cream:'rgb(255 249 221)',white:'rgb(255 255 255)',lemon:'rgb(255 248 155)',gold:'rgb(255 193 62)',honey:'rgb(241 136 32)',
  cocoa:'rgb(119 47 37)',plum:'rgb(59 29 66)',ink:'rgb(40 29 57)',iris:'rgb(54 54 125)',indigo:'rgb(44 34 92)',
  lilac:'rgb(176 142 246)',ice:'rgb(204 247 255)',pool:'rgb(91 209 235)',sky:'rgb(66 140 218)',blue:'rgb(25 91 146)',
  jade:'rgb(18 92 88)',mint:'rgb(124 253 206)',sea:'rgb(29 170 153)',blush:'rgb(253 131 137)',rose:'rgb(237 56 93)',
  velvet:'rgb(197 28 79)',ruby:'rgb(114 14 64)',red:'rgb(251 82 96)',wine:'rgb(82 16 59)',
  mist:'rgb(255 255 250 / .48)',shine:'rgb(255 242 132 / .42)',clear:'rgb(255 242 132 / 0)'
};
const forms=new Map(),layers=new WeakMap();
function mark(c,d,fill,stroke,width=2){
  if(!forms.has(d))forms.set(d,new Path2D(d));
  const path=forms.get(d);
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path);}
}
function dot(c,x,y,rx,ry,fill,stroke,width=2){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function grad(c,top,bottom,...colors){
  const g=c.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function halo(c,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,P.shine);g.addColorStop(1,P.clear);
  dot(c,x,y,r,r,g);
}
function at(c,x,y,angle,paint){
  c.save();c.translate(x,y);c.rotate(angle);paint();c.restore();
}
function star(c,x,y,r){
  at(c,x,y,0,()=>{
    c.scale(r,r);
    mark(c,'M0 -1Q.12 -.1 .74 0Q.12 .1 0 1Q-.12 .1 -.74 0Q-.12 -.1 0 -1Z',P.cream);
  });
}
function curtains(c){
  c.lineCap=c.lineJoin='round';
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(960,0);c.scale(-1,1);}
    const wing='M-10 -10H182C162 136 92 263 49 291Q78 362 83 517Q44 560 -10 553Z';
    mark(c,wing,P.wine,P.gold,9);
    mark(c,wing,grad(c,0,575,P.ruby,P.rose,P.velvet,P.ruby));
    mark(c,'M4 0Q9 248 45 293Q8 372 25 548L42 543Q33 366 48 294Q29 133 65 0ZM103 0Q95 162 47 292Q140 181 151 0Z',P.ruby);
    mark(c,'M82 0Q63 206 44 260Q96 118 101 0ZM47 321Q42 449 56 532L67 525Q58 373 47 321Z',P.red);
    mark(c,'M-3 276L48 280L51 306L-3 317',grad(c,275,315,P.honey,P.lemon,P.gold),P.cocoa,3);
    dot(c,48,293,12,13,P.gold,P.cocoa);dot(c,47,290,5,5,P.lemon);
    mark(c,'M46 305Q58 312 56 337',null,P.cream,3);
    mark(c,'M56 324Q44 325 46 353Q56 359 68 353Q67 326 56 324Z',P.gold,P.honey,2);
    dot(c,56,322,7,8,P.lemon,P.honey,3);
    c.restore();
  }
  const scallop='M-10 -8H970V80Q892 163 757 35Q644 116 480 25Q316 116 203 35Q68 163 -10 80Z';
  mark(c,scallop,P.wine,P.wine,17);
  mark(c,scallop,grad(c,0,105,P.rose,P.velvet,P.ruby),P.gold,7);
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(960,0);c.scale(-1,1);}
    mark(c,'M-5 24Q92 129 202 4Q81 106 -5 5ZM232 6Q337 88 467 7Q342 65 232 6Z',P.ruby);
    mark(c,'M20 88Q103 115 189 32M255 41Q360 90 463 20',null,P.red,5);
    c.restore();
  }
  for(const x of [203,480,757]){
    dot(c,x,28,21,21,P.gold,P.cocoa,3);
    dot(c,x,28,15,15,P.rose,P.lemon,3);
    star(c,x,28,12);
  }
  c.fillStyle=P.cocoa;c.fillRect(0,574,960,26);
  c.fillStyle=P.gold;c.fillRect(0,575,960,5);
  for(let i=0;i<16;i++){
    const x=30+i*60;
    dot(c,x,588,11,10,P.gold,P.wine);
    dot(c,x,587,7,7,P.cream);
  }
}
function backdrop(c){
  c.lineJoin=c.lineCap='round';
  c.fillStyle=grad(c,0,400,P.indigo,'rgb(68 72 161)','rgb(111 141 222)','rgb(225 177 230)');
  c.fillRect(0,0,960,600);
  for(let i=0;i<59;i++)dot(c,103+(i*241)%747,44+(i*163)%273,i%3+1,i%3+1,P.mist);
  halo(c,676,138,121);
  mark(c,'M695 83A57 57 0 1 0 726 170A60 60 0 0 1 695 83Z',grad(c,88,196,P.cream,P.lemon,P.gold),P.lemon,4);
  mark(c,'M647 119Q636 135 642 150',null,P.white,4);
  const clouds='M0 316Q34 175 145 241C172 156 295 165 317 266Q382 218 402 296C435 269 529 274 542 308Q587 230 665 271C712 196 802 191 848 256Q914 235 960 302V410H0Z';
  for(const [dy,fill,stroke] of [[0,'rgb(122 128 214)','rgb(172 176 242)'],[60,'rgb(78 84 167)','rgb(174 167 237)']]){
    at(c,dy?960:0,dy,0,()=>{if(dy)c.scale(-1,1);mark(c,clouds,fill,stroke,4);});
  }
  // Painted toy turrets are separate from the sky.
  for(const [x,y,size] of [[98,250,.75],[156,204,1],[212,266,.66],[768,266,.7],[840,226,.96]]){
    at(c,x,y,0,()=>{
      c.scale(size,size);
      mark(c,'M-28 46H28V216H-28Z',grad(c,46,200,'rgb(164 150 232)',P.iris),P.iris,3);
      mark(c,'M-37 52L0 -16L37 52Z',grad(c,-16,52,P.rose,P.ruby),P.plum,3);
      mark(c,'M-37 52H37M0 -15V-35',null,P.gold,4);
      mark(c,'M2 -35L28 -26L2 -18Z',P.gold);
      mark(c,'M-10 103V81A10 10 0 0 1 10 81V103Z',P.lemon,P.iris,3);
      mark(c,'M0 76V102',null,P.lilac);
    });
  }
  mark(c,'M0 363Q99 320 262 350Q470 389 641 351Q832 300 960 350V423H0Z',P.iris,P.lilac,4);
  c.fillStyle=grad(c,379,574,'rgb(157 74 87)','rgb(255 165 92)','rgb(255 192 114)','rgb(179 80 74)');
  c.fillRect(0,380,960,220);
  c.fillStyle='rgb(112 52 75 / .4)';c.fillRect(0,380,960,13);
  c.beginPath();
  for(let i=-6;i<=6;i++){
    c.moveTo(480+i*76,381);c.lineTo(480+i*152,594);
  }
  for(const y of [419,473,537]){c.moveTo(0,y);c.lineTo(960,y);}
  c.strokeStyle='rgb(120 58 79 / .33)';c.lineWidth=2;c.stroke();
  dot(c,480,495,347,60,grad(c,422,554,'rgb(201 40 95)',P.ruby),P.cocoa,4);
  dot(c,480,493,335,54,null,P.gold,4);dot(c,480,491,318,47,null,P.honey,2);
}

function flat(c,draw){
  const canvas=c.canvas.ownerDocument?.createElement('canvas')??new OffscreenCanvas(960,600);
  canvas.width=960;canvas.height=600;draw(canvas.getContext('2d'));return canvas;
}
export function stageSet(ctx,t,foreground=false){
  // Share two static layers across the stage, cover previews and export.
  const owner=ctx.canvas.ownerDocument??globalThis;
  let set=layers.get(owner);
  if(!set){
    set={back:flat(ctx,backdrop),front:flat(ctx,curtains)};
    layers.set(owner,set);
  }
  ctx.save();
  ctx.drawImage(foreground?set.front:set.back,0,0);
  const phase=t*Math.PI/3;
  if(!foreground){
    for(let i=0;i<15;i++){
      const x=192+i*103%581,y=82+i*173%195;
      star(ctx,x,y,5+(i%3)*1.6+3*Math.sin(phase*2+i));
    }
    const beam=grad(ctx,55,500,'rgb(255 249 179 / .05)','rgb(255 249 179 / .24)');
    for(const sign of [-1,1]){
      const x=480+sign*(204+70*Math.cos(phase));
      const lamp=480+sign*198;
      ctx.beginPath();ctx.moveTo(lamp-18,38);ctx.lineTo(lamp+18,38);
      ctx.lineTo(x+136,492);ctx.lineTo(x-136,492);ctx.closePath();
      ctx.fillStyle=beam;ctx.fill();
      dot(ctx,x,492,136,25,'rgb(255 245 170 / .24)');
    }
  }else{
    for(let i=0;i<16;i++)halo(ctx,30+i*60,587,20+6*Math.cos(phase*2+i*.74));
  }
  ctx.restore();
}

// A firefly with a glowing lantern, little boots and flexible articulated feelers.
function eye(c,blink){
  if(blink<.14){mark(c,'M-14 -1Q0 12 14 -1',null,P.ink,4);return;}
  c.scale(1,blink);
  dot(c,0,0,17,19,P.white,P.ink,2.7);
  dot(c,2,1,13.3,16,grad(c,-10,15,P.ink,P.jade,P.mint),P.ink,1.8);
  dot(c,2,-1,11,12,P.ink);
  dot(c,-3,-7,4.5,4.5,P.white);dot(c,7,3,2.1,2.1,P.white);
  mark(c,'M-3 13Q3 16 8 12',null,P.cream,1.5);
}
function wing(c,lower){
  const shape=lower?'M0 0C48 -12 64 41 34 44Q14 45 0 0Z':'M0 0C21 -79 86 -71 58 -27Q49 -11 0 0Z';
  mark(c,shape,P.cream,P.cream,11);
  mark(c,shape,grad(c,lower?2:-59,lower?45:0,P.ice,P.pool,P.sky),P.blue,3);
  mark(c,lower?'M34 31Q21 27 9 10':'M13 -14Q31 -41 47 -46',null,P.white,4);
  dot(c,lower?39:45,lower?19:-28,4,4,P.white);
}
export function sparkFriend(ctx,t,motion=0,facing=1){
  const phase=t*Math.PI/3,beat=Math.sin(phase*3);
  const step=Math.sin(phase*6)*Math.max(0,Math.min(motion,1));
  const blink=Math.min(1,Math.abs(Math.cos(phase+.32))*12);
  ctx.save();
  ctx.scale(facing<0?-1:1,1);
  ctx.translate(0,beat*4-5-Math.abs(step)*6);
  ctx.lineJoin=ctx.lineCap='round';
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    at(ctx,33,27,-.11+.12*Math.cos(phase*12),()=>wing(ctx,false));
    at(ctx,29,30,.14*Math.cos(phase*12+.7),()=>wing(ctx,true));
    at(ctx,19+sign*step*4,84+sign*step*7,-.22*sign*step,()=>{
      dot(ctx,0,0,16,10,P.cream,P.cream,12);
      dot(ctx,0,0,16,10,P.iris,P.ink,3);
      mark(ctx,'M6 -6L11 -3',null,P.lilac,2.8);
    });
    ctx.restore();
  }
  halo(ctx,0,63,74+beat*6);
  dot(ctx,0,49,39,38,P.cream,P.cream,9);
  dot(ctx,0,49,39,38,grad(ctx,49,88,P.honey,P.lemon,P.gold),P.cocoa,3);
  mark(ctx,'M-38 52Q0 74 38 52L37 60Q0 81 -37 60Z',P.iris);
  mark(ctx,'M-19 73Q-11 78 -5 77',null,P.white,4);
  mark(ctx,'M-39 49Q0 63 39 49L34 16H-35Z',grad(ctx,28,52,P.mint,P.sea),P.jade,3);
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    at(ctx,36,23,-.76+sign*step*.46+beat*.12,()=>{
      dot(ctx,0,18,10,19,P.cream,P.cream,10);
      dot(ctx,0,18,10,19,P.iris,P.ink,3);
      dot(ctx,0,32,11,10,P.cream,P.plum,2.6);
    });
    ctx.restore();
  }
  at(ctx,2,35,0,()=>{
    mark(ctx,'M-23 -7Q-17 -11 0 -2Q19 -12 23 -6Q29 15 0 5Q-26 16 -23 -7Z',P.rose,P.plum,2.7);
    dot(ctx,0,1.5,7,7,P.gold,P.cocoa,2);
  });
  at(ctx,1,1,.04*Math.sin(phase*2)+step*.02,()=>{
    for(const sign of [-1,1]){
      ctx.save();ctx.scale(sign,1);
      at(ctx,24,-58,-.06+beat*.13,()=>{
        const antenna='M0 4Q6 -29 25 -35';
        mark(ctx,antenna,null,P.cream,12);
        mark(ctx,antenna,null,P.ink,5);
        dot(ctx,26,-35,9,10,P.cream,P.cream,9);
        dot(ctx,26,-35,9,10,P.gold,P.cocoa,2.6);
        dot(ctx,24,-38,3,3,P.white);
        halo(ctx,26,-35,21+beat*3);
      });
      ctx.restore();
    }
    const head='M-68 -19C-68 -94 66 -100 67 -19C74 47 -77 47 -68 -19Z';
    mark(ctx,head,P.cream,P.cream,13);
    mark(ctx,head,grad(ctx,-77,23,'rgb(113 91 199)',P.iris,P.indigo),P.ink,3);
    mark(ctx,'M3 -43C31 -69 60 -49 59 -15C62 35 -57 35 -55 -13C-57 -50 -25 -69 3 -43Z',
      grad(ctx,-41,18,P.cream,'rgb(255 214 136)'),'rgb(51 37 96)',2.5);
    mark(ctx,'M-33 -63Q-19 -73 2 -71',null,P.lilac,4);
    for(const sign of [-1,1]){
      dot(ctx,3+43*sign,-1,10,5,P.blush);
      dot(ctx,2+43*sign,-3,3,.9,P.cream);
      at(ctx,4+27*sign,-21,0,()=>eye(ctx,blink));
    }
    mark(ctx,'M-4 -1Q3 3 12 -1Q10 10 4 10Q-3 9 -4 -1Z',P.rose,P.ink,2.3);
    dot(ctx,4,6,3,1.5,P.blush);
    star(ctx,1,-57,9);
  });
  ctx.restore();
}
