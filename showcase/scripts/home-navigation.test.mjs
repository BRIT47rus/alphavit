import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {homeStep} from '../src/scripts/home-return.js';

test('Начало и продолжение выбираются по уровню, незавершённому шагу и последнему занятию',()=>{
  assert.equal(homeStep({level:'syllables'}).lines.at(-1),'/skazki/moya-kniga/?level=syllables');
  const data={adventure:{stage:2,garden:{results:['solo'],part:1}},
    reader:{active:{level:'letters',tasks:['М','А','К'],results:[{}]}},
    recent:{url:'/game/',title:'Игра'}};
  const choice=last=>homeStep({...data,last}).lines;
  assert.match(choice('reader')[2],/2 из 3/);
  assert.match(choice('garden')[2],/РОЗА/);
  assert.equal(choice('game').at(-1),'/game/');
  assert.equal(choice('map').at(-1),'/priklyucheniya/');
  assert.equal(choice('https://outside.invalid/').at(-1),'/skazki/moya-kniga/');
  data.adventure.garden={results:Array(3).fill('solo'),page:2};
  assert.equal(choice('garden').at(-1),'/priklyucheniya/#skazka');
});

test('Секрет на главной работает без движения. Остальные слайды загружают картинки по запросу',async()=>{
  const html=readFileSync(new URL('../src/pages/index.html',import.meta.url),'utf8');
  const {window}=new JSDOM(html,{url:'https://bukwosha.ru/'});
  const {document,location,localStorage,Image}=window;
  const $=s=>document.querySelector(s);
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  try{
    Object.assign(globalThis,{window,document,location,localStorage,Image,matchMedia:()=>({matches:true,addEventListener(){}})});
    await import('../src/scripts/portal.js?hero');
    assert.equal(document.querySelectorAll('#quick-games article').length,4);
    assert.equal(document.querySelectorAll('.rotator-slide img[src]').length,1);
    assert.equal($('.pet-go').getAttribute('href'),'/skazki/moya-kniga/?level=letters');
    const {memoryFor,seasonFor}=await import('../src/scripts/kitten.js');
    const now=new Date(2027,0,1,1);
    assert.equal(memoryFor({garden:{results:['solo']}},now).text,'');
    assert.deepEqual(memoryFor({garden:{results:['solo'],dates:['2026-12-31']}},now),{text:'Вчера мы собрали «МАК»!',icon:'🌺'});
    assert.equal(memoryFor({marks:{Ё:'2026-12-31',Я:'2026-12-20'}},now).text,'Вчера мы учили букву Ё!');
    assert.equal(memoryFor({marks:['Я'],story:'2027-01-01'},now).text,'Сегодня мы пополнили полку!');
    assert.equal(memoryFor({reader:{history:[{day:'2026-12-31',results:[{}]}]}},now).text,'Вчера мы читали вместе!');
    assert.equal(seasonFor(11)[0],'❄');
    assert.equal(seasonFor(0,'autumn')[0],'🍁');
    assert.equal(new Set([2,5,8,11].map(m=>seasonFor(m)[0])).size,4);
    assert.equal(document.querySelectorAll('.pet-face .pet-film').length,1);
    assert.equal($('.pet-film').getAttribute('aria-hidden'),'true');
    const peek=$('.pet-peek');
    peek.click();peek.click();peek.click();
    assert($('.peek-hare'));assert(!$('.peek-flake'));
    assert.equal(localStorage.getItem('bukwosha_pet_v1'),null);
    peek.click();assert(!$('.peek-hare'));
    localStorage.setItem('bukwosha_lesson',JSON.stringify({started:true,finished:false,age:'4-5',letters:'all',reads:'no',step:1,total:3}));
    window.dispatchEvent(new window.Event('pageshow'));
    assert.equal($('.pet-go').getAttribute('href'),'/trenazher-sliyaniya/?lesson=1#trainer');
    assert.equal($('[data-lesson-link]').getAttribute('href'),'/podbor/#lesson');
    assert.match($('.rotator-slide p').textContent,/2 из 3/);
    const saved=JSON.parse(localStorage.getItem('bukwosha_lesson'));
    const update=data=>{
      localStorage.setItem('bukwosha_lesson',JSON.stringify(data));
      window.dispatchEvent(new window.Event('pageshow'));
    };
    update({...saved,solved:2});
    assert.equal($('.pet-go').getAttribute('href'),'/poleznoe/rybka-ishchet-mamu/?lesson=1#star-story');
    assert.match($('.rotator-slide p').textContent,/Как рыбка искала маму/);
    update({...saved,solved:6,finished:true});
    assert.equal($('.pet-go').getAttribute('href'),'/skazki/moya-kniga/?level=letters&lesson=1');
    $('.pet-go').onclick({preventDefault(){}});
    const continued=JSON.parse(localStorage.getItem('bukwosha_lesson'));
    assert.equal(continued.step,0);
    assert.equal(continued.solved,6);
    assert.equal(continued.finished,false);
    update({...saved,solved:7});
    assert.equal($('.pet-go').onclick,null);
    assert.equal($('[data-lesson-link] span').textContent,'Итоги занятия');
    update({...saved,letters:'bad'});
    assert.equal($('[data-lesson-link]').getAttribute('href'),'/podbor/');
    assert.equal($('.pet-go').onclick,null);
    localStorage.removeItem('bukwosha_lesson');
    window.dispatchEvent(new window.Event('pageshow'));
    $('.pet-visitor').click();
    assert($('.pet-seeking'));
    $('.pet-friend').click();
    assert.equal($('.pet-surprise').textContent,'🌺');
    assert(!$('.pet-seeking'));
    document.documentElement.classList.add('theme-night');
    $('.pet-visitor').click();$('.pet-friend').click();
    assert.equal($('.pet-surprise').textContent,'🌟');
    $('.rotator-nav [aria-label="Следующий слайд"]').click();
    assert.equal(document.querySelectorAll('.rotator-slide img[src]').length,2);
    assert($('.rotator-slide[aria-hidden=false] img').src.endsWith('/adventure/pusha.webp'));
  }finally{hooks.deregister();window.close()}
});

