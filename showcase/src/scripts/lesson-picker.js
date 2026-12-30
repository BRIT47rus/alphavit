import {currentProfile,profile,suffix} from '/kot/src/book.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {loadLesson,remember,stepsFor,bookmark,lessonKey,lessonProgress} from './lesson-plan.js';
import {practiceKey,suggestion} from './lesson-practice.js';

const $=q=>document.querySelector(q);
const form=$('[data-podbor-form]'),panel=$('[data-lesson-plan]'),quiz=$('[data-lesson-quiz]');
const result=$('[data-podbor-result]'),cancel=$('[data-lesson-cancel]');
const practice=$('[data-lesson-practice]');
let selection;

function offerPractice(){
  const offer=suggestion();
  practice.hidden=!offer;
  if(!offer)return;
  practice.querySelector('b').textContent=offer.target;
  practice.querySelector('span').textContent=offer.hint;
  const link=practice.querySelector('a');
  link.textContent=offer.action;
  link.href='/priklyucheniya/'+offer.hash;
  // Отдельная игра не меняет закладку в занятии.
  if(result.hidden)quiz.before(practice);
  else if(lessonProgress(selection).complete)$('[data-lesson-start]').before(practice);
  else $('[data-lesson-start]').after(practice);
}

function show(data,saved){
  selection=data;
  const {steps,done,count,complete,resume,index}=lessonProgress(data);
  const action=resume?'Продолжить':data.finished||complete?'Ещё раз':'Начать';
  const age=document.createElement('span');
  if(data.age)age.textContent='· '+data.age.replace('-','–')+(data.age==='2-3'?' года':' лет');
  else age.textContent='· Из кабинета';
  for(const node of panel.parentElement.querySelectorAll('.lesson-plan h3, [data-podbor-text], [data-podbor-list]')){
    node.hidden=!data.age;
  }
  const title=complete?'Все шаги выполнены!':data.finished||count?'Выполнено '+count+' из '+steps.length:
    resume?'Шаг '+(index+1)+' из '+steps.length:'Занятие в '+steps.length+' шага';
  $('[data-lesson-summary]').replaceChildren(title+' ',age);
  const start=$('[data-lesson-start]');
  start.textContent='▶ '+action+' · '+steps[index].title;
  const wire=(a,i)=>{
    if(saved)bookmark(a,data,i,true);
    else { a.onclick=null; a.href=steps[i].url; }
  };
  wire(start,index);
  const list=$('[data-lesson-steps]');
  list.replaceChildren();
  steps.forEach((step,i)=>{
    const item=document.createElement('li'),a=document.createElement('a');
    const icon=document.createElement('span'),label=document.createElement('b'),hint=document.createElement('small');
    icon.textContent=step.icon;
    icon.setAttribute('aria-hidden','true');
    label.textContent=(i+1)+'. '+step.title;
    hint.textContent=done[i]?'✓ Готово · '+step.hint:step.hint;
    if(done[i])a.dataset.solved='';
    if(resume&&index===i)a.setAttribute('aria-current','step');
    wire(a,i);
    a.append(icon,label,hint);item.append(a);list.append(item);
  });
  $('[data-lesson-note]').textContent=!saved?'В браузере недоступно сохранение. Открывайте шаги по очереди из этой подборки.':
    complete?'Все задания готовы. Можно начать новый круг.':
    resume&&count?'Галочкой отмечены готовые задания. Можно вернуться к любому шагу.':
    'Можно открыть любой шаг. Буквоша запомнит, где вы остановились.';
  panel.hidden=false;
  quiz.hidden=true;
  cancel.hidden=false;
  offerPractice();
}

function restore(data){
  if(!data)return;
  if(data.age){
    for(const name of ['age','letters','reads'])form.elements[name].value=data[name];
    form.dispatchEvent(new CustomEvent('podbor:restore'));
  }else{
    // У маршрута из кабинета нет анкеты. Не подставляем вымышленные ответы.
    form.reset();
    $('[data-podbor-title]').textContent='Моё занятие';
    result.hidden=false;
  }
  show(data,!!loadLesson());
}

function fresh({age,letters,reads}){
  const data={age,letters,reads,step:0,total:stepsFor({age,letters,reads}).length,started:false,finished:false};
  if(data.total)show(data,remember(data));
}

form.addEventListener('podbor:result',e=>fresh(e.detail));
$('[data-lesson-edit]').onclick=()=>{
  result.hidden=true;
  quiz.hidden=false;
  $('[data-podbor-status]').hidden=true;
  $('#quiz').focus();
};
cancel.onclick=()=>{
  restore(selection);
  $('[data-podbor-title]').focus();
};

function refresh(){
  if(currentProfile()!==profile){location.reload();return}
  const data=loadLesson();
  if(data)restore(data);
  else if(selection){
    selection=null;
    panel.hidden=result.hidden=cancel.hidden=true;
    quiz.hidden=false;
    form.reset();
  }
  if(!data)offerPractice();
}
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
document.addEventListener('lesson:restored',refresh);
window.addEventListener('storage',e=>{
  if(!e.key||e.key==='bukwosha_family'||e.key===lessonKey+suffix)refresh();
  else if(e.key===practiceKey+suffix||e.key===adventureKey+suffix)offerPractice();
});
if(!result.hidden)fresh(Object.fromEntries(new FormData(form)));
else refresh();
if(!result.hidden&&location.hash==='#lesson')result.scrollIntoView({block:'start'});
