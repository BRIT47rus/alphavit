import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, decide, unpack, startSync } from '../src/scripts/family-sync.js';
import { routeSteps } from '../src/scripts/lesson-route.js';
import { JSDOM } from 'jsdom';
import { week } from '../src/scripts/family-tools.js';
import { familyDays, medals, planDates } from '../src/scripts/family-milestones.js';

test('completed days in the personal plan sync and contribute to one family day across profiles', () => {
  const now=new Date(2027,0,1,0,45);
  const plan={start:'2026-12-30',days:[2,0,3,2,1,0,0],history:['2026-12-26','2026-12-27']};
  assert.deepEqual(planDates(plan,now),['2026-12-26','2026-12-27','2026-12-30','2027-01-01']);
  const input={bukwosha_weekplan_1:JSON.stringify(plan),bukwosha_treker:'{"Ё":"2027-01-01","А":"2026-12-25"}',
    bukwosha_daily_2:'{"days":{"2026-12-28":"game","2026-12-29":"letter"}}',petBirthday:'never',bukwosha_weekplan_4:'{}'};
  const data=collect({getItem:key=>input[key]});
  assert.equal(unpack(data,[]).bukwosha_weekplan_1,input.bukwosha_weekplan_1);
  assert.equal(Object.keys(data).length,3);
  assert.equal(familyDays(data,now),7);
  assert.equal(week(data,'_1',now).count,4);
  assert.equal(week(data,'',now).count,1);
  assert.deepEqual(medals(data,'_1',now).map(m=>m.earned),[false,false,false,false,true,true]);
  assert.deepEqual(medals(data,'',now).map(m=>m.earned),[true,false,false,false,false,true]);
  assert.deepEqual(medals(data,'_3',now).map(m=>m.earned),[false,false,false,false,false,true]);
});

test('each medal reflects saved results, including the first book, assisted words and past daily tasks',()=>{
  const data={shelf:'["/skazki/po-slogam/repka/"]',
    bukwosha_adventure_v1:'{"garden":{"results":["solo","helped","solo"]}}',
    bukwosha_daily:'{"days":{"2026-12-24":"letter","2026-12-26":"game","2026-12-27":"skazka"}}'};
  const awards=medals(data,'',new Date(2027,0,1));
  assert.deepEqual(awards.map(m=>m.earned),[false,true,true,true,false,false]);
  assert.ok(awards.every(m=>m.href.startsWith('/')&&m.current<=m.goal));
  assert.equal(medals({},'').some(m=>m.earned),false);
});

const letters = { bukwosha_treker: '{"А":null}' };
const remote = { bukwosha_treker: '{"Б":null}' };
const base = { owner: 'family1', revision: 1, base: JSON.stringify(letters) };

test('a v2 browser tab with the newest revision cannot overwrite a plan it never loaded',()=>{
  const key='bukwosha_weekplan_1';
  const plan=mark=>JSON.stringify({start:'2026-12-30',days:[mark,0,0,0,0,0,0],history:[]});
  const server={revision:1,data:{...letters,[key]:plan(2)}};
  assert.equal(decide('family1',base,{...letters,[key]:plan(0)},server),'ask');
  assert.equal(decide('family1',base,letters,server),'restore');
  assert.equal(decide('family1',base,{...letters,[key]:plan(2)},server),'same');
});

test('sync the very first partial word, hint or magic task without sending untouched gardens',()=>{
  const rows=[{garden:{part:1}},{garden:{helped:true}},{magic:{'chudo-kot':true}},{magic:{},garden:{part:0,helped:false,results:[]}}];
  const input=Object.fromEntries(rows.map((item,i)=>['bukwosha_adventure_v1'+(i?'_'+i:''),JSON.stringify(item)]));
  const data=collect({getItem:key=>input[key]});
  delete input.bukwosha_adventure_v1_3;
  assert.deepEqual(unpack(data,[]),input);
});

test('books, games and a goal round-trip by profile without titles, custom links or child data', () => {
  const path = '/skazki/po-slogam/repka/';
  const records = {
    shelf_1: JSON.stringify({[path]:'secret', '/priklyucheniya/#rostok':'secret', 'https://other.ru/':'secret'}),
    resume_1: JSON.stringify({path,index:4,title:'secret',more:'secret'}),
    petFav_2: '["memory","memory","/raskraski/","../x",null]',
    petBirthday: '"12-29"', resume_3: '{"path":"/skazki/../../privacy/","index":2}',
    bukwosha_goal_2:'5', bukwosha_goal_1:'44',
  };
  const snapshot = collect({getItem:key=>records[key]});
  assert.deepEqual(snapshot, {shelf_1:JSON.stringify([path,'/priklyucheniya/#rostok']),
    resume_1:JSON.stringify({path,index:4}),petFav_2:'["memory","coloring"]',bukwosha_goal_2:'5'});
  const local = unpack(snapshot,[{path,title:'Репка'}]);
  assert.deepEqual(JSON.parse(local.resume_1),{path,title:'Репка',index:4});
  assert.equal(JSON.parse(local.shelf_1)[path],'Репка');
  assert.deepEqual(collect({getItem:key=>local[key]}),snapshot);
  assert.throws(()=>unpack({resume:'{"path":"//other.ru/","index":0}'},[]));
});

