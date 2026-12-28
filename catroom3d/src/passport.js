import {read,write,suffix,progress} from './book.js';
import {metOnMap} from './map-friends.js';
import {deliveries} from './mailstore.js';
import {cardFor,localSite} from './post.js';

export const friends=[
 ['hare','Пуша','🐰','Собери сказку по буквам','castle','skazki-po-slogam'],
 ['pup','Бублик','🐶','Поймай рыбу с нужной буквой','lake','game'],
 ['owl','Умка','🦉','Включи звёзды по порядку','sky','study'],
 ['squirrel','Рыжуля','🐿️','Найди спрятанный орешек','woods','memory'],
 ['penguin','Лёдик','🐧','Собери снеговика','snow','mosaic']
];
export const lands=[
 ['home','Дом','🏠','free',0,'study'],['garden','Сад','🌳','free',0,'study'],
 ['lake','Озеро','🎣','free',0,'game'],['woods','Волшебный лес','🌲','letters',5,'study'],
 ['castle','Замок сказок','🏰','read',1,'/skazki/'],['station','Станция','🚂','words',20,'build-word'],
 ['island','Остров букв','🏝️','letters',10,'study'],['snow','Снежные горы','⛄','puzzles',1,'mosaic'],
 ['orbit','Космос','🚀','letters',33,'study']
];
export const gardenTrips=[
 ['lake','Рыбалка','🎣'],['farm','Огород','🥕'],['meadow','Поляна','🦋'],['camp','Ночёвка','⛺'],
 ['feed','Скворечник','🐦'],['tree','Домик на дереве','🛖'],['sky','Обсерватория','🔭'],['orchard','Фруктовый сад','🍎']
];
export const suits=[
 ['pirate','Пират','🏴‍☠️'],['cook','Повар','🧑‍🍳'],['doctor','Доктор','🩺'],['hero','Супергерой','⚡'],
 ['dino','Динозаврик','🦖'],['dream','Пижама с ушками','🌙'],['dragon','Дракончик','🐲'],
 ['sorcerer','Волшебник','🪄'],['pilot','Космонавт','🚀']
];
export const playthings=[
 ['robot','Робот','🤖'],['mouse','Заводная мышка','🐭'],['car','Гоночная машинка','🏎️'],
 ['heli','Вертолёт','🚁'],['foam','Пузырькомёт','🫧'],['laser','Огонёк','🔴'],
 ['kite','Воздушный змей','🪁'],['tank','Аквариум','🐠'],['sunbox','Солнечная шкатулка','🌞']
];
export const themes=[
 ['sky','Космос','🚀',0xaba2ea,0x7763bc,0xffcb61,0xcac1fa,'Ракета','Планеты','Проектор'],
 ['sea','Пираты','⚓',0xffd69a,0x458cb5,0xe8524d,0xf3cb95,'Сундук','Штурвал','Кораблик'],
 ['pine','Лесная','🍄',0xbadbb0,0x609e79,0xff8c5c,0xe3cd9c,'Грибной дом','Пенёк','Светлячки'],
 ['pink','Сказочная','👑',0xffced7,0xba7baa,0xf5bd48,0xf9dac2,'Замок','Трон','Зеркало'],
 ['aqua','Подводная','🐚',0x95dfe3,0x3c9dad,0xff9982,0xaedfe2,'Риф с рыбкой','Кораллы','Ракушка'],
 ['sweet','Сладкая','🍩',0xffd8be,0xc66f91,0x73cdb5,0xffdbc3,'Кровать-печенье','Леденец','Пончик']
];
export const runes=[
 ['мяч','МЯЧ','ball'],['рыб','РЫБА','tank'],['дожд','ДОЖДЬ','rain'],['радуг','РАДУГА','rainbow'],
 ['снег','СНЕГ','snow'],['солн','СОЛНЦЕ','sun'],['машин','МАШИНА','car'],['паровоз','ПАРОВОЗ','train'],
 ['поезд','ПОЕЗД','train'],['дом','ДОМ','home'],['цвет','ЦВЕТОК','bloom'],['кот','КОТ','cat'],
 ['книг','КНИГА','book'],['бабоч','БАБОЧКА','meadow'],['яблок','ЯБЛОКО','orchard'],['ракет','РАКЕТА','rocket']
];
const clean=s=>String(s||'').toUpperCase().replace(/[^А-ЯЁ ]/g,'').trim().slice(0,52);
export function classify(id,value){
  let s=clean(value);
  if(!s||!cardFor(id))return null;
  const words=s.toLowerCase().split(' ');
  const match=runes.find(([root])=>words.some(w=>w.startsWith(root)));
  const type=id==='mosaic'?'picture':match?.[2]||(/спит|заснул/.test(s.toLowerCase())?'sleep':/беж|скач|идёт/.test(s.toLowerCase())?'car':'letters');
  return {id,s,type}
}
export function echoes(){
  let data=read('littleTheatre',[]);
  try{
    if(!localSite()&&location.hostname!=='game.bukwosha.ru'){
      const key='bukwosha_show'+suffix+'=',p=document.cookie.split(/; */).find(pair=>pair.startsWith(key));
      if(p)data=JSON.parse(decodeURIComponent(p.slice(key.length)));
    }
  }catch{}
  return (Array.isArray(data)?data:[]).slice(0,6).map(x=>classify(x?.id,x?.s)).filter(Boolean);
}
export function recordScene(id,value){
  const scene=classify(id,value);if(!scene)return;
  const list=[scene,...echoes().filter(x=>x.s!==scene.s||x.id!==scene.id)].slice(0,6);
  write('littleTheatre',list);
  if(location.hostname==='game.bukwosha.ru'){
    const enc=()=>encodeURIComponent(JSON.stringify(list.map(({id,s})=>({id,s}))));
    while(list.length>1&&enc().length>2800)list.pop();
    document.cookie='bukwosha_show'+suffix+'='+enc()+'; Domain=bukwosha.ru; Max-Age=2592000; Path=/; Secure; SameSite=Lax';
  }
}
export function today(){
  const d=new Date();return [d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')
}
export function passport(){
  const stats=progress(),prizes=deliveries().filter(id=>cardFor(id)?.section<4),visits=read('tripsDone');
  const activities=new Set([...gardenTrips,...lands].map(t=>t[0]).filter(id=>visits?.[id]));
  const count=prizes.length+activities.size;
  const reader=Math.max(stats.read||0,stats.stories||0);
  return {...stats,read:reader,prizes,visits,activities,count,birthday:read('petBirthday','')===today(),
    free:0,met:friends.filter(f=>visits?.[f[4]]||metOnMap(f[0])).length};
}
export function condition(land,data){
  const [,,,field,need]=land,n=data[field]||0;
  if(n>=need)return '';
  return ({letters:'Буквы',words:'Слова',puzzles:'Мозаика',read:'Сказка'})[field]+' · '+n+' из '+need
}
export function unlocked(index,p,collection){
  return p.count>=index;
}
export function itemInfo(index,p,collection){
  if(unlocked(index,p,collection))return '';
  return 'Игры и прогулки · '+p.count+' из '+index;
}

