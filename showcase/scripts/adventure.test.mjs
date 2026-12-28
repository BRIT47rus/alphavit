import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';
import {path,neighbors,hint,restore,finish,daily} from '../src/scripts/adventure-plan.js';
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
  click('На карту','Железная дорога','КОТ','ПЬЁТ','МОЛОКО','На карту','Замок сказок','БАБУШКА','СОБАКА','КОШКА','На карту');
  click('Остров творчества','Лоскуток 1','Зелёный','Лоскуток 2','Жёлтый','Лоскуток 3','Оранжевый','Лоскуток 4','Готово →','На карту');
  click('Звёздная обсерватория','Выключить звук');
  assert(document.body.textContent.includes('Найди М'));
  click('М','А','О','На карту');
  assert(adventureGuests.every(id=>metOnMap(id)));
  assert.equal(read().stage,4);assert.equal(read().done.length,4);assert.equal(points,1);
  assert.equal(localStorage.getItem(adventureKey),null);
  assert.equal(localStorage.getItem('tripsDone_2'),null);
  hooks.deregister();window.close();
});
