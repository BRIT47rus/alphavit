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
