import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

test('Светлячок Пуши открывается в своём профиле и не меняет общую почту игр',async()=>{
  const storage=new Map([['bukwosha_family','1']]);
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  globalThis.location=new URL('https://bukwosha.ru/kot/?mail=garden-quest');
  globalThis.document={cookie:'bukwosha_post_1=study.garden-quest'};
  const {syncGameProfile,read,write}=await import('../src/book.js');
  const {adventureKey}=await import('../src/map-friends.js');
  const site=await import('../src/site-post.js');
  const game=await import('../src/mailstore.js');
  const {gameCount,cardFor,playUrl,zones}=await import('../src/post.js');
  const id=location.searchParams.get('mail');
  assert.equal(site.cardFor(id),site.gardenCard);
  assert.equal(site.playUrl(id),'/priklyucheniya/#sad');
  assert.equal(site.playUrl('study'),playUrl('study'));
  assert.equal(site.cardFor('study'),cardFor('study'));
  assert.equal(cardFor(id),undefined);
  assert.equal(gameCount,33);
  assert(zones[site.gardenCard.zone]);
  assert.deepEqual(site.unopened(),['study']);
  function grow(found,count=6){
    write(adventureKey,{garden:{found,results:Array(count).fill('solo')}});
  }
  grow(4);assert(!site.openMail(id));
  grow(5,5);assert(!site.openMail(id));
  grow(5);
  assert.deepEqual(site.unopened(),['study',id]);
  assert.deepEqual(game.unopened(),['study']);
  assert.deepEqual(site.deliveries(),['study',id]);
  storage.set('bukwosha_family','2');
  assert(!site.openMail(id)); // Stale tab.
  syncGameProfile();assert.deepEqual(site.deliveries(),[]);
  grow(5);
  assert(site.openMail(id));assert(site.openMail(id));
  assert.deepEqual(site.deliveries(),[id]);
  assert.deepEqual(site.unopened(),[]);
  assert.equal(read('petPostSeen',null),null);
  storage.set('bukwosha_family','1');syncGameProfile();
  assert.deepEqual(site.unopened(),['study',id]);
  assert(site.openMail('study'));assert(site.openMail(id));
  assert.deepEqual(site.unopened(),[]);
  assert.deepEqual(read('petPostSeen'),['study']);
  assert.deepEqual(read('petPost_v1'),['study']);
  assert.equal(document.cookie,'bukwosha_post_1=study.garden-quest');
});

test('Модель посылки существует и сохраняет нормальные координаты',async()=>{
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name==='three')return {url:new URL('../vendor/three.module.js',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  try{
    const {createToy}=await import('../src/toymaker.js');
    const {gardenCard}=await import('../src/site-post.js');
    const model=createToy(gardenCard.model);
    for(let i=0;i<=30;i++){
      model.pose(i*.18,i/30,1);
      model.root.updateMatrixWorld(true);
      model.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
    }
  }finally{hooks.deregister()}
});
