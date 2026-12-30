// A small paper theatre in 960 × 600 stage coordinates. Only the sky, water
// and lights move. Cut the scenery once per context, not once per film frame.
const ink = {
  shade:'rgba(16,44,75,.14)', lip:'rgba(255,255,240,.46)', water:'rgba(224,255,252,.74)',
  sun:'rgb(255,220,85)', gold:'rgb(255,182,55)', white:'rgb(255,253,232)',
  vanilla:'rgb(255,242,179)', milk:'rgb(255,255,250)', glow:'rgba(255,240,150,.52)',
  pink:'rgb(255,135,138)', coral:'rgb(247,92,84)', ruby:'rgb(189,59,72)',
  bark:'rgb(131,74,62)', wood:'rgb(180,105,66)', honey:'rgb(227,151,78)',
  sky:'rgb(104,203,246)', cloud:'rgb(192,238,245)', haze:'rgb(255,248,207)',
  far:'rgb(150,218,191)', jade:'rgb(76,176,145)', mint:'rgb(123,209,152)',
  pine:'rgb(28,114,106)', teal:'rgb(39,146,110)', green:'rgb(64,171,87)',
  grass:'rgb(129,201,77)', lime:'rgb(199,226,91)', pear:'rgb(236,245,144)',
  aqua:'rgb(94,206,222)', bay:'rgb(42,158,192)', turquoise:'rgb(26,179,189)',
  reef:'rgb(81,166,171)', slate:'rgb(58,89,116)', navy:'rgb(41,58,98)',
  sand:'rgb(255,214,140)', dun:'rgb(232,166,106)', shell:'rgb(254,182,153)',
  night:'rgb(28,31,91)', indigo:'rgb(64,69,154)', violet:'rgb(115,97,181)',
  dusk:'rgb(248,159,165)', iris:'rgb(188,163,251)', lavender:'rgb(136,142,235)',
  blue:'rgb(70,101,171)', deep:'rgb(40,70,130)', pond:'rgb(55,125,155)',
  pale:'rgb(175,237,254)', silk:'rgba(211,227,255,.25)', clear:'rgba(255,252,159,0)',
};
const TAU = Math.PI*2;
const width = 960, height = 600;
const layers = new WeakMap();

