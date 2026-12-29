import {read,write,progress,currentProfile,profile,award} from '/kot/src/book.js';
import {route,levels,groups,newPlan,nextLevel,pick,tales} from './reading-plan.js';

import {readingKey as key} from '/kot/src/reader-pet.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {pushaVisit,restoreGarden,gardenWords,restoreMagic,magicWords} from './adventure-plan.js';
export {key};
// Tropa dispatches one event per step. Lessons display their own rewards.
export function lessonAward(event){
  if(currentProfile()===profile)award(event.detail.kind,event.detail.letter,true);
}
export const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
export function loadPlan() {
  const plan=read(key,null);
  return plan?.skills && Array.isArray(plan.history) && Array.isArray(plan.book) ? plan : newPlan();
}
export function savePlan(plan) {
  if(currentProfile()!==profile)return false;
  write(key,plan);
  return JSON.stringify(read(key,null))===JSON.stringify(plan);
}
export function recommendation(plan) {
  const tasks=plan.active?.tasks.slice(plan.active.results.length)||pick(plan,nextLevel(plan),progress().miss);
  return (plan.active?'Продолжим':'Следующий шаг')+' · '+tasks.join('  ·  ');
}
export function diary(plan,{node,link,note,panel}) {
  const box=panel('Дневник чтения');
  box.classList.add('mw-report');
  const adventure=read(adventureKey),visit=pushaVisit(adventure);
  const {results,found,flower}=restoreGarden(adventure?.garden);
  const magic=restoreMagic(adventure?.magic);
  const spells=magicWords.filter(w=>magic[w.id]?.first);
  if(spells.length){
    const links=node('div','mw-line');
    for(const word of spells)links.append(link(word.icon+' '+word.parts.join(''),'/priklyucheniya/#'+word.id));
    box.append(note('Ожившие слова · '+spells.length+' из '+magicWords.length+'. Нажмите на слово для повтора.'),links);
  }
  if(results.length){
    box.append(link('Сад слов · '+results.length+' из '+gardenWords.length,'/priklyucheniya/#sad'));
    for(const [result,label] of [['solo','Собрали по образцу без подсказки'],['helped','Собрали с подсказкой']]){
      const words=gardenWords.filter((_,i)=>results[i]===result).map(w=>w.parts.join(''));
      if(words.length)box.append(note(label+' — '+words.join(', ')+'.'));
    }
    if(results.includes('helped')){
      const again=node('div','mw-line');
      results.forEach((result,i)=>{
        if(result!=='helped')return;
        const word=gardenWords[i];
        again.append(link('Повторить «'+word.parts.join('')+'»','/priklyucheniya/#slovo-'+word.id));
      });
      box.append(again);
    }
    if(found)box.append(note('Поручения Пуши выполнены · '+found+' из '+(gardenWords.length-1)+'.'));
    if(flower)box.append(note('В сказке «Зелёный носик» выбрали '+(flower==='mak'?'мак':'розу')+'. Обсудите вместе, кто помог ростку вырасти.'));
  }
  if(visit.stage){
    const steps=['','Нашли букву З.','Собрали слог ЗА по образцу.','Собрали слово ЗАЯЦ по образцу.','Помогли Пуше дойти домой. Собрали ЗА и ЗАЯЦ по образцу.'];
    box.append(note(steps[visit.stage]));
    if(visit.built)box.append(note('Выбрали ЗА в слове ЗАБОР '+(adventure.fence==='solo'?'с первой попытки.':'после подсказки.')+' Попробуйте вместе найти ЗА в слове ЗАЛ.'));
    box.append(link(visit.title,visit.href));
  }
  box.append(note('Занятий в «Читаем с котёнком» — '+plan.round+'. Чтение вслух оценивает взрослый.'));
  const row=node('div','mw-line');
  row.append(link(recommendation(plan),route));
  if(plan.book.length)row.append(link('Моя книжка',route+'#read'));
  if(plan.round)row.append(link('Тетрадь занятия',route+'#paper'));
  box.append(row);
  const entries=[];
  for(const a of [plan.active,...Object.values(plan.paused||{})]){
    if(a?.results.length)entries.push({day:'В процессе',...a});
  }
  entries.push(...plan.history);
  for(const [i,h] of entries.entries()){
    const entry=node('details');
    entry.open=i===0;
    const good=h.results.filter(r=>!r.hint&&!r.wrong);
    const help=h.results.filter(r=>r.hint||r.wrong);
    const title=node('summary','mw-btn',h.day.split('-').reverse().join('.')+' · '+levels[h.level]+' · без помощи '+good.length+' из '+h.results.length);
    entry.append(title);
    if(good.length)entry.append(note('С первой попытки — '+good.map(r=>r.x).join(', ')+'.'));
    const visual=h.results.filter(r=>r.visual);
    if(visual.length)entry.append(note('По образцу без звука — '+visual.map(r=>r.x).join(', ')+'.'));
    if(help.length)entry.append(note('Повторить — '+help.map(r=>r.x+' ('+[r.hint?'подсказка':'',r.wrong?'промахов '+r.wrong:''].filter(Boolean).join(', ')+')').join(', ')+'.'));
    box.append(entry);
  }
  const heard=plan.heard;
  if(heard)box.append(note('Тренажёр «Тянем дорожку» · '+heard.day.split('-').reverse().join('.')+' · послушали '+heard.items.join(', ')+'.'));
  for(const [id,q] of Object.entries(plan.quizzes)){
    if(tales[id])box.append(note('«'+tales[id][0]+'» · '+q.day.split('-').reverse().join('.')+' · с первой попытки без подсказки '+q.clean+' из '+q.total+'.'));
  }
  return box;
}

export function mount(ctx) {
  const {path,hero,node,link,$,note,panel}=ctx;
  const plan=loadPlan();
  if(path==='/otchet/'){
    const recap=$('[data-weekly-recap]');
    if(recap)import('./weekly-recap.js').then(m=>m.mountWeek(recap,plan));
    hero.after(diary(plan,ctx));
  }
  else if(path==='/trenazher-sliyaniya/'){
    const finish=$('.sliyanie__finish');
    document.addEventListener('reading:heard',e=>{
      const p=loadPlan();
      p.heard={day:today(),items:e.detail.filter(x=>groups.syllables.includes(x))};
      savePlan(p);
      if(finish){
        finish.querySelector('a')?.remove();
        finish.append(link('Найти слоги на слух',route+'?practice='+encodeURIComponent(p.heard.items.slice(0,3).join(','))));
      }
    });
  }else{
    const box=panel('Читаем с котёнком');
    const row=node('div','mw-line');
    row.append(link(plan.round||plan.active?recommendation(plan):'Начать · три задания',route));
    if(plan.book.length)row.append(link('Моя книжка',route+'#read'));
    if(plan.round)row.append(link('Тетрадь занятия',route+'#paper'));
    if(path==='/roditelyam/')row.append(link('Дневник чтения','/otchet/'));
    box.append(note('Буквы, слоги и слова для этого профиля. Трудные карточки встретятся снова.'),row);
    hero.after(box);
  }
}
