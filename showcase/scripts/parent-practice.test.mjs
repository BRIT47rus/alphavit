import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {LETTERS} from '../src/data/propisi.mjs';

const source=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
const practice=({slug})=>'/bukva/'+slug+'/';
function date(daysAgo){
  const d=new Date();
  d.setDate(d.getDate()-daysAgo);
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

test('Отчёт открывает занятия по каждой из 33 букв и отделяет старые отметки от недельных',()=>{
  const html=source('pages/otchet.html').match(/<div data-report>[\s\S]*?<\/div>/)[0];
  const {window}=new JSDOM(html,{url:'https://bukwosha.ru/otchet/',runScripts:'outside-only'});
  const {localStorage,document}=window;
  const run=marks=>{
    localStorage.setItem('bukwosha_treker_2',JSON.stringify(marks));
    window.eval(source('scripts/otchet.js'));
  };
  try{
    localStorage.setItem('bukwosha_family','2');
    localStorage.setItem('bukwosha_treker',JSON.stringify({'В':date(0)}));
    run(Object.fromEntries(LETTERS.map(p=>[p.letter,date(0)])));
    assert.equal(document.querySelectorAll('.otchet__letter-row').length,33);
    for(const {letter,slug} of LETTERS){
      const link=document.querySelector('[data-report-week-list] a[href="/bukva/'+slug+'/"]');
      assert.equal(link.textContent,'Повторить «'+letter+'»');
      const row=link.closest('li');
      assert(row.querySelector('[href="/pechat/propisi/bukva-'+slug+'/"]'));
      assert.equal(!!row.querySelector('a[href^="/raskraski/"]'),!'ЪЫЬ'.includes(letter));
      for(const a of row.querySelectorAll('a'))assert((a.getAttribute('aria-label')||a.textContent).includes(letter));
    }
    assert.deepEqual([...document.querySelectorAll('[data-report-chips] a')].map(a=>a.pathname),LETTERS.map(practice));
    run(['Ё','Ш']);
    assert(document.querySelector('[data-report-week-list]').hidden);
    assert.deepEqual([...document.querySelectorAll('[data-report-chips] a')].map(a=>a.pathname),['/bukva/yo/','/bukva/sh/']);
  }finally{window.close()}
});

test('Семейный кабинет ведёт к выбранной букве. Дни сада добавляются один раз и только в календарь',async()=>{
  const {window}=new JSDOM('<main><div class="page"><div class="page-panel"></div></div></main>',{url:'https://bukwosha.ru/roditelyam/'});
  const {localStorage,document,location,Option}=window;
  localStorage.setItem('bukwosha_family','2');
  Object.assign(globalThis,{window,document,localStorage,location,Option});
  const hooks=registerHooks({resolve(name,context,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,context);
  }});
  try{
    const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
    const {progress}=await import('../../catroom3d/src/book.js');
    localStorage.setItem('bukwosha_treker_2',JSON.stringify({'Ё':date(1)}));
    localStorage.setItem('bukwosha_pet_v1_2',JSON.stringify({letters:'Ж',days:[date(1)],miss:{Ж:1,Щ:3}}));
    localStorage.setItem(adventureKey,JSON.stringify({garden:{results:['solo'],dates:[date(2)]}}));
    localStorage.setItem(adventureKey+'_2',JSON.stringify({garden:{
      results:['solo','helped','solo','solo','solo','invalid'],
      dates:[date(0),date(1),date(0),date(7),'',date(3)]
    }}));
    const before=progress();
    await import('../src/scripts/world.js');
    // Both modules are loaded lazily by the parent dashboard.
    await Promise.all([import('../../catroom3d/src/passport.js'),import('../src/scripts/reading-diary.js')]);
    const links=[...document.querySelectorAll('.mw-chart a')];
    assert.deepEqual(links.map(a=>a.pathname),LETTERS.map(practice));
    links.forEach((a,i)=>assert(a.getAttribute('aria-label').includes(LETTERS[i].letter)));
    assert.equal(document.querySelector('.mw-chart .mw-on').textContent,'Ё');
    assert.equal(document.querySelector('.mw-chart .mw-met').textContent,'Ж');
    const actions=[...document.querySelectorAll('.mw-line a')];
    assert.equal(actions.find(a=>a.textContent==='Повторить «Щ»').pathname,'/bukva/shch/');
    assert.equal(actions.find(a=>a.textContent==='Отметить знакомые буквы').pathname,'/treker-bukv/');
    assert.equal(document.querySelectorAll('.mw-calendar .mw-on').length,3);
    assert.match(document.body.textContent,/Дней с занятиями за неделю — 2/);
    assert.deepEqual(progress(),before);
  }finally{hooks.deregister();window.close()}
});
