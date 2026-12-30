import {read,profile,currentProfile} from '/kot/src/book.js';
import {adventureKey} from '/kot/src/map-friends.js';
import {restoreGarden,gardenWords,restoreMagic,magicWords} from './adventure-plan.js';
import {groups,tales} from './reading-plan.js';
import {planDates} from './family-milestones.js';

const forms=new Intl.PluralRules('ru');
const count=(n,one,few,many)=>n+' '+({one,few,many})[forms.select(n)];
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const join=items=>items.length>1?items.slice(0,-1).join(', ')+' и '+items.at(-1):items[0];

// Date each lesson by completion. A paused lesson has no reliable per-card dates.
export function weeklySummary(plan,marks,daily,now=new Date(),garden,magic,weekplan){
  const days=Array.from({length:7},(_,i)=>{
    const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i-6);
    return {date,key:dateKey(date),recorded:false};
  });
  const record=key=>{
    const day=days.find(d=>d.key===key);
    if(day)day.recorded=true;
    return !!day;
  };
  const dates=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long'});
  const range=dates.formatRange?.(days[0].date,now)??dates.format(days[0].date)+' — '+dates.format(now);
  const cards=new Set(),solo=new Set(),lines=[];
  let again='';
  for(const entry of plan.history){
    if(!Array.isArray(entry?.results))continue;
    for(const result of entry.results){
      if(!groups.letters.includes(result?.x)&&!groups.syllables.includes(result?.x)&&!groups.reading.includes(result?.x))continue;
      if(!record(entry.day))continue;
      cards.add(result.x);
      if(result.hint===false&&result.wrong===0){
        solo.add(result.x);
        if(!again&&result.again===true)again=result.x;
      }
    }
  }
  if(cards.size){
    const list=solo.size?solo:cards;
    const size=group=>group.filter(x=>list.has(x)).length;
    const a=size(groups.letters),s=size(groups.syllables),w=size(groups.reading);
    const types=[a&&count(a,'буква','буквы','букв'),s&&count(s,'слог','слога','слогов'),w&&count(w,'слово','слова','слов')].filter(Boolean);
    lines.push((solo.size?'С первой попытки без подсказки выбрали верные карточки':'Потренировались на карточках')+' — '+join(types)+'.');
    if(again)lines.push('При повторении «'+again+'» получилось без подсказки!');
  }
  const stories=[];
  for(const [id,[title,questions]] of Object.entries(tales)){
    const quiz=plan.quizzes?.[id];
    if(quiz?.total===questions.length&&record(quiz.day))stories.push('«'+title+'»');
  }
  if(stories.length)lines.push('Ответили на вопросы по '+(stories.length===1?'сказке ':'сказкам ')+join(stories)+'.');
  // Only the first assembly has a date. Never infer one from a later visit.
  if(Array.isArray(garden?.dates)){
    const words={solo:[],helped:[]};
    restoreGarden(garden).results.forEach((result,i)=>{
      if(record(garden.dates[i]))words[result].push('«'+gardenWords[i].parts.join('')+'»');
    });
    const parts=[];
    if(words.solo.length)parts.push(join(words.solo)+' без подсказки');
    if(words.helped.length)parts.push(join(words.helped)+' с подсказкой');
    if(parts.length)lines.push('В игре «Сад слов» впервые собрали по образцу '+parts.join(', а ')+'.');
  }
  const saved=restoreMagic(magic);
  const spells=magicWords.filter(w=>record(saved[w.id]?.date)).map(w=>'«'+w.parts.join('')+'»');
  if(spells.length)lines.push((spells.length===1?'В саду ожило слово ':'В саду ожили слова ')+join(spells)+'.');
  const tasks=days.filter(({key})=>['letter','game','skazka','trener'].includes(daily?.[key])&&record(key)).length;
  if(tasks)lines.push('Выполнили '+count(tasks,'задание','задания','заданий')+' дня.');
  const planned=planDates(weekplan,now).filter(record).length;
  if(planned)lines.push('В личном плане отметили '+count(planned,'день','дня','дней')+' с занятиями.');
  const tracked=groups.letters.filter(x=>record(marks?.[x])).length;
  if(tracked)lines.push('В трекере взрослый отметил '+count(tracked,'букву','буквы','букв')+'.');
  const truncated=plan.round>plan.history.length&&plan.history.at(-1)?.day>=days[0].key;
  const detail=[
    cards.size?'Каждую карточку считаем один раз по завершённым занятиям.':'',
    truncated?'Сохранились только последние 28 занятий с котёнком. Итоги могут быть неполными.':''
  ].filter(Boolean).join(' ');
  const summary=lines.join(' ');
  return {range,days,summary,detail,text:summary?['Неделя с Буквошей · '+range,summary,detail].filter(Boolean).join('\n'):''};
}

export function mountWeek(root,plan){
  const $=name=>root.querySelector('[data-week-'+name+']');
  const adventure=read(adventureKey);
  const {range,days,summary,detail,text}=weeklySummary(plan,read('bukwosha_treker'),read('bukwosha_daily').days,new Date(),adventure.garden,adventure.magic,read('bukwosha_weekplan'));
  $('range').textContent=range;
  $('summary').textContent=summary||'За эти семь дней записей пока нет. Здесь появятся итоги занятий и ваши отметки в трекере букв.';
  $('detail').textContent=detail;
  $('detail').hidden=!detail;
  $('days').hidden=$('copy').parentElement.hidden=!summary;
  if(summary)for(const {date,recorded} of days){
    const item=document.createElement('li');
    item.textContent=date.toLocaleDateString('ru',{weekday:'short'});
    item.setAttribute('aria-label',date.toLocaleDateString('ru',{day:'numeric',month:'long'})+(recorded?' — есть запись':' — нет записей'));
    if(recorded)item.className='is-recorded';
    $('days').append(item);
  }
  root.hidden=false;
  const stale=()=>{
    if(currentProfile()===profile&&dateKey(new Date())===days.at(-1).key)return false;
    const a=document.createElement('a');
    a.href='/otchet/';
    a.textContent='Обновить итоги для текущего профиля';
    root.removeAttribute('aria-labelledby');
    root.replaceChildren(a);
    return true;
  };
  window.addEventListener('storage',stale);
  window.addEventListener('pageshow',stale);
  if(stale()||!summary)return;
  $('copy').onclick=async()=>{
    if(stale())return;
    const manual=$('manual'),status=$('status');
    try{
      await navigator.clipboard.writeText(text);
      status.textContent='Итоги скопированы';
      manual.hidden=true;
    }catch{
      status.textContent='Скопируйте выделенный текст';
      manual.value=text;
      manual.hidden=false;
      manual.focus();
      manual.select();
    }
  };
}
