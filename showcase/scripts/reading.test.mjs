// node --test showcase/scripts/reading.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {readingAssets} from '../src/scripts/reading-plan.js';
import {alphabet,groups,stories,tales,pictures,audioOf,newPlan,begin,answer,pick,nextLevel,bookWords,badges} from '../src/scripts/reading-plan.js';

const source=path=>new URL('../src/'+path,import.meta.url);
function round(p,level,miss={}){
  begin(p,level,miss);
  assert.equal(new Set(p.active.tasks).size,3);
  for(let i=0;i<3;i++)assert.equal(answer(p,'2026-12-28'),i===2);
}

test('Записи, иллюстрации и отрывки есть на диске',()=>{
  const check=path=>assert.ok(fs.existsSync(source('assets/'+path)),path);
  assert.deepEqual(new Set(groups.letters),new Set(alphabet));
  for(const x of [...groups.letters,...groups.syllables,...Object.keys(pictures)]){
    if(!readingAssets[pictures[x]])check('audio/'+audioOf(x)+'.mp3');
  }
  for(const [id,[,lines]] of Object.entries(tales)){
    for(const [num,,,x] of lines){
      check('audio/skazki/'+id+'/'+String(num).padStart(2,'0')+'.mp3');
      assert.ok(pictures[x]);
    }
  }
  for(const filename of Object.values(pictures)){
    if(!readingAssets[filename])check('words/'+filename+'.webp');
    else {
      assert.ok(fs.existsSync(source('../../assets/images/words/'+filename+'.webp')));
      assert.ok(fs.existsSync(source('../../assets/audio/bukvi/words/'+readingAssets[filename]+'.mp3')));
    }
  }
  for(const name of ['naidibukvu','poprobuietotslog','najminakartinu']){
    assert.ok(fs.existsSync(source('../../assets/audio/actions/'+name+'.mp3')));
  }
});

test('Помощь и промахи требуют повтора, успешный ответ переносит карточку дальше',()=>{
  const p=newPlan();
  begin(p,'syllables');
  p.active.wrong=1;
  answer(p,'2026-12-28');
  assert.equal(p.history.length,0);
  answer(p,'2026-12-28');
  p.active.hint=true;
  answer(p,'2026-12-28');
  assert.deepEqual(pick(p,'syllables'),['МА','МИ','НА']);
  assert.equal(p.history[0].results.filter(r=>r.wrong||r.hint).length,2);
  round(p,'syllables');
  assert.ok(!pick(p,'syllables').includes('МА'));
  assert.ok(pick(p,'letters').every(x=>x.length===1));
  assert.equal(badges(p),1);
});

test('После переключения уровня сохраняются место, подсказки и ответы по образцу',()=>{
  const p=newPlan();
  begin(p,'letters');
  p.active.visual=true;
  answer(p,'2026-12-28');
  p.active.hint=true;
  begin(p,'syllables',{},['ЛА','ЛО','ЛУ']);
  assert.deepEqual(p.active.tasks,['ЛА','ЛО','ЛУ']);
  answer(p,'2026-12-28');
  begin(p,'letters');
  assert.equal(p.active.results.length,1);
  assert.equal(p.active.hint,true);
  answer(p,'2026-12-28');
  answer(p,'2026-12-28');
  assert.equal(p.active.level,'syllables');
  assert.equal(p.active.results[0].x,'ЛА');
  assert.deepEqual(p.history[0].results.map(r=>[r.visual,r.hint]),[[true,false],[false,true],[false,false]]);
});

test('Накопленная ошибка игры учитывается один раз, новая возвращает букву',()=>{
  const p=newPlan();
  round(p,'reading',{Ж:3});
  assert.ok(!pick(p,'reading',{Ж:3}).includes('Ж'));
  assert.equal(pick(p,'reading',{Ж:4})[0],'Ж');
  assert.equal(newPlan().round,0);
});

test('Уровни и умения открываются после самостоятельных ответов, история ограничена',()=>{
  const p=newPlan();
  for(let i=0;i<40;i++){
    if(i===3)assert.equal(nextLevel(p),'syllables');
    if(i===6)assert.equal(nextLevel(p),'reading');
    round(p,nextLevel(p));
    const words=bookWords(p);
    assert.equal(new Set(words).size,3);
    assert.ok(words.every(w=>stories[w]));
    if(i<3)assert.equal(badges(p),i+1);
  }
  assert.equal(p.history.length,28);
  assert.equal(p.round,40);
});

test('Для каждой буквы и каждого слога есть страница в книжке',()=>{
  const p=newPlan();
  for(const x of [...groups.letters,...groups.syllables]){
    p.history=[{results:[x,'ДОМ','КОТ'].map(x=>({x}))}];
    const text=bookWords(p).map(w=>[stories[w][1],w,stories[w][2]].join(' ')).join(' ').toUpperCase();
    assert.ok(text.includes(x),x);
  }
  p.history=[{results:['НО','НУ','НИ'].map(x=>({x}))}];
  assert.deepEqual(bookWords(p),['ОКНО','СЛОН','НИТЬ']);
});

test('Новая книжка учитывает последний набор, включая слоги без прямой картинки',()=>{
  const p=newPlan();
  round(p,'reading');
  assert.deepEqual(bookWords(p),['КОТ','ДОМ','СЫР']);
  round(p,'syllables');
  assert.ok(bookWords(p).includes('МАМА'));
  p.history=[{results:['Ъ','Ь','Ю'].map(x=>({x}))}];
  assert.equal(bookWords(p).length,3);
});

function page(name,url){
  const get=file=>fs.readFileSync(source(file),'utf8');
  const dom=new JSDOM(get('pages/'+name+'.html'),{url:'https://localhost/'+url,runScripts:'outside-only'});
  dom.window.HTMLElement.prototype.scrollIntoView=()=>{};
  dom.window.matchMedia=()=>({matches:true});
  dom.window.eval(get('scripts/'+name+'.js'));
  return dom.window;
}
test('Все 27 вариантов подбора начинают с подходящего навыка',()=>{
  const w=page('podbor','podbor/');
  const doc=w.document;
  for(const age of ['2-3','4-5','6-7'])for(const letters of ['no','some','all'])for(const reads of ['no','syl','words']){
    for(const [name,value] of Object.entries({age,letters,reads})){
      doc.querySelector('input[name="'+name+'"][value="'+value+'"]').checked=true;
    }
    doc.querySelector('[data-podbor-go]').click();
    const level=reads!=='no'?'reading':letters==='all'?'syllables':'letters';
    const links=doc.querySelectorAll('[data-podbor-list] a');
    assert.equal(links[0].search,'?level='+level);
    if(level==='syllables')assert.equal(links[1].pathname,'/trenazher-sliyaniya/');
    if(reads==='no')assert.doesNotMatch(doc.querySelector('[data-podbor-title]').textContent,/Читает/);
  }
  w.close();
});
test('В итог для логопеда не попадают имена и ссылка',()=>{
  const w=page('dz','dz/?v=1&b=m&n=TestName&f=TestAuthor');
  const doc=w.document;
  doc.querySelector('.dz-task input').click();
  const [comment,output]=doc.querySelectorAll('.dz-link-card textarea');
  comment.value='Повторить МА';
  comment.dispatchEvent(new w.Event('input'));
  assert.match(output.value,/1 из 1/);
  assert.match(output.value,/Повторить МА/);
  assert.doesNotMatch(output.value,/TestName|TestAuthor|https/);
  w.close();
});
