import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movieGif } from '../src/scripts/theatre-gif.js';

// No native canvas or DOM library needed. Every frame still goes through the
// production quantizer, changed rectangle detector and GIF stream writer.
function canvasStub(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'document');
  t.after(()=>{
    if (descriptor) Object.defineProperty(globalThis,'document',descriptor);
    else delete globalThis.document;
  });
  const canvas = {
    getContext(type) { assert.equal(type,'2d'); return ctx; },
  };
  const ctx = {
    canvas, data:new Uint8ClampedArray(560*350*4), depth:0, transforms:0,
    save() { this.depth++; },
    restore() { this.depth--; },
    setTransform(...args) {
      this.transforms++;
      assert.deepEqual(args,[560/960,0,0,350/600,0,0]);
    },
    getImageData() { return this; },
  };
  globalThis.document = {createElement(tag){assert.equal(tag,'canvas');return canvas;}};
  return ctx;
}

function readMovie(bytes) {
  const word = i => bytes.readUInt16LE(i);
  assert.equal(bytes.toString('ascii',0,6),'GIF89a');
  assert.deepEqual([word(6),word(8)],[560,350]);
  assert.equal(bytes[10] & 0x87,0x87);
  let i = 13+256*3;
  assert.equal(bytes.toString('ascii',i+3,i+14),'NETSCAPE2.0');
  assert.deepEqual([...bytes.subarray(i+14,i+19)],[3,1,0,0,0]); // repeat forever
  i += 19;
  const frames = [];
  while (bytes[i]===0x21) {
    assert.equal(bytes[i+1],0xf9);
    assert.equal(bytes[i+3],5); // leave previous frame in place, allow transparency
    assert.equal(word(i+4),10);
    assert.equal(bytes[i+8],0x2c);
    frames.push([word(i+9),word(i+11),word(i+13),word(i+15)]);
    assert.equal(bytes[i+18],8);
    i += 19;
    assert.ok(bytes[i]);
    while (bytes[i]) i += 1+bytes[i];
    i++;
  }
  assert.equal(i,bytes.length-1);
  assert.equal(bytes[i],0x3b);
  return frames;
}

test('GIF is a looping six-second movie, with tight crops even for still frames',async t=>{
  const ctx = canvasStub(t);
  const progress = [];
  let count = 0;
  const gif = await movieGif((c,time)=>{
    assert.equal(c,ctx);
    assert.equal(time,count/10);
    assert.equal(c.depth,1);
    // Two new colours arrive late, after the first frame's uniform backdrop.
    if (count===1) c.data.set([250,120,0,255],(350*560-1)*4);
    if (count===2) c.data.set([50,10,220,255],(50*560+260)*4);
    count++;
  },{onProgress:p=>progress.push(p)});
  assert.equal(gif.type,'image/gif');
  assert.equal(count,60);
  assert.equal(ctx.transforms,count);
  assert.equal(ctx.depth,0);
  assert.equal(ctx.canvas.width,0);
  assert.deepEqual(progress,Array.from({length:61},(_,i)=>i/60));
  const frames = readMovie(Buffer.from(await gif.arrayBuffer()));
  assert.equal(frames.length,60);
  assert.deepEqual(frames.slice(0,4),[
    [0,0,560,350],[559,349,1,1],[260,50,1,1],[0,0,1,1],
  ]);
  assert.ok(gif.size<16000);
});

test('export yields to cancellation and drops its canvas without rendering extra frames',async t=>{
  const ctx = canvasStub(t);
  const controller = new AbortController();
  let count = 0;
  await assert.rejects(movieGif(()=>{count++;},{
    signal:controller.signal,
    onProgress:p=>{if (p===1/60) setTimeout(()=>controller.abort(),0);},
  }),{name:'AbortError'});
  assert.equal(count,1);
  assert.equal(ctx.canvas.width,0);
  await assert.rejects(movieGif(()=>{count++;},{signal:controller.signal}),{name:'AbortError'});
  assert.equal(count,1);
});

test('drawing failures do not return a truncated file or retain a canvas',async t=>{
  const ctx = canvasStub(t);
  await assert.rejects(movieGif(()=>{throw Error('No scenery');}),/No scenery/);
  assert.equal(ctx.depth,0);
  assert.equal(ctx.canvas.width,0);
});
