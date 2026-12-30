// The puppets are built in local paper-cut coordinates, with their feet near y=100.
// Keep all pigments in one palette. No fonts or bitmaps are needed during export.
const C = {
  edge:'rgb(255 249 221)', white:'rgb(255 255 255)', cream:'rgb(255 237 188)',
  ivory:'rgb(255 248 228)', honey:'rgb(255 216 110)', lemon:'rgb(255 247 164)',
  gold:'rgb(251 158 28)', ochre:'rgb(153 71 35)',
  ginger:'rgb(255 179 56)', apricot:'rgb(255 206 106)', orange:'rgb(247 126 36)',
  rust:'rgb(201 71 33)', paprika:'rgb(228 79 31)', melon:'rgb(255 147 47)',
  cocoa:'rgb(109 53 40)', chocolate:'rgb(70 36 42)',
  nose:'rgb(240 88 104)', lip:'rgb(172 51 77)', pink:'rgb(255 167 156)',
  blush:'rgb(255 146 136)', pinkLight:'rgb(255 211 188)',
  watermelon:'rgb(255 103 85)', carrot:'rgb(255 156 36)', creamBlue:'rgb(201 246 249)',
  mint:'rgb(148 244 206)', sea:'rgb(35 138 127)',
  leaf:'rgb(64 202 149)', jade:'rgb(18 92 88)', cyan:'rgb(81 190 242)',
  blue:'rgb(43 118 201)', navy:'rgb(31 77 132)', indigo:'rgb(42 46 95)',
  ink:'rgb(40 29 44)', plum:'rgb(71 40 77)', purple:'rgb(107 64 132)',
  lavender:'rgb(192 161 229)', lilac:'rgb(226 210 246)', orchid:'rgb(146 101 182)',
  warmGrey:'rgb(113 82 92)', coolGrey:'rgb(200 195 218)', pearl:'rgb(246 240 246)'
};
const paths = new Map();
function path(d) {
  if (!paths.has(d)) paths.set(d,new Path2D(d));
  return paths.get(d);
}
function shade(c,top,bottom,from,to) {
  const gradient = c.createLinearGradient(0,top,0,bottom);
  gradient.addColorStop(0,from);
  gradient.addColorStop(1,to);
  return gradient;
}
function draw(c,d,fill,stroke,width=2.5) {
  const p = path(d);
  if (fill) { c.fillStyle=fill; c.fill(p); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
}
function dot(c,x,y,rx,ry,fill,stroke,width=2) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function place(c,x,y,angle,paint) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  paint();
  c.restore();
}
function both(c,paint) {
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    paint(side);
    c.restore();
  }
}
function inside(c,d,paint) {
  c.save();
  c.clip(path(d));
  paint();
  c.restore();
}
// Pass one unites the moving parts with a single cream sticker edge.
function edge(c,d) {
  draw(c,d,C.edge,C.edge,13);
}
function star(c) {
  draw(c,'M0 -16L5 -6L16 -4L8 4L10 15L0 10L-10 15L-8 4L-16 -4L-5 -6Z',
    shade(c,-14,14,C.lemon,C.gold),C.ochre,2.4);
  draw(c,'M-10 -2L-3 -4L0 -10',null,C.white,2.7);
}

function eye(c,blink,id) {
  // The pupil, catchlights and iris follow the eyelid together.
  if (blink < .13) {
    draw(c,'M-16 0Q0 11 16 -2',null,C.chocolate,4);
    return;
  }
  c.save();
  c.scale(1,blink);
  const hazel = id==='cat' || id==='owl';
  const base = hazel ? C.cocoa : id==='fox' ? C.jade : C.indigo;
  const light = hazel ? C.gold : id==='fox' ? C.mint : C.cyan;
  dot(c,0,0,18,19,C.white,C.chocolate,2.6);
  dot(c,1.8,.4,14.4,16.3,shade(c,-6,16,base,light),C.ink,1.8);
  dot(c,2,-1.7,11.7,12.6,C.ink);
  draw(c,'M-4 12Q2 16 8 12',null,hazel ? C.lemon : C.creamBlue,1.8);
  dot(c,-3,-7,4.7,4.7,C.white);
  dot(c,8,2,2.2,2.2,C.white);
  c.restore();
}

