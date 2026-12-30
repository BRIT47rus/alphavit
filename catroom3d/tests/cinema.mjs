import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {registerHooks} from 'node:module';
import {homeCinema,listing} from '../src/cinema.js';
import {shelfPrizes} from '../src/career-prizes.js';

const actor={scene:'sea',actors:['cat','owl'],effect:'hearts'};
const second={scene:'winter',actors:['panda','bear'],effect:'stars'};
const film={scenes:[actor,second],title:'local',narration:'voice'};

test('A profile can display three prizes, with a new one on each promotion',()=>{
  const alt={...actor,style:'stage',friend:'spark',friendSlot:0};
  const album=listing({movies:[{scenes:[alt,actor],brand:{title:'private'}}],books:[{pages:[{...actor,phrase:2}]}]});
  assert.doesNotMatch(JSON.stringify(album),/private/);
  assert.equal(album.movies[0].intro,true);
  assert.match(album.ticket,/stage-spark/);
  const collection=['DirectorCamera','EditingStar','AuthorQuill','Clapperboard','BrushPot','MiniStage','Firefly','MovieCup','Diploma'];
  for(let level=0;level<=6;level++){
    const {earned,onDisplay}=shelfPrizes(album,{v:1,level});
    assert.deepEqual(earned,collection.slice(0,level+3));
    assert.deepEqual(onDisplay,collection.slice(level,level+3));
  }
  const choice={level:5,items:['MovieCup','DirectorCamera','Firefly']};
  assert.deepEqual(shelfPrizes(album,{v:1,level:5},choice).onDisplay,choice.items);
  assert.deepEqual(shelfPrizes(album,{v:1,level:6},choice).onDisplay,collection.slice(-3));
  assert.deepEqual(shelfPrizes(album,{v:1,level:5},{level:5,items:['MovieCup','MovieCup','Diploma']}).onDisplay,['MovieCup']);
  for(const entry of [{v:2,level:3},{v:1,level:'5'},{v:1,level:-1},{v:1,level:7},null]){
    assert.deepEqual(shelfPrizes(album,entry,choice).earned,collection.slice(0,3));
  }
});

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
    const newShelf={...album,...shelfPrizes(album,{v:1,level:5})};
    gallery.update(newShelf,true);
    assert.equal(movie.userData.interactive,'premiere:1');
    assert.equal(find('MovieCup').visible,true);
    gallery.update({...album,...shelfPrizes(album)},true);
    assert.equal(find('MovieCup').visible,false);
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
    const empty=listing({});
    for(let level=6;level>=1;level--){
      const state=shelfPrizes(empty,{v:1,level});
      gallery.update({...empty,...state},true);
      assert.equal(find('CreativeAwards').visible,true);
      assert.equal(find('CreativeAwards').children.filter(g=>g.name&&g.visible).length,Math.min(3,level));
      for(const id of state.onDisplay){
        const obj=find(id);
        assert.ok(obj.visible&&obj.children.length>0);
        assert.ok(Math.abs(obj.position.x)<=.451);
      }
    }
    gallery.update(empty,true);
    assert.equal(find('CreativeAwards').visible,false);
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
    const key='bukwosha_director_v1';
    const data=JSON.stringify({v:1,level:6,brand:{title:'family-private'}});
    const refresh=key=>w.dispatchEvent(new w.StorageEvent('storage',{key}));
    localStorage.setItem(key+'_1',data);
    refresh(key+'_1');
    assert.equal(menu.querySelector('.career-prizes'),null);
    localStorage.setItem(key,data);
    refresh(key);
    const selected=()=>Array.from(menu.querySelectorAll('.career-prizes button[aria-pressed=true]'),b=>b.value);
    assert.deepEqual(selected(),['Firefly','MovieCup','Diploma']);
    menu.querySelector('.career-prizes button').click();
    assert.deepEqual(selected(),['Clapperboard','MovieCup','Diploma']);
    refresh(key);
    assert.deepEqual(selected(),['Clapperboard','MovieCup','Diploma']);
    assert.equal(localStorage.getItem(key),data);
    assert.doesNotMatch(menu.textContent,/family-private/);
    localStorage.removeItem(key);
    refresh(key);
    assert.equal(menu.querySelector('.career-prizes'),null);
  } finally {
    w.close();
    for(const k of ['window','document','localStorage'])delete globalThis[k];
  }
});
