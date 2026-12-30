import { validDrawing } from './theatre-drawing.js';

export const marks={cat:'Котёнок',star:'Звезда',planet:'Планета',flower:'Цветок'};
export const tones={sky:'Небо',peach:'Персик',mint:'Мята',lilac:'Сирень'};
export const steps=[
  ['Начинающий режиссёр','Хлопушка','Сохраните первый мультфильм'],
  ['Художник','Волшебная кисточка','Оживите рисунок или снимите фильм в трёх декорациях'],
  ['Сценарист','Сказочная сцена','Сохраните книгу'],
  ['Мультипликатор','Светлячок Искорка','Сохраните мультик из двух или более сцен'],
  ['Кинозвезда','Золотой кубок','Сохраните два фильма и посмотрите именной мультик или соберите три книги'],
  ['Мастер Буквоши','Именной диплом','Соберите три фильма и две книги']
];
export function studioTitle(value){
  if(typeof value!=='string')return '';
  const text=value.trim().replace(/\s+/g,' ');
  return /^[а-яёa-z0-9 «».,!–—-]{1,24}$/iu.test(text)&&/[а-яёa-z0-9]/iu.test(text)?text:'';
}
export function brandOf(value){
  const title=studioTitle(value?.title);
  return title&&typeof value.mark==='string'&&Object.hasOwn(marks,value.mark)
    &&typeof value.tone==='string'&&Object.hasOwn(tones,value.tone)
    ?{title,mark:value.mark,tone:value.tone}:null;
}
export function profileSuffix(){
  try{
    const id=localStorage.getItem('bukwosha_family');
    return /^[123]$/.test(id)?'_'+id:'';
  }catch{return '';}
}
const key='bukwosha_director_v1';
const count=n=>Number.isInteger(n)&&n>=0&&n<=4?n:0;
// Keep milestones even if a slot is later freed. Neither name movies nor diploma names are persisted.
export function career(data,album={},event=''){
  const d=data?.v===1?data:{};
  const movies=Array.isArray(album.movies)?album.movies:[];
  const books=Array.isArray(album.books)?album.books:[];
  const films=Math.max(count(d.films),Math.min(4,movies.length));
  const stories=Math.max(count(d.stories),Math.min(4,books.length));
  const art=d.art===true||event==='drawing'||movies.some(m=>m.scenes.some(s=>s.drawing)||
    new Set(m.scenes.map(s=>s.style||s.scene)).size>=3);
  const edit=d.edit===true||movies.some(m=>m.scenes.length>1);
  const named=d.named===true||event==='namefilm';
  const checks=[films>=1,art,stories>=1,edit,films>=2&&(named||stories>=3),films>=3&&stories>=2];
  const next=checks.findIndex(ok=>!ok);
  const level=next<0?steps.length:next;
  return {v:1,level,films,stories,art,edit,named,brand:brandOf(d.brand),
    favorites:Array.isArray(d.favorites)?d.favorites.filter(validDrawing).slice(0,6):[]};
}
export function readCareer(suffix=profileSuffix()){
  try{return career(JSON.parse(localStorage.getItem(key+suffix)));}catch{return career(null);}
}
export function updateCareer(suffix,{album,event,brand,favorites}={}){
  const old=readCareer(suffix);
  if(profileSuffix()!==suffix)return {ok:false,state:old};
  const next=career({...old,...(brand!==undefined?{brand}:{}),...(favorites!==undefined?{favorites}:{})},album,event);
  try{
    const code=JSON.stringify(next);
    if(code!==JSON.stringify(old))localStorage.setItem(key+suffix,code);
    return {ok:true,state:next};
  }catch{return {ok:false,state:old};}
}
export function currentGoal(d){
  if(d.level===4)return d.films<2?'Сохраните ещё один фильм': 'Посмотрите именной мультик или соберите три книги';
  if(d.level===5&&d.films>=3)return 'Соберите две книги';
  if(d.level===5&&d.stories>=2)return 'Соберите три фильма';
  return steps[d.level]?.[2]||'Ваш диплом готов!';
}
