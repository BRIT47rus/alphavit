import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('Подбор засчитывается только после ответов на все вопросы на основном сайте',t=>{
  const source=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  for(const host of ['bukwosha.ru','localhost:4321','preview.bukwosha.ru']){
    const {window}=new JSDOM(source('pages/podbor.html'),{url:'https://'+host+'/podbor/',runScripts:'outside-only'});
    t.after(()=>window.close());
    const form=window.document.querySelector('[data-podbor-form]'),sent=[];
    const button=form.querySelector('[data-podbor-go]');
    window.HTMLElement.prototype.scrollIntoView=()=>{};
    window.ym=(...args)=>sent.push(args);
    window.eval(source('scripts/podbor.js'));
    button.click();
    assert.deepEqual(sent,[]);
    for(const [name,value] of Object.entries({age:'4-5',letters:'some',reads:'no'}))form.elements[name].value=value;
    button.click();
    form.dispatchEvent(new window.CustomEvent('podbor:restore'));
    assert.deepEqual(sent,host==='bukwosha.ru'?[[114364041,'reachGoal','podbor_result']]:[]);
  }
});

test('Воронка занятий учитывает только выполненные шаги, без ответов и профиля',async t=>{
  const dom=new JSDOM('<div data-reader></div>',{url:'https://bukwosha.ru/podbor/'});
  const {window}=dom,{document,location,localStorage,history}=window;
  Object.assign(globalThis,{window,document,location,localStorage});
  const hooks=registerHooks({resolve(name,context,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,context);
  }});
  t.after(()=>{hooks.deregister();window.close()});
  const {bookmark,loadLesson,remember,stepsFor}=await import('../src/scripts/lesson-plan.js');
  const sent=[];
  window.ym=(...args)=>sent.push(args);
  const goals=()=>sent.map(([, ,name])=>name);
  const plan=(age,letters='all',reads='no')=>{
    const data={age,letters,reads,step:0,started:false,finished:false};
    remember({...data,total:stepsFor(data).length});
  };
  const follow=link=>{
    link.onclick({preventDefault(){}});
    history.pushState(null,'',link.href);
    window.dispatchEvent(new window.PageTransitionEvent('pageshow',{persisted:true}));
  };
  const pick=index=>{
    history.pushState(null,'','/podbor/');
    const a=document.createElement('a');
    bookmark(a,loadLesson(),index,true);
    follow(a);
  };
  const next=()=>follow(document.querySelector('.lesson-nav a:last-child'));
  const solve=detail=>document.dispatchEvent(new window.CustomEvent('lesson:solved',{detail}));
  const reports=[];
  for(const name of ['lesson:attempt','lesson:credited'])document.addEventListener(name,e=>{
    const root=document.documentElement.dataset;
    reports.push([e.type,root.lessonTask,root.lessonDone,e.detail]);
  });
  plan('4-5');
  pick(0);
  await import('../src/scripts/lesson.js');
  solve('reading');solve('mak');
  assert.deepEqual(goals(),['lesson_start']);
  solve('letters');solve('letters');
  next();solve('ma');solve('ma');
  next();solve('story');solve('story');
  assert.deepEqual(goals(),['lesson_start','lesson_step_1','lesson_step_2','lesson_step_3','lesson_complete']);
  assert.deepEqual(reports,['letters','join','fish'].flatMap(id=>[
    ['lesson:attempt',id,undefined,undefined],['lesson:credited',id,'1',undefined]
  ]));
  next();
  assert(loadLesson().finished);
  sent.length=0;
  pick(0);next();next();solve('story');next();
  assert.deepEqual(goals(),['lesson_start','lesson_step_3']);
  // После частичного завершения сохранённая сказка не запускается снова.
  const stale=document.createElement('a');
  bookmark(stale,loadLesson(),0,true);
  pick(0);solve('letters');next();solve('ma');solve('ma');next();
  // Старая кнопка «Продолжить» в другой вкладке не должна сбрасывать готовый круг.
  stale.onclick({preventDefault(){}});
  assert.equal(stale.getAttribute('href'),'/podbor/#lesson');
  assert.deepEqual(goals(),['lesson_start','lesson_step_3','lesson_resume','lesson_step_1','lesson_step_2','lesson_complete']);
  assert.equal(loadLesson().finished,true);
  assert.equal(loadLesson().solved,7);
  assert.equal(document.documentElement.dataset.lessonTask,undefined);
  assert.equal(document.documentElement.dataset.lessonDone,undefined);
  sent.length=0;
  plan('2-3','some','syl');
  pick(0);solve('mak');pick(0);solve('mak');next();
  localStorage.setItem('bukwosha_family','2');
  solve('story');
  assert.deepEqual(goals(),['lesson_start','lesson_step_1','lesson_resume']);
  localStorage.removeItem('bukwosha_family');
  solve('story');
  assert.deepEqual(goals(),['lesson_start','lesson_step_1','lesson_resume','lesson_step_2','lesson_complete']);
  for(const args of sent)assert.deepEqual(args,[114364041,'reachGoal',args[2]]);
  sent.length=0;
  dom.reconfigure({url:'http://localhost:4321/podbor/'});
  plan('2-3');pick(0);solve('ma');
  assert.deepEqual(sent,[]);
  dom.reconfigure({url:'https://bukwosha.ru/podbor/'});
  window.ym=()=>{throw Error('blocked')};
  plan('2-3');pick(0);solve('ma');next();solve('story');next();
  assert(loadLesson().finished);
});
