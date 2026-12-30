import {test} from 'node:test';
import assert from 'node:assert/strict';
import {storyPaths,storyProps} from '../src/scripts/theatre-story.js';
import {premiere,validFilm,movement,sample,duration} from '../src/scripts/theatre-film.js';

test('all story pages produce editable tracks with a clear stage for the props',()=>{
  const poses=new Set();
  for(let phrase=0;phrase<12;phrase++){
    const paths=storyPaths(phrase);
    poses.add(JSON.stringify(paths));
    assert.ok(validFilm({...premiere(),paths,phrase}));
    const tracks=paths.map(path=>sample(path,90));
    for(let i=0;i<=duration*24;i++){
      const [a,b]=tracks.map((path,index)=>movement(path,index,i/24));
      assert.ok(b.x-a.x>240);
      assert.ok(a.y<=404&&b.y<=404);
    }
    paths[0][1][0]=-1;
    assert.ok(storyPaths(phrase)[0][1][0]>0);
  }
  assert.equal(poses.size,12);
  for(const n of [null,'3',-1,12,1.5,NaN])assert.throws(()=>storyPaths(n),RangeError);
});

// Keep the test independent of a native canvas implementation. Replay the same
// frame after unrelated seeks and compare its ordered vector commands.
test('props seek deterministically, keep finite coordinates and restore the stage',()=>{
  const old=globalThis.Path2D;
  globalThis.Path2D=class {constructor(path){this.path=path;}};
  try{
    function render(phrase,t){
      const commands=[];
      const stack=[];
      const ctx=new Proxy({globalAlpha:1},{
        get(target,key){
          if(key in target)return target[key];
          return (...args)=>{
            for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),key);
            if(key==='save')stack.push(target.globalAlpha);
            if(key==='restore'){assert.ok(stack.length);target.globalAlpha=stack.pop();}
            commands.push([key,...args]);
            if(key.endsWith('Gradient'))return {addColorStop(){}};
          };
        }
      });
      const heroes=storyPaths(phrase).map((path,id)=>movement(sample(path,90),id,t));
      for(const front of [false,true]){
        storyProps(ctx,phrase,t,heroes,front);
        assert.equal(stack.length,0);
        assert.equal(ctx.globalAlpha,1);
      }
      return commands;
    }
    const results=[];
    for(let page=0;page<12;page++){
      const first=render(page,2.77);
      assert.notDeepEqual(first,render(page,0));
      for(const t of [.4,1.3,1.8,3.8,4.7,5.6,6])render(page,t);
      results.push(first);
    }
    for(let i=11;i>=0;i--)assert.deepEqual(render(i,2.77),results[i]);
  }finally{
    if(old===undefined)delete globalThis.Path2D;
    else globalThis.Path2D=old;
  }
});
