import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const source=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');

test('Буквоша запоминает подсказку и предлагает самостоятельный повтор без потери закладки',async t=>{
  const {window}=new JSDOM(source('pages/podbor.html'),{url:'https://localhost/podbor/',runScripts:'outside-only'});
  const {document,location,localStorage,history,Image,FormData,CustomEvent}=window;
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  t.after(()=>{hooks.deregister();window.close()});
  const sounds=[];
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  Image.prototype.decode=async()=>{};
  Object.assign(globalThis,{window,document,location,localStorage,Image,FormData,CustomEvent,matchMedia:()=>({matches:true}),
    Audio:class{pause(){} async play(){sounds.push(this.src)}}});
  localStorage.setItem('bukwosha_family','2');
  window.eval(source('scripts/podbor.js'));
  await import('../src/scripts/lesson-picker.js');
  const {practiceKey,practiceTarget,practiceLetters,suggestion}=await import('../src/scripts/lesson-practice.js');
  const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
  const read=key=>JSON.parse(localStorage.getItem(key+'_2'));
  const get=selector=>document.querySelector(selector);
  const card=get('[data-lesson-practice]');
  const play=card.querySelector('a');
  const back=()=>{
    history.pushState(null,'','/podbor/');
    window.dispatchEvent(new window.StorageEvent('storage',{key:practiceKey+'_2'}));
  };
  const root=document.createElement('div');
  root.dataset.adventure='';
  root.className='mw journey';
  document.body.append(root);
  const style=document.createElement('style');
  style.textContent=source('styles/adventure.css');
  document.head.append(style);
  const enter=async (hash,n)=>{
    history.pushState(null,'','/priklyucheniya/'+hash);
    const count=sounds.length;
    await import('../src/scripts/adventure.js?practice='+n);
    assert.equal(sounds.length,count);
  };
  const tap=(...labels)=>{
    for(const text of labels){
      const control=[...root.querySelectorAll('button:enabled')].find(b=>b.textContent===text);
      assert(control,text+' · '+root.textContent);
      control.click();
    }
  };
  assert(card.hidden);
  await enter('#slovo-mak',1);
  tap('К','К','М');
  assert.deepEqual(read(practiceKey),[{word:'mak',target:'М'}]);
  back();
  assert.equal(card.hidden,false);
  assert.equal(play.textContent,'Закончить МАК');
  await enter(play.hash,2);
  assert.equal(root.querySelector('.aj-filled').textContent,'М');
  tap('А','К','Дальше →','РО');
  back();
  assert.equal(play.hash,'#povtor-mak');
  assert.equal(play.textContent,'Собрать МАК');
  assert.match(card.textContent,/подсказал «М»/);
  for(const [name,value] of [['age','6-7'],['letters','all'],['reads','words']]){
    get('input[name="'+name+'"][value="'+value+'"]').click();
  }
  get('[data-podbor-go]').click();
  assert(card.closest('[data-lesson-plan]'));
  const plan=read('bukwosha_lesson'),garden=read(adventureKey).garden;
  assert.equal(garden.part,1);
  assert.deepEqual(garden.results,['helped']);
  await enter(play.hash,3);
  tap('М','А','К');
  assert.equal(get('[data-adventure] .aj-nav a').hash,'#lesson');
  assert.deepEqual(read(adventureKey).garden,garden);
  assert.deepEqual(read('bukwosha_lesson'),plan);
  back();
  assert(card.hidden);
  await enter('#slovo-roza',4);
  tap('💡 Подсказка','ЗА');
  back();
  assert.equal(play.hash,'#povtor-roza');
  assert.match(card.textContent,/подсказал «ЗА»/);
  await enter(play.hash,5);
  tap('РО','ЗА');
  back();
  assert(card.hidden);
  await enter('',6);
  tap('Помочь Пуше →','С','З');
  back();
  assert.equal(play.hash,'#povtor-zvezdy');
  assert.match(card.textContent,/букву «З»/);
  await enter(play.hash,7);
  assert.match(root.textContent,/Найди З/);
  const stars=root.querySelectorAll('button.aj-star');
  assert.equal(stars.length,3);
  for(const star of stars)assert.notEqual(window.getComputedStyle(star).position,'absolute');
  tap('▶ Слушать','З','М','А');
  assert.match(root.textContent,/звёзды Умки/);
  back();
  assert(card.hidden);
  assert.equal(localStorage.getItem(practiceKey),null);
  for(const letter of 'ЛМНОПР')practiceTarget(letter,true);
  assert.deepEqual(practiceLetters(),[...'РПОНМ']);
  localStorage.setItem('bukwosha_family','1');
  practiceTarget('Ц',true);
  assert.equal(suggestion(),null);
  assert.equal(localStorage.getItem(practiceKey+'_1'),null);
  localStorage.setItem('bukwosha_family','2');
  assert.deepEqual(practiceLetters(),[...'РПОНМ']);
  localStorage.setItem(practiceKey+'_2',JSON.stringify([{word:'../../',target:'<a>'},{word:'sova',target:'СО'},null]));
  assert.equal(suggestion(),null);
  localStorage.setItem(practiceKey+'_2','broken');
  assert.equal(suggestion(),null);
  window.Storage.prototype.setItem=()=>{throw new Error('Память недоступна')};
  assert.doesNotThrow(()=>practiceTarget('М',true));
});
