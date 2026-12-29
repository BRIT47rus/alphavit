import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {newPlan,begin,answer} from '../src/scripts/reading-plan.js';

const page=readFileSync(new URL('../src/pages/otchet.html',import.meta.url),'utf8');
const {window}=new JSDOM(page,{url:'https://bukwosha.ru/otchet/'});
const {document,localStorage}=window;
Object.assign(globalThis,{window,document,localStorage});
localStorage.setItem('bukwosha_family','2');
const hooks=registerHooks({resolve(name,context,next){
  if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
  return next(name,context);
}});
after(()=>{hooks.deregister();window.close()});
const {weeklySummary,mountWeek}=await import('../src/scripts/weekly-recap.js');
const {loadPlan,today,key}=await import('../src/scripts/reading-diary.js');
const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
const now=new Date(2027,0,3,0,1);
const result=(x,changes={})=>({x,hint:false,wrong:0,...changes});

test('Семь календарных дней переходят через Новый год. Пустая неделя без выдуманных успехов',()=>{
  const plan=newPlan();
  plan.active={results:[result('М')]};
  plan.history=[{day:'2026-12-27',results:[result('ДОМ')]},{day:'2027-01-04',results:[result('ЛИСА')]},null];
  const recap=weeklySummary(plan,['А','Б'],{'2026-12-32':'game'},now);
  assert.deepEqual(recap.days.map(d=>d.key),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(recap.text,'');
  assert(!recap.days.some(d=>d.recorded));
});

test('Каждая карточка учитывается один раз по её типу, включая повторы на другом уровне',()=>{
  const plan=newPlan();
  plan.history=[
    {day:'2027-01-03',level:'reading',results:[result('В'),result('МА'),result('ДОМ',{again:true})]},
    {day:'2026-12-28',level:'reading',results:[result('В'),result('СЫР',{hint:true}),result('ДОМ',{wrong:1})]},
    {day:'2027-01-01',level:'reading',results:[result('Маша',{again:true}),result('https://example.com',{again:true})]}
  ];
  plan.quizzes={repka:{day:'2027-01-03',total:3,clean:2},kolobok:{day:'2027-01-01',total:1},private:{day:'2027-01-01',total:1}};
  const {days,text}=weeklySummary(plan,{'Ё':'2026-12-31','И':'2026-12-31','У':'2027-01-04'},{'2026-12-28':'letter','2026-12-27':'trener'},now);
  assert.deepEqual(days.filter(d=>d.recorded).map(d=>d.key),['2026-12-28','2026-12-31','2027-01-03']);
  assert.match(text,/1 буква, 1 слог и 1 слово/);
  assert.match(text,/«ДОМ» получилось без подсказки/);
  assert.match(text,/по сказке «Репка»/);
  assert.match(text,/Выполнили 1 задание дня/);
  assert.match(text,/взрослый отметил 2 буквы/);
  assert.doesNotMatch(text,/Маша|https|Колобок|private|СЫР/);
});

test('Сад слов выделен отдельно. Учитываются только первые сборки с действительной датой и результатом',()=>{
  const plan=newPlan();
  const garden={results:['solo','helped','solo','helped','bad','solo'],
    dates:['','2026-12-28','2027-01-03','2027-01-04','2027-01-01','2026-12-31']};
  const {days,text}=weeklySummary(plan,{},{},now,garden);
  assert.deepEqual(days.filter(d=>d.recorded).map(d=>d.key),['2026-12-28','2027-01-03']);
  assert.match(text,/«Сад слов» впервые собрали по образцу «ОБЛАКО» без подсказки, а «РОЗА» с подсказкой/);
  assert.doesNotMatch(text,/МАК|РАДУГА|ЛУНА|СОВА|карточк/);
  assert.equal(weeklySummary(plan,{},{},now,{results:['solo']}).text,'');
});

test('Учитывается дата завершения занятия. Ограничение истории видно и в тексте для копирования',()=>{
  const plan=newPlan();
  for(let n=0;n<29;n++){
    begin(plan,'letters');
    for(let i=0;i<3;i++){
      plan.active.hint=true;
      answer(plan,'2027-01-03');
    }
  }
  const {text}=weeklySummary(plan,{},{},now);
  assert.match(text,/Потренировались/);
  assert.doesNotMatch(text,/без подсказки/);
  assert.match(text,/последние 28 занятий/);
});

test('Сводка и буфер обмена учитывают профиль, отказ доступа, смену профиля в другой вкладке',async()=>{
  const $=s=>document.querySelector(s);
  const plan=newPlan();
  begin(plan,'letters');
  for(let i=0;i<3;i++)answer(plan,today());
  localStorage.setItem(key+'_2',JSON.stringify(plan));
  localStorage.setItem('bukwosha_treker',JSON.stringify({'Б':today()}));
  localStorage.setItem('bukwosha_daily_2',JSON.stringify({days:{[today()]:'game'}}));
  localStorage.setItem(adventureKey+'_2',JSON.stringify({garden:{results:['solo'],dates:[today()]}}));
  $('[data-diploma-name]').value='Маша';
  const root=$('[data-weekly-recap]');
  mountWeek(root,loadPlan());
  assert(!root.hidden);
  assert.equal(root.querySelectorAll('li.is-recorded').length,1);
  const copy=$('[data-week-copy]'),manual=$('[data-week-manual]');
  let written='';
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}}});
  await copy.onclick();
  assert(!manual.hidden);
  assert.equal(manual.selectionEnd,manual.value.length);
  navigator.clipboard.writeText=async text=>{written=text};
  await copy.onclick();
  assert.equal(written,manual.value);
  assert.match(written,/3 буквы/);
  assert.match(written,/1 задание дня/);
  assert.match(written,/по образцу «МАК» без подсказки/);
  assert.doesNotMatch(written,/трекере|Маша|https/);
  assert(manual.hidden);
  written='';
  localStorage.setItem('bukwosha_family','3');
  await copy.onclick();
  assert.equal(written,'');
  assert.equal($('[data-week-copy]'),null);
  assert.equal(root.querySelector('a').pathname,'/otchet/');
});