function face(c,id,blink,talk) {
  const owl=id==='owl', bunny=id==='bunny', fox=id==='fox';
  const eyeY = owl ? -28 : bunny ? -14 : -25;
  const space = owl ? 31 : bunny ? 26 : 29;
  const bridge = eyeY + 18;
  both(c,side=>{
    dot(c,44+2*side,bridge+4,11,5.5,owl ? C.pink : C.blush);
    dot(c,42+2*side,bridge+2,3.8,1.1,C.pinkLight);
    if (!owl) {
      place(c,space+side*2,eyeY-26,fox ? -.12 : .12,()=>{
        draw(c,'M-6 0Q0 -5 7 -1',null,bunny ? C.warmGrey : C.ochre,3.6);
      });
      if (blink>.35) place(c,space+side*2,eyeY,0,()=>{
        draw(c,'M13 -10Q19 -8 21 -14',null,C.chocolate,2.5);
      });
    }
  });
  for (const side of [-1,1]) place(c,side*space+2,eyeY,0,()=>eye(c,blink,id));
  place(c,3,bridge,0,()=>{
    if (owl) {
      draw(c,'M-10 0Q0 -11 10 0Q9 8 0 15Q-9 10 -10 0Z',shade(c,-5,13,C.honey,C.gold),C.ochre);
      draw(c,'M-5 1L0 -1',null,C.lemon,2.6);
      return;
    }
    if (!fox) {
      place(c,0,10,0,()=>{
        c.scale(1,talk);
        draw(c,'M-9 -1Q0 -7 9 -1Q6 10 0 10Q-6 10 -9 -1Z',C.lip,C.chocolate,2);
        dot(c,0,5,4.3,2.8,C.pink);
      });
      draw(c,'M0 2V6C-2 12 -11 13 -15 7M0 6C3 12 11 13 15 7',null,C.chocolate,2.6);
    } else {
      draw(c,'M0 2V8M-10 7Q0 16 14 6',null,C.chocolate,2.8);
    }
    draw(c,'M-7 0C-8 -5 8 -5 7 0Q4 6 0 6Q-4 6 -7 0Z',
      fox ? C.chocolate : C.nose,fox ? C.ink : C.lip,2);
    dot(c,-2,-1,2.7,1.2,fox ? C.coolGrey : C.pinkLight);
  });
}


// Separate ears rotate at their bases so the tops can bounce independently.
function ears(c,id,p,outline) {
  const bunny=id==='bunny', fox=id==='fox';
  const d = bunny
    ? 'M-16 0C-22 -27 -22 -59 -5 -60C13 -61 19 -28 15 -2L0 8Z'
    : 'M-30 -3Q7 -42 16 -36Q24 -22 15 21Z';
  both(c,side=>{
    const swing = p.ear * side;
    const angle = bunny ? (side===1 ? .57 : .27)+swing : (fox ? .12 : 0)+swing;
    place(c,bunny ? 26 : 45,bunny ? -40 : -55,angle,()=>{
      if (outline) return edge(c,d);
      if (bunny) {
        draw(c,d,shade(c,-39,0,C.white,C.coolGrey),C.warmGrey,3);
        draw(c,'M-9 -7Q-17 -49 -4 -51Q6 -50 8 -6Z',shade(c,-50,-6,C.pinkLight,C.nose));
      } else {
        draw(c,d,fox ? C.paprika : C.orange,C.cocoa,3);
        if (fox) draw(c,'M-10 -23Q11 -42 16 -36Q21 -29 19 -9Q8 -19 -10 -23Z',C.chocolate);
        draw(c,'M-16 -4Q4 -25 12 -25Q16 -12 10 12Z',shade(c,-24,5,C.pinkLight,C.watermelon),C.rust,2);
        draw(c,'M-7 -3L10 -9L3 -4L13 -3L9 1L11 7Z',fox ? C.pinkLight : C.paprika);
      }
    });
  });
}

