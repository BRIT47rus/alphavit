import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {startVisits} from '../src/scripts/visits.js';

const search=readFileSync(new URL('../src/scripts/search.js',import.meta.url),'utf8');
function page(t,path) {
  const {window:w}=new JSDOM('<form data-search-form><input data-search-input></form><p data-search-count></p><ul data-search-results></ul>',{
    url:'https://bukwosha.ru'+path,runScripts:'outside-only',pretendToBeVisual:true
  });
  t.after(()=>w.close());
  const doc=w.document;
  const calls=[];
  w.fetch=async (url,opt)=>{
    if (url==='/auth/learning.php') calls.push(opt);
    return {status:204};
  };
  const submit=q=>{
    doc.querySelector('input').value=q;
    doc.querySelector('form').requestSubmit();
  };
  const start=(presence=true)=>startVisits(w,{presence,authenticated:true,csrf:'private'});
  const data=doc.documentElement.dataset;
  w.BUKWOSHA_SEARCH={pages:[['/pechat/', 'Раскраски', 'Рисунки', 'Печать']]};
  return {w,calls,doc,data,start,submit};
}
test('search reports only a known topic on submission or first result, never drafts, tokens or a referrer',async t=>{
  const {w,calls,doc,start,submit}=page(t,'/poisk/?q=динозавры');
  w.eval(search);
  start();
  const field=doc.querySelector('input');
  field.value='Секрет 555555';
  field.dispatchEvent(new w.Event('input'));
  await new Promise(resolve=>w.setTimeout(resolve,200));
  assert.equal(calls.length,1);
  submit('Раскраски динозавры');
  submit('Секрет 555555');
  submit('Раскраски');
  submit('');
  assert.deepEqual(calls.map(c=>JSON.parse(c.body)),[
    {counter:'miss:all:dino'}, {counter:'partial:paint:dino'}, {counter:'miss:all:other'}, {counter:'search:found'}
  ]);
  for(const opt of calls){
    assert.equal(opt.credentials,'omit');
    assert.equal(opt.referrerPolicy,'no-referrer');
    assert.deepEqual(opt.headers,{'Content-Type':'application/json'});
  }
  assert.equal(w.localStorage.length,0);
});
test('late analytics, browser back and leaving an unsolved step are handled once',t=>{
  const {w,calls,doc,data,start}=page(t,'/skazki/moya-kniga/?lesson=1');
  data.lessonTask='words';
  start();
  doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(calls.length,0);
  w.dispatchEvent(new w.Event('pagehide'));
  w.dispatchEvent(new w.Event('pagehide'));
  w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));
  data.lessonDone='1';
  doc.dispatchEvent(new w.Event('lesson:credited'));
  doc.dispatchEvent(new w.Event('lesson:credited'));
  w.dispatchEvent(new w.Event('pagehide'));
  w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));
  w.dispatchEvent(new w.Event('pagehide'));
  assert.deepEqual(calls.map(c=>JSON.parse(c.body)),[{counter:'lesson:left:words'},{counter:'lesson:done:words'}]);
  assert.ok(calls.every(c=>c.keepalive && !c.headers['X-Bukwosha-CSRF']));
});
test('skips clicks outside a lesson, unrecognised values, opt-out and profile changes',t=>{
  for (const reason of ['off','setting','dnt','gpc','outside','invalid','changed','blocked']) {
    const {w,calls,doc,data,start}=page(t,'/skazki/moya-kniga/'+(reason==='outside'?'':'?lesson=1'));
    if (reason==='dnt') Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
    if (reason==='gpc') Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
    start(reason!=='off');
    data.lessonTask=reason==='invalid'?'unknown':'letters';
    doc.dispatchEvent(new w.Event('lesson:attempt'));
    if (reason==='changed') delete data.lessonTask;
    if (reason==='setting') w.localStorage.setItem('bukwosha_presence_off','1');
    if (reason==='blocked') Object.defineProperty(w,'localStorage',{get(){throw Error('disabled')}});
    w.dispatchEvent(new w.Event('pagehide'));
    assert.equal(calls.length,0,reason);
  }
  const {doc,w,start,data,calls}=page(t,'/poisk/');
  start();
  data.searchCounter='miss:book:secret';
  doc.dispatchEvent(new w.Event('search:submitted'));
  w.localStorage.setItem('bukwosha_presence_off','1');
  w.eval(search);
  doc.querySelector('input').value='Раскраски';
  doc.querySelector('form').requestSubmit();
  assert.equal(calls.length,0);
});
