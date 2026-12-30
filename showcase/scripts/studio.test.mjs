import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const read = file => readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const seed = {slot:'reading',title:'Читаем вместе',body:'Сложите слог МА.',href:'/igry/',cta:'К играм'};
const original = {slot:'home',title:'Слово дня',body:'Как сделать игру?',href:'',cta:''};
const html = read('pages/upravlenie.html').replace('<!--STUDIO-SEEDS-->','<script type="application/json" id="studio-seeds">'+JSON.stringify([seed])+'</script>');
const code = read('scripts/studio.js');
const tick = () => new Promise(resolve => setImmediate(resolve));
const counts = {
  online:[
    {member:false,label:'Гость ABCD',area:'games',activity:'play',ago:44},
    {member:true,label:'Семья №8',area:'tales',activity:'read',ago:2},
  ],accounts:6,registeredToday:1,total:2,members:1,guests:1,moderator:true,pending:3,tracking:true,
};
const session = {authenticated:true,admin:true,csrf:'test'};
const item = (draft, revision=1,live=null) => ({id:7,revision,draft,live,updatedAt:1800000000});
const ok = data => ({ok:true,status:200,json:async()=>data});
const failure = (status,error) => ({ok:false,status,json:async()=>({error})});

async function open(t,{auth=session,overview=counts,items=[],mutate}={}) {
  const {window} = new JSDOM(html,{url:'https://bukwosha.ru/upravlenie/',runScripts:'outside-only',pretendToBeVisual:true});
  t.after(()=>window.close());
  const $ = selector => window.document.querySelector(selector);
  const calls = [];
  window.fetch = async(url,options) => {
    const body = options.body && JSON.parse(options.body);
    calls.push({url,body,options});
    if (url === '/auth/status.php') return ok(auth);
    if (body.action === 'overview') return ok(overview);
    if (body.action === 'list') return ok({items});
    return mutate?.(body);
  };
  window.confirm = () => true;
  window.eval(code);
  await tick();
  const click = async selector => { $(selector).click(); await tick(); };
  const fill = (selector,value) => {
    $(selector).value = value;
    $(selector).dispatchEvent(new window.Event('input',{bubbles:true}));
  };
  return {$,window,click,fill,calls};
}

test('Guests and ordinary members see only the access prompt. No studio requests or analytics',async t=>{
  for (const auth of [{authenticated:false},{authenticated:true,csrf:'x'},{...session,admin:false}]) {
    const {$,calls} = await open(t,{auth});
    assert.deepEqual(calls.map(c=>c.url),['/auth/status.php']);
    assert.equal($('#desk').hidden,true);
    assert.equal($('#login').hidden,!!auth.authenticated);
    assert.ok($('meta[name=robots]').content.includes('noindex'));
    assert.deepEqual(Array.from($('body').querySelectorAll('script[src]'),script=>script.getAttribute('src')),
      ['summary','stats','passes','promos','tales','notices','theatre'].map(key=>'/js/studio-'+key+'.js').concat('/js/studio.js'));
  }
});

test('Notices require confirmation, preserve edits on cancel and close securely if access ends',async t=>{
  let allowed = true, items = [];
  const {$,window,click,fill,calls} = await open(t,{mutate:body=>{
    if (!allowed) return failure(403,'forbidden');
    if (body.action === 'notices.send') items = [{id:5,...body.draft,active:true,publishedAt:1760000000,reads:0}];
    if (body.action === 'notices.archive') items[0].active = false;
    return ok({items});
  }});
  window.eval(read('scripts/studio-notices.js'));
  await click('#to-notices');
  fill('#notices [name=title]','Познакомьтесь с котёнком');
  fill('#notices [name=body]','Попробуйте найти спрятанное письмо.');
  fill('#notices [name=href]','//invalid/');
  fill('#notices [name=cta]','К котёнку');
  await click('#notices [type=submit]');
  assert.equal($('#notices .st-preview a').hidden,true);
  assert.equal(calls.at(-1).body.action,'notices.list');
  fill('#notices [name=href]','/kot/');
  window.confirm = () => false;
  await click('#to-content');
  await click('#notices [type=submit]');
  assert.equal($('#notices').hidden,false);
  assert.equal(calls.at(-1).body.action,'notices.list');
  window.confirm = () => true;
  await click('#notices [type=submit]');
  assert.equal(calls.at(-1).body.action,'notices.send');
  assert.equal(calls.at(-1).options.headers['X-Bukwosha-CSRF'],'test');
  assert.equal($('#notices [data-list] h4').textContent,'Познакомьтесь с котёнком');
  await click('#notices article button');
  assert.equal(calls.at(-1).body.action,'notices.archive');
  assert.ok($('#notices [data-archive] h4'));
  allowed = false;
  await click('#notices [data-reload]');
  assert.equal($('#desk').hidden,true);
  assert.equal($('#notices').textContent,'');
});

