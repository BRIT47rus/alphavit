import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const root=new URL('../../catroom3d/',import.meta.url);
const html=readFileSync(new URL('../src/pages/multfilmy/index.html',import.meta.url),'utf8');

test('Все шесть героев имеют позы для 3D и соответствующие прозрачные листы для 2.5D',()=>{
  const {window}=new JSDOM(html);
  const buttons=window.document.querySelectorAll('.theatre-cast button');
  const files=new Set();
  for(const item of buttons){
    const src=item.querySelector('img').getAttribute('src');
    const id=src.match(/^\/kot\/assets\/reader\/cast\/(\w+)\.webp$/)[1];
    const glb=readFileSync(new URL('assets/models/cast/'+id+'.glb',root));
    assert.equal(glb.toString('ascii',0,4),'glTF');
    const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    for(const clip of ['Idle','Hello','Jump','Joy','Catch']){
      assert.ok(model.animations.some(c=>c.name===clip),id+' / '+clip);
    }
    const webp=readFileSync(new URL('assets/reader/cast/'+id+'-play.webp',root));
    assert.equal(webp.toString('ascii',8,16),'WEBPVP8X');
    assert.equal(webp.readUIntLE(24,3)+1,232*12);
    assert.equal(webp.readUIntLE(27,3)+1,232*4);
    files.add(id);
  }
  assert.equal(files.size,6);
  window.close();
});

test('Экономия трафика, быстрая смена героя и неподвижная фаза мяча',async t=>{
  const {window}=new JSDOM(html,{url:'https://bukwosha.ru/multfilmy/'});
  const requests=[];
  const overrides={
    window,document:window.document,matchMedia:()=>({matches:true,addEventListener(){}}),
    navigator:{connection:{saveData:true}},
    Image:class { decode(){return new Promise(done=>requests.push({src:this.src,done}))} }
  };
  for(const [key,value] of Object.entries(overrides)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]});
  }
  t.after(()=>window.close());
  await import(new URL('src/theatre.js',root));
  assert.equal(requests.length,0);
  const q=s=>window.document.querySelector(s);
  q('[data-friend=hare]').click();
  q('[data-friend=pup]').click();
  q('[data-clip=Catch]').click();
  assert.equal(requests.length,3);
  assert.match(requests[2].src,/Bublik-play\.webp$/);
  for(const req of requests.reverse())req.done();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(q('.theatre-name').textContent,'Бублик');
  assert.equal(q('.theatre-hero').hasAttribute('aria-busy'),false);
  assert.equal(q('.theatre-hero canvas'),null);
  const sheet=q('.theatre-sprite');
  assert.match(sheet.style.backgroundImage,/Bublik-play/);
  assert.match(sheet.style.backgroundPosition,/ 33\./);
  assert.equal(sheet.hidden,false);
});
