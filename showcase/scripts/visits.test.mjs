import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {startVisits, visitArea} from '../src/scripts/visits.js';
import {loadContent, renderContent, validMaterial} from '../src/scripts/public-content.js';
import {studioPage} from './studio-page.mjs';
import {readFileSync} from 'node:fs';

const tick = () => new Promise(resolve=>setImmediate(resolve));
const read = f => readFileSync(new URL('../src/pages/'+f+'.html',import.meta.url),'utf8');
function browser(t, url, html='<main></main>') {
  const {window:w} = new JSDOM(html,{url:'https://bukwosha.ru'+url,pretendToBeVisual:true});
  t.after(()=>w.close());
  const calls=[];
  w.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,status:204};};
  return {w,calls,doc:w.document};
}

test('only public area labels are used, never search text, account settings or personal pages',()=>{
  for(const path of ['/privacy/','/subscription/','/poisk/','/kniga-na-pamyat/','/auth/status.php','/upravlenie/','/skazki/moya-kniga/','/dz/']) {
    assert.equal(visitArea(path),null,path);
  }
  assert.equal(visitArea('/en/igry/'),'games');
  for (const path of ['/skazki/s-imenem/','/pechat/moya-azbuka/','/pechat/diplomy/']) assert.equal(visitArea(path),null);
  assert.equal(visitArea('/skazki/po-slogam/repka/'),'tales');
  assert.equal(visitArea('/priklyucheniya/'),'garden');
  assert.equal(visitArea('/kot/'),'cat');
});
test('one active browser signal, delayed task state and no signals in a hidden tab',async t=>{
  const {w,calls,doc}=browser(t,'/roditelyam/?input=never#personal');
  let timer;
  w.setTimeout=fn=>{timer=fn;return 1;};
  w.clearTimeout=()=>{timer=undefined;};
  t.mock.method(Date, 'now',()=>1800000000000);
  startVisits(w,{presence:true,authenticated:true,csrf:'example'});
  await tick();
  const first=calls[0];
  assert.equal(first.url,'/auth/presence.php');
  const data=JSON.parse(first.options.body);
  assert.match(data.visitor,/^[a-f0-9]{32}$/);
  assert.deepEqual(data,{visitor:data.visitor,area:'parents',activity:'view'});
  assert.equal(first.options.headers['X-Bukwosha-CSRF'],'example');
  assert.equal(first.options.referrerPolicy,'origin');
  doc.dispatchEvent(new w.Event('family:progress'));
  await tick();
  assert.equal(calls.length,1);
  Date.now.mock.mockImplementation(()=>1800000006000);
  await timer();
  const next=JSON.parse(calls[1].options.body);
  assert.deepEqual(next,{...data,activity:'progress'});
  Object.defineProperty(doc,'hidden',{value:true,configurable:true});
  doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(timer,undefined);
  doc.dispatchEvent(new w.Event('family:progress'));
  assert.equal(calls.length,2);
});
test('off switch, privacy preferences and opt-out all prevent visits',async t=>{
  for (const choice of ['account','doNotTrack','globalPrivacyControl','browser','offline']) {
    const {w,calls}=browser(t,'/');
    if(choice==='browser') w.localStorage.setItem('bukwosha_presence_off','1');
    if(choice==='doNotTrack') Object.defineProperty(w.navigator,choice,{value:'1'});
    if(choice==='globalPrivacyControl') Object.defineProperty(w.navigator,choice,{value:true});
    if(choice==='offline') Object.defineProperty(w.navigator,'onLine',{value:false});
    startVisits(w,{presence:choice!=='account'});
    await tick();
    assert.equal(calls.length,0);
    assert.equal(w.localStorage.getItem('bukwosha_presence_window'),null);
  }
  const {w,doc,calls}=browser(t,'/privacy/',read('privacy'));
  startVisits(w,{presence:true});
  const button=doc.querySelector('[data-visit-preference] button');
  button.click();
  assert.equal(w.localStorage.getItem('bukwosha_presence_off'),'1');
  button.click();
  assert.equal(w.localStorage.getItem('bukwosha_presence_off'),null);
  assert.equal(calls.length,0);
});
const item={slot:'council',title:'Открываем книжку',body:'Найдите на странице две буквы.','href':'/skazki/','cta':'К сказкам'};
test('published text is scoped to its page, missing server preserves original ideas',async t=>{
  const {doc,w}=browser(t,'/sovet-roditeley/',read('sovet-roditeley'));
  const root=doc.querySelector('[data-public-content]');
  const idea=doc.querySelector('[data-seed="reading"] h2');
  const original=idea.textContent;
  w.fetch=async()=>{throw Error('offline');};
  await loadContent(doc);
  assert.ok(root.hidden);
  assert.equal(idea.textContent,original);
  const change={...item,title:'Один слог',slot:'reading',href:'',cta:''};
  w.fetch=async (url,opts)=>{
    assert.equal(url,'/auth/content.php?slot=council');
    assert.equal(opts.credentials,'omit');
    return {ok:true,json:async()=>({items:[item,change,{...item,slot:'home'}]})};
  };
  await loadContent(doc);
  assert.equal(idea.textContent,change.title);
  assert.equal(doc.querySelector('[data-seed="reading"] .council-idea a'),null);
  assert.equal(root.querySelectorAll('article').length,1);
  assert.equal(root.querySelector('a').getAttribute('href'),item.href);
  renderContent(root,[]);
  assert.ok(root.hidden);
  for (const href of ['//example.org/','/auth/logout/','/payment/','/upravlenie/','/igry/?x','/igry/../','javascript:void(0)']) {
    assert.equal(validMaterial({...item,href}),false);
  }
  assert.equal(validMaterial({...item,title:'<b>Книга</b>'}),false);
});
test('static office has no visitor data or counters, three originals and escaped title suggestions',t=>{
  const source=studioPage(read('upravlenie'),read('sovet-roditeley'),[['/igry/','Игры"><p id="extra">'],['/en/','English']]);
  const {doc}=browser(t,'/upravlenie/',source);
  assert.equal(doc.querySelector('#extra'),null);
  assert.equal(doc.querySelectorAll('#studio-links option').length,1);
  assert.equal(JSON.parse(doc.querySelector('#studio-seeds').textContent).length,3);
  assert.match(doc.querySelector('meta[name=robots]').content,/noindex/);
  assert.doesNotMatch(source,/mc\.yandex\.|account\.js|yandex\.ru\/ads|account_key/);
});
