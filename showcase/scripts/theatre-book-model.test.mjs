import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookAccess,copyBook,cover,editBook,firstBook,maxPages,sentence,validBook,newStory,titles
} from '../src/scripts/theatre-book-model.js';

test('new story carries only the actors and scene allowed for this family',()=>{
  const sea=firstBook('?scene=sea&left=fox&right=owl&name=ignored');
  assert.equal(cover(sea).duo,'Лисёнок и Совёнок');
  assert.equal(cover(sea).title,'Дом для звезды');
  assert.equal(sentence(sea.pages[0]),'Лисёнок и Совёнок нашли звёздочку.');
  assert.deepEqual(sea.pages,[0,1,2].map(phrase=>({scene:'sea',actors:['fox','owl'],phrase})));
  const locked=firstBook('?scene=winter&left=bear&right=panda');
  assert.deepEqual(locked,firstBook());
  const open=firstBook('?scene=winter&left=bear&right=panda',bookAccess({
    scenes:['winter','forest'],actors:['owl','bear','panda']
  }));
  assert.deepEqual(open.pages[1],{scene:'winter',actors:['bear','panda'],phrase:1});
  for(const query of ['?scene=toString&left=__proto__&right=constructor','?right=cat','?left=bunny&right=bunny']) {
    assert.ok(validBook(firstBook(query)));
  }
});

test('story edits leave prior pages intact and route all twelve phrases to readable text',()=>{
  const state={book:firstBook(),index:1};
  const texts=new Set();
  for(let i=0;i<12;i++){
    const next=editBook(state,'phrase',i);
    texts.add(sentence(next.book.pages[1]));
  }
  assert.equal(texts.size,12);
  for(const line of texts)assert.ok(line.length>6 && !line.includes('undefined'));
  const actor=editBook(state,'actor',0);
  assert.notDeepEqual(actor.book.pages[1].actors,state.book.pages[1].actors);
  assert.deepEqual(actor.book.pages[0],state.book.pages[0]);
  assert.deepEqual(state.book,firstBook());
  const next=editBook(state,'phrase',7);
  assert.equal(cover(next.book).title,'Наши приключения');
  assert.equal(editBook(state,'scene','winter'),state);
  assert.equal(editBook(state,'phrase',12),state);
  assert.equal(editBook(state,'move','1'),state);
});

test('order changes stay with the same page and keep one to six pages',()=>{
  const start={book:firstBook(),index:0};
  assert.equal(editBook(start,'move',-1),start);
  let current=editBook(start,'move',1);
  assert.equal(current.index,1);
  assert.deepEqual(current.book.pages[1],start.book.pages[0]);
  while(current.book.pages.length<maxPages)current=editBook(current,'add');
  assert.equal(current.book.pages.length,6);
  assert.equal(editBook(current,'add'),current);
  while(current.book.pages.length>1){
    current=editBook(current,'remove');
    assert.ok(current.book.pages[current.index]);
  }
  assert.equal(editBook(current,'remove'),current);
  assert.deepEqual(start.book,firstBook());
});

test('four suggested plots use the selected setting and pair and start a fresh three-page book',()=>{
  const original=firstBook('?scene=sea&left=fox&right=owl');
  titles.forEach((title,i)=>{
    const book=newStory(original.pages[2],i,bookAccess());
    assert.ok(validBook(book));
    assert.deepEqual(book.pages.map(p=>p.phrase),[i*3,i*3+1,i*3+2]);
    assert.ok(book.pages.every(p=>p.scene==='sea' && p.actors.join(',')==='fox,owl'));
    assert.equal(cover(book).title,title);
  });
  assert.equal(original.pages[2].phrase,2);
});

test('past scenes stay readable when access changes, but cannot be copied to new pages',()=>{
  const original=firstBook('?scene=winter&left=bear&right=panda',bookAccess({scenes:['winter'],actors:['bear','panda']}));
  const next=editBook({book:original,index:1},'add');
  assert.deepEqual(next.book.pages[1],original.pages[1]);
  assert.deepEqual(next.book.pages[2],{scene:'forest',actors:['cat','bunny'],phrase:2});
  assert.ok(validBook(next.book));
});

test('damaged saves are rejected and extra properties are never copied into a saved book',()=>{
  const seed=firstBook();
  assert.ok(!validBook({pages:Array(7).fill(seed.pages[0])}));
  for(const payload of [{phrase:12},{actors:['cat','cat']},{scene:'__proto__'},{actors:'xy'},{phrase:'1'}]){
    assert.ok(!validBook({pages:[{...seed.pages[0],...payload}]}));
  }
  const clean=copyBook({extra:1,pages:seed.pages.map(p=>({...p,extra:'ignored'}))});
  assert.deepEqual(clean,seed);
  clean.pages[0].actors[0]='test';
  assert.equal(seed.pages[0].actors[0],'cat');
});
