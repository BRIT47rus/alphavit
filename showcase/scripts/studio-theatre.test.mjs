import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const read = file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const tick = ()=>new Promise(resolve=>setImmediate(resolve));
const source=read('scripts/studio-theatre.js');
const setup={
  actors:['cat','bunny','fox','owl','panda','bear'],
  scenes:['forest','sea','night','winter'],
  weekly:'forest',gift:'none',features:{name:true,drawing:true,adapt:true},task:'default',bonus:'none',events:[],
};
const response=(revision=1,config=setup)=>({
  ready:true,revision,config,tracking:true,today:'2026-12-30',
  tasks:{default:'Обычное',jump:'Прыжки'},holidays:{newyear:'Новогодняя премьера'},
  totals:Object.fromEntries([1,7,30].map(days=>[days,{play:days*2,gif:days,video:0,book:1,
    savefilm:days,savebook:1,drawing:2,namefilm:3,guest:11,member:8,login:2,registrations:1,cloud:2}])),
});
function tools(t,request) {
  const {window}=new JSDOM(read('pages/upravlenie.html'),{runScripts:'outside-only',url:'https://bukwosha.ru/upravlenie/'});
  t.after(()=>window.close());
  window.eval(source);
  const find=s=>window.document.querySelector(s);
  const panel=window.BukwoshaStudioPanels.theatre(find('#theatre'),request);
  const click=async selector=>{find(selector).click();await tick();};
  const select=(key,value)=>{
    const node=find('[name="'+key+'"]');
    node.value=value;
    node.dispatchEvent(new window.Event('change',{bubbles:true}));
  };
  window.confirm=()=>true;
  return {panel,click,select,window,find};
}

test('fresh install requires confirmation, writes through existing admin session and loads totals',async t=>{
  const {window,find,click}=tools(t);
  const calls=[];
  window.fetch=async (url,options)=>{
    const {action,...rest}=JSON.parse(options.body||'{}');
    calls.push({url,action,rest,headers:options.headers});
    return {ok:true,json:async()=>url.endsWith('status.php') ? {authenticated:true,admin:true,csrf:'test'}
      : action==='overview' ? {online:[],total:0} : action==='theatre.load' ? {ready:false} : response(0)};
  };
  window.eval(read('scripts/studio.js'));
  await tick();
  await click('#to-theatre');
  assert.equal(find('#theatre').hidden,false);
  assert.equal(find('[data-theatre-initial]').hidden,false);
  window.confirm=()=>false;
  await click('[data-theatre-setup]');
  assert.equal(calls.at(-1).action,'theatre.load');
  window.confirm=()=>true;
  await click('[data-theatre-setup]');
  const created=calls.at(-1);
  assert.equal(created.headers['X-Bukwosha-CSRF'],'test');
  assert.equal(created.url,'/auth/studio.php');
  assert.equal(created.action,'theatre.setup');
  assert.deepEqual(created.rest,{confirmed:true});
  assert.equal(find('[data-theatre-initial]').hidden,true);
  assert.equal(find('[data-theatre-metric=play]').textContent,'14');
  await click('[data-period="30"]');
  assert.equal(find('[data-theatre-metric=gif]').textContent,'30');
  await click('#to-overview');
  assert.equal(find('#theatre').textContent,'');
});