function kitten(c,p,outline) {
  const head='M0 -76C61 -76 56 -32 78 -24L69 -19L76 -15Q60 28 0 28Q-60 28 -76 -15L-69 -19L-78 -24C-56 -32 -61 -76 0 -76Z';
  ears(c,'cat',p,outline);
  if (outline) {
    edge(c,head);
    return edge(c,'M-15 -80L-5 -81L0 -92L5 -81L15 -80L10 -62H-10Z');
  }
  draw(c,head,shade(c,-63,24,C.apricot,C.orange),C.cocoa,3.2);
  inside(c,head,()=>{
    draw(c,'M-59 31Q-43 -17 0 -13Q43 -17 59 31Z',shade(c,0,22,C.cream,C.ivory));
    draw(c,'M-5 -76L0 -53L5 -76Z',C.rust);
    both(c,()=>{
      draw(c,'M10 -77L10 -57L21 -74ZM68 -35L52 -20L80 -27ZM77 -18L53 -12L75 -9ZM67 -4L49 0L64 6Z',C.rust);
      draw(c,'M23 1L67 -6M24 7L61 10',null,C.ivory,1.8);
      dot(c,18,-1,1.4,1.5,C.ochre);
      dot(c,20,4,1.5,1.5,C.ochre);
    });
  });
  place(c,0,-78,0,()=>star(c));
  face(c,'cat',p.blink,p.talk);
}

function fox(c,p,outline) {
  const head='M0 -77C56 -77 50 -30 80 -25L71 -19L80 -14C66 12 26 15 0 30C-26 15 -66 12 -80 -14L-71 -19L-80 -25C-50 -30 -56 -77 0 -77Z';
  ears(c,'fox',p,outline);
  if (outline) return edge(c,head);
  draw(c,head,shade(c,-65,11,C.melon,C.paprika),C.cocoa,3);
  inside(c,head,()=>{
    draw(c,'M-78 -15Q-22 -23 0 -4Q22 -23 78 -15V32H-78Z',shade(c,-18,28,C.white,C.cream));
    draw(c,'M-15 -76Q0 -63 15 -76L9 -63L15 -64L0 -45L-16 -62L-9 -61Z',C.orange);
    both(c,()=>draw(c,'M43 -59Q51 -45 53 -38L47 -43L46 -37L41 -47L34 -48Z',C.honey));
  });
  draw(c,'M80 -14C66 12 26 15 0 30C-26 15 -66 12 -80 -14',null,C.cocoa,3);
  face(c,'fox',p.blink,p.talk);
}

function bunny(c,p,outline) {
  const head='M0 -57Q56 -57 60 -14C79 10 55 38 0 37C-55 38 -79 10 -60 -14Q-56 -57 0 -57Z';
  ears(c,'bunny',p,outline);
  if (outline) return edge(c,head);
  draw(c,head,shade(c,0,36,C.white,C.lilac),C.warmGrey,3);
  draw(c,'M-51 -31Q-45 -48 -20 -51M-13 -50Q-7 -49 -4 -46',null,C.pearl,4);
  draw(c,'M-16 -55Q-11 -64 1 -61L-3 -57Q8 -61 12 -53',C.white,C.warmGrey,2.4);
  face(c,'bunny',p.blink,p.talk);
  both(c,()=>draw(c,'M24 12L49 10M24 16L45 20',null,C.warmGrey,1.7));
}