test('rolling week counts distinct local dates, crosses New Year and keeps profiles apart', () => {
  const data = {
    bukwosha_treker:'{"Д":"2027-01-02","Е":"2026-12-27","И":null,"Л":"2026-12-26"}',
    bukwosha_daily:'{"days":{"2027-01-02":"letter","2026-12-31":"game"}}',
    bukwosha_adventure_v1:'{"garden":{"dates":["2026-12-31","2026-12-30",""]}}',
    bukwosha_tropa:'{"completedDays":["2026-12-27","2026-12-28"]}', bukwosha_goal:'5',
    bukwosha_treker_2:'{"А":"2027-01-03"}',
  };
  const now=new Date(2027,0,2,0,5);
  const w=week(data,'',now);
  assert.deepEqual([w.count,w.goal,w.words,w.tasks,w.letters],[5,5,2,2,['Д','Е']]);
  assert.equal(week(data,'_2',now).count,0);
  assert.equal(week(data,'_2',now).goal,3);
});

test('only learning records from each child profile leave this browser', () => {
  const values = {
    ...letters, bukwosha_tropa: '{"started":false}', bukwosha_daily_1: '{"days":{"2026-12-30":"letter"}}',
    bukwosha_adventure_v1_3: '{"stage":2}', bukwosha_subscription: 'secret', bukwosha_family: '3',
    bukwosha_lesson_1: '{"age":"2-3"}', bukwosha_treker_4: '{}', bukwosha_voice: 'recording',
  };
  assert.deepEqual(Object.keys(collect({ getItem: key => values[key] })),
    ['bukwosha_treker','bukwosha_daily_1','bukwosha_adventure_v1_3']);
});

test('first login, new device, reset, account switch and divergent saves', () => {
  assert.equal(decide('family1', null, letters, { revision: 0, data: {} }), 'save');
  assert.equal(decide('family1', null, {}, { revision: 1, data: remote }), 'restore');
  assert.equal(decide('family1', base, {}, { revision: 1, data: letters }), 'save');
  assert.equal(decide('family1', base, letters, { revision: 2, data: remote }), 'restore');
  assert.equal(decide('family1', base, remote, { revision: 2, data: remote }), 'same');
  assert.equal(decide('family2', base, letters, { revision: 0, data: {} }), 'ask');
  assert.equal(decide('family1', base, {}, { revision: 2, data: remote }), 'ask');
  assert.equal(decide('family1', null, letters, { revision: 1, data: remote }), 'ask');
});

test('all 27 quiz combinations map to nine routes, without sending the answers or a title',()=>{
  const ids=new Set();
  for(const age of ['2-3','4-5','6-7'])for(const letters of ['no','some','all'])for(const reads of ['no','syl','words']){
    const data={age,letters,reads,started:true,finished:false,step:1,total:age==='2-3'?2:3,
      solved:1,child:'name',hint:'private',url:'/teatr/'};
    const input={getItem:key=>key==='bukwosha_lesson_2'?JSON.stringify(data):null};
    const snapshot=collect(input);
    const code=snapshot.bukwosha_route_2;
    assert.deepEqual(Object.keys(snapshot),['bukwosha_route_2']);
    assert.match(code,/^\[[0-8],1,1,1\]$/);
    ids.add(code);
    const copy=unpack(snapshot,[]);
    const other=JSON.parse(copy.bukwosha_lesson_2);
    assert.deepEqual(routeSteps(other),routeSteps(data));
    assert.equal(other.age,undefined);assert.equal(other.letters,undefined);assert.equal(other.reads,undefined);
    assert.deepEqual(collect({getItem:key=>copy[key]}),snapshot);
    assert.equal(JSON.parse(unpack(snapshot,[],input).bukwosha_lesson_2).age,age);
  }
  assert.equal(ids.size,9);
});

