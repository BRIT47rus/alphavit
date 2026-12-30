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

test('Подсказки исправляют опечатку, сохраняют введённый текст и открывают нужный раздел',()=>{
  const {window}=new JSDOM('<form class="site-search"><input type="search" id="top"></form>'+source('pages/poisk.html').split('<body>')[1],{url:'https://bukwosha.ru/poisk/?q=варешка',runScripts:'outside-only'});
  const {document}=window;
  const find=s=>document.querySelector(s);
  window.BUKWOSHA_SEARCH={pages:[
    ['/pechat/trafarety/varezhka/','Варежка со снежинкой','Для печати','Печать','/img/trafarety/varezhka.webp'],
    ['/skazki/varezhka/','Варежка','Зимняя сказка','Сказки'],
    ['/skazki/kolobok/','Колобок','Народная сказка','Сказки'],
    ['/pechat/labirinty/','Лабиринты','Печать','Печать'],
    ['/bukva/yo/','Буква Ё','Слова','Буквы']
  ]};
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  window.eval(source('scripts/search.js'));
  assert.equal(find('#q').value,'варешка');
  assert.match(find('[data-correction]').textContent,/варежка/);
  find('[data-kind="print"]').click();
  assert.equal(document.querySelectorAll('.search-results a').length,1);
  assert.equal(find('.search-results a').pathname,'/pechat/trafarety/varezhka/');
  find('[data-correction]').click();
  assert.equal(find('#q').value,'варежка');
  assert(find('[data-correction]').hidden);
  find('[data-kind="tales"]').click();
  assert.equal(find('.search-results a').pathname,'/skazki/varezhka/');
  const field=find('#top');
  const key=k=>field.dispatchEvent(new window.KeyboardEvent('keydown',{key:k,cancelable:true,bubbles:true}));
  field.focus();
  for (const [q,url] of [['колобк','/skazki/kolobok/'],['коло','/skazki/kolobok/'],['лабирнит','/pechat/labirinty/'],['Ё','/bukva/yo/']]) {
    field.value=q;
    key('ArrowDown');
    assert.equal(find('[aria-selected="true"]').pathname,url);
    assert.equal(field.getAttribute('aria-activedescendant'),find('[aria-selected="true"]').id);
    key('Escape');
    assert.equal(field.getAttribute('aria-expanded'),'false');
    assert.equal(field.value,q);
  }
  window.close();
});
