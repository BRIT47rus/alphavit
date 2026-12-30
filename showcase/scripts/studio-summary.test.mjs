import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../src/scripts/studio-summary.js', import.meta.url),'utf8');
const sample = () => ({
  asOf:1800000000,accounts:42,saved:20,paid:8,gifts:4,expiring:1,
  registrations:[{days:7,current:4,previous:1},{days:30,current:7,previous:10}],
  modules:{cloud:'ready',profiles:'ready',payments:'ready',gifts:'ready',promos:'missing',letters:'missing',
    council:'ready',content:'ready',tales:'ready',online:'disabled',stats:'waiting'},
});
function panel(t, request) {
  const {window} = new JSDOM('<section id="summary"></section>',{runScripts:'outside-only'});
  t.after(()=>window.close());
  window.eval(source);
  const root = window.document.querySelector('#summary');
  const api = window.BukwoshaStudioPanels.summary(root,request);
  return {api,window,root,find:selector=>root.querySelector(selector)};
}

test('Shows changes, missing tables and targeted setup help without requesting private family information',async t=>{
  const calls = [];
  const data = sample();
  data.gifts = null;
  data.modules.gifts = 'missing';
  const {api,root,find} = panel(t,async request=>{ calls.push({...request}); return data; });
  await api.load();
  assert.deepEqual(calls,[{action:'summary.load'}]);
  assert.equal(api.busy() || api.dirty(),false);
  assert.equal(find('[data-summary-body]').hidden,false);
  assert.equal(find('[data-summary-metric="accounts"] dd').textContent,'42');
  assert.equal(find('[data-summary-metric="gifts"] dd').textContent,'—');
  assert.equal(find('[data-summary-period="7"] .sum-up').textContent,'+3');
  assert.equal(find('[data-summary-period="30"] .sum-down').textContent,'−3');
  assert.equal(find('[data-summary-period="7"] .sum-track i').style.width,'100%');
  assert.equal(find('progress').value,6);
  assert.match(find('[data-summary-module="promos"]').textContent,/Подключить промокоды/);
  assert.match(find('[data-summary-module="letters"]').textContent,/Подключить личную почту/);
  assert.match(find('[data-summary-module="online"]').textContent,/presence_enabled/);
  assert.match(find('[data-summary-module="stats"]').textContent,/Сначала включите/);
  data.registrations[0] = {days:7,current:0,previous:0};
  data.gifts = 0;
  for (const key in data.modules) data.modules[key]='ready';
  await api.load();
  assert.equal(root.querySelectorAll('[data-summary-attention] li').length,0);
  assert.equal(find('progress').value,11);
  assert.equal(find('[data-summary-metric="gifts"] dd').textContent,'0');
  assert.equal(find('[data-summary-period="7"] .sum-track i').style.width,'0%');
  assert.match(find('[data-summary-period="7"]').textContent,/Без изменений/);
});

test('CSV uses Russian Excel conventions and only includes the nine validated aggregate counters',async t=>{
  const data = sample();
  data.saved = null;
  data.private = 'secret';
  data.registrations.push({days:'=secret',current:'=secret',previous:12});
  const {api,window,find} = panel(t,async()=>data);
  let blob,filename;
  window.URL.createObjectURL = b=>{ blob=b; return 'blob:test'; };
  window.HTMLAnchorElement.prototype.click = function(){ filename=this.download; };
  await api.load();
  find('[data-summary-csv]').click();
  assert.equal(filename,'bukwosha-summary-1800000000.csv');
  const bytes = await new Promise((resolve,reject)=>{
    const reader = new window.FileReader();
    reader.onerror = reject;
    reader.onload = ()=>resolve(Buffer.from(reader.result));
    reader.readAsArrayBuffer(blob);
  });
  assert.equal(bytes.subarray(0,3).toString('hex'),'efbbbf');
  const csv = bytes.subarray(3).toString('utf8');
  assert.doesNotMatch(csv,/secret|Промокоды|Настройки/);
  const rows = csv.trim().split('\r\n').map(line=>line.split(';'));
  assert.deepEqual(rows[0],['Показатель','Число семей','Дата и время (МСК)']);
  assert.ok(rows.every(line=>line.length===3));
  assert.deepEqual(rows.slice(1).map(row=>row[1]),['42','Нет данных','8','4','1','4','1','7','10']);
  assert.ok(rows.slice(1).every(row=>row[2]===rows[1][2]));
});

test('Failed or malformed loads prevent export. A retry succeeds and loss of access clears the panel', async t=>{
  const data = sample();
  let next = () => { throw new Error('secret'); };
  const {api,find,root} = panel(t,async()=>next());
  await api.load();
  assert.match(find('[role="status"]').textContent,/Не удалось/);
  assert.equal(find('[data-summary-csv]').disabled,true);
  assert.equal(find('[data-summary-reload]').disabled,false);
  next = () => data;
  find('[data-summary-reload]').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(find('[data-summary-csv]').disabled,false);
  data.registrations[0].current = '=secret';
  await api.load();
  assert.equal(find('[data-summary-csv]').disabled,true);
  assert.equal(find('[data-summary-body]').hidden,true);
  assert.doesNotMatch(root.textContent,/secret/);
  next = () => { throw Object.assign(new Error(),{status:403}); };
  await api.load();
  assert.equal(root.childElementCount,0);
});

test('Reset and reload discard late responses from a prior visit',async t=>{
  let resolve;
  const {api,find,root} = panel(t,()=>new Promise(done=>{ resolve=done; }));
  const stale = api.load();
  api.reset();
  resolve(sample());
  await stale;
  assert.equal(root.childElementCount,0);
  const first = api.load();
  const finish = resolve;
  const second = api.load();
  resolve({...sample(),accounts:81});
  await second;
  finish(sample());
  await first;
  assert.equal(find('[data-summary-metric="accounts"] dd').textContent,'81');
});
