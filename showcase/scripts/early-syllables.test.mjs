import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {slogiSeoPages, slogiUrl} from './slogi-pages.mjs';

const source=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');

test('5–6 лет. Можно начать со слияния букв или со слов без загрузки скриптов',()=>{
  const {window}=new JSDOM(source('pages/vozrast/5-6-let.html'));
  try{
    const hero=window.document.querySelector('.hero-panel');
    assert.deepEqual([...hero.querySelectorAll('nav a')].map(a=>a.getAttribute('href')),
      ['/trenazher-sliyaniya/','/priklyucheniya/#sad']);
  }finally{window.close()}
});

test('После М, Н, Л и С сохранены следующее занятие, слоги для слуха и лист той же буквы',async()=>{
  const path='/trenazher-sliyaniya/';
  const {window}=new JSDOM(source('pages/trenazher-sliyaniya.html'),{
    runScripts:'outside-only',url:'https://bukwosha.ru'+path
  });
  const {document,localStorage,location}=window;
  const $=s=>document.querySelector(s);
  const frames=[];
  window.requestAnimationFrame=fn=>frames.push(fn);
  window.fetch=async()=>({ok:false});
  window.matchMedia=()=>({matches:true});
  Object.assign(globalThis,{window,document,localStorage,location});
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  try{
    window.eval(source('scripts/sliyanie.js'));
    const {mount}=await import('../src/scripts/reading-diary.js');
    mount({path,$,link(text,href){
      const a=document.createElement('a');a.textContent=text;a.href=href;return a;
    }});
    const pages=slogiSeoPages(location.origin);
    const finish=$('.sliyanie__finish');
    let runs=0;
    document.addEventListener('reading:heard',()=>runs++);
    // Changing consonants while a kitten runs must cancel the old lane.
    $('.sliyanie__runner').click();
    $('[aria-label="Слоги с буквой Н"]').click();
    for(let i=0;i<4;i++){
      const letter='НЛСМ'[i];
      assert.equal($('.sliyanie__consonant[aria-pressed=true]').textContent,letter);
      assert(finish.hidden);
      const lanes=[...document.querySelectorAll('.sliyanie__runner')];
      for(const lane of lanes){
        lane.click();lane.click();
        frames.splice(0).forEach(fn=>fn(1));
        frames.splice(0).forEach(fn=>fn(501));
        assert.equal(finish.hidden,lane!==lanes.at(-1));
      }
      assert.equal(runs,i+1);
      assert.equal(finish.querySelectorAll('a').length,2);
      const sheet=finish.querySelector('a[href^="/pechat/"]');
      assert.equal(sheet.pathname,slogiUrl(letter));
      assert(pages.some(p=>p.url===sheet.pathname&&p.html.includes('Слоги с буквой '+letter)));
      const practice=finish.querySelector('a[href*="practice="]');
      const words=new URL(practice.href).searchParams.get('practice').split(',');
      assert.equal(words.length,3);
      assert(words.every(word=>word.startsWith(letter)));
      finish.querySelector('.sliyanie__next').click();
      assert(!finish.querySelector('a'));
    }
  }finally{hooks.deregister();window.close()}
});