function owl(c,p,outline) {
  const head='M0 -73Q-41 -66 -65 -88Q-69 -63 -61 -54Q-99 30 0 30Q99 30 61 -54Q69 -63 65 -88Q41 -66 0 -73Z';
  if (outline) return edge(c,head);
  draw(c,head,shade(c,-83,9,C.orchid,C.purple),C.plum,3.5);
  both(c,()=>{
    draw(c,'M20 -59Q47 -59 60 -75Q59 -54 52 -51Z',C.lavender);
    draw(c,'M1 -42C-30 -84 -85 -33 -52 4Q-32 19 1 21Z',shade(c,-50,21,C.ivory,C.cream));
    draw(c,'M17 -55Q28 -66 40 -61',null,C.ivory,3);
  });
  draw(c,'M-10 -66Q0 -61 10 -66Q7 -59 0 -56Q-7 -59 -10 -66Z',C.lavender);
  face(c,'owl',p.blink,p.talk);
  draw(c,'M-65 -32H-55M-4 -29Q2 -34 9 -29M59 -32H68',null,C.plum,6);
  for (const x of [-29,33]) {
    dot(c,x,-28,25,25,null,C.plum,7);
    dot(c,x,-28,25,25,null,C.honey,3.2);
    place(c,x,-28,0,()=>draw(c,'M-22 -11Q-19 -18 -12 -22',null,C.white,3));
  }
}


function tail(c,id,p,outline) {
  if (id==='owl'||id==='panda'||id==='bear') return;
  if (id==='bunny') {
    dot(c,-44,61,17,17,outline ? C.edge : C.white,outline ? C.edge : C.warmGrey,outline ? 13 : 3);
    return;
  }
  const cat=id==='cat';
  const d=cat
    ? 'M0 10C-43 13 -81 -26 -60 -65C-50 -81 -30 -68 -36 -55Q-51 -19 0 -12Z'
    : 'M3 9Q-53 16 -67 -49Q-68 -59 -69 -67Q-53 -53 -42 -53Q-20 -51 3 -18Z';
  place(c,cat ? -25 : -20,67,-.05+p.tail,()=>{
    if (outline) return edge(c,d);
    draw(c,d,shade(c,-56,2,cat ? C.ginger : C.melon,cat ? C.orange : C.paprika),C.cocoa,3);
    inside(c,d,()=>{
      if (cat) {
        draw(c,'M-69 -52L-34 -43M-66 -30L-30 -29M-51 -5L-24 -20',null,C.rust,8);
      } else {
        draw(c,'M-80 -71H-25V-47L-43 -29L-48 -35L-59 -23L-59 -29L-74 -23Z',C.ivory);
      }
    });
    draw(c,d,null,C.cocoa,3);
  });
}

