// Это закладка в занятии. Отметки об успехах остаются в самих играх.
import {currentProfile,profile,read,write} from '/kot/src/book.js';

export const lessonKey='bukwosha_lesson';
const letters={icon:'🔤',action:'К буквам',title:'Буквы с котёнком',hint:'Послушайте и найдите букву на карточке.',url:'/skazki/moya-kniga/?level=letters'};
const words={icon:'📚',action:'К словам',title:'Книжка с котёнком',hint:'Прочитайте слова и подберите картинки.',url:'/skazki/moya-kniga/?level=reading'};
const join={icon:'🐾',action:'К слогам',title:'Дорожка к слогу МА',hint:'Проведите котёнка от М к А.',url:'/trenazher-sliyaniya/#trainer'};
const garden={icon:'🌺',action:'В сад',title:'Мак для Пуши',hint:'Соберите слово МАК и вырастите цветок.',url:'/priklyucheniya/#slovo-mak'};
const seed={icon:'🌱',action:'К сказке',title:'Пуша и маленькое семечко',hint:'Послушайте сказку и помогите ростку.',url:'/poleznoe/pusha-i-semechko/#star-story'};
const fish={icon:'🐟',action:'К сказке',title:'Как рыбка искала маму',hint:'Помогите рыбке собрать слово МАМА.',url:'/poleznoe/rybka-ishchet-mamu/#star-story'};

// Из хранилища берём только ответы и позицию. Все адреса заданы здесь.
export function stepsFor(data){
  if(!['2-3','4-5','6-7'].includes(data?.age)||!['no','some','all'].includes(data.letters)
    ||!['no','syl','words'].includes(data.reads))return [];
  const tiny=data.age==='2-3';
  if(data.reads==='words')return tiny?[words,seed]:[garden,words,seed];
  if(data.reads==='syl')return tiny?[garden,seed]:[join,garden,seed];
  if(data.letters==='all')return tiny?[join,fish]:[letters,join,fish];
  if(data.letters==='some')return tiny?[letters,seed]:[letters,garden,seed];
  return tiny?[letters,seed]:[letters,join,seed];
}

export function loadLesson(){
  if(currentProfile()!==profile)return null;
  const data=read(lessonKey,null);
  const total=stepsFor(data).length;
  if(!total||data.total!==total||!Number.isInteger(data.step)||data.step<0||data.step>=total
    ||typeof data.started!=='boolean'||typeof data.finished!=='boolean')return null;
  return data;
}

export function remember(data){
  if(currentProfile()!==profile)return false;
  write(lessonKey,data);
  return JSON.stringify(loadLesson())===JSON.stringify(data);
}

// Маркер отличает запуск из занятия от обычного посещения той же страницы.
// В адрес не попадают возраст, ответы, номер профиля и состояние занятия.
export function bookmark(link,data,index){
  const step=stepsFor(data)[index];
  const target=new URL(step?.url||'/podbor/#lesson',location.origin);
  if(step)target.searchParams.set('lesson','1');
  link.href=target.pathname+target.search+target.hash;
  link.onclick=e=>{
    if(currentProfile()!==profile){
      e.preventDefault();
      location.reload();
      return;
    }
    const updated={...data,started:true,step:step?index:data.total-1,finished:!step};
    if(!remember(updated))link.href=step?.url||'/podbor/';
  };
}