test('From online family to private mail with setup, confirmation and an empty broadcast form on return',async t=>{
  let ready = false;
  const user = {...counts.online[1],familyId:8};
  const {$,calls,click,window,fill} = await open(t,{overview:{...counts,online:[user]},mutate:body=>{
    if (body.action === 'notices.letters.setup') ready = true;
    if (body.action === 'notices.letters.send') return ok({ready,items:[{...body.draft,id:1,publishedAt:100}]});
    return ok({ready,items:[]});
  }});
  let current = 0;
  window.eval(read('scripts/studio-notices.js'));
  window.BukwoshaStudioPanels.passes = () => ({
    load(id){ current = id; },reset(){},dirty:()=>false,busy:()=>false,
  });
  await click('#live-rows button');
  assert.equal(current,8);
  $('#passes').dispatchEvent(new window.CustomEvent('studio:letter',{detail:{id:8}}));
  await tick();
  assert.ok($('#notices .notice-grid').hidden);
  assert.equal(calls.at(-1).body.action,'notices.letters.list');
  await click('#notices [data-connect]');
  assert.ok(!$('#notices .notice-grid').hidden);
  fill('#notices [name=title]','Одна семья');
  fill('#notices [name=body]','Только для вас');
  window.confirm = () => false;
  await click('#notices [type=submit]');
  assert.equal(calls.at(-1).body.action,'notices.letters.setup');
  window.confirm = () => true;
  await click('#notices [type=submit]');
  assert.equal(calls.at(-1).body.action,'notices.letters.send');
  assert.equal(calls.at(-1).body.targetId,8);
  assert.match($('#notices article').textContent,/Только для вас/);
  await click('#notices article button');
  assert.deepEqual(calls.at(-1).body,{action:'notices.letters.recall',targetId:8,id:1});
  await click('#notices [data-broadcast]');
  assert.deepEqual(calls.at(-1).body,{action:'notices.list'});
  assert.equal($('#notices [name=body]').value,'');
  assert.equal($('#notices [data-recipient]').hidden,true);
});

test('Owner sees a filtered activity list, with CSRF and no HTML from visitor labels',async t=>{
  const {$,calls,window} = await open(t,{overview:{...counts,online:[counts.online[0],{...counts.online[1],label:'<img src=x>'}]}});
  assert.equal($('#desk').hidden,false);
  assert.equal($('#live-total').textContent,'2');
  assert.equal($('#moderation').hidden,false);
  assert.equal($('#pending').textContent,'3');
  assert.equal($('#live-rows').children.length,2);
  assert.equal($('#live-rows img'),null);
  $('#filter').value = 'members';
  $('#filter').dispatchEvent(new window.Event('change'));
  assert.equal($('#live-rows').children.length,1);
  assert.match($('#live-rows').textContent,/СказкиЧтение/);
  assert.equal(calls[1].options.headers['X-Bukwosha-CSRF'],'test');
  assert.equal(calls[1].options.cache,'no-store');
  assert.equal(calls[1].options.method,'POST');
});

test('Area counts filter the latest rows, respect visitor groups and reset when a section empties',async t=>{
  const overview={...counts,online:[...counts.online,{...counts.online[0],member:true,label:'Семья №2'}],total:3};
  const {$,click,window} = await open(t,{overview});
  assert.equal($('#areas').hidden,false);
  assert.equal($('[data-area=games] b').textContent,'2');
  $('[data-area=games]').focus();
  await click('[data-area=games]');
  assert.equal($('#live-rows').children.length,2);
  assert.equal(window.document.activeElement.dataset.area,'games');
  await click('#reload');
  assert.equal($('[data-area=games]').getAttribute('aria-pressed'),'true');
  $('#filter').value='members';
  $('#filter').dispatchEvent(new window.Event('change'));
  assert.equal($('[data-area=games] b').textContent,'1');
  assert.equal($('#live-rows').children.length,1);
  await click('[data-area=all]');
  assert.equal($('#live-rows').children.length,2);
  await click('[data-area=games]');
  overview.online.pop();
  await click('#reload');
  assert.equal($('[data-area=all]').getAttribute('aria-pressed'),'true');
  assert.match($('#live-rows').textContent,/Сказки/);
  overview.online.shift();
  await click('#reload');
  assert.equal($('#areas').hidden,true);
});

test('Area breakdown reflects at most 100 rows while headline totals include all visitors',async t=>{
  const overview={...counts,total:121,online:Array(121).fill(counts.online[0])};
  const {$}=await open(t,{overview});
  assert.equal($('#live-total').textContent,'121');
  assert.equal($('[data-area=games] b').textContent,'100');
  assert.equal($('#live-rows').children.length,100);
  assert.match($('#live-note').textContent,/100/);
});

test('Disabled tracking has its own message. Administrator access does not imply moderation rights',async t=>{
  const {$} = await open(t,{overview:{...counts,online:[],tracking:false,moderator:false}});
  assert.equal($('#moderation').hidden,true);
  assert.equal($('#live-total').textContent,'—');
  assert.match($('#live-note').textContent,/отключено/);
  assert.equal($('#accounts').textContent,'6');
});

