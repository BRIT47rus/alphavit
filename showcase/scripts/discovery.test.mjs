import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const source=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');

test('Поиск различает буквы, материалы, профиль и названия игр',()=>{
  const {window}=new JSDOM(source('pages/poisk.html'),{url:'https://bukwosha.ru/poisk/',runScripts:'outside-only'});
  const {document}=window;
  const entries=[
    ['/partial/','Словарные слова'],['/story/','Буква Е, а потом Ё'],
    ['/vozrast/5-6-let/','По слогам'],['/raskraski/bukva-a/','Раскраска буквы А'],
    ['/bad/','Ананас','Буква встречается в словах. ААААА. Слово. Слово. Слово.'],
    ['/bukva/e/','Буква Е'],['/bukva/yo/','Буква Ё'],['/bukva/a/','Буква А'],
    ['/pechat/propisi/bukva-a/','Прописи буква А'],['/roditelyam/','Родителям'],
    ['/otchet/','Отчёт за неделю'],['/podbor/','Подборка'],['/zadanie-na-segodnya/','Задание дня'],
    ['/skazki/po-slogam/','Сказки по слогам']
  ];
  window.BUKWOSHA_SEARCH={pages:entries.map(([url,title,desc=''])=>[url,title,desc,'Тест'])};
  window.eval(source('scripts/search.js'));
  const form=document.querySelector('[data-search-form]');
  function run(query){
    form.querySelector('input').value=query;
    form.dispatchEvent(new window.Event('submit',{cancelable:true}));
    return [...document.querySelectorAll('[data-search-results] a')].map(a=>a.getAttribute('href'));
  }
  for(const [q,path] of [['А','/bukva/a/'],['буква е','/bukva/e/'],['БУКВА «Ё»','/bukva/yo/'],
    ['прописи а','/pechat/propisi/bukva-a/'],['комната котенка','/kot/'],['Сад слов','/priklyucheniya/#sad'],
    ['письмо котёнка','/zadanie-na-segodnya/'],['семейный кабинет','/roditelyam/'],['профиль','/roditelyam/'],
    ['отчет','/otchet/'],['подбор занятия','/podbor/'],
    ['читать по слогам','/skazki/po-slogam/']]){
    const results=run(q);
    assert.equal(results[0],path,q);
    assert.equal(results.filter(x=>x===path).length,1);
  }
  assert.deepEqual(run('Сад слов'),['/priklyucheniya/#sad']);
  assert.deepEqual(run('буква А'),['/bukva/a/','/raskraski/bukva-a/','/pechat/propisi/bukva-a/']);
  assert.equal(run('игры для детей 5–6 лет')[0],'/vozrast/5-6-let/');
  assert.deepEqual(run(''),[]);
  assert(!form.closest('.hero-panel').classList.contains('has-query'));
  window.close();
});

test('Детский режим позволяет вернуться из пустого раздела с сохранением возраста',async()=>{
  const {window}=new JSDOM(source('pages/igry.html'),{url:'https://bukwosha.ru/igry/'});
  const {document,location,localStorage,Image}=window;
  Object.assign(globalThis,{window,document,location,localStorage,Image,matchMedia:()=>({matches:true})});
  window.scrollTo=()=>{};
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  try{
    await import('../src/scripts/portal.js');
    const $=s=>document.querySelector(s);
    const filters=[...document.querySelectorAll('#pet-filters button')];
    const select=label=>filters.find(b=>b.textContent===label).click();
    const count=()=>document.querySelectorAll('#all-games article:not([hidden])').length;
    const full=count();
    $('#pet-age').value='2';$('#pet-age').dispatchEvent(new window.Event('change'));
    const kids=count();assert(kids>0&&kids<full);
    select('Любимые');assert.equal(count(),0);assert(!$('#none').hidden);
    $('#kids').click();assert(!$('#none').textContent.includes('сердечко'));
    for (const section of ['Любимые','Недавние','Чтение']){
      select(section);assert.equal(count(),0);
      $('#show-all-games').click();
      assert.equal(count(),kids);
      assert.equal($('#pet-age').value,'2');
      assert.equal(document.activeElement,$('#all-games article:not([hidden]) .pet-play'));
    }
  }finally{hooks.deregister();window.close()}
});
