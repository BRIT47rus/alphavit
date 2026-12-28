import {meet} from './pet-memory.js';
// The site and the room share the same Blender renders and the same three rewards.
export const readerPrizes=[
  {id:'bell',name:'Эхо'},
  {id:'lens',name:'Лупа'},
  {id:'star',name:'Звёздный след'}
];
export const readingKey='bukwosha_reading_v1';
export function readingRank(plan){
  return Math.max(0,Math.min(readerPrizes.length,Number.isInteger(plan?.unlocked)?plan.unlocked:0));
}

export const readingAsset=id=>new URL('../assets/reader/'+id+'.webp',import.meta.url).href;
const frames={
  read:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0],
  wave:[16,17,18,19,20,21,22,23,24,25,26,27,28,29,0],
  think:[30,31,32,33,34,35,35,35,34,33,32,31,30,0],
  cuddle:[0,1,2,3,4,5,6,7,8,9,10,11,11,11,11,11,10,9,8,7,6,5,4,3,2,1,0]
};
const sheets=new Map();
function preload(id){
  if(!sheets.has(id)){
    const image=new Image();
    image.src=readingAsset(id);
    sheets.set(id,image.decode().then(()=>image).catch(()=>{sheets.delete(id);return null}));
  }
  return sheets.get(id);
}
export function prizeIcon(index){
  const icon=document.createElement('img');
  icon.className='bk-prize';icon.alt='';
  icon.src=readingAsset(readerPrizes[index].id);
  return icon;
}

export function readingPet(initial='read'){
  const button=document.createElement('button');
  button.type='button';
  button.className='bk-pet';
  button.setAttribute('aria-label','Погладить котёнка');
  const sprite=document.createElement('span');
  sprite.className='bk-pose';
  button.append(sprite);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let sequence=0;
  button.react=async action=>{
    const ticket=++sequence;
    button.dataset.reaction=action;
    if(navigator.connection?.saveData)return;
    const hug=action==='cuddle';
    const image=await preload(hug?'cuddle':'book');
    if(!image||ticket!==sequence||!button.isConnected)return;
    const cols=hug?4:6,rows=hug?3:6;
    sprite.style.backgroundImage='url("'+image.src+'")';
    sprite.style.backgroundSize=cols*100+'% '+rows*100+'%';
    let previous=-1;
    function paint(frame){
      if(previous===frame)return;
      previous=frame;
      sprite.style.backgroundPosition=(frame%cols)*100/(cols-1)+'% '+Math.floor(frame/cols)*100/(rows-1)+'%';
    }
    const list=frames[action];
    const start=performance.now();
    const update=now=>{
      if(ticket!==sequence||!button.isConnected)return;
      if(reduce.matches){
        paint({read:4,wave:19,think:35,cuddle:11}[action]);
        return;
      }
      const i=Math.max(0,Math.floor((now-start)/(action==='read'?118:86)));
      paint(list[i]??0);
      if(i<list.length-1)requestAnimationFrame(update);
    };
    update(start);
  };
  button.onclick=()=>{
    meet(true);
    button.react('cuddle');
  };
  queueMicrotask(()=>{if(!sequence&&button.isConnected)button.react(initial)});
  return button;
}
