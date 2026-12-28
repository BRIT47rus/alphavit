import { ABC, writingWords } from '../src/data/propisi.mjs';

// Single centre lines, not outlines of type. Capitals use a 72 × 100 writing box.
// Leave headroom for Й/Ё and space under the baseline for the three tails.
const strokes = {
  А: 'M2 100L36 0L70 100M14 65H58',
  Б: 'M6 0V100H39C81 100 81 44 39 44H6M6 0H66',
  В: 'M6 0V100H38C81 100 81 47 38 47H6M6 0H37C74 0 74 47 37 47',
  Г: 'M6 0V100M6 0H68',
  Д: 'M20 0L8 95M20 0H57V95M0 115V95H72V115',
  Е: 'M6 0V100M6 0H67M6 48H58M6 100H67',
  Ё: 'M6 0V100M6 0H67M6 48H58M6 100H67',
  Ж: 'M36 0V100M0 0L36 47L0 100M72 0L36 47L72 100',
  З: 'M6 13C21 -10 65 -2 65 22Q65 47 32 47C86 47 76 101 36 100Q14 100 3 85',
  И: 'M6 0V100L66 0V100',
  Й: 'M6 0V100L66 0V100M18 -21Q36 -2 54 -21',
  К: 'M6 0V100M68 0L6 51L70 100',
  Л: 'M1 100L18 0H65V100',
  М: 'M3 100V0L36 57L69 0V100',
  Н: 'M6 0V100M66 0V100M6 48H66',
  О: 'M36 0C-9 0 -9 100 36 100S81 0 36 0Z',
  П: 'M6 0V100M6 0H66V100',
  Р: 'M6 0V100M6 0H37C79 0 79 54 37 54H6',
  С: 'M67 15C40 -19 3 6 3 50S40 119 67 85',
  Т: 'M1 0H71M36 0V100',
  У: 'M1 0L38 64M70 0L25 88Q20 100 6 100',
  Ф: 'M36 0V100M36 15C-12 15 -12 85 36 85S84 15 36 15Z',
  Х: 'M3 0L69 100M69 0L3 100',
  Ц: 'M4 0V100H70V117M59 0V100',
  Ч: 'M5 0V32Q5 64 65 48M65 0V100',
  Ш: 'M2 0V100H70V0M36 0V100',
  Щ: 'M1 0V100H72V117M32 0V100M63 0V100',
  Ъ: 'M0 0H20V100H43C79 100 79 46 43 46H20',
  Ы: 'M3 0V100H23C58 100 58 46 23 46H3M69 0V100',
  Ь: 'M6 0V100H38C79 100 79 46 38 46H6',
  Э: 'M5 14C34 -18 69 7 69 50S34 118 5 86M24 48H69',
  Ю: 'M1 0V100M1 48H21M46 0C12 0 12 100 46 100S80 0 46 0Z',
  Я: 'M66 0V100M66 0H37C-6 0 -6 54 37 54H66M39 54L4 100',
};
const ink='#173653', teal='#037974', mist='#E3F6F4', frost='#E5F1FF', blue='#275E99';
const pencil='#566B80', rule='#98B4C9', coral='#D55849';
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const group = (x,y,s,content) => `<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`;
const rect = (x,y,w,h,r,fill,stroke='none',sw=2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const dot = (x,y,r,c,stroke='none',w=2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
const path = (d,c=pencil,w=3,dash='',fill='none') => `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const txt = (x,y,s,value,c=ink,weight=800,anchor='start') => `<text x="${x}" y="${y}" fill="${c}" font-size="${s}" font-weight="${weight}" text-anchor="${anchor}">${value}</text>`;
const image = (src,x,y,size) => `<image href="/img/${src}.webp" x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}"/>`;
const art = (key,x,y,size) => image('propisi/'+key,x,y,size);
const svg = (title,body) => `<svg class="writing-page" role="img" aria-label="${title}" viewBox="0 0 1000 1320" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

function glyph(ch,x,top,h,solid=false) {
  if (!strokes[ch]) throw new Error('Нет штрихов для '+ch);
  const width = solid ? 10 : Math.max(2.1,300/h);
  const marks = ch==='Ё' ? [20,51].map(dx=>dot(dx,-17,6,solid?ink:pencil)).join('') : '';
  return group(x-.36*h,top,h/100,path(strokes[ch],solid?ink:pencil,width,solid?'':h>100?'3 6':'6 9')+marks);
}

function word(w,x,y,width,h) {
  const chars=[...w.toUpperCase()];
  const step=Math.min(h*1.14,width/chars.length);
  return chars.map((ch,i)=>glyph(ch,x+step*(i+.5),y,Math.min(h,step*.93))).join('');
}

function caption(n,y,t) {
  return dot(37,y,25,teal)+txt(37,y+11,31,n,'white',900,'middle')+txt(82,y+12,36,t);
}

function title(p,secondary) {
  const slug=p.slug;
  return rect(0,0,1000,168,36,mist)
    + txt(43,51,25,'БУКВОША   /   ПРОПИСИ',teal,900)
    + txt(40,129,70,secondary?'Слова с буквой '+p.letter:'Пишем букву '+p.letter)
    + art(secondary?'pencil':slug+'-0',873,82,187)
    + path('M720 54h24M732 42v24M961 100h16M969 92v16',teal,5)+dot(771,117,7,'#F5AB40');
}

function guides(y,h) {
  return path(`M16 ${y}h968M16 ${y+h}h968`,rule,2.3)+path(`M16 ${y+h/2}h968`,'#BCD1DE',2,'9 10');
}

function basics(p) {
  const ch=p.letter;
  const outline=p.image?image('raskraski/'+p.image,840,1155,288):art(p.slug+'-0',840,1155,277);
  const script = (x,y,fill) => `<text x="${x}" y="${y}" font-family="Caveat, cursive" font-size="125" font-weight="600" fill="${fill}">${ch.toLowerCase()}</text>`;
  return title(p,false)
    +caption(1,223,'Обведи букву по пунктиру')
    +repeat(4,i=>glyph(ch,127+i*248,298,151,i===0))
    +caption(2,540,'Продолжи строчки')
    +guides(617,82)+repeat(6,i=>glyph(ch,65+i*125,617,82,!i))
    +guides(756,82)+repeat(3,i=>glyph(ch,65+i*125,756,82,!i))
    +guides(898,83)+script(28,979,ink)+script(157,979,'#8798A9')+script(284,979,'#8798A9')
    +caption(3,1068,p.image?'Обведи слово и раскрась':'Найди букву '+ch+' в слове')
    +txt(32,1166,45,p.word.toUpperCase(),teal)
    +word(p.word,21,1212,629,78)+outline;
}

function trail(type,x,y,w,h,count) {
  const step=w/count;
  const d=repeat(count,i=>{
    const a=x+i*step,b=a+step;
    switch(type) {
      case 'waves':return `Q${a+step/4} ${y-2*h} ${a+step/2} ${y}T${b} ${y}`;
      case 'peaks':return `L${a+step/2} ${y-h}L${b} ${y}`;
      case 'stairs':return `h${step/4}v${-h}h${step/2}v${h}h${step/4}`;
      case 'loops':return `C${a+step*.99} ${y} ${a+step*.83} ${y-h} ${a+step*.5} ${y-h}S${a+step*.01} ${y} ${b} ${y}`;
      case 'arcs':return `C${a} ${y-1.33*h} ${b} ${y-1.33*h} ${b} ${y}`;
      default:return `L${b} ${y}`;
    }
  });
  return path(`M${x} ${y}${d}`,pencil,3.4,'8 10')+dot(x,y,8,teal)
    +path(`M${x+w-3} ${y-8}l11 8-11 8`,blue,4);
}

function words(p) {
  const idx=ABC.indexOf(p.letter);
  const rows=writingWords(p).map((w,i)=>{
    const y=269+i*202;
    return art(p.slug+'-'+i,112,y+86,202)
      +txt(236,y+43,38,w.toUpperCase(),teal)
      +word(w,224,y+87,750,69)
      +path(`M225 ${y+167}h750`,rule,2);
  }).join('');
  const letters=repeat(9,i=>{
    const pick=(i+idx)%3===0?idx:(idx+1+i*3)%33;
    return txt(80+i*105,984,66,ABC[pick],ink,800,'middle');
  });
  return title(p,true)+caption(1,222,'Назови картинки и обведи слова')+rows
    +caption(2,897,'Обведи все буквы '+p.letter)+letters
    +caption(3,1064,'Проведи карандашом от точки до стрелки')
    +trail(['arcs','peaks','stairs'][idx%3],41,1196,903,77,7)
    +trail(idx%2?'waves':'loops',41,1280,903,idx%2?32:49,7);
}

export function letterArt(p,variant) {
  return svg('Прописи. Буква '+p.letter+'. '+writingWords(p).join(', '),variant===1?basics(p):words(p));
}

function snowflake(x,y,r,c,style=0,dashed=false) {
  const ray=path('M0 0V-67M-18 -40L0 -25L18 -40',c,3.4,dashed?'6 7':'');
  const end=style===0?dot(0,-76,10,'none',c,3)
    :path(style===1?'M-9 -86h18v18h-18Z':'M0 -90L12 -78L0 -66L-12 -78Z',c,3,dashed?'6 6':'');
  return group(x,y,r/90,repeat(6,i=>`<g transform="rotate(${60*i})">${ray+end}</g>`));
}

function winterTop(w) {
  const label=w.slug==='alfavit'?'Русский алфавит':w.title;
  const mascot=({alfavit:'bear',sharfiki:'fox',kletki:'snowman',linii:'pencil',igrushka:'tree',dorozhki:'snowman',girlyanda:'bunny'})[w.slug];
  return rect(0,0,1000,202,39,'#DDEFFD')
    +path('M0 164Q115 135 220 163T512 158Q730 117 1000 154V215H0Z','none',0,'','#F1F8FF')
    +path('M0 188Q170 150 384 189Q596 224 780 182T1000 173V218H0Z','none',0,'','white')
    +repeat(26,i=>dot(22+((i*157)%940),16+(i*43)%137,3+i%4,'white'))
    +snowflake(714,44,26,blue)+snowflake(59,43,21,blue)
    +art('forest',93,127,164)+art(mascot,875,107,229)
    +txt(183,62,24,'БУКВОША   /   ЗИМНИЕ ПРОПИСИ',blue)
    +txt(180,130,label.length>18?44:54,label,ink,900)
    +txt(500,247,31,w.task,ink,700,'middle');
}

function alphabet() {
  return ABC.map((ch,i)=>{
    const x=7+(i%3)*333,y=274+Math.floor(i/3)*95;
    return rect(x,y,319,85,18,'white','#B5CBDF')
      +rect(x,y,75,85,16,i%2?mist:frost)
      +glyph(ch,x+38,y+20,45,true)
      +path(`M${x+82} ${y+19}h228M${x+82} ${y+66}h228`,'#D2DFEA',1.7)
      +repeat(3,j=>glyph(ch,x+121+j*75,y+19,47));
  }).join('');
}

function spiral(x,y,r,turns=1.8) {
  return path('M'+Array.from({length:81},(_,i)=>{
    const a=i/80*turns*2*Math.PI, d=r*(1-i/90);
    return [x+Math.cos(a)*d,y+Math.sin(a)*d].map(n=>n.toFixed(1)).join(' ');
  }).join('L'),pencil,3.1,'6 8');
}

function scarves() {
  return repeat(7,i=>{
    const y=349+i*146;
    const wave=x=>Math.sin((x-83)*Math.PI/207)*14;
    const line=(shift,start=0,n=80)=>'M'+repeat(n+1,j=>{
      const x=80+(start+j)*10.5;
      return (j?'L':'')+x+' '+(y+shift+wave(x)).toFixed(2);
    });
    let drawing=path(line(-48)+line(48),ink,4);
    for(const s of [-1,1]){
      const x=s<0?80:920;
      drawing+=path(`M${x} ${y+wave(x)-48}v96`,ink,4);
      drawing+=repeat(6,k=>path(`M${x} ${y+wave(x)-41+k*16}q${s*20} -7 ${s*42} 4`,blue,4));
    }
    const pattern=[
      ()=>repeat(6,k=>{const x=111+k*43;return path(`M${x} ${y+wave(x)-46}v92`,pencil,3,'6 8');}),
      ()=>path('M'+repeat(8,k=>{const x=90+k*39;return (k?'L':'')+x+' '+(y+wave(x)+(k%2?-39:39));}),pencil,3,'7 9'),
      ()=>repeat(3,k=>spiral(139+95*k,y+wave(139+95*k),34)),
      ()=>path(line(0,0,46),pencil,3,'7 10'),
      ()=>repeat(4,k=>dot(134+79*k,y+wave(134+79*k),23,'none',pencil,3)),
      ()=>repeat(5,k=>{const x=128+k*55;return path(`M${x+19} ${y+wave(x+19)-43}l-38 ${86+wave(x-19)-wave(x+19)}`,pencil,3,'7 9');}),
      ()=>repeat(4,k=>{const x=130+k*82;return path(`M${x} ${y+wave(x)-32}l29 32-29 32-29-32Z`,pencil,3,'7 8');}),
    ][i]();
    return drawing+pattern;
  });
}

function grid() {
  const step=20, top=291;
  const snow=(x,y,dashed,paint)=>{
    const c=dashed?pencil:ink;
    const stroke=(d,fill='none')=>path(d,c,0.15,dashed?'.27 .36':'',fill);
    return group(x,y,step,
      stroke('M-2 2L0 0L2 2Z',paint?'#68BFE6':'none')
      +stroke('M-2 2L-3 3V5L-2 6L-3 7V10H3V7L2 6L3 5V3L2 2')
      +stroke('M0 4L2 5H0Z',paint?'#FFB644':'none')
      +stroke('M-3 7L-5 5M-5 4V5H-6M3 7L5 5M5 4V5H6')
      +dot(-1,3,.16,ink)+dot(1,3,.16,ink)+dot(0,7,.17,ink)+dot(0,9,.17,ink));
  };
  return repeat(49,i=>path(`M${20+i*step} ${top}v1020`,'#BBCFE2',1.35))
    +repeat(52,i=>path(`M20 ${top+i*step}h960`,'#BBCFE2',1.35))
    +repeat(4,i=>snow(140+240*i,top+20,i>0,i===0))
    +repeat(3,i=>snow(140,top+(14+i*13)*step,i>0,false));
}

function lines() {
  return repeat(9,i=>{
    const y=337+i*113;
    const x=133;
    const icon=['→','↓','↗','↘','∿','∩','Λ','↻','∞'][i];
    let d;
    if(i===0)d=trail('flat',x,y,826,0,1);
    else if(i<4)d=repeat(14,j=>{
      const a=x+j*60;
      return path(`M${a} ${y+(i===2?34:-34)}l${i===1?0:42} ${i===2?-68:68}`,pencil,3.5,'7 9')+dot(a,y+(i===2?34:-34),4,teal);
    });
    else if(i===7)d=repeat(7,k=>spiral(175+k*122,y,39));
    else d=trail(({4:'waves',5:'arcs',6:'peaks',8:'loops'})[i],x,y+(i===4?0:33),826,i===4?32:66,i===8?7:9);
    return dot(54,y,43,[frost,mist,'#FFF0D5','#FFE6E3'][i%4])
      +txt(54,y+16,52,icon,[blue,teal,'#A66608',coral][i%4],900,'middle')
      +path(`M115 ${y-39}H985M115 ${y+39}H985`,rule,2)+d;
  });
}

function ornament(x,y,filled) {
  const draw=(d,fill='white')=>path(d,ink,3.6,filled?'':'8 10',filled?fill:'white');
  const circle=(x,y,r,c)=>draw(`M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-2*r} 0`,c);
  return group(x,y,1,draw('M-14 -178C-54 -256 54 -256 14 -178Z')+draw('M-37 -139L-28 -184H28L37 -139Z',blue)
    +circle(0,12,163,'white')+draw('M-164 0C-139 -202 129 -225 164 0Q0 -102 -164 0Z','#F05243')
    +draw('M-158 1Q0 -98 158 1Q184 33 150 34Q0 -54 -150 34Q-184 33 -158 1Z','#E1F4FE')
    +dot(-59,45,9,ink)+dot(59,45,9,ink)+circle(-96,82,19,pinkColor)+circle(96,82,19,pinkColor)
    +draw('M17 71L-39 82L17 94Z','#F79727')+path('M-22 119Q0 147 22 119',ink,5));
}
const pinkColor='#F78D91';

function toy() {
  return ornament(254,518,true)+ornament(746,518,false)
    +repeat(5,i=>{
      const y=781+i*117;
      return path(`M26 ${y+52}H974`,rule,1.8)
        +trail(['loops','stairs','waves','peaks','arcs'][i],53,y+(i===2?0:34),890,i===2?33:68,7);
    });
}

function halves() {
  const motifs=[
    'M0 -89L-66 -30H-37L-86 28H-41L-99 80H0M-19 80V105H0',
    'M0 -87C-57 -87 -91 -47 -91 46H0M0 46H-105V83H0M-53 46V83M-54 0H0',
    'M0 -65V92H-92V-65ZM-92 -24H0M-23 -65V92M0 -65C-101 -62 -81 -155 0 -65',
    'M0 -78C-70 -78 -70 -1 -38 9C-91 43 -70 107 0 107M-38 9H0M-24 -44h5M-57 37L-92 0M-92 -19V0H-111M-44 -64H0',
    'M0 -90L-41 -78L-95 -24L-68 8L-50 -11V84H0M-50 55H0M-41 -78Q-30 -47 0 -47',
    'M0 -106H-23V-74C-124 -60 -112 99 0 99M-80 -22H0M-83 33H0M-82 6L-61 -12L-40 6L-20 -12L0 6',
  ];
  return caption(1,304,'Обведи дорожки')
    +repeat(5,i=>{
      const y=379+92*i;
      return snowflake(67,y,36,blue)+trail(['peaks','stairs','waves','loops','arcs'][i],135,y+(i===2?0:26),718,i===2?28:55,6)
        +art(['snowman','mitten','hat','present','tree'][i],937,y,109);
    })+caption(2,829,'Дорисуй вторую половину')
    +motifs.map((d,i)=>group(181+(i%3)*320,976+Math.floor(i/3)*222,.9,
      path(d,ink,4)+`<g transform="scale(-1 1)">${path(d,pencil,3.4,'7 9')}</g>`)).join('');
}

function garland() {
  return caption(1,320,'Продолжи узор на гирлянде')
    +path('M28 374Q500 485 972 374',ink,5)
    +repeat(6,i=>{
      const x=108+i*157,y=397+37*(1-((x-500)/440)**2);
      const c=i<3?'white':pencil, dash=i<3?'':'7 9';
      const design=[path('M-54 87Q-41 61 -27 87T0 87T27 87T54 87',c,6,dash),
        path('M-56 67H56M-56 108H56',c,6,dash),
        repeat(5,k=>dot([0,-28,28,-28,28][k],[88,62,62,114,114][k],9,c))][i%3];
      return group(x,y,1,path('M0 -15V14',ink,4)+rect(-16,10,32,23,5,'#FFD26E',ink,3)
        +path('M-62 89a62 62 0 1 0 124 0a62 62 0 1 0 -124 0',ink,3.6,dash,[coral,'#CA7908',teal][i]||'white')+design);
    })
    +caption(2,643,'Проведи зайчика к морковке')
    +art('bunny',103,766,212)+art('carrot',910,762,211)
    +trail('waves',209,765,584,60,4)
    +caption(3,910,'Обведи снежинки')
    +repeat(6,i=>snowflake(182+(i%3)*318,1029+Math.floor(i/3)*191,86,pencil,(i+Math.floor(i/3))%3,true));
}

export function winterArt(w) {
  const body={alfavit:alphabet,sharfiki:scarves,kletki:grid,linii:lines,igrushka:toy,dorozhki:halves,girlyanda:garland};
  return svg(w.title+'. '+w.task,winterTop(w)+body[w.slug]());
}
