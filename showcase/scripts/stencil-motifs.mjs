// Отдельное оформление для вырезания. Исходные SVG используются и в пазлах.
import { stencilSvg } from '../src/data/trafarety.mjs';

const ink = '#21364b';
const white = '#ffffff';
const oval = (x,y,rx,ry=rx,fill=white) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const path = (d,fill='none') => `<path d="${d}" fill="${fill}"/>`;
const twice = fn => [-1,1].map(fn).join('');
const dot = (x,y,r=1.8,c=ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const eyes = (x,y,dx,fg=ink) => twice(s=>dot(x+s*dx,y,2.3,fg)+dot(x+s*dx-.55,y-.7,.65,fg===white?ink:white));
const mirror = art => art + `<g transform="translate(100 0) scale(-1 1)">${art}</g>`;
const at = (x,y,scale,art) => `<g transform="translate(${x} ${y}) scale(${scale}) translate(-50 -50)">${art}</g>`;
const accessories = {
  koshka: oval(76,80,13)+path('M64 75Q72 77 81 92M68 70Q77 73 86 88M74 72Q80 66 86 72M64 85L70 80M64 84Q54 87 58 76'),
  sobaka: path('M60 76C54 69 48 77 53 81C48 86 55 93 60 86H78C84 94 90 85 85 81C90 76 83 70 78 76Z',white),
  zayats: path('M76 72Q69 57 76 58L81 66Q86 51 90 58L85 68Q99 63 94 70L82 75Z',white)+path('M57 92Q53 89 70 71Q79 65 84 78Q82 87 57 92Z',white)+path('M66 76L71 80M78 84L76 81'),
  medved: path('M62 69Q74 62 86 69Q92 80 86 91Q74 96 62 91Q57 80 62 69Z',white)+path('M62 69Q74 75 86 69M60 76Q74 81 88 76M60 85Q74 90 88 85'),
  myshka: path('M58 80L76 66L91 75V91H58Z',white)+path('M58 80L91 75')+oval(69,85,2)+oval(82,84,3)+oval(77,73,2),
};
function animal(type,v,accent) {
  const dark = v===3;
  const coat = dark?'#43566c':white;
  const mark = dark?white:ink;
  const tail = {
    koshka: path('M66 76Q89 74 82 58C76 43 98 45 93 67Q90 85 65 85Z',coat),
    myshka: path('M67 82Q96 94 94 71C92 55 77 66 85 72'),
    zayats: oval(73,72,10,10,coat),
    sobaka: path('M66 75Q78 71 84 56Q94 68 69 85Z',coat),
  }[type] || '';
  const ears = {
    koshka: path('M20 35Q14 8 20 10L39 22',coat)+path('M22 26L21 17L32 24',accent),
    zayats: path('M30 28C7 -5 33 -7 40 25Z',coat)+path('M33 23L26 9'),
    sobaka: path('M24 24C9 22 2 50 13 52Q28 51 30 23Z',coat),
    medved: oval(26,21,11,11,coat)+oval(26,21,6,6,accent),
    myshka: oval(23,23,16,16,coat)+oval(23,23,10,10,accent),
  }[type];
  const head = type==='koshka' ? path('M20 35Q14 8 20 10L37 20Q50 16 63 20L80 10Q86 8 80 35C95 73 5 73 20 35Z',coat)+mirror(path('M23 27L22 16L32 23Z',accent)) :
    mirror(ears)+oval(50,type==='zayats'?42:38,29,type==='zayats'?21:24,coat);
  return tail + oval(50,69,23,23,coat)+oval(50,73,14,17,accent)+
    mirror(oval(31,67,7,12,coat)+oval(34,86,11,8,coat)+oval(34,87,5,3,accent))+
    head+(type==='medved'||type==='sobaka'?oval(50,48,12,9,white):'')+
    eyes(50,37,12,mark)+mirror(dot(30,45,2.6,accent))+
    (type==='koshka'||type==='myshka'||type==='zayats'?mirror(path('M29 45L13 41M29 49L12 50M30 52L18 57')):'')+
    `<g stroke="${dark && !['medved','sobaka'].includes(type)?white:ink}">`+
    path('M46 44Q50 42 54 44Q50 51 46 44Z',dark && !['medved','sobaka'].includes(type)?white:ink)+
    path('M50 47Q48 54 43 50M50 47Q52 54 57 50')+'</g>'+(v===2?accessories[type]:'');
}

function winter(slug,accent) {
  if(slug.startsWith('snegovik')){
    const hat=slug==='snegovik2'?path('M29 23L34 5H66L71 23Z',accent)+path('M30 23Q14 9 34 9'):
      slug==='snegovik3'?oval(50,8,6)+path('M29 25Q50 -10 71 25Z',accent)+path('M28 21H72V27H28Z',white):
      slug==='snegovik4'?oval(50,9,5):'';
    const fill=slug==='snegovik4'?'#43566c':white;
    const mark=fill===white?ink:white;
    return mirror(path('M32 65L12 46M21 54L10 53M18 51L19 42'))+
      oval(50,70,28,24,fill)+oval(50,32,21,19,fill)+hat+
      eyes(50,31,8,mark)+path('M49 34L63 37L49 39Z',accent)+
      `<path d="M42 40Q49 47 56 41" stroke="${mark}" fill="none"/>`+
      path('M60 53L68 50L80 70L69 74Z',accent)+path('M29 45Q50 51 71 45L73 54Q50 62 27 54Z',accent)+
      path('M68 48L68 54M33 48L33 55M67 69L76 66')+[64,74,84].map(y=>dot(50,y,2.4,mark)).join('');
  }
  if(slug==='olen'){
    return mirror(path('M35 40Q17 29 22 6M22 20L12 13M26 28L9 24M25 30L32 15')+
      path('M28 34Q-2 27 8 43Q16 53 29 44Z',accent))+
      oval(50,56,28,30)+oval(50,72,20,15,accent)+eyes(50,51,13)+
      oval(50,66,8,5,ink)+path('M43 75Q50 82 57 75');
  }
  if(['olentel','olen2','olen3'].includes(slug)){
    const fill='#43566c';
    const deer = path('M24 47Q14 28 27 23Q41 28 40 51Q60 41 81 53L94 44Q100 59 84 61Q87 70 80 74V93H73L70 75H64L61 93H55V76H45V93H38L36 76H31L28 93H21L23 69Q16 60 24 47Z',fill)+
      path('M18 26L11 7M14 16L5 12M15 19L20 11M31 28L36 6M33 17L44 11M34 14L29 9')+
      path('M25 22Q40 11 48 21Q44 29 35 29C35 51 2 51 5 36Q6 32 13 32Q12 19 25 22Z',fill)+dot(22,31,2,white)+oval(8,36,4,4,slug==='olen2'?accent:ink)+
      [44,53,62,71].map((x,i)=>dot(x,55+i%2*5,2,white)).join('');
    return slug==='olen3'?deer+path('M25 46Q34 53 40 46L42 52Q31 58 22 52Z',accent):deer;
  }
}

const maple = path('M50 5L59 24L68 18L64 42L80 31L81 42L94 41L88 54L94 58L68 73L72 81L52 78V95H48V78L28 81L32 73L6 58L12 54L6 41L19 42L20 31L36 42L32 18L41 24Z',white)+
  path('M50 78V23M50 65L23 49M50 65L77 49M50 52L40 37M50 52L60 37');
function seasonal(slug,accent){
  if(slug==='list')return maple;
  if(slug==='list2')return oval(50,50,46,46,'#43566c')+at(50,50,.83,maple);
  if(slug==='list3')return at(28,32,.49,maple)+at(72,35,.4,maple)+at(51,73,.43,maple);
  if(slug.startsWith('ezhik')){
    const dark=slug==='ezhik3';
    return path('M17 57L17 35L29 44L37 25L45 36L54 22L64 38L78 26L79 46L91 43L88 61L96 67Q90 86 54 85H28Z',dark?'#43566c':accent)+
      oval(32,85,9,4)+oval(73,85,9,4)+path('M7 69Q23 39 41 53Q54 66 49 84Q21 90 7 69Z',white)+
      oval(40,56,5)+dot(25,65,2.6)+dot(8,69,4)+path('M19 78Q25 80 28 74')+
      (slug==='ezhik2'?path('M48 13Q60 7 62 19C63 32 55 34 48 32C27 37 28 4 48 13Z',white)+path('M48 15V5Q57 0 60 6Q56 10 48 8'):'');
  }
  if(slug.startsWith('blin')){
    const pancake=oval(50,71,44,17)+[0,1,2].slice(0,slug==='blin2'?3:1).map((i)=>`<g transform="translate(0 ${-i*9})">`+
      path('M15 58V66C15 85 85 85 85 66V58Z',accent)+oval(50,58,35,13)+'</g>').join('');
    return pancake+at(50,slug==='blin2'?40:58,1,slug==='blin'?dot(28,50)+dot(38,56)+dot(63,47)+dot(76,51):
      path('M39 44L50 39L63 43V49L52 54L39 50Z M39 44L52 48L63 43M52 48V54',accent));
  }
  if(slug==='rybka'||slug==='rybka3'){
    const fill=slug==='rybka3'?'#43566c':white;
    const mark=fill===white?ink:white;
    return path('M64 55L93 34Q87 56 93 78L64 60Z M32 38Q41 21 58 27L61 41M34 70Q44 87 57 82L60 68',accent)+
      oval(44,55,33,21,fill)+dot(25,51,3,mark)+`<path d="M14 60Q21 64 25 59M36 38Q46 54 36 74M48 43Q58 48 48 53Q58 58 48 63M59 48Q69 53 59 58" fill="none" stroke="${mark}"/>`+
      (fill===white?oval(10,38,3)+oval(17,26,5)+oval(9,15,3):'');
  }
  if(slug.startsWith('loshadka')){
    const fill=slug==='loshadka3'?'#43566c':white;
    return path('M70 39Q97 30 93 64Q83 60 77 49L68 50',accent)+
      path('M21 21Q42 -5 51 43L29 44Z',accent)+path('M20 18L23 6L31 16Q37 18 40 39C92 25 81 60 76 65L80 82H71L61 63L63 81H55L51 64H42L38 82H30L31 63L21 80H13L25 53L26 35Q1 48 6 32Z',fill)+
      dot(20,26,2.3,fill===white?ink:white)+dot(10,34,1.5,fill===white?ink:white)+path('M41 38Q49 34 64 36Q64 60 42 52Z',accent)+
      (slug==='loshadka2'?path('M7 76Q50 90 93 76Q68 109 7 76Z',white):'');
  }
}

// Печать сохраняет белые просветы в силуэтах. Вместо плотной чёрной заливки
// у крупных деталей используется более лёгкая синяя тушь.
export function drawing(slug, accent=white){
  const type=slug.replace(/[23]$/,'');
  const art=Object.hasOwn(accessories,type)?animal(type,Number(slug.at(-1))||1,accent):
    winter(slug,accent)||seasonal(slug,accent);
  if(art)return `<g stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${art}</g>`;
  return stencilSvg(slug).replace(/^<svg[^>]*>|<\/svg>$/g,'')
    .replaceAll('fill="#2b2b2b"','fill="#43566c"').replaceAll('stroke="#2b2b2b"',`stroke="${ink}"`)
    .replaceAll('stroke-width="2"','stroke-width="1.7"');
}
