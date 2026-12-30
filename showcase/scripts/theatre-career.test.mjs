import test from 'node:test';
import assert from 'node:assert/strict';
import {brandOf,career,readCareer,updateCareer,currentGoal} from '../src/scripts/theatre-career.js';
import {cloudAlbum,validAlbum} from '../src/scripts/theatre-album.js';
import {firstBook} from '../src/scripts/theatre-book-model.js';
import {premiere,validFilm,roleLabel} from '../src/scripts/theatre-film.js';
import {totalTime} from '../src/scripts/theatre-media.js';

const brand={title:'Весёлый Ёж',mark:'flower',tone:'sky'};
const drawing={lines:[[2,1,6,9,65,21]],eyes:true,paws:false,move:'jump'};
const movie={transition:'fade',scenes:[premiere()],music:false,sfx:true};
const edited={...movie,scenes:[premiere(1),premiere(2)]};
const book=firstBook();

test('six milestones survive freeing album slots, with an alternate route when name films are off',()=>{
  let state=career(null);
  assert.equal(state.level,0);
  state=career(state,{movies:[movie]});assert.equal(state.level,1);
  state=career(state,{},'drawing');assert.equal(state.level,2);
  state=career(state,{books:[book]});assert.equal(state.level,3);
  state=career(state,{movies:[movie,edited]});assert.equal(state.level,4);
  assert.match(currentGoal(state),/именной/);
  assert.equal(career(state,{books:[book,book,book]}).level,5);
  state=career(state,{},'namefilm');assert.equal(state.level,5);
  state=career(state,{movies:[movie,edited,movie],books:[book,book]});
  assert.equal(career(state,{movies:[],books:[]}).level,6);
  assert.match(currentGoal(state),/диплом/);
  assert.equal(career(null,{movies:[{scenes:[premiere(0),premiere(1),premiere(2)]}]}).level,2);
});

test('studio badge, favorites and progress are bounded, scoped to active local profile, and tolerate denied storage',t=>{
  const data=new Map([['bukwosha_family','2']]);
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{if(prev)Object.defineProperty(globalThis,'localStorage',prev);else delete globalThis.localStorage;});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  assert.equal(brandOf({...brand,title:'<script>'}),null);
  assert.equal(brandOf({...brand,mark:'constructor'}),null);
  assert.equal(brandOf({...brand,tone:'toString'}),null);
  assert.deepEqual(brandOf({...brand,title:' Весёлый   Ёж  ',name:'discard'}),brand);
  assert.equal(updateCareer('_2',{brand,event:'namefilm',favorites:[{},...Array(8).fill(drawing)]}).ok,true);
  assert.deepEqual(readCareer().brand,brand);assert.equal(readCareer().favorites.length,6);
  data.set('bukwosha_family','3');
  assert.equal(updateCareer('_2',{brand:null}).ok,false);
  assert.equal(readCareer().brand,null);assert.equal(readCareer().named,false);
  assert.equal(readCareer('_2').brand.title,brand.title);
  globalThis.localStorage.setItem=()=>{throw Error('quota');};
  assert.equal(updateCareer('_3',{brand}).ok,false);
  assert.equal(readCareer().brand,null);
});

test('cloud movies can carry only the predefined scene and friend, never artwork or studio titles',()=>{
  const scene={...premiere(),style:'stage',friend:'spark',friendSlot:0};
  assert.ok(validFilm(scene));assert.equal(roleLabel(scene,0),'Искорка');
  assert.equal(validFilm({...scene,drawing,drawSlot:0}),false);
  assert.equal(validFilm({...scene,style:'custom'}),false);
  assert.equal(validFilm({...scene,friend:'owl'}),false);
  const album={movies:[{...movie,scenes:[scene],brand,title:'title'},
    {...movie,scenes:[{...scene,drawing,drawSlot:1}]}],books:[]};
  assert.ok(validAlbum(album));
  assert.deepEqual(cloudAlbum(album),{movies:[{...movie,scenes:[scene]}],books:[]});
});

test('branded opening adds 2.4 seconds to movies and name clips, invalid or missing logos do not change playback',()=>{
  assert.equal(totalTime(movie),6);
  assert.equal(totalTime({...movie,brand}),8.4);
  assert.equal(totalTime({...edited,brand:{...brand,tone:'invalid'}}),12);
  assert.equal(totalTime({brand,nameFilm:'Анна',scenes:[]}),14.4);
});
