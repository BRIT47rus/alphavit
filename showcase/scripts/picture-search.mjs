// Оси широких печатных букв и центры рисунков в координатах 600 × 600.
// Изображения не обрезаются маской, в том числе на изгибах и перекладинах.
import {readFileSync} from 'node:fs';
import {LETTER_MAZES} from '../src/data/letterMazes.mjs';

const pictures = JSON.parse(readFileSync(new URL('../src/data/picture-words.json', import.meta.url)));
const groups = Object.fromEntries(LETTER_MAZES.map(({slug,variants})=>[slug,variants.flatMap(v=>[v.start,v.goal])]));
Object.assign(groups,{
  'tvyordyj-znak':['подъезд','съёмка','подъём','объявление','разъём','подъёмный кран'],
  y:['сыр','дыня','мышка','тыква','рыба','ноты'],
  'myagkij-znak':['медведь','ель','гусь','якорь','кисть','гвоздь'],
});

const line=(x,y,u,v,n=5)=>Array.from({length:n},(_,i)=>[x+(u-x)*i/(n-1),y+(v-y)*i/(n-1)]);
const post=x=>line(x,0,x,600);
const bar=y=>line(42,y,558,y);
const oval=(x,y,w,h,n)=>Array.from({length:n},(_,i)=>[x+Math.sin(i*2*Math.PI/n)*w,y-Math.cos(i*2*Math.PI/n)*h]);
const E=['M560 0H65V600H560M65 300H500',[...post(65),[225,0],[390,0],[550,0],[225,300],[392,300],[225,600],[390,600],[550,600]]];
const I=['M50 0V600L550 0V600',[...post(50),[200,420],[300,300],[400,180],...post(550)]];
const O='M300 0C-38 0 -38 600 300 600S638 0 300 0Z';
const U='M100 0V600H388C630 600 630 300 388 300H100';
const tail=[[260,600],[410,600],[545,450],[410,300],[260,300]];
const letters={
  А:['M32 600L300 0L568 600M144 360H456',[...line(32,600,300,0),...line(568,600,300,0).slice(0,4),[300,360]]],
  Б:[U+'M100 0H530',[...post(100),[240,0],[385,0],[530,0],...tail]],
  В:['M88 0V600H364C624 600 624 293 364 293H88M88 0H351C583 0 583 293 351 293',
    [...post(88),[237,0],[388,5],[520,142],[237,293],[389,293],[552,447],[389,599],[237,600]]],
  Г:['M89 600V0H550',[...post(89),[243,0],[395,0],[550,0]]],
  Д:['M4 635V510H596V635M82 510L210 0H494V510',
    [[12,590],...line(91,453,210,0,4),[352,0],[494,0],[494,149],[494,297],[494,445],[588,590],[233,510],[369,510]]],
  Е:E,Ё:E,
  Ж:['M300 0V600M0 0L300 300L0 600M600 0L300 300L600 600',
    [...post(300),[0,0],[135,135],[600,0],[465,135],[0,600],[135,465],[600,600],[465,465]]],
  З:['M80 68C126 -33 520 -45 520 144Q520 291 289 291C645 291 655 605 305 605Q133 605 61 520',
    [[80,62],[225,8],[376,9],[511,94],[456,235],[304,291],[480,335],[551,467],[443,586],[285,605],[113,565]]],
  И:I,Й:I,
  К:['M78 0V600M545 0L96 300L545 600',[...post(78),...line(240,204,545,0,3),...line(240,396,545,600,3)]],
  Л:['M18 600L166 0H538V600',[...line(18,600,166,0),[350,0],...post(538)]],
  М:['M16 600V0L300 358L584 0V600',[...post(16),[169,193],[300,358],[431,193],...post(584)]],
  Н:['M55 0V600M55 300H545M545 0V600',[...post(55),...post(545),[217,300],[383,300]]],
  О:[O,oval(300,300,254,300,12)],
  П:['M55 600V0H545V600',[...post(55),...post(545),[217,0],[383,0]]],
  Р:['M85 600V0H351C617 0 617 337 351 337H85',[...post(85),[230,0],[385,2],[517,72],[543,218],[416,330],[252,337]]],
  С:['M535 89C438 -60 42 -57 42 300S438 660 535 511',
    [[530,84],[388,9],[223,16],[88,125],[42,302],[88,475],[223,584],[388,591],[530,516]]],
  Т:['M42 0H558M300 0V600',[...bar(0),...post(300).slice(1)]],
  У:['M28 0L299 374M555 0L226 468Q135 600 36 600',
    [...line(28,0,299,374,4),...line(555,0,299,374,4).slice(0,3),[185,523],[38,600]]],
  Ф:['M300 -20V620M300 102C-92 102 -92 498 300 498S692 102 300 102Z',
    [[300,17],[300,155],[300,300],[300,445],[300,583],[127,130],[9,300],[127,470],[473,130],[591,300],[473,470]]],
  Х:['M44 0L556 600M556 0L44 600',[...line(44,0,556,600),...line(556,0,44,600).filter((_,i)=>i!==2)]],
  Ц:['M37 0V508H585V639M469 0V508',[...line(37,0,37,508),...line(469,0,469,508),[181,508],[325,508],[585,631]]],
  Ч:['M67 0V162Q67 372 531 238M531 0V600',[...post(531),[67,0],[71,152],[188,269],[354,276]]],
  Ш:['M10 0V600H590V0M300 0V600',[...post(10),...post(300),...post(590),[155,600],[445,600]]],
  Щ:['M0 0V512H626V645M263 0V512M526 0V512',
    [...[0,263,526].flatMap(x=>line(x,0,x,512)),[131,512],[395,512],[622,636]]],
  Ъ:['M20 0H182V600H421C671 600 671 300 421 300H182',[[20,0],...post(182),[321,600],[464,595],[605,450],[464,305],[321,300]]],
  Ы:['M8 0V600H180C439 600 439 300 180 300H8M598 0V600',[...post(8),[185,300],[333,378],[333,522],[185,600],...post(598)]],
  Ь:[U,[...post(100),...tail]],
  Э:['M51 85C178 -61 558 -57 558 300S178 661 51 515M558 300H210',
    [[52,85],[210,9],[376,22],[519,121],[558,300],[519,479],[376,578],[210,591],[52,515],[386,300],[218,300]]],
  Ю:['M-4 0V600M-4 300H234M417 0C172 0 172 600 417 600S662 0 417 0Z',
    [...post(-4),...oval(417,300,184,300,10)]],
  Я:['M510 600V0H243C-21 0 -21 334 243 334H510M297 334L48 600',
    [...post(510),[354,0],[201,4],[67,98],[71,248],[217,334],[363,334],[149,492],[48,600]]],
};

