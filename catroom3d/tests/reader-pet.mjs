import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {readerPrizes,readingPet,readingRank,readingAsset,readingKey} from '../src/reader-pet.js';

registerHooks({resolve(name,ctx,next){
  if(name==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.js',import.meta.url).href};
  return next(name,ctx);
}});
const {window}=new JSDOM('<body></body>',{url:'https://localhost/kot/'});
const motion={matches:false};
const frames=[];
Object.assign(globalThis,{
  document:window.document,location:window.location,localStorage:window.localStorage,
  matchMedia:()=>motion,
  Image:class {decode(){return Promise.resolve()}},
  requestAnimationFrame:fn=>frames.push(fn)
});
const T=await import('three');
const {createGarden}=await import('../src/garden.js');
const {write,syncGameProfile}=await import('../src/book.js');
const frame=t=>frames.splice(0).forEach(fn=>fn(t));

test('Портрет, три приза и набор поз поставляются вместе',()=>{
  for(const id of ['book','cuddle','frame00',...readerPrizes.map(p=>p.id)]){
    assert.ok(existsSync(new URL(readingAsset(id))),id);
  }
  assert.equal(readingRank({unlocked:100}),3);
  assert.equal(readingRank({unlocked:-1}),0);
  assert.equal(readingRank(null),0);
});

test('Следующая реакция прерывает предыдущую, после завершения обновлений нет',async()=>{
  const pet=readingPet();
  document.body.append(pet);
  await pet.react('read');
  const sprite=pet.firstChild;
  const first=sprite.style.backgroundPosition;
  frame(performance.now()+520);
  assert.notEqual(sprite.style.backgroundPosition,first);
  pet.click();
  assert.equal(pet.dataset.reaction,'cuddle');
  await pet.react('cuddle');
  assert.equal(sprite.style.backgroundSize,'400% 300%');
  await pet.react('think');
  assert.equal(sprite.style.backgroundSize,'600% 600%');
  assert.equal(sprite.style.backgroundPosition,'0% 100%');
  frame(performance.now()+2000);
  assert.equal(sprite.style.backgroundPosition,'0% 0%');
  assert.equal(frames.length,0);
  await pet.react('wave');
  pet.remove();
  frame(performance.now()+110);
  assert.equal(frames.length,0);
});

test('Уменьшение движения оставляет выразительные статичные позы',async()=>{
  motion.matches=true;
  const pet=readingPet();
  document.body.append(pet);
  const positions=new Set();
  for(const action of ['read','wave','think','cuddle']){
    await pet.react(action);
    const {backgroundImage,backgroundPosition}=pet.firstChild.style;
    positions.add(backgroundImage+backgroundPosition);
  }
  assert.equal(positions.size,4);
  assert.equal(frames.length,0);
  motion.matches=false;
  pet.remove();
});

test('На полке висят только награды активного профиля',t=>{
  // jsdom не загружает WebP. Проверяем URL и дерево настоящих объектов Three.js.
  t.mock.method(T.TextureLoader.prototype,'load',src=>new T.Texture({src}));
  const check=n=>{
    const yard=createGarden(new T.Scene(),new T.Group());
    yard.decorate({});
    assert.equal(yard.shelf.visible,n>0);
    const icons=[];
    yard.shelf.traverse(o=>{if(o.isSprite)icons.push(o.material.map.image.src)});
    assert.deepEqual(icons,readerPrizes.slice(0,n).map(p=>readingAsset(p.id)));
    if(n)assert.equal(yard.shelf.userData.interactive,'shelf');
  };
  for(const unlocked of [0,1,2,3]){
    write(readingKey,{unlocked});
    check(unlocked);
  }
  localStorage.setItem('bukwosha_family','1');
  syncGameProfile();
  check(0);
  localStorage.removeItem('bukwosha_family');
  syncGameProfile();
  check(3);
});
