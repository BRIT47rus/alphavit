import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const code = readFileSync(new URL('../src/scripts/studio-passes.js', import.meta.url), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const now = 1_800_000_000;
const family = {id: 8, revision: 0, paidUntil: 0, devices: 0, giftFrom: 0, giftUntil: 0};
const result = (change = {}, more = false) => ({items: [{...family,...change}], now, deviceLimit: 3, more});

function setup(t, request) {
  const dom = new JSDOM('<section id="passes"></section>', {runScripts: 'outside-only'});
  t.after(() => dom.window.close());
  const { window } = dom;
  window.eval(code);
  const root = window.document.querySelector('#passes');
  const calls = [];
  const panel = window.BukwoshaStudioPanels.passes(root, payload => {
    calls.push(structuredClone(payload));
    return request(payload);
  });
  return {window, root, calls, panel, find: selector => root.querySelector(selector)};
}

test('pagination, exact lookup and paid devices', async t => {
  const {find, calls, panel, root} = setup(t, ({id, before}) => id
    ? result({id, paidUntil: now + 100, devices: 2}) : before ? result({id: 7}) : result({}, true));
  await panel.load();
  assert.ok(find('.pass-row[data-id="8"]'));
  find('[data-next]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action: 'passes.list', before: 8});
  assert.ok(find('.pass-row[data-id="7"]'));
  find('[data-prev]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action: 'passes.list'});
  find('#pass-id').value = '4';
  find('#pass-find').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action: 'passes.list', id: 4});
  assert.match(root.textContent, /Устройства 2 из 3/);
  find('[data-clear]').click();
  await tick();
  assert.equal(find('#pass-id').value, '');
  assert.equal(find('[data-prev]').hidden, true);
});

test('consent required, revisions included, journal displayed, gift revoked', async t => {
  const {window, calls, panel, find} = setup(t, ({action, revision}) => {
    if (action === 'passes.history') return {history: [
      {revision:1, at: now, admin:2, action:'grant',days:14,until:now+14*86400},
    ]};
    if (action === 'passes.grant') return result({revision:revision + 1, giftFrom: now, giftUntil: now+14*86400});
    if (action === 'passes.revoke') return result({revision:revision + 1});
    return result();
  });
  await panel.load();
  window.confirm = () => false;
  find('[data-grant]').click();
  assert.equal(calls.length, 1);
  const confirmations = [];
  window.confirm = prompt => { confirmations.push(prompt); return true; };
  find('[data-days]').value = '366';
  find('[data-grant]').click();
  assert.equal(calls.length, 1);
  find('[data-days]').value = '14';
  find('[data-grant]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action: 'passes.grant', id: 8, revision: 0, days: 14});
  assert.match(confirmations[0], /№8 14 дн/);
  assert.equal(find('[data-grant]').textContent, 'Продлить');
  find('[data-history]').click();
  await tick();
  assert.match(find('li').textContent, /админ №2 · Выдано 14/);
  find('[data-grant]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action: 'passes.grant', id: 8, revision: 1, days: 7});
  find('[data-revoke]').click();
  await tick();
  assert.match(confirmations[2], /Отозвать .*№8/);
  assert.deepEqual(calls.at(-1), {action: 'passes.revoke', id: 8, revision: 2});
  assert.equal(find('[data-revoke]').hidden, true);
  assert.equal(find('[data-grant]').textContent, 'Подарить');
});

test('conflict never retries automatically and reset ignores old responses', async t => {
  let resolve;
  const {window, panel, root, calls, find} = setup(t, async ({action}) => {
    if (action === 'passes.grant') throw Object.assign(Error('server'), {code:'conflict'});
    if (resolve === undefined) { resolve = null; return result(); }
    return new Promise(done => { resolve = done; });
  });
  window.confirm = () => true;
  await panel.load();
  find('[data-grant]').click();
  await tick();
  assert.equal(calls.length, 2);
  assert.match(find('#pass-status').textContent, /Обновите/);
  const pending = panel.load();
  assert.equal(panel.busy(), true);
  find('[data-grant]').click();
  assert.equal(calls.length, 3);
  panel.reset();
  resolve(result({id: 10}));
  await pending;
  assert.equal(panel.busy(), false);
  assert.equal(root.childNodes.length, 0);
});

test('details show only account dates and hand off the selected number to other panels', async t => {
  const {window,panel,calls,find} = setup(t, ({action,id}) => action === 'passes.detail'
    ? {id,createdAt:now - 86400,lastLoginAt:now,savedAt:null} : result());
  const copied = [], events = [];
  Object.defineProperty(window.navigator, 'clipboard', {value:{writeText:async text => copied.push(text)}});
  for (const key of ['letter','promo']) {
    window.document.addEventListener('studio:'+key, event=>events.push([key, structuredClone(event.detail)]));
  }
  await panel.load();
  assert.equal(find('.pass-detail').hidden, true);
  find('[data-detail]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action:'passes.detail',id:8});
  assert.equal(find('.pass-detail').hidden, false);
  assert.equal(find('[data-detail]').getAttribute('aria-expanded'), 'true');
  assert.equal(find('[data-saved]').textContent, 'Пока нет');
  assert.match(find('[data-created]').textContent,/\d{2}\.\d{2}/);
  assert.match(find('[data-login]').textContent,/\d{2}\.\d{2}/);
  find('[data-copy-id]').click();
  await tick();
  assert.deepEqual(copied, ['8']);
  find('[data-letter]').click();
  find('[data-promo]').click();
  assert.deepEqual(events, [['letter',{id:8}],['promo',{id:8}]]);
  find('[data-detail]').click();
  assert.equal(find('.pass-detail').hidden, true);
  assert.equal(calls.length,2);
});

test('presets select days before confirmation, expanded details survive grants and promo appears in journal', async t => {
  const {window,panel,calls,find} = setup(t, ({action,id}) => {
    if (action === 'passes.detail') return {id,createdAt:now-3600,lastLoginAt:now,savedAt:now-5};
    if (action === 'passes.grant') return result({revision:2,giftFrom:now,giftUntil:now+37*86400});
    if (action === 'passes.history') return {history:[
      {revision:1,at:now,admin:0,action:'promo',days:7,until:now+7*86400},
    ]};
    return result({revision:1,giftFrom:now,giftUntil:now+7*86400});
  });
  await panel.load();
  find('[data-detail]').click();
  await tick();
  find('[data-preset="30"]').click();
  assert.equal(find('[data-days]').value,'30');
  assert.equal(find('[data-preset="30"]').getAttribute('aria-pressed'),'true');
  assert.equal(calls.length,2);
  window.confirm = () => true;
  find('[data-grant]').click();
  await tick();
  assert.deepEqual(calls.at(-1), {action:'passes.grant',id:8,revision:1,days:30});
  assert.equal(find('.pass-detail').hidden,false);
  assert.equal(find('[data-letter]').disabled,false);
  assert.match(find('[data-saved]').textContent,/\d{2}\.\d{2}/);
  find('[data-history]').click();
  await tick();
  assert.match(find('li').textContent,/По промокоду 7/);
  assert.doesNotMatch(find('li').textContent,/бывший админ/);
});

test('filter reflects this page and exact lookup clears it', async t => {
  const {window,panel,find,root} = setup(t, ({id}) => id ? result({id}) : {
    ...result(), items:[family,{...family,id:6,paidUntil:now+500},{...family,id:4,giftUntil:now+200}],
  });
  await panel.load();
  const visible = () => [...root.querySelectorAll('.pass-row:not([hidden])')].map(row=>Number(row.dataset.id));
  for (const [key,id] of [['paid',6],['free',8],['gift',4]]) {
    find('[data-pass-filter]').value = key;
    find('[data-pass-filter]').dispatchEvent(new window.Event('change'));
    assert.deepEqual(visible(),[id]);
  }
  find('#pass-id').value='8';
  find('#pass-find').click();
  await tick();
  assert.deepEqual(visible(),[8]);
  assert.equal(find('.pass-filter').hidden,true);
});

test('a response to an earlier access session cannot reopen the family card', async t => {
  let complete;
  const {panel,root,find} = setup(t, ({action}) => action === 'passes.detail'
    ? new Promise(resolve=>{complete=resolve;}) : result());
  await panel.load();
  find('[data-detail]').click();
  assert.equal(panel.busy(),true);
  panel.reset();
  complete({id:8,createdAt:now,lastLoginAt:now,savedAt:null});
  await tick();
  assert.equal(root.childNodes.length,0);
});

test('overview links open the requested family with details, or show a missing result', async t => {
  const {panel,calls,find} = setup(t, ({action,id}) => {
    if (id === 75) return {...result(),items:[]};
    if (action === 'passes.detail') return {id,createdAt:now,lastLoginAt:now,savedAt:null};
    return result({id});
  });
  await panel.load(21);
  assert.deepEqual(calls,[{action:'passes.list',id:21},{action:'passes.detail',id:21}]);
  assert.equal(find('#pass-id').value,'21');
  assert.equal(find('[data-id="21"] .pass-detail').hidden,false);
  panel.reset();
  await panel.load(75);
  assert.equal(calls.length,3);
  assert.match(find('.pass-list').textContent,/не найдена/);
});
