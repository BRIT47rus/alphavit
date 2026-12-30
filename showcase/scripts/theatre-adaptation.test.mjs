import test from 'node:test';
import assert from 'node:assert/strict';
import {adaptBook,asBook,demoCode,fromDemoCode} from '../src/scripts/theatre-adaptation.js';
import {firstBook,sentence} from '../src/scripts/theatre-book-model.js';
import {validAlbum,cloudAlbum,readLocal} from '../src/scripts/theatre-album.js';
import {validScene} from '../src/scripts/theatre-render.js';
import {totalTime} from '../src/scripts/theatre-media.js';

const book={pages:[
  ...firstBook().pages,
  ...[9,10,11].map(phrase=>({scene:'winter',actors:['panda','bear'],phrase}))
]};
const drawing={lines:[[0,1,25,25,134,212,222,25]],eyes:true,paws:true,move:'dance'};

test('six pages produce independent editable shots, with the original lines in order',()=>{
  const movie=adaptBook(book,true);
  assert.equal(totalTime(movie),36);
  assert.equal(movie.title,'Наши приключения');
  assert.equal(movie.music,true);
  assert.ok(movie.scenes.every(validScene));
  assert.deepEqual(asBook(movie.scenes),book);
  assert.deepEqual(movie.scenes.map(sentence),book.pages.map(sentence));
  const result=cloudAlbum({movies:[movie],books:[]});
  assert.deepEqual(asBook(result.movies[0].scenes),book);
  movie.scenes[0].actors[1]='fox';
  assert.equal(book.pages[0].actors[1],'bunny');
  assert.equal(asBook([{...movie.scenes[0],phrase:undefined}]),null);
  assert.equal(adaptBook({pages:[...book.pages,book.pages[0]]}),null);
  assert.equal(validAlbum({movies:[{...movie,scenes:[...movie.scenes,movie.scenes[1]]}],books:[]}),false);
});

test('drawn actors survive local reopening and stay out of both the cloud and the book',()=>{
  const drawn=adaptBook(book);
  Object.assign(drawn.scenes[0],{drawing,drawSlot:1});
  assert.match(sentence(drawn.scenes[0]),/и мой герой/);
  const a={movies:[drawn,adaptBook(firstBook())],books:[book]};
  assert.deepEqual(readLocal({getItem:()=>JSON.stringify(a)},''),a);
  assert.deepEqual(asBook(drawn.scenes),book);
  const safe=cloudAlbum(a);
  assert.ok(validAlbum(safe));
  assert.equal(safe.movies.length,1);
  assert.equal(safe.movies[0].scenes.length,3);
  assert.doesNotMatch(JSON.stringify(safe),/lines|drawing|drawSlot|dance/);
  for(const bad of [{drawSlot:2},{drawSlot:undefined},{drawing:null},{drawing:{...drawing,raw:'text'}},{phrase:'1'},{phrase:12}]){
    assert.equal(validScene({...drawn.scenes[0],...bad}),false);
  }
  assert.equal(validScene({...drawn.scenes[1],drawSlot:1}),false);
});
test('offline handoff can contain only stock scenery, actors, numbered phrases and a music flag',()=>{
  const code=demoCode({...book,title:'Private',voice:'Private',drawing},true);
  assert.match(code,/^[0-9ab]{25}$/);
  assert.deepEqual(fromDemoCode(code),{book,music:true});
  for(const invalid of ['','00000','1','1010f','1x100','10161',code+'0012',code+'#',null]){
    assert.equal(fromDemoCode(invalid),null);
  }
  assert.equal(demoCode({pages:[{...book.pages[0],phrase:'private'}]},true),'');
});
