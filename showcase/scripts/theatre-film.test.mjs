import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cast,point,track,sample,premiere,story,movement,otherActor,validFilm,readLibrary,duration} from '../src/scripts/theatre-film.js';

test('six prompts have unique stories, valid distinct actors and do not share mutable paths',()=>{
  const films=Array.from({length:6},(_,i)=>premiere(i));
  assert.equal(new Set(films.map(f=>story(f)[0])).size,6);
  assert.ok(films.every(validFilm));
  assert.equal(new Set(films.flatMap(f=>f.actors)).size,Object.keys(cast).length);
  for(const f of films) for(const i of [0,1]){
    const next=otherActor(f.actors,i);
    assert.ok(Object.hasOwn(cast,next));
    assert.ok(!f.actors.includes(next));
  }
  films[0].paths[0][0][0]=42;
  assert.ok(validFilm(premiere()));
});
test('distance sampling works for duplicate and long paths, clamps points inside the stage',()=>{
  assert.deepEqual(point(-12,999),[120,478]);
  assert.deepEqual(point(2000,0),[840,122]);
  assert.deepEqual(sample([[1,1],[1,1],[5,1],[5,1]],3),[[1,1],[3,1],[5,1]]);
  assert.deepEqual(sample([[1,1],[1,1]],2),[[1,1],[1,1]]);
  const pts=Array.from({length:250},(_,x)=>point(x+198,404-Math.sin(x)*100));
  const result=track(pts);
  assert.equal(result.length,42);
  assert.deepEqual(result[0],pts[0]);
  assert.deepEqual(result.at(-1),pts.at(-1));
});
test('actors reach their chosen targets and return home at the exact loop boundary',()=>{
  for(let i=0;i<6;i++)premiere(i).paths.forEach((path,role)=>{
    const start=movement(path,role,0);
    assert.deepEqual(start,movement(path,role,duration));
    const {x,y}=movement(path,role,3);
    assert.deepEqual([Math.round(x),Math.round(y)],path.at(-1));
    for(let n=0;n<60;n++){
      const frame=movement(path,role,n/10);
      assert.ok(frame.x>=120 && frame.x<=840 && frame.y>=110 && frame.y<=478);
    }
  });
});
test('a malformed or unavailable shelf cannot be overwritten by a silent reset',()=>{
  const local=value=>readLibrary({getItem:()=>value},'profile');
  assert.deepEqual(local(null),[]);
  assert.deepEqual(local(JSON.stringify([premiere(4)])),[premiere(4)]);
  assert.equal(local('broken'),null);
  assert.equal(local(JSON.stringify(Array(5).fill(premiere()))),null);
  for(const p of [{scene:'__proto__'},{actors:['cat','cat']},{idea:55},{paths:[null,[]]},{effect:'unknown'}]){
    assert.equal(local(JSON.stringify([{...premiere(),...p}])),null);
  }
  assert.equal(readLibrary({getItem(){throw Error('disabled');}},'a'),null);
});
