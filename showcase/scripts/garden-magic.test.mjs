import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {magicWords,restoreMagic,restoreGarden,finish} from '../src/scripts/adventure-plan.js';
import {audioOf} from '../src/scripts/reading-plan.js';

test('Оживи слово. Звуки букв и слогов, первые попытки и проверка закладок',()=>{
  for(const word of magicWords){
    for(const clip of ['words/'+word.id.slice(6),...word.parts.map(audioOf)]){
      assert.ok(existsSync(new URL('../src/assets/audio/'+clip+'.mp3',import.meta.url)),clip);
    }
  }
  assert.deepEqual(restoreMagic({'chudo-dojd':{part:5},odd:{first:'solo'},'chudo-luna':{first:'solo',date:42}}),
    {'chudo-luna':{part:0,helped:false,first:'solo',date:''}});
  const magic=restoreMagic({'chudo-kot':{part:1,helped:true}});
  assert.deepEqual(finish({magic},0,'2026-12-29').magic,magic);
});

test('Четыре превращения, две Д, повтор, дневник, полка и отдельный профиль',async t=>{
  const {window}=new JSDOM('<div data-adventure></div>',{url:'https://localhost/priklyucheniya/#chudo'});
  const {document,localStorage,location,Image}=window;
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  t.after(()=>{hooks.deregister();window.close()});
  const audio=[];
  Object.assign(globalThis,{window,document,localStorage,location,Image,matchMedia:()=>({matches:true}),
    Audio:class{pause(){} async play(){audio.push(this.src)}}});
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  localStorage.setItem('bukwosha_family','3');
  const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
  const {suggestion}=await import('../src/scripts/lesson-practice.js');
  const {readMemoryPages}=await import('../src/scripts/memory-pages.js');
  const {weeklySummary}=await import('../src/scripts/weekly-recap.js');
  const {today}=await import('../src/scripts/reading-diary.js');
  const garden=restoreGarden({results:['solo'],part:1});
  localStorage.setItem(adventureKey+'_3',JSON.stringify({garden}));
  const read=()=>JSON.parse(localStorage.getItem(adventureKey+'_3'));
  const $=s=>document.querySelector(s);
  function tap(...labels){
    for(const label of labels){
      const b=[...document.querySelectorAll('button:enabled')].find(el=>el.textContent===label);
      assert.ok(b,label+' '+document.body.textContent);b.click();
    }
  }
  await import('../src/scripts/adventure.js?magic');
  assert.equal(audio.length,0);
  tap('О','К');
  assert.equal(read().magic['chudo-kot'].part,1);
  assert.equal(suggestion().hash,'#povtor-chudo-kot');
  assert.deepEqual(readMemoryPages().words,['МАК']);
  tap('← В сад','✨ Оживи слово','О','Т');
  assert.equal($('.mg-scene').dataset.effect,'kot');
  assert.equal($('.mg-scene').classList.contains('mg-moving'),false);
  assert.equal(read().magic['chudo-kot'].first,'helped');
  tap('Оживить ещё','🐱','К','О','Т');
  assert.equal(suggestion(),null);
  assert.equal(read().magic['chudo-kot'].first,'helped');
  tap('Дальше →','Д','О','Ж','Д','Ь');
  assert.equal($('.mg-scene').dataset.effect,'dojd');
  tap('Дальше →','ЛУ','НА');
  assert.ok($('.mg-scene.is-night'));
  tap('Дальше →','БА','БОЧ','КА');
  assert.equal($('.mg-scene').dataset.effect,'babochka');
  assert.ok($('.mg-field a[href="/kniga-na-pamyat/"]'));
  assert.equal($('.mg-list').querySelectorAll('.mg-earned').length,4);
  const day=today(),result=read();
  assert.equal(result.magic['chudo-babochka'].date,day);
  assert.deepEqual(result.garden,garden);
  assert.equal(localStorage.getItem('climate_3'),null);
  assert.equal(localStorage.getItem(adventureKey),null);
  assert.deepEqual(readMemoryPages().words,['МАК','КОТ','ДОЖДЬ','ЛУНА','БАБОЧКА']);
  const recap=weeklySummary({history:[]},{},{},new Date(),garden,result.magic);
  assert.match(recap.text,/БАБОЧКА/);
  assert.equal(recap.days.filter(d=>d.recorded).length,1);
});