// Normalise each toy once so the whole drawing fits inside a touch target.
function symbol(parts){
  let size=1;
  const body=parts.map(([kind,color,data])=>{
    const solid=color==='30213B';
    const paint=solid?'#233449':'white';
    const fill=`fill="${paint}" style="--paint:#${color}"`;
    if(kind==='ellipse'){
      const [x,y,rx,ry,a]=data;
      size=Math.max(size,Math.hypot(x,y)+Math.max(rx,ry));
      return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${a?' transform="rotate('+a+' '+x+' '+y+')"':''} ${fill}${rx<3?' stroke="none"':''}/>`;
    }
    const [w,points]=kind==='line'?data:[3,data];
    const coords=points.map(([x,y])=>{
      size=Math.max(size,Math.hypot(x,y)+w/2);
      return x+','+y;
    }).join(' ');
    if(kind==='poly')return `<polygon points="${coords}" ${fill}/>`;
    if(w<7||solid)return `<polyline points="${coords}" stroke-width="${Math.min(5,w)}"/>`;
    return `<polyline points="${coords}" stroke-width="${w+3}"/><polyline points="${coords}" stroke="white" style="--line:#${color}" stroke-width="${w-3}"/>`;
  }).join('');
  return `<g stroke="#233449" stroke-width="4" fill="none" transform="scale(${(1/size).toFixed(6)})">${body}</g>`;
}
const symbols=Object.fromEntries(Object.entries(pictures).map(([w,parts])=>[w,symbol(parts)]));
const icon=(word,x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r})">${symbols[word]}</g>`;
function shuffle(items,seed){
  const list=items.slice();
  for(let i=list.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [list[j],list[i]]=[list[i],list[j]];
  }
  return list;
}

export function searchGame({letter,slug},idx){
  const [d,points]=letters[letter];
  const targets=groups[slug];
  if(new Set(targets).size!==6||targets.some(w=>!symbols[w]||!w.toUpperCase().includes(letter)))throw Error('Слова '+letter);
  const others=Object.keys(symbols).filter(w=>!targets.includes(w)&&!w.toUpperCase().includes(letter));
  const words=shuffle([...targets,...shuffle(others,idx+34).slice(0,points.length-6)],idx+18);
  const wide=letter==='Щ'||letter==='Ц'||letter==='Д';
  const extra=letter==='Ё'||letter==='Й';
  const top=extra?-244:-110, height=(wide?753:712)-top;
  const mark=letter==='Ё'?'<circle cx="174" cy="-167" r="55"/><circle cx="432" cy="-167" r="55"/>':
    letter==='Й'?'<path d="M164 -202Q300 -102 436 -202" fill="none" stroke-width="51"/>':'';
  const board=`<svg class="ph-letter" viewBox="-110 ${top} 840 ${height}" stroke-linejoin="round" stroke-linecap="round" role="group" aria-label="Большая буква ${letter}">
    <g stroke="#21364b" stroke-width="15" fill="white">${mark}<path d="${d}" stroke-width="196" fill="none"/><path d="${d}" stroke="white" stroke-width="170" fill="none"/></g>
    ${points.map(([x,y],i)=>{
      const word=words[i];
      return `<g transform="translate(${Math.round(x)} ${Math.round(y)})" data-toy="${word}" role="button" tabindex="0" aria-label="${word}" aria-pressed="false"><circle r="63" class="ph-ring" fill="transparent"/>${icon(word,0,0,54)}</g>`;
    }).join('')}</svg>`;
  const bank=shuffle(targets,idx+57).map(word=>`<div class="ph-token" data-sample="${word}">
    <svg viewBox="-90 -90 180 180" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle r="85" fill="white" stroke="#354860" stroke-width="3" stroke-dasharray="6 8"/>${icon(word,0,0,71)}</svg>
    <span>${word}</span></div>`).join('');
  return {board,bank,targets};
}
