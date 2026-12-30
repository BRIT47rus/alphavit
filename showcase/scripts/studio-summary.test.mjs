import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const scriptUrl = new URL('../src/scripts/studio-summary.js', import.meta.url);
const source = readFileSync(scriptUrl,'utf8')+'\n//# sourceURL='+scriptUrl.href;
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
  assert.equal(find('.sum-rates').hidden,true,'Old endpoints remain usable during deployment');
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

test('Payment conversion and D1/D7 show distinct bases, pending data and measured zeros',async t=>{
  const data = {...sample(),accounts:40,converted:10,
    retention:{d1:{families:3,returned:1},d7:{families:0,returned:0}}};
  const {api,find} = panel(t,async()=>data);
  await api.load();
  assert.equal(find('.sum-rates').hidden,false);
  const card = key=>find('[data-summary-rate="'+key+'"] dd');
  assert.match(card('converted').textContent,/25\s*%10 из 40/);
  assert.match(card('d1').textContent,/33,3\s*%1 из 3/);
  assert.equal(card('d7').textContent,'Собираем данные');
  assert.equal(card('d7').querySelector('i'),null);
  data.retention.d7 = {families:2,returned:0};
  await api.load();
  assert.match(card('d7').textContent,/0\s*%0 из 2/);
  assert.equal(card('d7').querySelector('i').style.width,'0%');
  data.retention = null;
  data.converted = null;
  await api.load();
  assert.equal(card('d7').textContent,'Нет данных');
  assert.equal(card('converted').textContent,'Нет данных');
  data.accounts = data.converted = 0;
  await api.load();
  assert.equal(card('converted').textContent,'Собираем данные');
});

test('Export includes validated numerators and denominators only for complete cohorts',async t=>{
  const data = {...sample(),converted:22,retention:{d1:{families:9,returned:6,secret:'=secret'},
    d7:{families:0,returned:0},extra:'=secret'}};
  const {api,window,find} = panel(t,async()=>data);
  await api.load();
  window.URL.createObjectURL = ()=>{ throw Error('secret'); };
  find('[data-summary-csv]').click();
  assert.match(find('[role="status"]').textContent,/Не получилось скачать CSV/);
  let blob,revoked;
  window.URL.createObjectURL = b=>{ blob=b; return 'blob:test'; };
  window.HTMLAnchorElement.prototype.click = ()=>{};
  window.URL.revokeObjectURL = url=>{ revoked=url; };
  window.setTimeout = fn=>fn();
  find('[data-summary-csv]').click();
  assert.equal(revoked,'blob:test');
  const csv = await new Promise((resolve,reject)=>{
    const reader = new window.FileReader();
    reader.onerror = reject;
    reader.onload = ()=>resolve(reader.result);
    reader.readAsText(blob);
  });
  assert.doesNotMatch(csv,/secret|D7|через неделю/);
  assert.match(csv,/Оплатили после регистрации;22;/);
  assert.match(csv,/Семьи в расчёте D1;9;/);
  assert.match(csv,/Вернулись на следующий день;6;/);
  const valid = {...data};
  for (const bad of [{converted:43},{converted:-1},{retention:{}},
    {retention:{...data.retention,d7:{families:2,returned:3}}},
    {retention:{...data.retention,d1:{families:'=secret',returned:1}}}]) {
    Object.assign(data,valid,bad);
    await api.load();
    assert.equal(find('[data-summary-csv]').disabled,true);
    assert.equal(find('[data-summary-body]').hidden,true);
  }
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
