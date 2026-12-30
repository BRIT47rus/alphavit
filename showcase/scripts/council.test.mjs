import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const page = source('pages/sovet-roditeley.html');
const js = source('scripts/council.js');
const tick = () => new Promise(resolve => setImmediate(resolve));
const published = [
  {id:'p1', text:'Как соединять звуки в короткие слова?', topic:'reading', own:true, parent:null},
  {id:'p2', text:'<img src=x onerror=alert(1)> У нас получилось.', topic:'reading', parent:'p1'},
  {id:'p3', text:'Расскажите, как придумать загадку?', topic:'letters', parent:'letters'},
];
async function prepare(t, {signed=true, hash='', data={}, respond=() => ({})}={}) {
  const {window} = new JSDOM(page, {url:'https://bukwosha.ru/sovet-roditeley/' + hash,runScripts:'outside-only'});
  t.after(() => window.close());
  const {document} = window;
  const $ = sel => document.querySelector(sel);
  const calls = [];
  const state = {posting:true, posts:published,...data};
  window.BukwoshaAccount = {
    signedIn: async () => signed,
    council: async body => {
      calls.push({...body});
      if (body.action !== 'load') Object.assign(state, await respond(body));
      return state;
    },
  };
  window.fetch = async (url, opts) => {
    calls.push({url,credentials:opts.credentials});
    return {ok:data.down !== true,json:async()=>state};
  };
  const dialog = $('dialog');
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new window.Event('close'));
  };
  window.eval(js);
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  await tick();
  return {window, $, calls, click:async sel => { $(sel).click(); await tick(); }};
}

test('Гость читает вопросы и идеи Буквоши, видит вход и не может публиковать', async t => {
  const {$,calls,click} = await prepare(t, {signed:false,hash:'#letters'});
  assert.deepEqual(calls, [{url:'/auth/council.php',credentials:'omit'}]);
  assert.equal($('[data-seed=letters]').hidden, false);
  assert.match($('[data-seed=letters]').textContent,/придумать загадку/);
  assert.equal($('[data-entry] a').pathname, '/roditelyam/');
  assert.equal($('#moderate').hidden,true);
  await click('#ask');
  assert.equal($('dialog').open,false);
  assert.match($('[data-entry]').textContent,/задать вопрос/);
  assert.equal($('[data-entry] a').search + $('[data-entry] a').hash,'?from=council#login');
  await click('#reading');
  assert.match($('[data-threads]').textContent,/<img src=/);
  assert.equal($('[data-threads] img'), null);
  assert.equal($('[data-action=answer]'),null);
  assert.equal(calls.length,1);
});

test('Отклонённый текст виден в «Моих обсуждениях» без кнопок публикации и не попадает в тему', async t => {
  const text = 'Сообщение, которое не прошло проверку';
  const {$,click,calls} = await prepare(t, {hash:'#notifications', data:{
    mine:[{id:'p4',topic:'reading',parent:'p1',status:'rejected',text}],
  }});
  assert.match($('[data-special]').textContent,/Отклонено/);
  assert.ok($('[data-special]').textContent.includes(text));
  assert.equal($('[data-id=p4]'),null);
  await click('#reading');
  assert.equal($('[data-council]').textContent.includes(text),false);
  assert.deepEqual(calls,[{action:'load'}]);
});

test('При недоступном API доступны все три редакционные игры, публикация скрыта', async t => {
  const {$, click} = await prepare(t, {signed:false,data:{down:true}});
  assert.equal($('[data-outage]').hidden,false);
  assert.equal($('[data-tools]').hidden,true);
  for (const id of ['reading','attention','letters']) {
    await click('#'+id);
    assert.equal($('[data-seed='+id+']').hidden,false);
    assert.equal($('[data-seed='+id+'] a').origin,'https://bukwosha.ru');
  }
});

test('Личные закладки и отклики открывают нужное обсуждение. Уведомление читается по клику', async t => {
  const {$, click, calls} = await prepare(t, {hash:'#notifications', data:{unread:['p2']},
    respond: body => {
      if (body.action==='read') return {unread:[]};
      if (body.action==='save') return {saved:body.value ? [body.id] : []};
      if (body.action==='help') return {helped:[body.id],counts:{[body.id]:1}};
    }});
  assert.equal(calls.length,1);
  assert.match($('[data-special]').textContent,/Новый ответ/);
  await click('[data-action=open][data-id=p2]');
  assert.deepEqual(calls.at(-1),{action:'read',id:'p2'});
  await click('[data-action=help][data-id=p2]');
  assert.equal($('[data-action=help][data-id=p2]').getAttribute('aria-pressed'),'true');
  await click('[data-action=save][data-id=reading]');
  assert.deepEqual(calls.at(-1),{action:'save',id:'reading',value:true});
  await click('#saved');
  assert.match($('[data-special]').textContent,/прочитать «МА»/);
  await click('[data-special] [data-action=save]');
  assert.deepEqual(calls.at(-1),{action:'save',id:'reading',value:false});
  assert.equal($('[data-special] [data-action=save]'),null);
});

test('Черновик переживает ошибку, ответ после отправки виден только автору на проверке', async t => {
  let failed=true;
  const text='Попробовали читать вместе.';
  const {$, click, calls} = await prepare(t, {respond: body => {
    if (failed) throw Object.assign(new Error('limited'), {code:'rate'});
    return {mine:[{id:'p4',topic:'reading',parent:body.parent,status:'pending',text}]};
  }});
  await click('[data-action=answer][data-id=p1]');
  $('textarea').value=text;
  await click('button[type=submit]');
  assert.equal($('textarea').value,text);
  assert.match($('[data-error]').textContent,/паузу/);
  failed=false;
  await click('button[type=submit]');
  assert.deepEqual(calls.at(-1),{action:'answer',parent:'p1',text});
  assert.equal($('dialog').open,false);
  assert.match($('[data-special]').textContent,/На проверке/);
  assert.ok($('[data-special]').textContent.includes(text));
  await click('#reading');
  assert.equal($('[data-threads]').textContent.includes(text),false);
});

test('Вопрос из кабинета, кнопки модератора и режим без настроенного модератора', async t => {
  const pending={id:'p4',topic:'attention',status:'pending',text:'Как делать перерывы?'};
  const {$, click, calls, window} = await prepare(t, {hash:'#ask', data:{moderator:true,queue:[pending]},
    respond: body => body.action==='question' ? {mine:[pending]} : {queue:[]}});
  assert.equal($('dialog').open,true);
  $('select').value=pending.topic;
  $('textarea').value=pending.text;
  await click('button[type=submit]');
  assert.deepEqual(calls.at(-1), {action:'question',topic:pending.topic,text:pending.text});
  await click('#moderate');
  window.confirm=()=>true;
  await click('[data-action=approved]');
  assert.deepEqual(calls.at(-1), {action:'moderate',id:'p4',status:'approved'});
  const closed=await prepare(t, {data:{posting:false}});
  assert.equal(closed.$('#ask').hidden,true);
  assert.equal(closed.$('[data-action=answer]'),null);
  assert.ok(closed.$('[data-action=save]'));
});
