import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {registerHooks} from 'node:module';
import {homeCinema,listing} from '../src/cinema.js';

const actor={scene:'sea',actors:['cat','owl'],effect:'hearts'};
const second={scene:'winter',actors:['panda','bear'],effect:'stars'};
const film={scenes:[actor,second],title:'local',narration:'voice'};

test('The premiere marker only contains storyboard choices and never restores deleted movies',()=>{
  const legacy=listing(null,[actor]);
  assert.equal(legacy.count,1);
  assert.equal(legacy.scene,'sea');
  const current=listing({movies:[film]},[actor,actor,actor]);
  assert.equal(current.count,1);
  assert.ok(current.ticket!==legacy.ticket);
  assert.doesNotMatch(JSON.stringify(current),/local|voice/);
  assert.equal(listing({movies:[]},[actor]).count,0);
  assert.equal(listing({movies:[null,{scenes:[]},{scenes:[{}]},{scenes:[{...actor,actors:['owl','owl']}]}]}).count,0);
});

test('Six-scene premieres and first books keep their local positions without personal contents',()=>{
  const drawing={strokes:['secret']};
  const six={...film,scenes:Array(6).fill({...actor,drawing,drawSlot:1,phrase:2})};
  const pages=Array(6).fill({...second,phrase:10});
  const info=listing({
    movies:[null,six,{...film,scenes:[...six.scenes,actor]}],
    books:[null,{pages},{pages:[{...actor,phrase:12}]},{pages:[...pages,{...second,phrase:5}]}]
  });
  assert.deepEqual(info.movies,[{index:1,scene:'sea',length:6}]);
  assert.deepEqual(info.books,[{index:1,scene:'winter',length:6,title:'Секретный подарок'}]);
  assert.doesNotMatch(JSON.stringify(info),/local|secret|voice|strokes|drawing/);
  assert.deepEqual(listing({books:[{pages:[]}]},[actor]).movies,[]);
  assert.equal(listing({books:[{pages:[...pages.slice(0,5),{...actor,phrase:5}]}]}).books[0].title,'Наши приключения');
});

test('A rotating wall poster, earned decorations and movable books follow the current local shelf',async()=>{
  const hook=registerHooks({resolve(id,ctx,next){
    if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.js',import.meta.url).href};
    return next(id,ctx);
  }});
  const dom=new JSDOM('<body/>',{url:'https://bukwosha.ru/kot/'});
  const w=dom.window;
  const motion={matches:false};
  w.matchMedia=()=>motion;
  w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){},clearRect(){}});
  Object.assign(globalThis,{window:w,document:w.document,localStorage:w.localStorage});
  try{
    const T=await import('three');
    const {createGarden}=await import('../src/garden.js');
    const {premiereDecor}=await import('../src/premiere-decor.js');
    const hall=new T.Group();
    const yard=createGarden(new T.Scene(),hall);
    yard.decorate({});
    const group=(parent,x,y,z)=>{
      const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
    };
    const shape=(g,c,x,y,z)=>group(g,x,y,z);
    const gallery=premiereDecor({hall,yard,group,box:shape,ball:shape});
    const find=name=>hall.getObjectByName(name);
    gallery.update({movies:[],books:[]},true);
    assert.equal(find('PremierePoster'),undefined);
    const album=listing({movies:[film,{scenes:[actor]}],books:[{pages:[{...actor,phrase:0}]}]});
    gallery.update(album,true);
    const movie=find('PremierePoster');
    assert.equal(movie.userData.interactive,'premiere:0');
    gallery.tick(9);
    assert.equal(movie.userData.interactive,'premiere:1');
    motion.matches=true;
    gallery.tick(9);
    assert.equal(movie.userData.interactive,'premiere:1');
    assert.equal(find('MyBook0').parent,yard.shelf);
    assert.equal(find('MyBook0').userData.interactive,'myBook:0');
    assert.equal(yard.shelf.visible,true);
    for(const id of ['MyBook0','DirectorCamera','AuthorQuill','EditingStar']){
      const obj=find(id);
      assert.equal(obj.visible,true);
      assert.ok(obj.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite));
    }
    gallery.update({movies:album.movies.slice(1),books:[]},true);
    for(const id of ['MyBook0','AuthorQuill','EditingStar'])assert.equal(find(id).visible,false);
    assert.equal(yard.shelf.visible,false);
    gallery.update({movies:[],books:[]},true);
    assert.equal(find('CreativeAwards').visible,false);
    assert.equal(movie.visible,false);
  }finally{
    hook.deregister();w.close();
    for(const k of ['window','document','localStorage'])delete globalThis[k];
  }
});