function feet(c,id,p,outline) {
  const shape='M-16 -9Q-13 -21 12 -16L18 -2Q25 14 4 14H-6Q-25 14 -16 -9Z';
  const color=id==='cat' ? C.ginger : id==='bunny' ? C.white : id==='panda' ? C.ink : id==='fox'||id==='bear' ? C.cocoa : C.gold;
  const border=id==='owl' ? C.ochre : id==='bunny' ? C.warmGrey : C.chocolate;
  both(c,side=>{
    const foot=side*p.stride;
    place(c,23+foot*6,84-Math.max(0,foot)*11,foot*.34,()=>{
      if (outline) return edge(c,shape);
      draw(c,shape,color,border,2.7);
      draw(c,'M-3 13Q-5 8 -1 5M8 13Q6 8 9 5',null,border,2);
    });
  });
}
function coat(c,id,outline) {
  const bunny=id==='bunny', owl=id==='owl', cat=id==='cat';
  const shape=owl ? 'M-48 5Q-71 83 0 90Q71 83 48 5Z' : 'M-31 7Q-57 46 -37 77Q0 93 37 77Q57 46 31 7Z';
  if (outline) return edge(c,shape);
  if (owl) {
    draw(c,shape,shade(c,21,81,C.purple,C.orchid),C.plum,3);
    dot(c,0,57,38,28,shade(c,34,81,C.lilac,C.lavender));
    for (const [x,y] of [[-18,57],[0,57],[18,57],[-9,70],[9,70]]) {
      place(c,x,y,0,()=>draw(c,'M-6 -3Q0 1 6 -3Q4 5 0 5Q-4 5 -6 -3Z',C.orchid));
    }
    draw(c,'M0 33Q-28 15 -24 35Q-28 55 0 40Q28 55 24 35Q28 15 0 33Z',C.watermelon,C.lip);
    dot(c,0,36,7,7,C.honey,C.lip);
  } else if (bunny) {
    draw(c,shape,shade(c,31,86,C.white,C.lilac),C.warmGrey,3);
    draw(c,'M-41 56Q0 63 41 56L37 77Q0 93 -37 77Z',C.orchid,C.purple);
    draw(c,'M-17 63Q0 70 17 63M-5 78Q0 73 5 78',null,C.lavender,3);
    draw(c,'M-26 39Q-31 55 -20 68L-13 65L-6 69Q-3 61 -8 39Z',shade(c,44,68,C.carrot,C.paprika),C.rust);
    draw(c,'M-23 56L-9 54',null,C.lemon,4);
    draw(c,'M-39 21Q-51 39 -33 42Q3 55 39 40Q50 32 37 19Z',shade(c,31,45,C.carrot,C.paprika),C.rust);
    draw(c,'M-31 35Q-2 45 26 37',null,C.honey,2.6);
  } else {
    const border=cat ? C.navy : C.jade;
    draw(c,shape,shade(c,22,80,cat ? C.cyan : C.leaf,cat ? C.blue : C.sea),border,3);
    draw(c,'M-37 73Q0 84 37 73',null,cat ? C.creamBlue : C.mint,3);
    if (cat) {
      // Draw the letter as an outline, independent of OS font metrics.
      draw(c,'M-24 17L-18 37L-9 30M24 17L18 37L9 30',C.creamBlue,border,2.2);
      draw(c,'M-12 68L0 39L12 68M-7 58H7',null,border,12);
      draw(c,'M-12 68L0 39L12 68M-7 58H7',null,C.white,7.6);
    } else {
      draw(c,'M0 27V76M-31 25L-18 44L0 31L18 44L31 25',C.mint,C.jade);
      for (const y of [48,65]) dot(c,0,y,5,5,C.honey,C.jade);
    }
  }
}

function arms(c,id,p,outline) {
  const cat=id==='cat', owl=id==='owl', bunny=id==='bunny';
  const border=cat ? C.cocoa : owl ? C.plum : bunny ? C.warmGrey : C.chocolate;
  const shape=owl
    ? 'M0 -4Q31 -2 14 47Q11 55 7 47Q2 54 0 45Q-5 50 -11 35Q-19 6 0 -4Z'
    : 'M-13 4Q0 -13 14 4L13 28C16 50 -16 51 -13 28Z';
  both(c,side=>{
    const lean = (side===1 ? -.61 : -.22) + p.arm*side;
    place(c,owl ? 48 : 38,owl ? 22 : 24,lean,()=>{
      if (outline) return edge(c,shape);
      if (owl) {
        draw(c,shape,shade(c,0,40,C.orchid,C.purple),border,3);
        draw(c,'M-5 8Q0 10 5 6M2 19Q7 21 12 16M-8 29Q0 34 4 28',null,C.lavender,3);
      } else {
        const color = cat ? C.ginger : bunny ? C.white : id==='panda' ? C.ink : id==='bear' ? C.ochre : C.melon;
        draw(c,shape,shade(c,1,39,color,bunny ? C.pearl : cat ? C.apricot : C.cocoa),border,2.7);
        if (!bunny) {
          draw(c,'M-13 4Q0 -13 14 4L16 21Q0 25 -15 21Z',cat ? C.cyan : C.leaf,cat ? C.navy : C.jade);
          draw(c,'M-10 15Q0 18 11 15',null,cat ? C.creamBlue : C.mint,3);
        }
        draw(c,'M-4 42V37M4 42V37',null,border,1.8);
      }
    });
  });
}

