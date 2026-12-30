import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanName, nameFrame, logo, studioIntro} from '../src/scripts/theatre-name.js';

test('name permits 1–14 Russian letters and one internal hyphen',()=>{
  for(const [input,expected] of [
    [' я ','Я'],['алЁнА','Алёна'],['е\u0308лка','Ёлка'],['МАША-ЛЁЛЯ','Маша-Лёля'],
    ['АННА‑мария','Анна-Мария'],['а'.repeat(14),'А'+'а'.repeat(13)],
    ['Ольга-Александра'.slice(0,15),'Ольга-Александр']
  ]){
    assert.equal(cleanName(input),expected);
    assert.equal(cleanName(expected),expected);
  }
  for(const bad of ['','  ',null,1,false,['А'],{},'blue','Машa','Маша-','-Оля',
    'Оля 2','<Ы>','Ира--Лена','Оля-Вера-Лиза','я'.repeat(15),'Ира\nВика',
    'Ир\u200bа','Л\u202eена','Аня / Мария','Аня@example.org','Лиза🙂']){
    assert.equal(cleanName(bad),'');
  }
});

// Check the public frame API without requiring real fonts or a native Canvas library.
test('posters, studio cards and movie playback can seek and restore their canvas state',()=>{
  const original=globalThis.Path2D;
  globalThis.Path2D=class {constructor(d){this.d=d;}};
  try{
    const trace=[],stack=[];
    const canvas=()=>({getContext:()=>context()});
    const context=()=>new Proxy({canvas:{ownerDocument:{createElement:canvas}},globalAlpha:1},{
      get(target,key){
        if(key in target)return target[key];
        return (...args)=>{
          for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
          if(key==='save')stack.push(target.globalAlpha);
          if(key==='restore'){assert.ok(stack.length);target.globalAlpha=stack.pop();}
          if(key==='measureText')return {width:75,actualBoundingBoxAscent:78,actualBoundingBoxDescent:2,
            actualBoundingBoxLeft:33,actualBoundingBoxRight:33};
          if(key.endsWith('Gradient'))return {addColorStop(){}};
          trace.push([key,...args.map(x=>typeof x==='object'?x.d??'layer':x)]);
        };
      }
    });
    const ctx=context();
    function collect(fn,...args){
      trace.length=0;
      fn(ctx,...args);
      assert.equal(ctx.globalAlpha,1);
      assert.equal(stack.length,0);
      return trace.slice();
    }
    const marks=['cat','star','planet','flower'];
    const tones=['sky','mint','lilac','peach'];
    const originals=marks.map((mark,i)=>{
      const brand={mark,tone:tones[i],title:'Мультики Маруси'};
      collect(logo,brand,27,34,16);
      collect(studioIntro,brand,0);
      const intro=collect(studioIntro,brand,1.8);
      assert.ok(intro.some(c=>c[0]==='fillText'&&c[1]===brand.title));
      return JSON.stringify(collect(logo,brand,160,130,200));
    });
    assert.equal(new Set(originals).size,marks.length);
    // Warm up the cached scenery before comparing the drawing operations.
    collect(nameFrame,'Ёж',0);
    const first=collect(nameFrame,'Маша-Лёля',10.6);
    const labels=first.filter(c=>c[0]==='fillText').map(c=>c[1]);
    assert.equal(labels.reverse().join(''),'МАШАЛЁЛЯ'); // The hyphen uses its own rounded shape.
    for(const n of ['Я','Юля','Ёлка','Александра','Ольга-Александр']){
      for(const t of [0,.83,1.2,2.1,3.8,5.75,6.6,7.4,8.35,9.3,12])collect(nameFrame,n,t);
    }
    assert.deepEqual(first,collect(nameFrame,'Маша-Лёля',10.6));
    assert.deepEqual(collect(nameFrame,'<script>',8),collect(nameFrame,'',8));
  }finally{
    if(original===undefined)delete globalThis.Path2D;
    else globalThis.Path2D=original;
  }
});