test('На главной один вход в комнату, посылки совпадают с почтой и не подменяют письмо дня',async()=>{
  const html=readFileSync(new URL('../src/pages/index.html',import.meta.url),'utf8');
  const nav=html.match(/<nav class="pet-links"[\s\S]*?<\/nav>/)[0];
  const {window}=new JSDOM('<main><div class="page">'+nav+'<div id="quick-games"></div></div></main>',{url:'https://bukwosha.ru/'});
  const {document,location,localStorage,Image}=window;
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  Object.assign(globalThis,{window,document,location,localStorage,Image,matchMedia:()=>({matches:true})});
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  try{
    const $=s=>document.querySelector(s);
    await import('../src/scripts/world.js');
    await import('../src/scripts/portal.js');
    assert.deepEqual([...document.querySelectorAll('.pet-links a')].map(a=>a.getAttribute('href')),
      ['/zadanie-na-segodnya/','/kot/','/priklyucheniya/#sad']);
    assert($('.pet-post-link').hidden);
    const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
    const {openMail}=await import('../../catroom3d/src/site-post.js');
    localStorage.setItem(adventureKey,JSON.stringify({garden:{results:Array(6).fill('solo'),found:5,flower:'mak'}}));
    window.dispatchEvent(new window.Event('focus'));
    assert.match($('[data-room-note]').textContent,/Посылки · 1/);
    assert.match($('[data-garden-note]').textContent,/Всё собрано/);
    assert.equal($('.pet-post-link').hidden,false);
    assert.equal($('.pet-post-link').search,'?mail=garden-quest');
    assert(openMail('garden-quest'));
    window.dispatchEvent(new window.Event('pageshow'));
    assert($('.pet-post-link').hidden);
    assert.equal($('[data-room-note]').textContent,'Комната и двор');
    $('.mw-route button').click();
    const links=[...document.querySelectorAll('.mw-map a')];
    assert.equal(new Set(links.map(a=>a.href)).size,links.length);
    const target=label=>links.find(a=>a.textContent.endsWith(label)).getAttribute('href');
    assert.equal(target('Посылки'),'/kot/?mail');
    assert.equal(target('Задание дня'),'/zadanie-na-segodnya/');
    assert.equal(target('Двор котёнка'),'/kot/?garden');
    assert.equal(target('Сад слов'),'/priklyucheniya/#sad');
  }finally{hooks.deregister();window.close()}
});