function cub(c,p,outline,panda) {
  const fur=panda?C.ink:C.cocoa;
  both(c,()=>{
    dot(c,48,-65,22,22,outline?C.edge:fur,outline?C.edge:C.chocolate,outline?13:3);
    if(!outline) dot(c,48,-65,12,12,panda?C.warmGrey:C.pinkLight);
  });
  const shape='M-68-22Q-65-84 0-82Q65-84 68-22C77 50-78 50-68-22Z';
  if(outline)return edge(c,shape);
  draw(c,shape,shade(c,-72,32,panda?C.white:C.apricot,panda?C.pearl:C.ochre),C.chocolate,3);
  if(panda)both(c,()=>place(c,32,-22,.32,()=>dot(c,0,0,23,26,C.ink)));
  else dot(c,-16,-67,17,4,C.honey);
  dot(c,3,7,26,18,panda?C.white:C.cream);
  face(c,panda?'panda':'bear',p.blink,p.talk);
  dot(c,3,-7,7,4.7,C.chocolate);
  dot(c,1,-9,2,1.3,C.white);
}
function accessory(c,id) {
  if(id==='bow'){
    place(c,38,-62,.37,()=>{
      const bow='M0 0C-38-37-37 33 0 7C37 33 38-37 0 0Z';
      edge(c,bow);draw(c,bow,C.watermelon,C.lip,3);dot(c,0,3,8,9,C.honey,C.cocoa);
    });
  }
  if(id==='hat'){
    const hat='M-22-68L-26-99Q0-106 26-99L22-68Z';
    edge(c,hat);draw(c,hat,C.indigo,C.ink,3);
    draw(c,'M-23-81Q0-76 23-81V-69H-23Z',C.watermelon);
    dot(c,0,-68,37,6,C.navy,C.ink);
    draw(c,'M-15-94L-14-87',null,C.creamBlue,4);
  }
  if(id==='crown'){
    const crown='M-28-63L-35-93L-15-83L0-103L15-83L35-93L28-63Q0-58-28-63Z';
    edge(c,crown);draw(c,crown,shade(c,-95,-64,C.lemon,C.gold),C.ochre,3);
    draw(c,'M0-85L8-74L0-65L-8-74Z',C.nose,C.lip);
    both(c,()=>dot(c,21,-73,4,4,C.white));
  }
}
const heads={cat:kitten,bunny,fox,owl,bear:(c,p,o)=>cub(c,p,o,false),panda:(c,p,o)=>cub(c,p,o,true)};
const phases={cat:.1,bunny:1.85,fox:3.34,owl:5.09,bear:2.5,panda:4.15};
export function puppet(ctx,id,t,motion=0,facing=1,costume='none') {
  if (!Object.hasOwn(heads,id)) return;
  const amount=Math.max(0,Math.min(1,motion));
  const phase=t*Math.PI/3;
  const walk=Math.sin(phase*6)*amount;
  const sway=Math.sin(phase*2);
  const breathe=Math.sin(phase*3);
  const blink=Math.min(1,Math.abs(Math.cos(phase+phases[id]))*12);
  const pose={
    stride:walk, blink,
    talk:.75+.22*breathe,
    ear:.034*sway+.077*walk,
    tail:.064*sway+.08*walk,
    arm:.1*breathe+.56*walk
  };
  ctx.save();
  ctx.scale(facing<0 ? -1 : 1,1);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for (const outline of [true,false]) {
    tail(ctx,id,pose,outline);
    feet(ctx,id,pose,outline);
    const lift=.95*breathe-2*Math.abs(walk);
    place(ctx,0,lift,0,()=>{
      coat(ctx,id,outline);
      arms(ctx,id,pose,outline);
      place(ctx,0,1.5*breathe,.036*sway+.035*walk,()=>{
        ctx.scale(1,.97);
        heads[id](ctx,pose,outline);
        if(!outline)accessory(ctx,costume);
      });
    });
  }
  ctx.restore();
}
