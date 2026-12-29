import {test,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

const hooks=registerHooks({resolve(name,context,next){
  if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
  return next(name,context);
}});
const data=new Map([['bukwosha_family','2']]);
let writes=0;
const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key)??null,setItem:()=>writes++,removeItem:()=>writes++
}});
after(()=>{
  hooks.deregister();
  if(storage)Object.defineProperty(globalThis,'localStorage',storage);
  else delete globalThis.localStorage;
});
beforeEach(()=>{data.clear();data.set('bukwosha_family','2');writes=0});
const {readMemoryPages}=await import('../src/scripts/memory-pages.js');
const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
const set=(key,value)=>data.set(key+'_2',JSON.stringify(value));
const empty={letters:[],words:[],flowers:[],stories:[],drawings:[]};

test('Новая книга не наследует данные семьи, счётчик слов и незаконченные истории',()=>{
  data.set('bukwosha_treker','["Б"]');
  data.set('shelf_1','{"/skazki/repka/":"Репка"}');
  data.set('artwork_3','{"★":{"image":"data:image/png;base64,AAAA"}}');
  set('bukwosha_pet_v1',{letters:'МЯ',words:3,stories:1});
  set('resume',{path:'/skazki/kolobok/',title:'Колобок'});
  set('bukwosha:trip:chapter-pond',2);
  set(adventureKey,{stage:2,part:3,garden:{part:2,flower:'mak'}});
  assert.deepEqual(readMemoryPages(),empty);
  set('bukwosha_treker',{Ё:'2026-12-29',А:null,ЭЭ:'broken'});
  assert.deepEqual(readMemoryPages().letters,['Ё','А']);
  data.set('bukwosha_family','1');
  assert.equal(readMemoryPages(),null);
  assert.equal(writes,0);
});

test('Сад и приключения дают только законченные слова и заработанные цветы',()=>{
  set('bukwosha_treker',['Б','Б','А',42,'е']);
  set(adventureKey,{stage:3,garden:{results:['helped','bad','solo'],flower:'mak'}});
  assert.deepEqual(readMemoryPages(),{...empty,letters:['Б','А'],words:['МАК','ЗАЯЦ'],flowers:['МАК']});
  set(adventureKey,{stage:4,fence:'hint',garden:{results:['helped','solo','solo'],page:2}});
  assert.deepEqual(readMemoryPages().words,['МАК','РОЗА','ОБЛАКО','ЗАЯЦ']);
  assert.deepEqual(readMemoryPages().stories,[]);
  set(adventureKey,{stage:4,fence:'helped',garden:{results:['solo','helped','solo'],flower:'mak'}});
  assert.deepEqual(readMemoryPages(),{letters:['Б','А'],words:['МАК','РОЗА','ОБЛАКО','ЗАЯЦ','ЗАБОР'],
    flowers:['МАК','РОЗА'],stories:['Зелёный носик'],drawings:[]});
  assert.equal(writes,0);
});

test('Завершённые сказки остаются при повторе. Книги и слова не дублируются',()=>{
  set('shelf',{'/skazki/repka/':'Репка','/skazki/po-slogam/repka/':'Репка',
    '/skazki/moya-kniga/':'Моя первая книжка','/priklyucheniya/#rostok':'Зелёный носик',
    '/skazki/test/':'<iframe>','/skazki/bad/':null,'https://example.com/':'Чужая ссылка'});
  set(adventureKey,{garden:{results:Array(5).fill('solo'),flower:'roza'}});
  set('bukwosha:trip:chapter-pond',0);
  set('bukwosha:trip:chapter-pond-won',1);
  set('bukwosha:trip:chapter-seed-won',1);
  set('bukwosha:trip:lamp',1);
  const pages=readMemoryPages();
  assert.deepEqual(pages.stories,['Репка','Моя первая книжка','Зелёный носик','Как рыбка искала маму','Пуша и маленькое семечко','Звезда для Пуши']);
  assert.deepEqual(pages.words,['МАК','РОЗА','ОБЛАКО','РАДУГА','ЛУНА','МАМА']);
  assert.deepEqual(readMemoryPages(),pages);
  assert.equal(writes,0);
});

test('На первом месте картина со стены. Ссылки, SVG и слишком большие данные не попадут в печать',()=>{
  const first='data:image/webp;base64,QUJD',second='data:image/png;base64,QUJD',third='data:image/webp;base64,AAAA';
  set('frame','Ё');
  set('artwork',{Ё:{image:first},Б:{image:second},'★':{image:third},А:{image:'https://example.com/a.png'},
    В:{image:'data:image/svg+xml;base64,AAAA'},Г:{image:first+'A'.repeat(420000)},Д:null,Е:{image:23},X:{image:first}});
  assert.deepEqual(readMemoryPages().drawings,[{title:'Раскраска «Ё»',image:first},
    {title:'Мой рисунок',image:third},{title:'Раскраска «Б»',image:second}]);
  assert.equal(writes,0);
});
