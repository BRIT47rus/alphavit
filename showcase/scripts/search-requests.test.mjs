import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const source=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const html=source('pages/poisk.html').replace('<!--HEADER-->',
  '<form class="site-search"><input type="search" id="top"></form>');
const script=source('scripts/search.js');

const minutes={
  '/skazki/moya-kniga/':3,
  '/skazki/narodnye/repka/':2,
  '/skazki/narodnye/masha-i-medved/':5,
  '/skazki/narodnye/morozko/':13
};
const pages=[
  ['/zadanie-na-segodnya/','Задание на сегодня','Занятие на 5 минут','Задание на сегодня'],
  ['/poleznoe/zagadki-pro-bukvy/','Загадки про буквы','Читайте перед сном','Полезное'],
  ['/vozrast/3-4-goda/','Игры с буквами и раскраски для детей 3–4 лет','','Раздел'],
  ['/vozrast/5-6-let/','Читаем по слогам в 5–6 лет','Игры для детей 5–6 лет','Раздел'],
  ['/bukva/','Буквы русского алфавита','','Буквы'],
  ...Object.entries({v:'В',s:'С',m:'М',e:'Е',yo:'Ё'}).map(([slug,letter])=>
    ['/bukva/'+slug+'/','Буква '+letter+' для детей','','Буквы']),
  ...Object.entries({m:'М',e:'Е',yo:'Ё'}).map(([slug,letter])=>
    ['/pechat/propisi/bukva-'+slug+'/','Прописи буква '+letter+' — распечатать А4','','Распечатай и играй']),
  ['/skazki/','Сказки для детей','','Сказки'],
  ['/skazki/moya-kniga/','Читаем с котёнком','Моя первая книжка','Сказки'],
  ['/skazki/narodnye/morozko/','Морозко','Народная сказка','Сказки'],
  ['/skazki/narodnye/kolobok/','Колобок','Народная сказка','Сказки'],
  ['/skazki/narodnye/repka/','Репка','Народная сказка','Сказки'],
  ['/skazki/narodnye/masha-i-medved/','Маша и медведь','Народная сказка','Сказки'],
  ['/teatr/','Киностудия Буквоши','Создайте мультик из букв имени','Раздел']
];

function search(t) {
  const {window}=new JSDOM(html,{url:'https://bukwosha.ru/poisk/',runScripts:'outside-only'});
  t.after(()=>window.close());
  const {document}=window;
  const find=s=>document.querySelector(s);
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  window.BUKWOSHA_SEARCH={pages:structuredClone(pages),minutes:{...minutes}};
  window.eval(script);
  const field=find('#top');
  const key=key=>field.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  const results=()=>Array.from(document.querySelectorAll('[data-search-results] a'),a=>a.getAttribute('href'));
  function lookup(query){
    find('[data-search-input]').value=query;
    find('[data-search-form]').dispatchEvent(new window.Event('submit',{cancelable:true}));
    const links=results();
    assert.ok(links.length,query);
    field.focus();
    field.value=query;
    key('ArrowDown');
    const first=find('.site-search [aria-selected="true"]');
    assert.equal(first?.getAttribute('href'),links[0],'Первая подсказка и первый результат · '+query);
    key('Escape');
    return links;
  }
  return {find,lookup,results};
}

test('Предлоги «в» и «с» в запросах о занятиях отличаются от названий букв',t=>{
  const {lookup}=search(t);
  for(const [query,path] of [
    ['учим буквы в 4 года','/vozrast/3-4-goda/'],
    ['учим буквы с нуля','/bukva/'],
    ['учим букву В','/bukva/v/'],
    ['буква С','/bukva/s/'],
    ['прописи на букву М распечатать','/pechat/propisi/bukva-m/'],
    ['прописи ё','/pechat/propisi/bukva-yo/']
  ])assert.equal(lookup(query)[0],path,query);
});

test('Возрастная подборка остаётся в результатах при выборе фильтра игр',t=>{
  const {lookup,find,results}=search(t);
  const first=lookup('игры для детей 5 лет')[0];
  assert.equal(first,'/vozrast/5-6-let/');
  find('[data-kind="games"]').click();
  assert.ok(results().includes(first));
});

test('Вечернее чтение ведёт к сказкам, а лимит времени исключает длинные и неизвестные по длительности',t=>{
  const {lookup}=search(t);
  const short=lookup('сказка на ночь 5 минут');
  assert.ok(short.includes('/skazki/narodnye/masha-i-medved/'));
  for(const url of short){
    assert.notEqual(url,'/skazki/moya-kniga/');
    assert.ok(minutes[url]>0 && minutes[url]<=5,url);
  }
  const bedtime=lookup('сказки перед сном');
  assert.match(bedtime[0],/^\/skazki\//);
  assert.ok(bedtime.some(path=>path.startsWith('/skazki/narodnye/')));
});

test('Запрос про именной мультик открывает нужный инструмент киностудии',t=>{
  const {lookup}=search(t);
  assert.equal(lookup('мультик из имени')[0],'/teatr/#name');
});

test('Выбор по картинкам меняет запрос и не повторяет сказку, пока не закончится список',t=>{
  const {find,results,lookup}=search(t);
  find('[data-find=tales]').click();
  find('[data-group=tales] button:nth-child(3)').click();
  assert.equal(results().length,2);
  const pick=find('[data-find-story]');
  assert.equal(pick.hidden,false);
  pick.click();
  const first=results()[0];
  pick.click();
  assert.notEqual(results()[0],first);
  assert.equal(find('.is-pick a').getAttribute('href'),results()[0]);
  assert.match(find('[data-search-count]').textContent,/Выбор Буквоши/);
  assert.deepEqual(lookup('Сказка Репка на 5 минут'),['/skazki/narodnye/repka/']);
  assert.equal(pick.hidden,true);
  find('[data-find-again]').click();
  find('[data-find=letters]').click();
  find('[data-query="Буква Ё"]').click();
  assert.equal(results()[0],'/bukva/yo/');
  assert.equal(find('[data-search-input]').value,'Буква Ё');
  assert.equal(find('.is-pick'),null);
});