test('Restoring a browser tab or losing a session while refreshing removes cached data and rechecks access',async t=>{
  const {$,window,calls,click} = await open(t);
  const event = name=>new window.PageTransitionEvent(name,{persisted:true});
  window.dispatchEvent(event('pagehide'));
  assert.equal($('#desk').hidden,true);
  assert.equal($('#live-rows').textContent,'');
  window.dispatchEvent(event('pageshow'));
  await tick();
  assert.equal(calls.filter(c=>c.url==='/auth/status.php').length,2);
  assert.equal($('#desk').hidden,false);
  window.fetch=async()=>failure(403,'forbidden');
  await click('#reload');
  assert.equal($('#desk').hidden,true);
  assert.equal($('#live-total').textContent,'');
  assert.equal($('#moderation').hidden,true);
});

test('A tab switching to a non-admin account cannot keep the last private response',async t=>{
  const {$,window} = await open(t);
  let statusChecks=0;
  window.fetch=async url=>{
    if(url==='/auth/status.php') statusChecks++;
    return ok({authenticated:true,admin:false});
  };
  window.dispatchEvent(new window.StorageEvent('storage',{key:'bukwosha_account_changed'}));
  assert.equal($('#desk').hidden,true);
  await tick();
  assert.equal(statusChecks,1);
  assert.equal($('#desk').hidden,true);
  assert.equal($('#live-rows').textContent,'');
});

test('A new draft requires explicit publish, unpublish and delete with current revisions',async t=>{
  const writes=[];
  const {$,calls,fill,click,window} = await open(t,{mutate:body=>{
    writes.push(body);
    const live=body.action==='publish'?original:null;
    return ok({items:body.action==='delete'?[]:[item(original,body.revision+1,live)],changedId:7});
  }});
  await click('#to-content');await click('#new-card');
  fill('#title','  Слово дня  ');fill('#body','Как сделать игру?');
  assert.equal($('#publish').disabled,true);
  await click('#save');
  assert.deepEqual(writes,[{action:'save',id:0,revision:0,draft:original}]);
  assert.equal($('#publish').disabled,false);
  window.confirm=()=>false;
  await click('#publish');
  assert.equal(writes.length,1);
  window.confirm=()=>true;
  await click('#publish');
  assert.equal($('#delete').hidden,true);
  assert.equal($('#publish').disabled,true);
  fill('#body','Новый текст');
  assert.equal($('#unpublish').disabled,true);
  await click('#restore-live');
  assert.equal($('#body').value,original.body);
  await click('#unpublish');await click('#delete');
  assert.deepEqual(writes.slice(1),[
    {action:'publish',id:7,revision:1},
    {action:'unpublish',id:7,revision:2},
    {action:'delete',id:7,revision:3},
  ]);
  assert.equal($('#editor').hidden,true);
  assert.equal(calls.filter(c=>c.url==='/auth/studio.php' && c.options.headers['X-Bukwosha-CSRF']!=='test').length,0);
});

test('The preview is plain text and accepts only same-site content links',async t=>{
  const {$,click,fill,calls} = await open(t);
  await click('#to-content');await click('#new-card');
  fill('#title','<img src=x>');fill('#body','Текст карточки');
  await click('#save');
  assert.equal($('#preview-title img'),null);
  assert.equal($('#title').getAttribute('aria-invalid'),'true');
  fill('#title','Новая игра');fill('#cta','Открыть');
  for(const path of ['/auth/','//example.org/','/admin/','/igry/?id=x','/a/../','/js/','https://example.org/']) {
    fill('#href',path); await click('#save');
    assert.equal($('#preview-link').hasAttribute('href'),false);
    assert.equal($('#href').getAttribute('aria-invalid'),'true');
  }
  assert.equal(calls.some(c=>c.body?.action==='save'),false);
  fill('#href','/skazki/#read');
  assert.equal($('#preview-link').href,'https://bukwosha.ru/skazki/#read');
});

test('Seed advice opens prefilled. A conflict leaves the text available without silently retrying',async t=>{
  const {$,click,fill,calls} = await open(t,{mutate:()=>failure(409,'conflict')});
  await click('#to-content');await click('[data-key=seed-reading]');
  assert.equal($('#slot').value,'reading');
  assert.equal($('#slot').disabled,true);
  assert.equal($('#body').value,seed.body);
  fill('#body','Расскажите историю про МА.');
  await click('#save');
  assert.match($('#error').textContent,/в другой вкладке/);
  assert.equal($('#body').value,'Расскажите историю про МА.');
  await click('#save');
  assert.equal(calls.filter(c=>c.body?.action==='save').length,1);
  await click('#refresh');
  assert.equal($('#editor').hidden,true);
});

test('Editing a published card preserves the previous version. Session loss clears the private form',async t=>{
  const draft={...original,title:'Новая игра'};
  const {$,click,fill} = await open(t,{items:[item(draft,3,original)],mutate:()=>failure(403,'csrf')});
  await click('#to-content');
  fill('#search','ничего');
  assert.equal($('#entries button'),null);
  fill('#search','слово дня');
  await click('#entries button');
  await click('#restore-live');
  assert.equal($('#title').value,original.title);
  await click('#save');
  assert.equal($('#desk').hidden,true);
  assert.equal($('#title').value,'');
  assert.equal($('#preview-title').textContent,'');
  assert.equal($('#entries').textContent,'');
});