test('invalid route codes and stale revisions cannot replace a local lesson',()=>{
  const local={bukwosha_route:'[4,1,1,1]'};
  const meta={owner:'a',revision:2,base:JSON.stringify(local)};
  assert.equal(decide('a',meta,local,{data:{},revision:3}),'ask');
  assert.equal(decide('a',meta,local,{data:{bukwosha_route:'[4,0,1,0]'},revision:1}),'ask');
  assert.equal(decide('a',meta,{},{data:local,revision:2}),'restore');
  assert.equal(decide('a',meta,letters,{data:local,revision:2}),'ask');
  assert.equal(decide('a',meta,local,{data:{bukwosha_route:'[4,2,1,3]'},revision:3}),'restore');
  assert.equal(decide('a',meta,{bukwosha_route:'[4,1,1,3]'},{data:{bukwosha_route:'[8,0,0,0]'},revision:3}),'ask');
  assert.equal(decide('b',meta,local,{data:{},revision:0}),'ask');
  for(const raw of ['[0,2,1,1]','[1,1,0,1]','[1,0,1,4]','[9,0,0,0]','[1,0,0,0,1]','[0,"0",0,0]','{}']){
    assert.throws(()=>unpack({bukwosha_route:raw},[]));
  }
  assert.deepEqual(collect({getItem:k=>k.startsWith('bukwosha_lesson')?'bad':null}),{});
});

test('a fresh browser restores a family lesson without reload and flushes before a delayed autosave',async t=>{
  const {window}=new JSDOM('<a data-account-link></a><p data-sync-status></p>',{url:'https://localhost/'});
  const {document,localStorage,location}=window;
  t.after(async()=>{await sync.stop();window.close();});
  for(const [key,value] of Object.entries({window,document,localStorage,location})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
  }
  const sent=[];
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  localStorage.setItem('bukwosha_family','1');
  const remote={revision:2,data:{bukwosha_route_1:'[6,1,1,1]'}};
  let restores=0;
  document.addEventListener('lesson:restored',()=>restores++);
  const sync=startSync('test',async (request,keepalive)=>{
    if(request.action==='load')return structuredClone(remote);
    sent.push({request,keepalive});
    remote.data=request.data;
    return {revision:++remote.revision};
  });
  await tick();
  assert.equal(restores,1);
  assert.equal(sent.length,0);
  const local=JSON.parse(localStorage.getItem('bukwosha_lesson_1'));
  assert.deepEqual(local,{route:6,total:3,step:1,solved:1,started:true,finished:false});
  localStorage.setItem('bukwosha_lesson_1',JSON.stringify({...local,solved:3}));
  document.dispatchEvent(new window.Event('lesson:changed'));
  window.dispatchEvent(new window.Event('pagehide'));
  await tick();
  assert.deepEqual(sent,[{keepalive:true,request:{action:'save',revision:2,format:4,data:{bukwosha_route_1:'[6,1,1,3]'}}}]);
  remote.data={bukwosha_route_1:'[6,2,2,7]'};remote.revision++;
  window.dispatchEvent(new window.PageTransitionEvent('pageshow',{persisted:true}));
  await tick();
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson_1')).solved,7);
  assert.equal(restores,2);
  localStorage.setItem('bukwosha_lesson_1','corrupt');
  window.dispatchEvent(new window.Event('pagehide'));
  await tick();
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson_1')).solved,7);
  assert.equal(restores,3);
  assert.equal(sent.length,1);
});

test('a concurrent write leaves the local lesson and the cloud lesson intact until the parent chooses',async t=>{
  const {window}=new JSDOM(`<a data-account-link></a><p data-sync-status></p>
    <div data-sync-conflict hidden><p data-sync-compare></p><button data-sync-use="cloud"></button></div>`,
    {url:'https://localhost/roditelyam/'});
  const {document,localStorage,location}=window;
  t.after(async()=>{await sync.stop();window.close();});
  for(const [key,value] of Object.entries({window,document,localStorage,location,confirm:()=>true})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
  }
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const cloud={revision:1,data:{bukwosha_route:'[6,0,1,0]',bukwosha_route_3:'[0,0,1,1]'}};
  let saves=0;
  const sync=startSync('test',async request=>{
    if(request.action==='load')return structuredClone(cloud);
    saves++;
    // The other device has just finished the second step.
    cloud.data.bukwosha_route='[6,1,1,2]';
    cloud.revision++;
    throw Object.assign(Error('stale'),{status:409});
  });
  await tick();
  const before=JSON.parse(localStorage.getItem('bukwosha_lesson'));
  localStorage.setItem('bukwosha_lesson',JSON.stringify({...before,solved:1}));
  window.dispatchEvent(new window.Event('pagehide'));
  await tick();
  assert.equal(saves,1);
  assert.equal(document.querySelector('[data-sync-conflict]').hidden,false);
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson')).solved,1);
  assert.equal(cloud.data.bukwosha_route,'[6,1,1,2]');
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson_3')).solved,1);
  window.dispatchEvent(new window.Event('pagehide'));
  await tick();
  assert.equal(saves,1);
  document.querySelector('[data-sync-use="cloud"]').click();
  await tick();
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson')).solved,2);
  assert.equal(JSON.parse(localStorage.getItem('bukwosha_lesson_3')).solved,1);
  assert.equal(saves,1);
});
