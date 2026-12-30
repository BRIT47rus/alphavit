import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validDrawing,drawActor} from '../src/scripts/theatre-drawing.js';

const star={eyes:true,paws:true,move:'dance',lines:[[3,1,25,25,134,212,222,25,25,25],[0,2,35,66]]};
const point=[0,0,0,0];
const stroke=[5,2,...Array(256).fill(255)];
const clone=lines=>({...star,lines});

test('drawings contain bounded integers and whitelisted visual choices only',()=>{
  assert.equal(validDrawing(star),true);
  assert.equal(validDrawing({...star,eyes:false,paws:false,move:'jump'}),true);
  assert.equal(validDrawing(clone([point])),true);
  for(const d of [null,undefined,0,[],false,'star',{},Object.create(star),
    {...star,path:'data:image/png;base64,abc'},{...star,eyes:1},{...star,paws:null},
    {...star,move:'toString'},{...star,move:['walk']},{...star,move:'jump()'},clone({}),clone(null),clone([]),clone([null]),
    clone([[]]),clone([[0,0,44]]),clone([[0,0,0,0,1]]),clone([[0,1,'0',42]]),
    clone([[6,0,36,49]]),clone([[1,3,36,49]]),clone([[0,0,1,NaN]]),clone([[0,0,-1,88]]),
    clone([[1,2,48.5,50]]),clone([[1,2,42,256]]),clone([[1,2,,5]]),clone(Array(3))
  ])assert.equal(validDrawing(d),false);
});

test('64 lines, 128 points per line and 1024 points for the whole character are independent limits',()=>{
  assert.equal(validDrawing(clone(Array(64).fill(point))),true);
  assert.equal(validDrawing(clone(Array(65).fill(point))),false);
  assert.equal(validDrawing(clone([stroke])),true);
  assert.equal(validDrawing(clone([[...stroke,88,44]])),false);
  const max=Array(8).fill(stroke);
  assert.equal(validDrawing(clone(max)),true);
  assert.equal(validDrawing(clone([...max,point])),false);
  assert.ok(JSON.stringify(clone(max)).length<9000);
});

function commands(d,t=0,motion=1,facing=1){
  const events=[];
  const ctx=Object.fromEntries(['save','restore','beginPath','stroke','fill','moveTo','lineTo',
    'quadraticCurveTo','ellipse','translate','rotate','scale'].map(op=>[op,(...args)=>{
      assert.ok(args.every(Number.isFinite));
      events.push([op,...args]);
    }]));
  drawActor(ctx,d,t,motion,facing);
  return events;
}
test('stage rendering is deterministic, honours both sides and leaves drawings and canvas state intact',()=>{
  const copy=JSON.stringify(star);
  assert.deepEqual(commands(null),[]);
  assert.deepEqual(commands(clone([])),[]);
  for(const move of ['walk','jump','dance']){
    const d={...star,move};
    const frame=commands(d,.3);
    assert.deepEqual(frame,commands(d,.3));
    assert.notDeepEqual(frame,commands(d,.45));
    assert.notDeepEqual(frame,commands(d,.3,1,-1));
    assert.notDeepEqual(frame,commands({...d,paws:false},.3));
    assert.notDeepEqual(frame,commands({...d,eyes:false},.3));
    assert.equal(frame.filter(a=>a[0]==='save').length,frame.filter(a=>a[0]==='restore').length);
    assert.equal(frame[0][0],'save');
    assert.equal(frame.at(-1)[0],'restore');
  }
  assert.equal(JSON.stringify(star),copy);
  assert.ok(commands(clone([point])).length>0);
});
