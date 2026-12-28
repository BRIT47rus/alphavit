import { readFileSync } from 'node:fs';
import { STENCIL_GROUPS } from '../src/data/trafarety.mjs';
import { drawing } from './stencil-motifs.mjs';

const cuts = JSON.parse(readFileSync(new URL('../src/data/stencil-cuts.json',import.meta.url),'utf8'));
const all = STENCIL_GROUPS.flatMap(g=>g.slugs);
if(new Set(all).size!==all.length || all.some(slug=>!cuts[slug])) throw Error('Обновите контуры через stencil-cuts.py');

export const formats = ['Контур', 'Подвеска', 'Гирлянда'];
const navy = '#20364c';
const colors = [['#086967','#e1f6f0'],['#794292','#f6ebfd'],['#155792','#e5f3ff']];
const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const text = (x,y,size,label,fill=navy,weight=800) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${label}</text>`;
const cut = `stroke="${navy}" stroke-width="3.2" stroke-dasharray="10 8" fill="none"`;

function header(s,mode){
  const [ink,paper]=colors[mode];
  const hints=['Вырежи большую фигуру и три маленькие по пунктиру.',
    'Вырежи по пунктиру. Попроси взрослого продеть нитку.',
    'Вырежи флажки по пунктиру. Загни верх по серой линии.'];
  return `<rect width="1000" height="152" rx="32" fill="${paper}"/>
    ${text(34,40,25,'БУКВОША  /  '+formats[mode].toUpperCase(),ink,900)}
    ${text(32,104,Math.min(58,Math.floor(1210/s.name.length)),s.name,navy,900)}
    ${text(33,185,31,hints[mode],navy,700)}
    <g transform="translate(889 79) rotate(-24)" stroke="${navy}" stroke-width="4">
      <path d="M-23 19L35 -57Q50 -54 37 -31L-8 32Z" fill="#c2d9e8"/>
      <path d="M23 19L-35 -57Q-50 -54 -37 -31L8 32Z" fill="#fff"/>
      <circle r="6" fill="#ffbf41"/>
      ${[-1,1].map(dir=>`<g transform="scale(${dir} 1)"><ellipse cx="26" cy="31" rx="21" ry="24" fill="#ff826b"/><ellipse cx="26" cy="31" rx="10" ry="13" fill="${paper}"/></g>`).join('')}
      <path d="M-75 -36v20m-10 -10h20M68 -8v16m-8 -8h16" stroke="${ink}" stroke-width="6"/>
    </g>`;
}

function motif(slug,x,y,width,outline=false){
  const c=cuts[slug], k=width/c.size;
  const line = outline?`<path d="${c.d}" fill="none" stroke="${navy}" stroke-width="${(3/k).toFixed(3)}" stroke-dasharray="${(9/k).toFixed(3)} ${(7/k).toFixed(3)}"/>`:'';
  return `<g transform="translate(${x} ${y}) scale(${k.toFixed(4)}) translate(${-c.x} ${-c.y})">${drawing(slug)}${line}</g>`;
}
function classic(s){
  return motif(s.slug,500,592,780,true)+
    `<path d="M30 1000H970" stroke="#acbfcc" stroke-width="2"/>`+
    repeat(3,i=>motif(s.slug,175+325*i,1160,280,true));
}

// Small, closed decorations that can be coloured in.
const marks = {
  snow:'<path d="M0 -27V27M-24 -14L24 14M24 -14L-24 14M-8 -21L0 -14L8 -21M-8 21L0 14L8 21"/><circle r="6" fill="white"/>',
  star:'<path d="M0 -26L8 -9L27 -8L13 5L17 24L0 15L-17 24L-13 5L-27 -8L-8 -9Z"/>',
  heart:'<path d="M0 23C-56 -10 -12 -35 0 -12C12 -35 56 -10 0 23Z"/>',
  flower: repeat(6,i=>`<ellipse cy="-15" rx="7.5" ry="11" transform="rotate(${60*i})"/>`)+'<circle r="7" fill="white"/>',
  leaf:'<path d="M0 21Q-31 -4 0 -26Q31 -4 0 21M0 27V-13M-9 -4L0 4L9 -4"/>',
  paw:'<path d="M-18 12Q0 -24 18 12Q28 27 0 21Q-28 27 -18 12Z"/>'+repeat(4,i=>`<ellipse cx="${i*13-19.5}" cy="${i===0||i===3?-5:-17}" rx="5" ry="7"/>`),
  kite:'<path d="M0 -28L18 0L0 28L-18 0Z"/><circle r="6"/>',
};
const themes = {ng:'snow',feb:'star',mart:'flower',masl:'flower',kosm:'star',pash:'flower',may9:'star',
  bday:'heart',sept:'kite',autumn:'leaf',animals:'paw'};
function ornament(slug,season,x,y,r,variant){
  const n=[12,10,14,8][variant];
  const point=(i,radius)=>[Math.sin(i*Math.PI*2/n)*radius,-Math.cos(i*Math.PI*2/n)*radius].map(v=>v.toFixed(1)).join(' ');
  const rim='M'+point(-.5,340)+repeat(n,i=>'Q'+point(i,407)+' '+point(i+.5,340))+'Z';
  const mark=marks[themes[season]];
  return `<g transform="translate(${x} ${y}) scale(${r/380})" fill="none" stroke="${navy}" stroke-width="4.5">
    <path d="${rim}" stroke-width="${r>250?3.5:6}" stroke-dasharray="${r>250?'10 8':'18 14'}"/>
    <circle r="260"/><circle r="244" stroke-width="3"/>
    ${repeat(n,i=>`<g transform="rotate(${360*i/n})">
      <g transform="translate(0 -310)">${i===0?'<circle r="18"/><circle r="30" stroke-width="2"/>':mark}</g>
      <circle transform="rotate(${180/n})" cy="-290" r="9"/></g>`)}
    <g stroke="none">${motif(slug,0,0,373)}</g></g>`;
}
function hanging(s,variant){
  const season=s.season||'ng';
  return ornament(s.slug,season,500,574,375,variant)+
    ornament(s.slug,season,282,1130,180,variant)+ornament(s.slug,season,718,1130,180,variant);
}

function flags(s,variant){
  const groups=STENCIL_GROUPS.filter(g=>g.season===(s.season||'ng'));
  const at=groups.findIndex(g=>g.slugs.includes(s.slug));
  const other=offset=>{
    const {slugs}=groups[(at+offset)%groups.length];
    return slugs[variant%slugs.length];
  };
  const drawings=[s.slug,other(1),other(2),s.slug,other(3),other(4)];
  const ends=['L0 350L-210 287','L0 270L-210 333','Q0 400 -210 300'];
  const mark=marks[themes[s.season||'ng']];
  return drawings.map((slug,i)=>{
    const shape=(variant+Math.floor(i/2))%3;
    const h=[287,333,300][shape];
    return `<g transform="translate(${i%2?736:264} ${209+373*Math.floor(i/2)})">
      <path d="M-210 0H210V${h}${ends[shape]}Z" ${cut}/>
      <path d="M-207 48H207" stroke="#8394a6" stroke-width="3"/>
      <path d="M-190 66H190" stroke="${navy}" stroke-width="4"/>
      <g stroke="${navy}" fill="none" stroke-width="4">
        ${[-161,161].map(x=>`<g transform="translate(${x} 159)">${mark}<circle cy="61" r="8"/><circle cy="-59" r="8"/></g>`).join('')}
      </g>${motif(slug,0,shape===1?167:190,shape===1?193:232)}</g>`;
  }).join('');
}

export function stencilPageArt(s,mode){
  const variant=STENCIL_GROUPS.find(g=>g.slugs.includes(s.slug)).slugs.indexOf(s.slug);
  const body=[classic,hanging,flags][mode](s,variant);
  return `<svg class="cut-page" viewBox="0 0 1000 1320" role="img" aria-label="${s.name}. ${formats[mode]}" stroke-linecap="round" stroke-linejoin="round">${header(s,mode)}${body}</svg>`;
}
