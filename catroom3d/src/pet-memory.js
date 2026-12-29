import {read,write,currentProfile,profile} from './book.js';

// No clock time, names, streaks or visit log. A date is a local calendar day,
// even when the timezone offset changes overnight.
export const memoryKey='bukwosha_pet_meetings_v1';
const dayOf=date=>new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())).toISOString().slice(0,10);
function dayNumber(day){
  return typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day)?Date.parse(day)/86400000:NaN;
}

export function meet(stroke=false,now=new Date()){
  if(currentProfile()!==profile)return;
  const prior=read(memoryKey),day=dayOf(now);
  if(prior.day===day&&(!stroke||prior.stroke===day))return;
  write(memoryKey,{day,stroke:stroke?day:prior.stroke});
}

export function bond(plan){
  // Only completed lessons change the kitten's behaviour. No penalty for a break.
  const n=Number.isSafeInteger(plan?.round)?plan.round:0;
  return n>=7?3:n>=3?2:n>=1?1:0;
}

const safeWord=x=>typeof x==='string'&&/^[А-ЯЁ]{1,16}$/.test(x);
export function memoryLine(plan){
  const latest=plan.history?.[0]?.results;
  const event=plan.shared;
  if(event?.type==='story'&&typeof event.title==='string'&&/^[А-ЯЁа-яё ]{1,28}$/.test(event.title))
    return 'Помнишь сказку «'+event.title+'»?';
  if(event?.type==='book'&&plan.book?.length)return 'Наша книжка на полке!';
  const success=Array.isArray(latest)&&latest.filter(r=>r&&!r.hint&&!r.wrong&&safeWord(r.x));
  const proud=success&&success.find(r=>r.again);
  if(proud)return '«'+proud.x+'» уже без подсказки!';
  if(success?.length)return 'Помнишь «'+success[0].x+'»?';
  if(plan.book?.length)return 'Наша книжка на полке!';
  if(plan.round)return 'Давай ещё раз вместе!';
  return '';
}

export function greeting(plan={},memory=read(memoryKey),now=new Date()){
  const today=dayNumber(dayOf(now));
  const last=Math.max(...[memory.day,plan.history?.[0]?.day,memory.stroke]
    .map(dayNumber).filter(n=>Number.isFinite(n)&&n<=today));
  const gap=today-last;
  const stage=bond(plan);
  const familiar=stage>0||Number.isFinite(last)||!!plan.shared||!!plan.active;
  const stroked=Number.isFinite(dayNumber(memory.stroke))&&dayNumber(memory.stroke)<=today;
  const hour=now.getHours();
  const salutation=hour<6||hour>=18?'Добрый вечер!':hour<12?'Доброе утро!':'Привет!';
  const recall=memoryLine(plan);
  const far=Number.isFinite(gap)&&gap>=3;
  let hello=salutation;
  if(!familiar)hello='Привет! Я Буквоша.';
  else if(far)hello='Как я рад тебе!';
  else if(gap===0)hello=stroked?'Мур-р, это ты!':'Снова вместе!';
  else if(stage>=3)hello='Привет, друг!';
  else if(gap===1&&stroked)hello='Мур-р! Погладишь?';
  const pose=!familiar?'wave':far||stage>=3||stroked?'cuddle':stage>=1?'wave':'read';
  return {hello,pose,stage,recall,stroked,far,familiar,
    reply:['Мур-р!','Спасибо за ласку!','Мне с тобой уютно!','Мур-р, мой друг!'][stage]};
}
