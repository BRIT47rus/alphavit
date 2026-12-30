import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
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
      openRoom:()=>calls.push('pause'),closeRoom:()=>calls.push('resume'),invite:()=>calls.push('invite')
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
  } finally {
    w.close();
    for(const k of ['window','document','localStorage'])delete globalThis[k];
  }
});