// All speckles are fixed in the paper. Going back to the same frame produces
// the same picture, including during export.
const seed = i => { const n = Math.sin(i*12.9898+7.61)*43758.54; return n-Math.floor(n); };
function studio(c) {
  function at(x,y,s,fn,angle=0) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s); fn(); c.restore();
  }
  function grad(top,bottom,...stops) {
    const g = c.createLinearGradient(0,top,0,bottom);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  function rect(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
  function oval(x,y,rx,ry,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fillStyle=color; c.fill();
  }
  function line(d,color,size) {
    c.lineJoin=c.lineCap='round'; c.strokeStyle=color; c.lineWidth=size; c.stroke(new Path2D(d));
  }
  function cut(d,color,depth=0) {
    const p = new Path2D(d);
    if (depth) {
      c.save(); c.translate(depth*.28,depth); c.fillStyle=ink.shade; c.fill(p); c.restore();
      c.save(); c.translate(0,-1.3); c.fillStyle=ink.lip; c.fill(p); c.restore();
    }
    c.fillStyle=color; c.fill(p);
  }
  function halo(x,y,r) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,ink.glow); g.addColorStop(1,ink.clear);
    oval(x,y,r,r,g);
  }
  function sparkle(x,y,r,color) {
    at(x,y,r/10,()=>cut('M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12',color));
  }
  function sun(x,y,r) {
    halo(x,y,r*3.1);
    at(x,y,r/50,()=>{
      for(let i=0;i<14;i++) {
        const a=i*TAU/14;
        oval(68*Math.cos(a),68*Math.sin(a),i%2?7:10,3.8,ink.vanilla,a);
      }
      oval(0,2,52,52,ink.lip);
      oval(0,0,51,51,grad(-51,50,ink.vanilla,ink.sun,ink.gold));
      line('M-34-19 Q-23-40 1-40',ink.white,5);
    });
  }
  function cloud(x,y,s) {
    at(x,y,s,()=>{
      cut('M-94 15C-101 0-82-15-61-12C-59-38-33-46-17-35C5-74 55-51 54-17Q80-22 84-3C111-5 118 18 98 18H-76Q-89 18-94 15',
        grad(-35,18,ink.milk,ink.white,ink.cloud),4);
      oval(-117,15,12,3,ink.white); oval(115,5,5,2,ink.white);
    });
  }
  function tree(x,y,s,color) {
    at(x,y,s,()=>{
      rect(-3,-34,6,36,color);
      cut('M0-105Q-13-77-22-68Q-16-67-11-68Q-18-53-30-45Q-25-43-15-45Q-26-26-38-21Q0-8 38-21Q26-27 15-45Q23-43 30-45Q16-57 11-68Q16-67 22-68Q8-86 0-105',color);
      cut('M0-105L0-15Q21-16 38-21Q26-27 15-45Q23-43 30-45Q16-57 11-68Q16-67 22-68Q8-86 0-105',ink.shade);
    });
  }
  function leaf(x,y,s,angle,color) {
    at(x,y,s,()=>{
      cut('M0 0Q-24-25 0-48Q23-26 0 0',color);
      cut('M0 0Q-2-26 0-48Q23-26 0 0',ink.shade);
    },angle);
  }
  function sprig(x,y,s,color,angle=0) {
    at(x,y,s,()=>{
      line('M0 0Q-5-41 0-74',color,3.5);
      leaf(0,-64,.64,0,color);
      for(const row of [0,1,2]) {
        leaf(-1,-row*20-7,.85-row*.13,-1,color);
        leaf(-1,-row*20-3,.85-row*.13,1,color);
      }
    },angle);
  }
  function flower(x,y,s,color,center=ink.gold) {
    at(x,y,s,()=>{
      oval(0,3,13,12,ink.shade);
      for(let i=0;i<5;i++){
        const a=TAU*i/5-1.6;
        oval(Math.cos(a)*8,Math.sin(a)*8,8,6.6,color,a);
      }
      oval(0,0,6,6,center); oval(-2,-2,2,2,ink.lip);
    });
  }
  function meadow(dark) {
    const {mint,far,jade,teal,green,lime,grass,pear,violet,indigo,deep,blue,pond}=ink;
    cut('M-3 238Q97 167 226 261Q312 318 489 256T763 242Q874 266 963 183V600H-3Z',
      grad(193,350,dark?violet:far,dark?blue:ink.cloud),3);
    for(let i=0;i<23;i++){
      const x=i*45;
      tree(x,308+25*Math.sin(i*.33),.43+seed(i)*.56,dark?indigo:far);
    }
    cut('M-3 259Q168 242 328 315Q441 345 589 288Q756 240 963 304V600H-3Z',dark?indigo:mint,4);
    for(let i=0;i<16;i++){
      const x=i<8?i*48:960-(i-8)*47;
      tree(x,356,1.9-Math.min(x,width-x)/355+seed(i+4)*.5,dark?deep:jade);
    }
    cut('M-3 303C199 296 378 369 584 328Q754 279 963 299V600H-3Z',grad(309,430,dark?deep:teal,dark?blue:green),5);
    cut('M-3 351Q136 307 376 354T733 355Q884 335 963 367V601H-3Z',grad(319,422,dark?blue:grass,dark?pond:lime),4);
    cut('M-3 414Q301 320 601 366T963 385V601H-3Z',
      grad(358,610,dark?pond:lime,dark?blue:grass,dark?deep:green),5);
    for(let i=0;i<100;i++){
      const x=seed(i+207)*960, y=373+seed(i)*219;
      if (y<410 && (x<180||x>600)) continue;
      oval(x,y,2+seed(i*6)*(y-320)*.052,1+seed(i+8)*1.5,i%3?ink.shade:dark?ink.silk:pear);
    }
    for (let i=0;i<40;i++){
      const x=36+seed(i+48)*910, y=365+seed(i)*20+Math.sin((x-473)*.009)*8;
      flower(x,y,.10+seed(i+80)*.14,dark?ink.iris:[ink.white,ink.pink,ink.gold][i%3]);
    }
  }
  function canopy(x,y,s,color) {
    at(x,y,s,()=>{
      cut('M-103 6Q-116-42-68-54Q-61-93-17-78Q19-101 44-67Q80-72 83-34Q131-24 109 15Q98 52 54 46Q28 79-2 57Q-43 76-61 47Q-100 49-103 6',color,7);
      cut('M-103 6Q-92 35-58 24Q-43 50-8 35Q20 57 51 24Q85 42 109 15Q98 52 54 46Q28 79-2 57Q-43 76-61 47Q-100 49-103 6',ink.shade);
      for (let i=0;i<12;i++){
        oval(-73+seed(i)*157,-51+seed(i+11)*75,4,8,i%3?ink.shade:ink.lip,seed(i+5)*2-1);
      }
    });
  }
  function forest() {
    rect(0,0,width,height,grad(0,320,ink.sky,ink.cloud,ink.haze));
    sun(645,103,50);
    cloud(413,182,.76);
    meadow(false);
    canopy(973,290,1.2,ink.teal);
    canopy(902,368,.79,ink.green);
    canopy(62,328,1.1,ink.green);
    cut('M-15-10H61Q42 102 87 170Q142 143 179 56L211 64Q178 172 106 209C65 275 94 384 167 435Q100 421 95 428L116 456Q58 428 53 443L-15 460',
      grad(0,465,ink.bark,ink.wood,ink.honey),6);
    cut('M-12 104Q75 224 48 303Q35 397 66 431L-12 468',ink.shade);
    line('M31 131Q83 224 65 297M68 361Q77 405 100 416M105 186Q146 163 162 133',ink.bark,4);
    oval(41,256,17,28,ink.honey,-.15); oval(41,256,13,23,ink.bark,-.15);
    canopy(24,92,1.26,ink.teal); canopy(169,41,1.13,ink.green);
    canopy(2,1,1.41,ink.grass); canopy(272,-50,1.26,ink.grass);
    canopy(958,100,1.03,ink.teal); canopy(889,8,1.2,ink.green); canopy(962,-38,1.55,ink.grass);
    sprig(36,458,1.15,ink.pine,.69); sprig(945,408,1.1,ink.pine,-.58);
    for(const [x,y,a] of [[267,93,.7],[291,65,1.3],[824,100,-.84],[787,137,.32],[857,198,.56],[211,201,.59]]){
      leaf(x,y,.51,a,ink.grass);
    }
  }
  function lighthouse() {
    cut('M-3 226Q38 199 58 234Q168 220 207 257L245 275L-3 307',ink.reef,5);
    cut('M92 246L113 110H151L174 246Z',grad(108,235,ink.white,ink.milk,ink.vanilla),5);
    cut('M110 128H154L159 159H105ZM100 192H165L170 223H95Z',ink.coral);
    cut('M143 111H151L174 246H150Z',ink.shade);
    oval(131,171,8,8,ink.navy); oval(130,170,5,5,ink.aqua);
    rect(120,226,21,21,ink.bark); oval(130.5,226,10.5,10,ink.bark);
    rect(109,82,46,24,ink.slate); rect(115,84,34,21,ink.sun);
    rect(124,84,15,21,ink.vanilla); halo(132,95,36);
    rect(98,105,68,9,ink.navy);
    line('M99 104V96H165V104M132 64V53',ink.slate,3);
    cut('M103 80L132 60L161 80V84H103Z',ink.coral);
    oval(132,54,4,4,ink.gold);
    rect(17,209,71,39,ink.white);
    cut('M7 210L42 181H76L100 210Z',ink.ruby,3);
    rect(34,220,12,16,ink.slate); rect(61,220,12,16,ink.slate);
    cut('M-5 245L56 234L111 248L148 240L197 249L213 284L-5 310',ink.slate);
    cut('M-5 241Q74 228 115 244Q153 229 204 250L198 261Q150 248 119 257Q67 243-5 255',ink.grass);
  }
  function beach() {
    rect(0,0,width,height,grad(0,269,ink.sky,ink.cloud,ink.haze));
    sun(365,116,43);
    cloud(780,62,1.34); cloud(302,170,.63);
    cut('M-3 239Q67 213 135 229Q195 192 245 236Q264 225 342 260H-3Z',ink.far);
    cut('M559 263Q628 226 683 241Q715 201 799 220Q848 163 969 174V270Z',ink.far);
    cut('M760 266Q812 225 880 238Q903 203 966 215V280Z',ink.reef);
    rect(0,257,width,218,grad(257,435,ink.bay,ink.aqua,ink.turquoise));
    rect(0,257,width,2,ink.lip);
    for(let i=0;i<60;i++){
      oval(seed(i)*960,262+seed(i+4)*126,2+seed(i+13)*22,1.8,i%2?ink.shade:ink.water);
    }
    for (let i=0;i<33;i++){
      oval(315+seed(i+81)*100,258+seed(i)*102,2+seed(i+9)*18,1.4,ink.glow);
    }
    lighthouse();
    cut('M-5 298Q64 277 151 295Q294 318 474 304T726 303Q838 301 966 260V406H-5Z',ink.shade);
    cut('M-5 342Q128 311 225 342T499 355Q715 311 966 348V394Q625 411 412 388T-5 398Z',ink.silk,2);
    cut('M-5 355Q163 332 286 374C494 448 760 343 966 368V600H-5Z',
      grad(368,598,ink.vanilla,ink.sand,ink.dun),6);
    line('M-5 356Q164 333 286 375C494 449 760 344 966 369',ink.white,13);
    for(let i=0;i<74;i++){
      const x=seed(i)*960;
      const y=x<285?344+.1*x:390+(x-285)*-.048;
      oval(x,y+seed(i+6)*21-8,2+seed(i+8)*5,1.5+seed(i)*3,i%4?ink.lip:ink.white);
    }
    for(let i=0;i<113;i++){
      const x=seed(i+56)*960,y=419+seed(i+140)*183;
      oval(x,y,1+seed(i+29)*4,.9+seed(i)*1.5,i%3?ink.shade:ink.lip);
    }
  }
  function sailboat(x,y,angle) {
    oval(x,y+5,96,6,ink.shade);
    oval(x-19,y+10,47,2,ink.water);
    oval(x+32,y+16,31,2,ink.water);
    at(x,y,1,()=>{
      line('M4-24V-153',ink.slate,5);
      cut('M6-154L55-146L6-133Z',ink.coral);
      cut('M-5-132L-5-38H-79Z',grad(-132,-38,ink.milk,ink.white,ink.sand),4);
      cut('M-58-64L-49-75H-5V-64Z',ink.coral);
      cut('M13-116Q71-74 69-38L13-41Z',grad(-110,-35,ink.coral,ink.pink),4);
      cut('M15-98Q46-72 47-42L13-42Z',ink.shade);
      cut('M-93-29H84L70-5Q66 0 49 0H-55Q-74-2-93-29',ink.coral);
      cut('M-84-17H77L70-5Q66 0 49 0H-55Q-71-2-84-17',ink.navy);
      for(const x of [-43,-19,5,29,53]) oval(x,-17,4,4,ink.vanilla);
      rect(-93,-32,177,6,ink.honey);
    },angle);
  }
  function cottage() {
    oval(165,333,116,17,ink.shade);
    rect(113,257,105,73,ink.honey);
    rect(182,251,68,78,ink.wood);
    rect(213,190,17,47,ink.bark);
    rect(210,186,23,9,ink.ruby);
    cut('M106 260L143 216H215L252 261Z',ink.wood);
    cut('M83 263L146 199H201L264 263H197L145 216L97 269Z',grad(199,267,ink.coral,ink.ruby),4);
    line('M98 255L146 205H200L249 254',ink.pink,4);
    oval(147,243,11,11,ink.bark); oval(147,243,7,7,ink.vanilla);
    rect(126,292,30,39,ink.bark); oval(141,293,15,15,ink.bark);
    oval(150,307,2.4,2.4,ink.sun);
    for (const x of [198,222]){
      rect(x-3,275,20,27,ink.bark);
      rect(x,278,14,21,ink.vanilla); halo(x+7,289,42);
      rect(x+6,278,2,21,ink.wood); rect(x,287,14,2,ink.wood);
    }
  }
  function night() {
    rect(0,0,width,height,grad(0,310,ink.night,ink.indigo,ink.violet,ink.dusk));
    for(let i=0;i<111;i++){
      const x=seed(i+19)*960, y=seed(i+92)*234;
      if((x-720)**2+(y-99)**2<4900) continue;
      const r=seed(i+5)*1.8+.65;
      oval(x,y,r,r,i%4?ink.silk:ink.white);
    }
    line('M54 119L139 60L203 94L270 61L305 141L203 94',ink.silk,2);
    halo(720,99,122);
    cut('M736 39A62 62 0 1 0 780 115A53 53 0 0 1 736 39',grad(39,162,ink.white,ink.vanilla,ink.sun),5);
    line('M671 87Q666 113 687 133',ink.white,5);
    sparkle(751,82,13,ink.sun);
    meadow(true);
    tree(64,365,2.4,ink.night); tree(276,335,1.14,ink.deep);
    cottage();
    tree(928,390,2.76,ink.night); tree(864,373,1.65,ink.deep);
    tree(865,393,1.24,ink.night); tree(22,390,1.74,ink.deep);
    oval(927,390,49,6,ink.shade); oval(863,393,25,4,ink.shade);
    cut('M962 373Q930 347 910 382Q869 364 851 397Q943 381 962 414Z',ink.deep,3);
    cut('M-5 362Q157 315 321 362Q84 342-5 445Z',ink.deep);
  }
  function mushroom(x,y,s,angle) {
    at(x,y,s,()=>{
      oval(0,0,33,7,ink.shade);
      cut('M-16-3Q-7-27-13-61H13Q9-26 16-3Q0 6-16-3',ink.white,4);
      oval(0,-52,42,12,ink.vanilla);
      cut('M-45-49C-43-103 40-109 45-49Q1-56-45-49',grad(-90,-49,ink.coral,ink.ruby),3);
      for(const [x,y,r] of [[-25,-64,6],[-8,-81,5],[5,-67,7],[24,-70,5]]){
        oval(x,y,r,r*.87,ink.white);
      }
    },angle);
  }
  function shell(x,y,s,angle) {
    at(x,y,s,()=>{
      cut('M-8 9Q-53-5-31-22Q-29-39-15-33Q0-47 15-33Q29-39 31-22Q53-5 8 9Z',ink.shell,4);
      line('M-27-18L-6 2M0-32V2M27-18L6 2M-14-26L-3 2M14-26L3 2',ink.vanilla,3);
      oval(0,9,10,5,ink.pink);
    },angle);
  }
  function winter() {
    rect(0,0,width,height,grad(0,340,ink.blue,ink.sky,ink.pale,ink.vanilla));
    sun(632,108,52);
    cloud(284,75,.86);
    cut('M0 216L202 108L367 259L554 139L665 225L800 129L960 220V600H0Z',ink.lavender,6);
    cut('M104 160L202 108L287 185L210 156L190 170L155 146Z',ink.milk);
    cut('M488 181L554 139L630 197L560 170L544 183L535 166Z',ink.milk);
    cut('M0 300Q290 238 463 305T960 253V602H0Z',ink.cloud);
    for(let i=0;i<18;i++)tree(25+i*56,313+seed(i)*27,.45+seed(i+2)*.74,ink.pond);
    cottage();
    line('M85 261L146 199H201L264 262',ink.milk,10);
    cut('M0 353Q252 297 494 350T960 330V600H0Z',grad(325,595,ink.milk,ink.pale,ink.cloud));
    for(const [x,y,z] of [[48,394,2.4],[840,369,1.45],[921,382,2.68]])tree(x,y,z,ink.pine);
    oval(483,488,315,53,ink.silk);
    line('M279 496Q409 538 658 493',ink.white,5);
  }
  function front(scene) {
    if(scene==='winter'){
      cut('M0 510Q99 506 189 565T560 581Q849 581 960 518V602H0Z',ink.milk,4);
      for(const x of [51,894]) {
        sprig(x,558,.92,ink.pine,.3);
        for(let i=0;i<3;i++)oval(x+i*12,560+4*(i%2),7,8,ink.ruby);
      }
      return;
    }
    if (scene==='sea') {
      cut('M-3 484Q51 529 95 514Q109 568 222 579L300 606H-3Z',ink.sand,5);
      cut('M965 499Q929 553 844 550Q758 584 705 605H965Z',ink.sand,5);
      sprig(36,548,1.42,ink.teal,-.24); sprig(944,560,1.31,ink.pine,.29);
      shell(80,546,1.21,.48); shell(800,578,.74,-.45);
      at(878,530,.95,()=>{
        cut('M-12-15Q3-89 16-15Q93-21 25 12Q58 79 0 28Q-63 81-24 10Q-91-22-12-15',ink.coral,6);
        for(let i=0;i<5;i++){
          oval(21*Math.sin(i*TAU/5),-21*Math.cos(i*TAU/5),3,3,ink.shell);
        }
        oval(0,0,5,5,ink.vanilla);
      },.32);
      for(const [x,y] of [[46,561],[148,551],[108,589],[214,584],[957,567],[738,588],[827,542],[932,521]]){
        oval(x,y,13,7,ink.shade); oval(x,y-4,12,7,ink.dun); oval(x-2,y-6,5,2,ink.lip);
      }
      return;
    }
    const dark=scene==='night';
    const a=dark?ink.night:ink.pine, b=dark?ink.deep:ink.green, d=dark?ink.blue:ink.grass;
    sprig(63,582,1.27,a,-.38); sprig(886,558,1.27,a,.48);
    cut('M-4 500Q17 485 53 509Q92 498 110 533Q151 521 176 562Q210 540 252 588Q318 573 355 606H-4Z',b,4);
    cut('M965 511Q909 484 899 520Q852 497 833 545Q781 531 756 567Q680 535 640 604H965Z',b,4);
    if (!dark) {
      mushroom(896,524,1.07,.18);
      mushroom(846,551,.63,-.29);
      mushroom(56,536,.71,-.26);
    }
    cut('M-3 552Q130 524 257 598L364 606H-3ZM965 542Q816 550 701 609H965Z',a,4);
    for(const [x,y,s,l] of [[10,584,1,.6],[68,610,1.17,.82],[155,618,.81,-.53],[244,628,.89,.76],[777,625,.8,-.4],[886,600,1,.76],[945,586,.94,-.66]]){
      sprig(x,y,s,d,l);
    }
    for(const [x,y,s,i] of [[115,547,1,1],[43,568,.72,0],[161,578,.77,2],[96,587,1.12,0],[217,582,.61,1],[723,578,.65,2],[757,564,.82,1],[813,592,.92,0],[900,564,1.2,0],[930,545,.74,2]]){
      flower(x,y,s,(dark?[ink.iris,ink.lavender,ink.pale]:[ink.white,ink.pink,ink.sun])[i],dark?ink.white:ink.gold);
    }
  }
  function moving(scene,phase) {
    const wave=Math.sin(phase);
    if(scene==='winter'){
      for(let i=0;i<73;i++) {
        const y=(seed(i+32)+phase/TAU)%1*500-10;
        const r=seed(i+65)*3+1;
        oval(seed(i)*960+22*Math.sin(phase+i),y,r,r,ink.milk);
      }
      return;
    }
    if(scene==='night') {
      const stars=[[54,119],[139,60],[203,94],[270,61],[305,141],[359,102],[463,54],[515,187],[616,117],[848,61],[899,113],[780,191],[104,173]];
      stars.forEach(([x,y],i)=>sparkle(x,y,6+3*Math.sin(phase+i*1.6),i%3?ink.white:ink.sun));
      for(let i=0;i<11;i++){
        const x=41+seed(i+2)*870+10*Math.cos(phase+i), y=348+seed(i+38)*184+14*Math.sin(phase*2+i);
        const r=2.7+Math.sin(phase+i*1.5);
        halo(x,y,6*r); oval(x,y,r,r,ink.vanilla);
      }
      for(let i=0;i<3;i++){
        const life=(phase/TAU+i/3)%1;
        c.globalAlpha=Math.sin(Math.PI*life);
        oval(221+life*24+wave*5,180-life*64,life*14+4,life*9+4,ink.silk);
      }
      c.globalAlpha=1;
    } else if (scene==='sea') {
      cloud(236+10*wave,78,.49);
      cloud(519+16*wave,130,.65);
      sailboat(700+13*wave,302+3*Math.sin(phase*2),.036*Math.cos(phase*2));
      for(let i=0;i<11;i++){
        const x=seed(i+41)*900, y=292+seed(i+71)*64;
        sparkle(x,y,3.8+2.7*Math.sin(phase*2+i),ink.white);
      }
    } else {
      cloud(366+12*wave,66,.66);
      cloud(701+15*wave,172,.72);
      for(const [i,x,y] of [[0,236,263],[1,785,280],[2,341,305],[3,871,351],[4,98,359]]){
        sparkle(x,y+3*wave,4.7+2.7*Math.cos(phase+i*2),ink.vanilla);
      }
    }
  }
  return {forest,sea:beach,night,winter,front,moving};
}

function paper(ctx) {
  const sheet = ctx.canvas.ownerDocument?.createElement('canvas') ?? new OffscreenCanvas(width,height);
  sheet.width = width;
  sheet.height = height;
  return sheet;
}

export function scenery(ctx, scene, t, front=false) {
  if (scene!=='sea' && scene!=='night' && scene!=='winter') scene='forest';
  let set = layers.get(ctx);
  if (!set || set.scene!==scene) {
    const back = paper(ctx), near = paper(ctx);
    studio(back.getContext('2d'))[scene]();
    studio(near.getContext('2d')).front(scene);
    set = {scene, back, near, art:studio(ctx)};
    layers.set(ctx,set);
  }
  ctx.drawImage(front?set.near:set.back,0,0);
  if (!front) {
    ctx.save();
    set.art.moving(scene,(t%6)*TAU/6);
    ctx.restore();
  }
}
