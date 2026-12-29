import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {existsSync} from 'node:fs';
import {path,neighbors,hint,restore,finish,daily,pushaVisit,restoreGarden,gardenWords} from '../src/scripts/adventure-plan.js';
import {audioOf} from '../src/scripts/reading-plan.js';
import {trail,animateMap} from '../src/scripts/adventure-motion.js';

test('Оба маршрута замкнуты, через сломанный мост котёнок не идёт',()=>{
  for(const mobile of [false,true])for(const stage of [0,1,2,3,4]){
    const legs=trail(stage,mobile);
    assert.equal(legs.length,stage<2?2:stage<4?4:12);
    for(const [index,leg] of legs.entries()){
      assert.deepEqual(leg.at(-1),legs[(index+1)%legs.length][0]);
      for(const [x,y] of leg){
        assert(x>0&&x<(mobile?9:16)&&y>0&&y<(mobile?15:10));
        if(stage<2)assert(x<(mobile?6.4:6.05));
      }
    }
  }
});

test('Остановка карты, возобновление, выход и системное ограничение движения',()=>{
  const {window}=new JSDOM('<div></div><button></button>');
  const {document}=window;
  const reduce={matches:false};
  Object.assign(globalThis,{document,matchMedia:q=>q.includes('reduced')?reduce:{matches:false}});
  Object.defineProperty(document,'hidden',{value:false});
  const scene=document.querySelector('div'),toggle=document.querySelector('button');
  const events=[];
  window.HTMLElement.prototype.animate=()=>({
    finished:new Promise(()=>{}),pause(){this.playState='paused';events.push('pause')},
    play(){this.playState='running';events.push('play')},cancel(){events.push('stop')}
  });
  let saved=false;
  const exit=animateMap(scene,4,toggle,saved,v=>saved=v);
  assert(scene.querySelector('.aj-chimney'));assert(scene.querySelector('.aj-walk'));
  toggle.click();assert(saved);assert(scene.querySelector('.aj-paused'));
  toggle.click();assert(!saved);exit();
  assert.deepEqual(events,['pause','play','stop']);
  scene.replaceChildren();reduce.matches=true;
  const dispose=animateMap(scene,1,toggle,false,()=>{});
  assert(toggle.hidden);assert(!scene.querySelector('.aj-walk,.aj-chimney'));
  assert.equal(events.length,3);dispose();window.close();
});

