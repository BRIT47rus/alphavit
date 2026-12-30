import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {startPromo} from '../src/scripts/family-promo.js';

const source = readFileSync(new URL('../src/scripts/studio-promos.js',import.meta.url),'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const now = 1_800_000_000;
const code = 'BW-0000-1111-2222-3333-4444-5555-6666-AAAA';
const row = {id:7,label:'Первые буквы',days:7,limit:4,used:1,expiresAt:now+3600,active:true,targetId:0,createdAt:now};
const list = {ready:true,items:[row],now};

function page(t) {
  const {window} = new JSDOM('<div id="promos"></div>',{
    runScripts:'outside-only',url:'https://bukwosha.ru/roditelyam/',
  });
  t.after(()=>window.close());
  const root = window.document.querySelector('#promos');
  const find = selector => root.querySelector(selector);
  const fill = (key,value) => {
    const input = find('[name="'+key+'"]');
    input.value = value;
    input.dispatchEvent(new window.Event('input',{bubbles:true}));
  };
  return {window,root,find,fill};
}
function admin(t,request) {
  const dom = page(t);
  dom.window.eval(source);
  const calls = [];
  dom.window.confirm = () => true;
  const panel = dom.window.BukwoshaStudioPanels.promos(dom.root, payload => {
    calls.push(structuredClone(payload));
    return request(payload);
  });
  return {...dom,calls,panel};
}

test('Setup creates tables only after consent and keeps the selected family', async t => {
  const {window,find,panel,calls,fill} = admin(t,({action})=>{
    if (action === 'promos.list') return {ready:false,items:[],now};
    if (action === 'promos.create') return {...list,changedId:7,code};
    return list;
  });
  await panel.load(8);
  assert.equal(find('[data-promo-start]').hidden,false);
  assert.equal(find('.promo-grid').hidden,true);
  window.confirm = () => false;
  find('[data-promo-setup]').click();
  assert.deepEqual(calls,[{action:'promos.list'}]);
  window.confirm = () => true;
  find('[data-promo-setup]').click();
  await tick();
  assert.equal(calls.at(-1).action,'promos.setup');
  assert.equal(find('[name=targetId]').value,'8');
  assert.equal(find('[name=limit]').disabled,true);
  assert.equal(panel.dirty(),false);
  fill('label','Семейный подарок');
  fill('limit',100);
  find('[data-promo-create]').click();
  await tick();
  assert.deepEqual(calls.at(-1),{
    action:'promos.create',label:'Семейный подарок',days:7,limit:1,validDays:30,targetId:8,
  });
  assert.equal(find('[data-promo-code]').textContent,code);
  assert.match(find('[data-promo-for]').textContent,/№8/);
  assert.equal(find('[name=targetId]').value,'');
  assert.equal(find('[name=limit]').disabled,false);
});

test('New codes require confirmation, can be copied once issued and never enter persistent storage',async t=>{
  const {window,root,find,panel,calls,fill} = admin(t,({action})=>action === 'promos.create' ? {...list,changedId:7,code} : list);
  await panel.load();
  fill('label','Весенние каникулы');
  fill('limit',42);
  fill('targetId',4);
  assert.equal(find('[name=limit]').value,'1');
  fill('targetId','');
  assert.equal(find('[name=limit]').value,'42');
  fill('validDays',366);
  find('[data-promo-create]').click();
  assert.equal(calls.length,1);
  fill('validDays',10);
  assert.ok(panel.dirty());
  window.confirm = () => false;
  find('[data-promo-create]').click();
  assert.equal(calls.length,1);
  window.confirm = () => true;
  find('[data-promo-create]').click();
  await tick();
  assert.deepEqual(calls.at(-1),{action:'promos.create',label:'Весенние каникулы',days:7,validDays:10,limit:42,targetId:0});
  assert.ok(panel.dirty());
  let copied;
  window.navigator.clipboard = {async writeText(value){copied = value;}};
  find('[data-promo-copy]').click();
  await tick();
  assert.equal(copied,code);
  assert.match(find('[data-promo-copied]').textContent,/скопирован/);
  assert.equal(window.localStorage.length,0);
  assert.equal(window.sessionStorage.length,0);
  find('[data-promo-hide]').click();
  assert.equal(root.textContent.includes(code),false);
  assert.equal(panel.dirty(),false);
});

test('Active and completed codes, plain text labels, expiry and disable without revoking gifts',async t=>{
  const {window,find,calls,panel} = admin(t,({action})=>({...list,items:[
    {...row,active:action !== 'promos.disable',label:'<img src=x>'},
    {...row,id:8,used:4,active:false},
    {...row,id:9,active:false,expiresAt:now-5},
  ]}));
  await panel.load();
  assert.equal(find('img'),null);
  assert.match(find('[data-promo-list]').textContent,/<img src=x>/);
  assert.match(find('[data-promo-archive]').textContent,/Лимит исчерпан/);
  assert.match(find('[data-promo-archive]').textContent,/Срок истёк/);
  window.confirm = () => false;
  find('[data-promo-disable]').click();
  assert.equal(calls.length,1);
  window.confirm = () => true;
  find('[data-promo-disable]').click();
  await tick();
  assert.deepEqual(calls.at(-1),{action:'promos.disable',id:7});
  assert.equal(find('[data-promo-disable]'),null);
  assert.match(find('[data-promo-archive]').textContent,/Отключён/);
});

test('A lost create response blocks accidental retries and a reset clears pending secrets', async t=>{
  let resolve;
  const {root,find,calls,fill,panel} = admin(t,({action})=>{
    if (action === 'promos.list') return list;
    if (calls.length === 2) throw Error('network');
    return new Promise(done=>{resolve=done;});
  });
  await panel.load();
  fill('label','Подарок');
  find('[data-promo-create]').click();
  await tick();
  assert.match(find('[data-promo-status]').textContent,/Обновите список/);
  find('[data-promo-create]').click();
  assert.equal(calls.length,2);
  find('[data-promo-reload]').click();
  await tick();
  assert.equal(find('[name=label]').value,'Подарок');
  find('[data-promo-create]').click();
  assert.equal(panel.busy(),true);
  find('[data-promo-create]').click();
  assert.equal(calls.length,4);
  panel.reset();
  resolve({...list,changedId:7,code});
  await tick();
  assert.equal(root.childNodes.length,0);
  assert.equal(panel.busy(),false);
});

test('Family promo excludes checkout codes, masks the field and updates the gift after exactly one request',async t=>{
  const {window,root,find,fill} = page(t);
  const calls = [];
  let refresh = 0, resolve;
  const clear = startPromo(root,payload=>{
    calls.push(payload);
    return new Promise(done=>{resolve=done;});
  },()=>++refresh);
  find('summary').click();
  assert.ok(find('.ym-hide-content .ym-disable-keys'));
  assert.equal(find('form').method,'post');
  fill('code','AAAA-BBBB');
  find('button').click();
  assert.equal(calls.length,0);
  assert.equal(find('input').getAttribute('aria-invalid'),'true');
  const lowercase = code.toLowerCase().replaceAll('-',' ');
  fill('code','  '+lowercase);
  find('button').click();
  find('button').click();
  assert.deepEqual(calls,[{action:'redeem',code:lowercase}]);
  resolve({days:7,until:now+604800});
  await tick();
  assert.equal(refresh,1);
  assert.equal(find('input').value,'');
  assert.match(find('[role=status]').textContent,/Добавлено 7/);
  assert.equal(window.localStorage.length,0);
  fill('code',code);
  window.dispatchEvent(new window.Event('pagehide'));
  assert.equal(find('input').value,'');
  assert.equal(find('details').open,false);
  clear();
  assert.equal(root.hidden,true);
  assert.equal(root.childNodes.length,0);
});

test('Rate limits, duplicate redemption and session loss do not grant access in the UI',async t=>{
  const {root,find,fill} = page(t);
  let refresh = 0;
  const errors = [{code:'rate'},{code:'used'},{status:403}];
  startPromo(root,async()=>{throw errors.shift();},()=>++refresh);
  find('summary').click();
  fill('code',code);
  find('button').click();
  await tick();
  assert.match(find('[role=status]').textContent,/10 минут/);
  find('button').click();
  await tick();
  assert.match(find('[role=status]').textContent,/уже получила/);
  find('button').click();
  await tick();
  assert.equal(refresh,0);
  assert.equal(root.hidden,true);
  assert.equal(root.childNodes.length,0);
});
