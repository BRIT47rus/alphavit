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

// Номер шага остаётся единственной характеристикой задания в Метрике.
// Ни ответы, ни профиль, ни слово в счётчик не передаются.
function goal(name){
  if(location.hostname!=='bukwosha.ru'||typeof window.ym!=='function')return;
  try{window.ym(114364041,'reachGoal',name)}catch{/* блокировщик не мешает занятию */}
}

const solvedGoals=['lesson_step_1','lesson_step_2','lesson_step_3'];
function marks(data){
  return Number.isInteger(data.solved)&&data.solved>=0&&data.solved<(1<<data.total)?data.solved:0;
}

// Шаг мог быть открыт, но не решён. В старых закладках без solved
// оставляем выбранный шаг и не приписываем ребёнку предыдущие ответы.
export function lessonProgress(data){
  const steps=stepsFor(data);
  const mask=data?.started?marks(data):0;
  const done=steps.map((_,i)=>Boolean(mask&(1<<i)));
  const count=done.filter(Boolean).length;
  const complete=steps.length>0&&count===steps.length;
  const resume=!!data?.started&&!complete&&(!data.finished||count>0);
  // При явном выходе предлагаем первый пропуск. Во время игры
  // сохраняем выбор ребёнка, затем идём вперёд и при необходимости с начала.
  const current=resume&&!data.finished?data.step:0;
  const next=done.findIndex((ok,i)=>!ok&&i>=current);
  const index=resume?(next<0?done.indexOf(false):next):0;
  return {steps,done,count,complete,resume,index};
}

// Засчитываем конкретное задание один раз, даже если его повторили.
// Переход на соседнюю страницу или кнопка «Закончить» не являются ответом.
export function solvedTask(kind){
  const data=loadLesson();
  if(!data?.started||data.finished||new URLSearchParams(location.search).get('lesson')!=='1')return;
  const step=stepsFor(data)[data.step],target=new URL(step.url,location.origin);
  if(location.pathname!==target.pathname||target.searchParams.get('level')!==new URLSearchParams(location.search).get('level'))return;
  if(!((step===letters&&kind==='letters')||(step===words&&kind==='reading')||
    (step===join&&kind==='ma')||(step===garden&&kind==='mak')||
    ((step===seed||step===fish)&&kind==='story')))return;
  const previous=marks(data),solved=previous|(1<<data.step);
  if(previous===solved||!remember({...data,solved}))return;
  goal(solvedGoals[data.step]);
  if(solved===(1<<data.total)-1)goal('lesson_complete');
}

// Маркер отличает запуск из занятия от обычного посещения той же страницы.
// В адрес не попадают возраст, ответы, номер профиля и состояние занятия.
export function bookmark(link,data,index,fromPicker=false){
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
    // Заново читаем закладку — за время игры могли появиться новые отметки.
    const saved=loadLesson();
    if(!saved||saved.age!==data.age||saved.letters!==data.letters||saved.reads!==data.reads){
      link.href='/podbor/#lesson';
      return;
    }
    // Кнопка «Закончить» возвращает к итогам, а пропущенные задания
    // остаются доступны. Начать заново можно после полного прохождения.
    const active=fromPicker?lessonProgress(saved).resume:saved.started&&!saved.finished;
    if((!fromPicker&&!active)||(fromPicker&&active!==lessonProgress(data).resume)){
      // Занятие уже завершили или начали заново в другой вкладке.
      link.href='/podbor/#lesson';
      return;
    }
    const updated={...saved,started:true,step:step?index:saved.step,finished:!step,solved:active?marks(saved):0};
    if(!remember(updated)){link.href=step?.url||'/podbor/';return}
    if(fromPicker&&step)goal(active?'lesson_resume':'lesson_start');
  };
}