const day='2026-12-28';
test('Сад слов сохраняет только пройденные этапы, все части слов озвучены',()=>{
  assert.deepEqual(restoreGarden({results:['solo','bad','solo'],part:2,night:true}),
    {...restoreGarden(),results:['solo'],dates:['']});
  const garden={...restoreGarden(),results:['helped'],dates:[day],part:1,helped:true};
  assert.deepEqual(finish({garden},0,day).garden,garden);
  assert.deepEqual(restoreGarden({...garden,found:5,page:4,flower:'roza'}),garden);
  for(const clip of ['words/zajka','frazy/quest-garden','frazy/quest-win','frazy/trip-catch-lead',
    'words/solnce',...[1,2,3,4].map(n=>'frazy/tale-seed'+n)]){
    assert(existsSync(new URL('../src/assets/audio/'+clip+'.mp3',import.meta.url)),clip);
  }
  for(const word of gardenWords){
    for(const clip of ['words/'+word.id,...word.parts.map(audioOf)]){
      assert(existsSync(new URL('../src/assets/audio/'+clip+'.mp3',import.meta.url)),clip);
    }
  }
});
test('Письмо открывается только после спасения Пуши. Смена дня сохраняет забор',()=>{
  assert.equal(pushaVisit({stage:3,fence:'solo'}).built,false);
  assert.equal(pushaVisit({stage:4}).title,'Письмо от Пуши');
  assert.equal(pushaVisit({stage:4,fence:'bad'}).built,false);
  assert.equal(pushaVisit(finish({stage:4,fence:'solo'},5,day)).title,'Домик Пуши');
});
test('Из любого тупика подсказка доводит до домика без прыжков между строками',()=>{
  for(const start of path){
    let pos=start;
    const seen=new Set();
    while(pos!==24){
      assert(!seen.has(pos));seen.add(pos);
      const next=hint(pos);
      assert(neighbors(pos).includes(next));
      assert.equal(Math.abs(next%5-pos%5)+Math.abs(Math.floor(next/5)-Math.floor(pos/5)),1);
      pos=next;
    }
  }
});
test('Главу нельзя перескочить. Повтор и другие игры сохраняют прогресс',()=>{
  let p=restore({stage:-1,done:['hare',4,4,10],part:2,pos:12});
  assert.deepEqual(p,{...restore(),done:[4]});
  assert.deepEqual(restore(null),restore());
  p=finish(p,3,day);assert.equal(p.stage,0);
  p=finish(p,0,day);p.part=1;
  p=finish(p,6,day);assert.equal(p.part,1);
  p=finish(p,1,day);assert.equal(p.part,0);
  p=finish(p,2,day);p.pos=15;
  p=finish(p,0,day);assert.equal(p.pos,15);
  p=finish(p,3,day);assert.equal(p.stage,4);assert.equal(p.pos,0);
  assert.deepEqual(p.done,[4,6]);
  assert.equal(new Set([28,29,30,31].map(n=>daily('2026-12-'+n))).size,4);
});
test('Профиль ребёнка, все семь мест, звук только по нажатию и одна награда в день',async()=>{
  const {window}=new JSDOM('<div data-adventure></div>',{url:'https://localhost/priklyucheniya/'});
  const {document,localStorage,location,Image}=window;
  const played=[];
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  Image.prototype.decode=async()=>{};
  Object.assign(globalThis,{window,document,localStorage,location,Image,matchMedia:()=>({matches:true}),
    Audio:class{pause(){} async play(){played.push(this.src)}}});
  localStorage.setItem('bukwosha_family','2');
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  let points=0;
  window.BukwoshaTropa={step:()=>points++};
  const {adventureKey,metOnMap,adventureGuests}=await import('../../catroom3d/src/map-friends.js');
  const read=()=>JSON.parse(localStorage.getItem(adventureKey+'_2'));
  const click=(...names)=>{
    for(const name of names){
      const b=[...document.querySelectorAll('button')].find(el=>!el.disabled&&(el.getAttribute('aria-label')||el.textContent||el.querySelector('img')?.alt)===name);
      assert(b,name+' · '+document.body.textContent);b.click();
    }
  };
  await import('../src/scripts/adventure.js');
  assert.equal(played.length,0);
  click('Мост слогов','← Карта','Помочь Пуше →','Э');
  assert.equal(played[0],'/audio/actions/naidibukvu.mp3');
  assert.equal(document.querySelector('.aj-hint').textContent,'З');
  click('З','Дальше →','З');assert.equal(read().part,1);
  click('← Карта','Дальше →','А','Дальше →',...'ЗАЯЦ','Дальше →','Шаг вправо','Шаг вниз');
  assert.equal(read().pos,6);
  click('← Карта','Дальше →');
  for(const key of ['Down','Right','Right','Down','Right','Down'])window.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Arrow'+key}));
  assert(metOnMap('hare'));assert(document.querySelector('.aj-gift img'));
  click('Письмо от Пуши','Построить забор','АЗ');
  assert.equal(read().fence,'hint');
  click('← Карта','Письмо от Пуши','Построить забор','ЗА');
  assert.equal(read().fence,'helped');
  assert.equal(document.querySelectorAll('.aj-fence i').length,7);
  assert.equal(document.querySelector('.aj-star').hash,'#star-story');
  let postcard;
  window.print=()=>{postcard=document.querySelector('.aj-print')?.textContent};
  click('Распечатать открытку');
  assert.match(postcard,/ЗАЯЦ\s+ЗАБОР/);
  assert.equal(document.querySelector('.aj-print'),null);
  click('Сыграть ещё','ЗА','← Карта','Домик Пуши');
  assert.equal(read().fence,'helped');
  click('← Карта','Повторить главу','З');
  click('На карту','Железная дорога','КОТ','ПЬЁТ','МОЛОКО','На карту','Замок сказок','БАБУШКА','СОБАКА','КОШКА','На карту');
  click('Остров творчества','Лоскуток 1','Зелёный','Лоскуток 2','Жёлтый','Лоскуток 3','Оранжевый','Лоскуток 4','Готово →','На карту');
  click('Звёздная обсерватория','Выключить звук');
  assert(document.body.textContent.includes('Найди М'));
  click('М','А','О','На карту');
  click('🌱 Сад слов','Включить звук','Собрать слово','К','М','← В сад');
  assert.deepEqual(read().garden,{...restoreGarden(),part:1,helped:true});
  click('Продолжить','А','К');
  assert.equal(played.at(-1),'/audio/words/mak.mp3');
  assert(document.querySelector('.wg-keepsake use[href="#wg-poppy"]'));
  click('Дальше →','РО','← В сад','МАК','М','А','К');
  const {today}=await import('../src/scripts/reading-diary.js');
  assert.deepEqual(read().garden,{...restoreGarden(),results:['helped'],dates:[today()],part:1});
  click('Продолжить','ЗА','Дальше →','ОБ','ЛА','КО','Дальше →','РА','ДУ','ГА','Дальше →','ЛУ','НА');
  assert(document.querySelector('.wg-scene.is-night'));
  click('Дальше →','СО','ВА','☀️ День','Распечатать сад');
  assert.equal(document.querySelector('a[href*="mail=garden-quest"]'),null);
  assert.match(postcard,/МАК.*СОВА/);
  assert.equal(document.querySelectorAll('.wg-scene [data-word]').length,6);
  assert.equal(read().garden.night,false);
  assert(!document.querySelector('[data-target=luna]'));
  click('Оживить · Пуша');
  assert.equal(played.at(-1),'/audio/words/zajka.mp3');
  click('🔎 Поручения Пуши','Пуша','РОЗА');
  const flower=document.querySelector('[data-target=roza]');
  assert(flower.disabled);flower.click();
  assert.equal(read().garden.found,0);
  click('МАК','← В сад','🔎 Поручения Пуши','💡 Подсказка');
  assert(document.querySelector('[data-target=oblako].wg-point'));
  click('ОБЛАКО','Дальше →','РАДУГА','Дальше →','ЛУНА','Дальше →','СОВА');
  assert.equal(read().garden.found,5);
  assert(document.querySelector('a[href="/kot/?mail=garden-quest"]'));
  assert.equal(read().garden.night,false);
  click('📖 Открыть сказку','☀️ СОЛНЦЕ');
  assert.equal(read().garden.page,1);
  click('☁️ ОБЛАКО','← В сад','📖 Продолжить сказку');
  assert.equal(played.at(-1),'/audio/frazy/tale-seed2.mp3');
  click('☀️ СОЛНЦЕ','🌹 РОЗА','Печать сказки');
  assert.match(postcard,/У меня выросла роза/);
  assert.equal(JSON.parse(localStorage.getItem('shelf_2'))['/priklyucheniya/#rostok'],'Зелёный носик');
  assert.equal(document.querySelectorAll('a[href="/kot/?shelf"] .shelf-arrival').length,1);
  assert.equal(JSON.parse(localStorage.getItem('petShelfDay_2')),today());
  assert.equal(localStorage.getItem('petShelfDay'),null);
  assert.equal(localStorage.getItem('shelf'),null);
  assert(document.querySelector('.wg-landing'));
  click('Сначала','☁️ ОБЛАКО','☀️ СОЛНЦЕ','🌺 МАК','🌱 В сад');
  assert.equal(read().garden.flower,'mak');
  assert.deepEqual(restore(read()).garden,read().garden);
  click('🌙 Ночь','РОЗА','💡 Подсказка','РО','ЗА','← Карта','🌱 Сад слов');
  assert.deepEqual(read().garden.results,['helped','solo','solo','solo','solo','solo']);
  assert.deepEqual(read().garden.dates,Array(6).fill(today()));
  assert(document.querySelector('.wg-scene.is-night'));
  assert(adventureGuests.every(id=>metOnMap(id)));
  assert.equal(read().stage,4);assert.equal(read().done.length,4);assert.equal(points,1);
  assert.equal(localStorage.getItem(adventureKey),null);
  assert.equal(localStorage.getItem('tripsDone_2'),null);
  const {gardenKeepsakes,shelfTitles}=await import('../../catroom3d/src/garden-keepsakes.js');
  assert.equal(gardenKeepsakes().owl,true);
  assert.equal(shelfTitles().length,1);
  const {gardenCorner}=await import('../../catroom3d/src/garden-corner.js');
  document.body.replaceChildren(gardenCorner());
  click('🌹 Роза','🌙 Ночь','❄️ Снег','🎁 Открыть посылку');
  assert.equal(gardenKeepsakes().flower,'roza');
  assert(document.querySelector('.garden-pane.dark.glowing'));
  assert.equal(read().garden.flower,'mak');
  location.hash='#rostok';
  document.body.innerHTML='<div data-adventure></div>';
  const before=played.length;
  await import('../src/scripts/adventure.js?from-room');
  assert.equal(played.length,before);
  assert.match(document.querySelector('h1').textContent,/Зелёный носик · 1/);
  click('▶ Слушать');
  assert.equal(played.at(-1),'/audio/frazy/tale-seed1.mp3');
  const resume=async (hash,garden)=>{
    const soundCount=played.length;
    location.hash=hash;
    document.body.innerHTML='<div data-adventure></div>';
    localStorage.setItem(adventureKey+'_2',JSON.stringify({garden}));
    await import('../src/scripts/adventure.js?home='+hash);
    assert.equal(played.length,soundCount);
  };
  await resume('#skazka',{results:Array(3).fill('solo'),page:2});
  assert.match(document.querySelector('h1').textContent,/Зелёный носик · 2/);
  await resume('#slovo',{part:1,helped:true});
  assert.equal(document.querySelector('.aj-filled').textContent,'М');
  click('А','К');
  assert.deepEqual(read().garden.results,['helped']);
  assert.equal(localStorage.getItem('petLast_2'),'"garden"');
  await resume('#slovo-sova',{results:['solo']});
  assert.match(document.querySelector('h1').textContent,/Сад слов/);
  await resume('#slovo-mak',{results:['helped'],dates:[day],part:1});
  click('М','А','К');
  assert.deepEqual(read().garden.results,['helped']);
  assert.deepEqual(read().garden.dates,[day]);
  assert.equal(read().garden.part,1);
  const prior=JSON.parse(localStorage.getItem('bukwosha_pet_v1_2')||'{}');
  Object.assign(globalThis,{Event:window.Event});
  document.dispatchEvent(new window.CustomEvent('pet:earn',{detail:{kind:'play'}}));
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_pet_v1_2')).tasks,(prior.tasks||0)+1);
  hooks.deregister();window.close();
});
