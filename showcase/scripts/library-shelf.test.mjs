import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {JSDOM} from 'jsdom';

test('Полка сказок показывает только свою книгу Пуши, без дублей и лишнего #read',async()=>{
  const {window}=new JSDOM('<main><h1>Сказки</h1></main>',{url:'https://bukwosha.ru/skazki/'});
  const {document,localStorage,location}=window;
  const normal={title:'Репка',path:'/skazki/po-slogam/repka/',cover:'/img/repka.webp',time:3};
  let catalog=[normal];
  Object.assign(globalThis,{window,document,localStorage,location,fetch:async()=>({json:async()=>catalog})});
  localStorage.setItem('bukwosha_family','2');
  const hooks=registerHooks({resolve(name,ctx,next){
    if(name.startsWith('/kot/src/'))return {shortCircuit:true,url:new URL('../../catroom3d/'+name.slice(5),import.meta.url).href};
    return next(name,ctx);
  }});
  try{
    const {start}=await import('../src/scripts/library.js');
    const {write,syncGameProfile}=await import('../../catroom3d/src/book.js');
    const {adventureKey}=await import('../../catroom3d/src/map-friends.js');
    const {sproutUrl,sproutTitle,putOnShelf}=await import('../../catroom3d/src/garden-keepsakes.js');
    const node=(tag,cls='',text='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
    const link=(text,href)=>Object.assign(node('a','',text),{href});
    const button=(text,onclick)=>Object.assign(node('button','',text),{onclick});
    const mount=async()=>{
      const hero=node('h1');
      document.body.replaceChildren(hero);
      await start({path:location.pathname,hero,node,link,button,panel:()=>node('section'),note:t=>node('p','',t)});
    };
    const tab=label=>[...document.querySelectorAll('button')].find(b=>b.textContent===label).click();
    const links=()=>Array.from(document.querySelectorAll('.mw-cover'),a=>a.getAttribute('href'));
    await mount();
    tab('Моя полка');
    assert.match(document.body.textContent,/Пока пусто/);
    write(adventureKey,{garden:{results:['solo','helped','solo'],flower:'mak'}});
    window.dispatchEvent(new window.StorageEvent('storage',{key:adventureKey+'_2'}));
    assert.deepEqual(links(),[sproutUrl]);
    assert.equal(document.querySelector('.mw-cover strong').textContent,sproutTitle);
    putOnShelf();
    tab('До 3 мин');
    assert.deepEqual(links(),[normal.path+'#read']);
    tab('Моя полка');
    assert.deepEqual(links(),['/priklyucheniya/#rostok']);
    write('shelf',{[normal.path]:normal.title,[sproutUrl]:sproutTitle});
    window.dispatchEvent(new window.PageTransitionEvent('pageshow',{persisted:true}));
    assert.deepEqual(links(),[sproutUrl,normal.path+'#read']);
    localStorage.setItem('bukwosha_family','1');
    syncGameProfile();
    write('shelf',{[sproutUrl]:sproutTitle});
    await mount();
    tab('Моя полка');
    assert.deepEqual(links(),[]);
    localStorage.setItem('bukwosha_family','2');
    syncGameProfile();
    catalog=[];
    await mount();
    assert.deepEqual(links(),[sproutUrl]);
  }finally{hooks.deregister();window.close()}
});
