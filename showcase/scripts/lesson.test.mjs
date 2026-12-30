import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const source=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const quiz=source('pages/podbor.html');
const route='/podbor/';
const origin='https://localhost';

test('Подборка по 27 ответам и переходы по закладке без начисления наград',async t=>{
  const {window}=new JSDOM(quiz,{url:origin+route,runScripts:'outside-only'});
  const {location,localStorage,document,FormData,CustomEvent,history}=window;
  Object.assign(globalThis,{window,document,location,localStorage,FormData,CustomEvent});
  const $=q=>document.querySelector(q);
  const steps=()=>[...document.querySelectorAll('[data-lesson-steps] a')];
  const hooks=registerHooks({resolve(name,context,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,context);
  }});
  t.after(()=>{hooks.deregister();window.close()});
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
  const submit=(age,letters,reads)=>{
    if($('[data-lesson-quiz]').hidden)$('[data-lesson-edit]').click();
    for(const [name,value] of Object.entries({age,letters,reads})){
      document.querySelector('input[name="'+name+'"][value="'+value+'"]').click();
    }
    $('[data-podbor-go]').click();
  };
  const follow=link=>{link.click();history.pushState(null,'',link.href)};
  localStorage.setItem('bukwosha_family','2');
  window.eval(source('scripts/podbor.js'));
  await import('../src/scripts/lesson-picker.js');
  const {lessonKey,loadLesson,lessonProgress}=await import('../src/scripts/lesson-plan.js');
  const key=lessonKey+'_2';
  $('[data-podbor-go]').click();
  assert(!$('[data-podbor-status]').hidden);
  assert.equal(loadLesson(),null);
  for(const age of ['2-3','4-5','6-7'])for(const letters of ['no','some','all'])for(const reads of ['no','syl','words']){
    submit(age,letters,reads);
    const links=steps();
    assert.equal(links.length,age==='2-3'?2:3);
    assert.equal(new Set(links.map(a=>a.pathname)).size,links.length);
    assert.equal($('[data-lesson-start]').href,links[0].href);
    assert.equal(loadLesson().started,false);
    assert.equal(document.activeElement,$('[data-podbor-title]'));
    for(const link of links){
      assert.equal(link.origin,origin);
      assert(['/skazki/moya-kniga/','/trenazher-sliyaniya/','/priklyucheniya/',
        '/poleznoe/pusha-i-semechko/','/poleznoe/rybka-ishchet-mamu/'].includes(link.pathname),link.pathname);
      assert([...new URL(link.href).searchParams.keys()].every(k=>['lesson','level'].includes(k)));
    }
  }
  submit('4-5','all','no');
  assert.deepEqual(steps().map(a=>a.pathname),['/skazki/moya-kniga/','/trenazher-sliyaniya/','/poleznoe/rybka-ishchet-mamu/']);
  const before=localStorage.getItem(key);
  $('[data-lesson-edit]').click();
  $('input[value="2-3"]').click();
  $('[data-lesson-cancel]').click();
  assert.equal(localStorage.getItem(key),before);
  assert($('input[value="4-5"]').checked);
  assert.equal(localStorage.getItem(lessonKey),null);
  assert.equal(localStorage.getItem('bukwosha_pet_v1_2'),null);
  assert.equal(localStorage.getItem('bukwosha_treker_2'),null);
  follow($('[data-lesson-start]'));
  assert(loadLesson().started);
  // Сымитировать переходы, сохраняя один профиль и ту же память браузера.
  const slot=document.createElement('div');
  slot.setAttribute('data-reader','');
  document.body.append(slot);
  assert.equal(new URLSearchParams(location.search).get('level'),'letters');
  await import('../src/scripts/lesson.js');
  assert.equal($('.lesson-nav').previousElementSibling,slot);
  const next=()=>$('.lesson-nav a:last-child');
  assert.equal(next().hash,'#trainer');
  assert.equal(next().textContent,'🐾 К слогам');
  follow(next());
  assert.equal(loadLesson().step,1);
  const restore=()=>window.dispatchEvent(new window.PageTransitionEvent('pageshow',{persisted:true}));
  restore();
  assert.equal($('[data-lesson-start]').pathname,'/trenazher-sliyaniya/');
  assert.equal(next().hash,'#star-story');
  assert.equal(next().textContent,'🐟 К сказке');
  follow(next());
  restore();
  assert.equal(loadLesson().step,2);
  assert.equal(next().textContent,'✓ Закончить');
  follow(next());
  restore();
  assert(loadLesson().finished);
  assert.equal(location.pathname,route);
  assert.equal(location.hash,'#lesson');
  assert.match($('[data-lesson-start]').textContent,/Ещё раз/);
  assert.equal($('.lesson-nav'),null);
  assert.match($('[data-lesson-summary]').textContent,/Выполнено 0 из 3/);
  assert.equal(steps().filter(a=>a.hasAttribute('data-solved')).length,0);
  assert.equal(localStorage.getItem('bukwosha_pet_v1_2'),null);
  // Решили только сказку. «Закончить» сохраняет результат и ведёт к пропускам.
  follow(steps()[2]);restore();
  const solve=detail=>document.dispatchEvent(new CustomEvent('lesson:solved',{detail}));
  solve('story');follow(next());restore();
  assert.equal(loadLesson().solved,4);
  assert.equal(loadLesson().finished,true);
  assert.match($('[data-lesson-summary]').textContent,/Выполнено 1 из 3/);
  assert.equal(steps()[0].getAttribute('aria-current'),'step');
  assert(steps()[2].hasAttribute('data-solved'));
  assert.match($('[data-lesson-start]').textContent,/Продолжить/);
  follow($('[data-lesson-start]'));restore();solve('letters');
  assert.equal(loadLesson().solved,5);
  // Возврат к подбору без нажатия «Дальше» подхватывает второй шаг.
  history.pushState(null,'','/podbor/#lesson');restore();
  assert.equal($('[data-lesson-start]').hash,'#trainer');
  assert.equal(steps()[1].getAttribute('aria-current'),'step');
  follow($('[data-lesson-start]'));restore();
  assert.equal(next().textContent,'✓ Закончить');
  solve('ma');follow(next());restore();
  assert.equal(loadLesson().solved,7);
  assert.match($('[data-lesson-start]').textContent,/Ещё раз/);
  assert.equal(steps().filter(a=>a.hasAttribute('data-solved')).length,3);
  assert.equal(steps().filter(a=>a.hasAttribute('aria-current')).length,0);
  const round={...loadLesson(),finished:false};
  assert.equal(lessonProgress({...round,step:1,solved:0}).index,1);
  assert.equal(lessonProgress({...round,step:1,solved:2}).index,2);
  assert.equal(lessonProgress({...round,step:1,solved:6}).index,0);
  assert.equal(lessonProgress({...round,step:1,solved:9}).count,0);
  assert.equal(lessonProgress({...round,step:1,solved:'1'}).count,0);
  assert.equal(lessonProgress({...round,step:1,solved:undefined}).index,1);
  assert.equal(lessonProgress(round).complete,true);
  assert.equal(lessonProgress(round).resume,false);
  localStorage.setItem(key,JSON.stringify({route:6,total:3,step:1,started:true,finished:false,solved:1}));
  document.dispatchEvent(new window.Event('lesson:restored'));
  assert.equal($('[data-lesson-start]').hash,'#trainer');
  assert.equal($('[data-podbor-title]').textContent,'Моё занятие');
  assert.equal($('[data-podbor-list]').hidden,true);
  assert.equal($('[data-podbor-form] input:checked'),null);
  const remoteBefore=localStorage.getItem(key);
  $('[data-lesson-edit]').click();
  $('[data-lesson-cancel]').click();
  assert.equal(localStorage.getItem(key),remoteBefore);
  submit('4-5','some','syl');
  assert.equal($('[data-podbor-list]').hidden,false);
  follow(steps()[1]);
  assert.equal(location.hash,'#slovo-mak');
  assert.equal(loadLesson().step,1);
  localStorage.setItem('bukwosha_family','3');
  assert.equal(loadLesson(),null);
  localStorage.setItem('bukwosha_family','2');
  localStorage.setItem(key,JSON.stringify({...loadLesson(),step:8}));
  assert.equal(loadLesson(),null);
  localStorage.setItem(key,'broken');
  restore();
  assert(!$('[data-lesson-quiz]').hidden);
  assert.equal($('.lesson-nav'),null);
  window.Storage.prototype.setItem=()=>{throw new Error('Память недоступна')};
  submit('6-7','all','words');
  assert.match($('[data-lesson-note]').textContent,/недоступно/);
  assert.equal(steps()[1].search,'?level=reading');
  assert.equal(steps()[0].hash,'#slovo-mak');
});

test('Обычный вход в игру не добавляет панель занятия',async t=>{
  const {window}=new JSDOM('<div data-reader></div>',{url:origin+'/skazki/moya-kniga/'});
  t.after(()=>window.close());
  Object.assign(globalThis,{window,location:window.location,document:window.document});
  await import('../src/scripts/lesson.js?no-lesson');
  assert.equal(window.document.querySelector('.lesson-nav,link'),null);
});