test('cast, weekly challenge and gift use fixed choices, leave a guest pair and require publication',async t=>{
  const calls=[];
  const {panel,find,click,select,window}=tools(t,async request=>{
    calls.push(JSON.parse(JSON.stringify(request)));
    return request.action==='theatre.load'?response():response(2,request.config);
  });
  await panel.load();
  const publish=()=>click('[data-theatre-publish]');
  assert.equal(panel.dirty(),false);
  await click('[data-actors=cat]');
  await click('[data-actors=fox]');
  await click('[data-actors=owl]');
  assert.equal(panel.dirty(),true);
  assert.equal(find('[data-theatre-publish]').disabled,true);
  assert.match(find('[data-theatre-issue]').textContent,/героев/);
  await click('[data-theatre-restore]');
  assert.equal(panel.dirty(),false);
  await click('[data-scenes=forest]');
  assert.match(find('[data-theatre-issue]').textContent,/декорации/);
  select('weekly','sea');
  select('gift','hat');
  assert.equal(find('[data-theatre-publish]').disabled,false);
  window.confirm=()=>false;
  await publish();
  await click('[data-theatre-reload]');
  assert.equal(calls.length,1);
  assert.equal(panel.dirty(),true);
  window.confirm=()=>true;
  await publish();
  assert.deepEqual(calls.at(-1),{action:'theatre.publish',revision:1,config:{
    ...setup,scenes:['sea','night','winter'],weekly:'sea',gift:'hat',
  }});
  assert.equal(panel.dirty(),false);
  assert.equal(find('[data-theatre-publish]').disabled,true);
});

test('on revision conflicts the draft survives, duplicate clicks do not resend, revocation clears the panel',async t=>{
  let count=0,deny=false;
  const {panel,find,click,select}=tools(t,async req=>{
    if(deny)throw {status:403};
    if(req.action==='theatre.load')return response();
    count++;
    throw {status:409,code:'conflict'};
  });
  await panel.load();
  select('gift','bow');
  await click('[data-theatre-publish]');
  assert.equal(find('[name=gift]').value,'bow');
  assert.equal(panel.dirty(),true);
  assert.match(find('[data-theatre-issue]').textContent,/Обновите/);
  await click('[data-theatre-publish]');
  assert.equal(count,1);
  deny=true;
  await click('[data-theatre-reload]');
  assert.equal(find('#theatre').textContent,'');
  assert.equal(panel.busy(),false);
  assert.equal(panel.dirty(),false);
});

test('late responses cannot repopulate a closed studio',async t=>{
  let finish;
  const {panel,find}=tools(t,()=>new Promise(resolve=>{finish=resolve;}));
  const pending=panel.load();
  assert.equal(panel.busy(),true);
  panel.reset();
  finish(response());
  await pending;
  assert.equal(find('#theatre').textContent,'');
});

test('holiday schedule, bonus, presets, tools and aggregate journey',async t=>{
  const calls=[];
  const {panel,find,click,select,window}=tools(t,async req=>{
    calls.push(JSON.parse(JSON.stringify(req)));
    return req.action==='theatre.load'?response():response(2,req.config);
  });
  await panel.load();
  assert.equal(find('[data-theatre-metric=registrations]').textContent,'1');
  await click('[data-period="30"]');
  assert.equal(find('[data-theatre-metric=savefilm]').textContent,'30');
  select('task','jump');
  select('bonus','friend');
  await click('[data-feature=name]');
  await click('[data-add-event]');
  await click('[data-add-event]');
  assert.match(find('[data-theatre-issue]').textContent,/пересекаются/);
  assert.equal(find('[data-theatre-publish]').disabled,true);
  await click('[data-holiday] button');
  select('end','2026-12-29');
  assert.match(find('[data-theatre-issue]').textContent,/раньше/);
  select('end','2027-01-01');
  const weekly=find('[data-holiday] [name=weekly]');
  weekly.value='sea';
  weekly.dispatchEvent(new window.Event('change',{bubbles:true}));
  await click('[data-scenes=sea]');
  assert.match(find('[data-theatre-issue]').textContent,/Событие/);
  await click('[data-scenes=sea]');
  await click('[data-theatre-publish]');
  assert.deepEqual(calls.at(-1).config,{...setup,features:{...setup.features,name:false},task:'jump',bonus:'friend',
    events:[{title:'newyear',start:'2026-12-30',end:'2027-01-01',weekly:'sea',task:'jump',gift:'none',bonus:'friend'}]});
  assert.equal(panel.dirty(),false);
  assert.match(find('[data-active-event]').textContent,/Новогодняя/);
  await click('[data-holiday] button');
  await click('[data-theatre-restore]');
  assert.equal(find('[data-holiday] [name=weekly]').value,'sea');
  assert.equal(panel.dirty(),false);
});