test('The TV mounts only when opened and resumes the room on close, scoped to one profile',()=>{
  const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'https://bukwosha.ru/kot/'});
  const w=dom.window;
  const dialog=w.document.querySelector('#homeCinema');
  Object.assign(globalThis,{window:w,document:w.document,localStorage:w.localStorage});
  dialog.showModal=()=>{dialog.open=true};
  dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new w.Event('close'))};
  const calls=[];
  const player=()=>dialog.querySelector('iframe');
  const release=()=>w.document.querySelector('#scene-canvas').dispatchEvent(new w.Event('touchend',{cancelable:true}));
  try {
    localStorage.setItem('bukwosha_album_v1_1',JSON.stringify({movies:[film]}));
    const tv=homeCinema({
      screen:{image:{getContext:()=>null}},
      ready:()=>!dialog.open,muted:()=>true,
      openRoom:()=>calls.push('pause'),closeRoom:done=>calls.push(done?'bravo':'resume'),invite:()=>calls.push('invite')
    });
    assert.equal(tv.premiere(),false);
    assert.ok(release());
    tv.show();
    assert.equal(release(),false);
    assert.equal(player(),null);
    assert.equal(new URL(dialog.querySelector('.tv-set a').href).pathname,'/teatr/');
    dialog.close();
    assert.ok(release());
    localStorage.setItem('bukwosha_album_v1',JSON.stringify({movies:[film]}));
    w.dispatchEvent(new w.StorageEvent('storage',{key:'bukwosha_album_v1'}));
    assert.equal(tv.premiere(),true);
    assert.equal(tv.premiere(),false);
    assert.equal(player(),null);
    tv.show();
    assert.equal(player().getAttribute('src'),'/teatr/?cinema=1&embed=1&muted=1');
    assert.match(player().getAttribute('allow'),/microphone 'none'/);
    w.dispatchEvent(new w.StorageEvent('storage',{key:'bukwosha_album_v1_1'}));
    assert.ok(player());
    w.dispatchEvent(new w.StorageEvent('storage',{key:'bukwosha_album_v1'}));
    assert.equal(player(),null);
    assert.deepEqual(calls,['pause','resume','invite','pause','resume']);
    const menu=document.querySelector('#album');
    menu.close=()=>{menu.open=false};
    menu.open=true;
    tv.shelf(menu);
    localStorage.setItem('bukwosha_album_v1',JSON.stringify({movies:[film,film],books:[{pages:[{...actor,phrase:0}]}]}));
    w.dispatchEvent(new w.StorageEvent('storage',{key:'bukwosha_album_v1'}));
    assert.equal(menu.querySelector('.personal-books button').textContent,'Дом для звезды');
    menu.querySelector('.personal-movies button:nth-child(2)').click();
    assert.equal(menu.open,false);
    assert.equal(player().getAttribute('src'),'/teatr/?cinema=1&embed=1&muted=1&shelf=1');
    const signal=(event,index=1,origin=w.location.origin,source=player().contentWindow)=>{
      w.dispatchEvent(new w.MessageEvent('message',{source,origin,data:{type:'bukwosha-cinema',event,index}}));
    };
    const caption=()=>dialog.querySelector('p').textContent;
    const initial=caption();
    signal('play',1,'https://different.example');
    signal('play',1,w.location.origin,w);
    signal('end');
    signal('play',-1);
    assert.equal(caption(),initial);
    signal('play');assert.match(caption(),/Смотрим/);
    signal('end',0);assert.match(caption(),/Смотрим/);
    signal('stop');assert.match(caption(),/ещё/);
    signal('end');assert.doesNotMatch(caption(),/Браво/);
    signal('play');signal('end');assert.match(caption(),/Браво/);
    dialog.close();
    assert.equal(calls.at(-1),'bravo');
    localStorage.removeItem('bukwosha_album_v1');
    w.dispatchEvent(new w.StorageEvent('storage',{key:'bukwosha_album_v1'}));
    assert.ok(menu.querySelector('.premiere-shelf').hidden);
    assert.equal(menu.querySelector('.personal-books'),null);
    assert.equal(tv.premiere(),false);
  } finally {
    w.close();
    for(const k of ['window','document','localStorage'])delete globalThis[k];
  }
});
