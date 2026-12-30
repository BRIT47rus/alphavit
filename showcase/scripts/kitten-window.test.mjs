import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

const hooks=registerHooks({resolve(name,ctx,next){
  if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
  return next(name,ctx);
}});
const {windowScene,playWithKitten}=await import('../src/scripts/kitten.js');
hooks.deregister();

test('Окно Буквоши меняется по местному времени. Погода и время в комнате имеют приоритет',()=>{
  const scene=(hour,prefs,month=11)=>windowScene(new Date(2026,month,17,hour),prefs);
  assert.deepEqual([0,6,7,11,12,17,18,19,20,23].map(h=>scene(h).sky),
    ['night','night','morning','morning','day','day','evening','evening','night','night']);
  assert.deepEqual(scene(1,{time:'day'}),{sky:'day',weather:'snow'});
  assert.deepEqual(scene(11,{time:'night',weather:'clear'}),{sky:'night',weather:'clear'});
  assert.equal(scene(15,{season:'winter'},6).weather,'snow');
  assert.equal(scene(7,{season:'spring'}).weather,'clear');
  assert.equal(scene(20,{weather:'auto'},9).weather,'rain');
  assert.equal(scene(18,{time:'auto',weather:'snow'},9).weather,'snow');
});

test('Возврат из комнаты меняет вид окна без второго котёнка и не создаёт лишних таймеров',()=>{
  const html=readFileSync(new URL('../src/pages/index.html',import.meta.url),'utf8');
  const {window}=new JSDOM(html,{url:'https://bukwosha.ru/',pretendToBeVisual:true});
  const {document,localStorage}=window;
  const pending=new Map();
  let id=0;
  window.setTimeout=(cb,ms)=>{pending.set(++id,ms);return id};
  window.clearTimeout=key=>pending.delete(key);
  try{
    Object.assign(globalThis,{window,document,localStorage});
    const hero=document.createElement('span');
    const image=document.querySelector('.pet-hero img');
    hero.className='pet-face';
    hero.append(image);
    document.querySelector('.pet-hero').append(hero);
    localStorage.setItem('climate',JSON.stringify({time:'night',weather:'snow'}));
    playWithKitten(hero,document.querySelector('.pet-hideout'),{matches:true,addEventListener(){}});
    assert.equal(hero.dataset.sky,'night');
    assert.equal(hero.dataset.weather,'snow');
    assert.match(image.alt,/читает/);
    assert.ok(image.src.endsWith('/kot/assets/reader/frame00.webp'));
    localStorage.setItem('climate',JSON.stringify({time:'day',weather:'clear'}));
    for(const event of ['storage','focus','pageshow'])window.dispatchEvent(new window.Event(event));
    assert.notEqual(hero.dataset.sky,'night');
    assert.equal(hero.dataset.weather,'clear');
    assert.equal(hero.querySelectorAll('img').length,1);
    assert.equal(hero.querySelectorAll('.pet-scenery').length,1);
    assert.equal(hero.querySelectorAll('.pet-film').length,1);
    assert.ok(image.src.endsWith('/img/cast/letter.webp'));
    assert.equal(pending.size,1);
    Object.defineProperty(document,'hidden',{value:true});
    document.dispatchEvent(new window.Event('visibilitychange'));
    assert.equal(pending.size,0);
  }finally{
    window.close();
    for(const key of ['window','document','localStorage'])delete globalThis[key];
  }
});
