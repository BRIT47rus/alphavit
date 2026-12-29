import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const hooks=registerHooks({resolve(name,ctx,next){
  if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
  return next(name,ctx);
}});
const {playWithKitten}=await import('../src/scripts/kitten.js');
hooks.deregister();

function mounted(t,reduced=false){
  const {window}=new JSDOM(readFileSync(new URL('../src/pages/index.html',import.meta.url),'utf8'),
    {url:'https://bukwosha.ru/',pretendToBeVisual:true});
  const {document,localStorage}=window;
  Object.assign(globalThis,{window,document,localStorage});
  t.after(()=>{
    window.close();
    for(const key of ['window','document','localStorage'])delete globalThis[key];
  });
  let id=0,pauses=0;
  const pending=new Map(),$=q=>document.querySelector(q);
  window.setTimeout=(cb,ms)=>{pending.set(++id,{cb,ms});return id};
  window.clearTimeout=key=>pending.delete(key);
  const count=ms=>Array.from(pending.values()).filter(job=>job.ms===ms).length;
  function run(ms){
    assert.equal(count(ms),1);
    const [key,job]=Array.from(pending).find(([,job])=>job.ms===ms);
    pending.delete(key);job.cb();
  }
  localStorage.setItem('climate',JSON.stringify({time:'night'}));
  const slide=document.createElement('section');
  slide.className='rotator-slide';slide.setAttribute('aria-hidden','false');
  slide.innerHTML='<button class="pet-friend"><span class="pet-face"><span class="pet-reply"></span></span></button>';
  $('.pet-hero').append(slide);
  const face=$('.pet-face'),button=$('.pet-friend');
  face.prepend($('.pet-hero img'));
  face.getBoundingClientRect=()=>({top:0,height:100});
  playWithKitten(face,$('.pet-hideout'),{matches:reduced,addEventListener(){}},()=>pauses++);
  const tap=y=>button.dispatchEvent(new window.MouseEvent('click',{detail:1,clientY:y}));
  return {$,window,face,button,slide,run,count,tap,paused:()=>pauses};
}

test('Буквоша засыпает над книгой, просыпается от нажатия и реагирует на разные касания',async t=>{
  const {$,window,face,button,slide,run,count,tap}=mounted(t);
  assert.equal(count(4500),1);
  slide.setAttribute('aria-hidden','true');
  await Promise.resolve();
  assert.equal(count(4500),0);
  slide.setAttribute('aria-hidden','false');
  await Promise.resolve();
  run(4500);
  assert.equal(face.dataset.mood,'sleep');
  assert.equal(button.getAttribute('aria-label'),'Разбудить Буквошу');
  button.click();
  assert.equal(face.dataset.mood,'wink');
  assert.equal($('.pet-reply').textContent,'Я тут!');
  tap(15);assert.equal(face.dataset.mood,'happy');
  tap(65);assert.equal(face.dataset.mood,'five');
  assert.equal(count(4500),0);
  run(1900);
  assert.equal($('.pet-reply').textContent,'');
  assert.equal(count(4500),1);
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(count(4500),0);
  Object.defineProperty(document,'hidden',{value:false});
  localStorage.setItem('climate',JSON.stringify({time:'day'}));
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(count(4500),0);
  assert.equal(face.dataset.mood,'idle');
});

test('Бабочка садится на нос без дубликатов, с уменьшенным движением нет анимации и таймера до второго нажатия',t=>{
  const {$,window,face,button,run,count,paused}=mounted(t,true);
  window.SVGElement.prototype.animate=()=>assert.fail('Не должно быть полёта');
  const bug=$('.pet-visitor svg');
  run(4500);
  $('.pet-visitor').click();
  assert.equal(paused(),1);
  assert.equal(face.dataset.mood,'wonder');
  assert.equal($('.pet-perch'),bug);
  assert.equal(count(4500)+count(1900),0);
  assert.equal(document.activeElement,button);
  button.click();
  assert.equal($('.pet-visitor svg'),bug);
  assert.equal($('.pet-perch'),null);
  assert.equal($('.pet-surprise').textContent,'🌺');
  run(1900);
  assert.equal(count(4500),1);
});

test('Быстрый второй тап возвращает бабочку, скрытая вкладка завершает полёт без потери подарка',t=>{
  const {$,window,face,button}=mounted(t);
  let flights=0,stops=0;
  const guest=$('.pet-visitor'),bug=guest.querySelector('svg');
  bug.animate=()=>{flights++;return {cancel:()=>stops++}};
  guest.click();button.click();
  assert.equal(flights,1);
  assert.equal(stops,1);
  assert.equal(guest.querySelector('svg'),bug);
  assert.equal(face.dataset.mood,'happy');
  guest.click();
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(stops,2);
  Object.defineProperty(document,'hidden',{value:false});
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(face.dataset.mood,'wonder');
  button.click();
  assert.equal($('.pet-surprise').textContent,'🌺');
  assert.equal(guest.hidden,false);
});
