// Website profiles have their own revision stream. Never send the game save,
// account credentials, child names, age questionnaire, recordings or all of localStorage.
import {routeState,routeTuple} from './lesson-route.js';

const metaKey = 'bukwosha_site_sync_v1';
const profiles = ['', '_1', '_2', '_3'];
const keys = profiles.flatMap(suffix =>
  ['treker', 'daily', 'tropa', 'adventure_v1'].map(id => 'bukwosha_' + id + suffix));
keys.push(...profiles.flatMap(s => ['shelf', 'resume', 'petFav', 'bukwosha_goal'].map(k => k + s)));
keys.push(...profiles.map(s => 'bukwosha_weekplan' + s));
const routeKeys=profiles.map(s=>'bukwosha_route'+s);
keys.push(...routeKeys);
const localKey=key=>key.replace(/^bukwosha_route/,'bukwosha_lesson');
function localLesson(storage,key){
  try { return JSON.parse(storage?.getItem(key)||'null'); } catch { return null; }
}
const asText = data => JSON.stringify(data, keys);
const story = path => typeof path === 'string' && path.length <= 144 && /^\/skazki\/(?:[a-z0-9-]+\/){1,5}$/.test(path);
const sprout = '/priklyucheniya/#rostok';

// Keep catalogue titles out of the account. Rebuild them from this site's own list.
export function unpack(data, tales, storage) {
  const books = new Map(tales.filter(t => story(t.path)).map(t => [t.path, t.title]));
  books.set(sprout, 'Зелёный носик');
  const title = path => books.get(path) || 'Сказка';
  const local = {};
  for (const key of keys) {
    if (!Object.hasOwn(data, key)) continue;
    if (typeof data[key] !== 'string') throw Error('Invalid save');
    const value = JSON.parse(data[key]);
    if(routeKeys.includes(key)){
      const state=routeState(value);
      if(!state)throw Error('Invalid lesson');
      const previous=localLesson(storage,localKey(key));
      // Keep compatible questionnaire answers strictly on the original device.
      if(previous?.age&&previous.route===undefined&&routeTuple(previous)?.[0]===state.route){
        delete state.route;
        const {age,letters,reads}=previous;
        Object.assign(state,{age,letters,reads});
      }
      local[localKey(key)]=JSON.stringify(state);
    }else if (key.startsWith('shelf')) {
      if (!Array.isArray(value) || !value.every(path => path === sprout || story(path))) throw Error('Invalid shelf');
      local[key] = JSON.stringify(Object.fromEntries(value.map(path => [path, title(path)])));
    } else if (key.startsWith('resume')) {
      if (!story(value.path) || !Number.isInteger(value.index) || value.index < 0) throw Error('Invalid bookmark');
      local[key] = JSON.stringify({ path: value.path, title: title(value.path), index: value.index });
    } else local[key] = data[key];
  }
  return local;
}

export function collect(storage) {
  const data = {};
  for (const key of keys) {
    if(routeKeys.includes(key)){
      const tuple=routeTuple(localLesson(storage,localKey(key)));
      if(tuple)data[key]=JSON.stringify(tuple);
      continue;
    }
    const raw = storage.getItem(key);
    if (!raw) continue;
    const value = JSON.parse(raw);
    if (key.startsWith('bukwosha_goal')) {
      if ([2,3,5,7].includes(value)) data[key] = raw;
      continue;
    }
    if (!value || typeof value !== 'object') continue;
    if (key.startsWith('shelf')) {
      const paths = Object.keys(value).filter(p => p === sprout || story(p));
      if (paths.length) data[key] = JSON.stringify(paths);
      continue;
    }
    if (key.startsWith('resume')) {
      if (story(value.path) && Number.isInteger(value.index) && value.index >= 0 && value.index <= 9999) {
        data[key] = JSON.stringify({path: value.path, index: value.index});
      }
      continue;
    }
    if (key.startsWith('petFav')) {
      const ids = Array.isArray(value) ? [...new Set(value.map(x => x === '/raskraski/' ? 'coloring' : x)
        .filter(x => typeof x === 'string' && /^[a-z0-9-]{1,60}\/?$/.test(x)))] : [];
      if (ids.length) data[key] = JSON.stringify(ids);
      continue;
    }
    // Do not turn a new browser's automatic empty Tropa/day into a conflict.
    if (key.startsWith('bukwosha_tropa') && !value.started && !value.totalBumps && !value.items?.length) continue;
    if (key.startsWith('bukwosha_treker') && !Object.keys(value).length) continue;
    if (key.startsWith('bukwosha_daily') && !Object.keys(value.days || {}).length) continue;
    if (key.startsWith('bukwosha_adventure_v1') && !value.stage && !value.done?.length && !value.garden?.results?.length
        && !value.garden?.part && !value.garden?.helped && !Object.keys(value.magic || {}).length && !value.part && !value.date) continue;
    data[key] = raw;
  }
  return data;
}

export function decide(owner, previous, local, cloud) {
  const here = asText(local);
  // Another tab may have committed while this tab was waiting for "load".
  if(previous?.owner===owner&&previous.revision>cloud.revision)return 'ask';
  if (here === asText(cloud.data)) return 'same';
  if (previous?.owner === owner) {
    // Missing route keys may be from an older client. Never silently drop
    // the local bookmark if that remote save also contains other changes.
    if(routeKeys.some(key=>local[key]&&!cloud.data[key])&&previous.base!==asText(cloud.data))return 'ask';
    if (here === previous.base) return 'restore';
    // There is no "delete lesson" action. A missing or unreadable local
    // record cannot by itself authorize clearing a saved family route.
    if(routeKeys.some(key=>cloud.data[key]&&!local[key])){
      return keys.every(key=>local[key]===cloud.data[key]||(routeKeys.includes(key)&&!local[key]))?'restore':'ask';
    }
    // A cached older tab can record the latest revision without knowing about week plans.
    if (previous.revision === cloud.revision && previous.base === asText(cloud.data)) return 'save';
    return 'ask';
  }
  if (here === '{}') return 'restore';
  if (!previous && !cloud.revision) return 'save';
  return 'ask';
}

function metrics(data, suffix) {
  const read = key => JSON.parse(data['bukwosha_' + key + suffix] || '{}');
  const letters = Object.keys(read('treker')).length;
  const days = Object.keys(read('daily').days || {}).length;
  const steps = read('tropa').totalBumps || 0;
  const garden = read('adventure_v1').garden?.results?.length || 0;
  return [['Буквы', letters + '/33'], ['Задания дня', days], ['Шаги Тропы', steps], ['Сад слов', garden + '/6']];
}
function summary(data, suffix) {
  const books = JSON.parse(data['shelf'+suffix] || '[]').length;
  const games = JSON.parse(data['petFav'+suffix] || '[]').length;
  return metrics(data, suffix).map(([label, amount]) => label + ' ' + amount).join(' · ')
    + ' · Книги ' + books + ' · Любимые игры ' + games + (data['resume'+suffix] ? ' · Есть закладка' : '');
}
function planChanges(local, cloud) {
  const describe = raw => {
    if (!raw) return 'нет плана';
    const plan = JSON.parse(raw);
    if (!Array.isArray(plan?.days) || !Array.isArray(plan.history)) return 'план повреждён';
    const marks = plan.days.map((mark,i) => mark >= 2 ? i+1 : '').filter(Boolean);
    const easy = plan.days.map((mark,i) => mark % 2 ? i+1 : '').filter(Boolean);
    return 'с '+plan.start+', отмеченные дни '+(marks.join(', ') || '—')+', попроще '+(easy.join(', ') || '—')
      +', прошлых занятий '+plan.history.length;
  };
  return profiles.map((suffix,index) => {
    const key = 'bukwosha_weekplan'+suffix;
    if (local[key] === cloud[key]) return '';
    const label = ['Котёнок','Лисёнок','Зайчонок','Мишка'][index];
    return ' План «'+label+'» на устройстве — '+describe(local[key])+'. В кабинете — '+describe(cloud[key])+'.';
  }).join('');
}

function routeChanges(local, cloud) {
  const describe=raw=>{
    if(!raw)return 'нет занятия';
    const data=routeState(JSON.parse(raw));
    if(!data)return 'закладка повреждена';
    const done=Array.from({length:data.total},(_,i)=>data.solved&(1<<i)?i+1:null).filter(Boolean);
    const state=!data.started?'ещё не начали':data.finished?'закрыто':'шаг '+(data.step+1);
    return 'вариант '+(data.route+1)+', '+state+', выполнены шаги '+(done.join(', ')||'—');
  };
  return routeKeys.map((key,i)=>{
    if(local[key]===cloud[key])return '';
    const label=['Котёнок','Лисёнок','Зайчонок','Мишка'][i];
    return ' Занятие «'+label+'» на устройстве — '+describe(local[key])+'. В кабинете — '+describe(cloud[key])+'.';
  }).join('');
}

export function startSync(owner, post) {
  const $ = name => document.querySelector('[data-' + name + ']');
  const link = $('account-link');
  const status = (message, problem = false) => {
    if ($('sync-status')) $('sync-status').textContent = message;
    link.toggleAttribute('data-attention', problem);
    if (!problem && $('sync-retry')) $('sync-retry').hidden = true;
    if (problem) {
      link.title = 'Откройте кабинет и проверьте сохранение';
    } else {
      link.title = (document.documentElement.lang === 'en' ? 'Family account' : 'Семейный кабинет')
        + (link.hasAttribute('data-plus') ? ' ★' : '');
    }
    link.setAttribute('aria-label', link.title);
  };
  const suffix = ['1','2','3'].includes(localStorage.getItem('bukwosha_family')) ? '_' + localStorage.getItem('bukwosha_family') : '';
  let paint, panel;
  const paintPanel = data => {
    if (!paint) return;
    // An optional view must never prevent an otherwise valid snapshot from saving.
    try { paint(data); } catch { panel.hidden = true; paint = null; showPanelError(); }
  };
  function showPanelError() {
    const error = $('family-error');
    if (error) error.hidden = false;
  }
  for (const [name, init] of [['family-tools','start'],['family-lessons','startPlan'],['family-awards','startAwards']]) {
    const root = $(name);
    if (!root) continue;
    panel = root;
    import(root.getAttribute('data-'+name)).then(module => {
      if (stopped) return;
      paint = module[init](root, suffix);
      paintPanel(collect(localStorage));
      if (!root.hidden && location.hash === '#'+root.id) root.scrollIntoView({block:'start',behavior:'instant'});
    }).catch(showPanelError);
    break;
  }
  const read = () => {
    const data = collect(localStorage);
    paintPanel(data);
    const stats = $('account-stats');
    if (stats) stats.replaceChildren(...metrics(data, suffix).map(([label, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt'), amount = document.createElement('dd');
      term.textContent = label;
      amount.textContent = value;
      row.append(term, amount);
      return row;
    }));
    return data;
  };
  const metadata = () => JSON.parse(localStorage.getItem(metaKey) || 'null');
  let revision, base, busy, pending = false, pendingLoad = false, stopped = false, waiting = false, timer;
  function saved(value, rev) {
    base = value;
    revision = rev;
    const next = JSON.stringify({ owner, base, revision });
    if (localStorage.getItem(metaKey) !== next) localStorage.setItem(metaKey, next);
    status(rev ? 'Сохранено в кабинете' : 'Новые занятия сохранятся автоматически');
  }
  async function restore(cloud) {
    const current=collect(localStorage);
    const snapshot=asText(current);
    const previous = localStorage.getItem(metaKey);
    const routeOnly=keys.every(key=>routeKeys.includes(key)||current[key]===cloud.data[key]);
    let tales = [];
    if (!routeOnly && Object.keys(cloud.data).some(key => /^(shelf|resume)/.test(key))) {
      const response = await fetch('/js/tales.json', {signal: window.AbortSignal?.timeout?.(9000)});
      if (!response.ok) throw Error('Catalogue unavailable');
      tales = await response.json();
    }
    if (stopped) return;
    if (previous !== localStorage.getItem(metaKey) || snapshot !== asText(collect(localStorage))) return conflict(cloud);
    const local = unpack(cloud.data, tales,metadata()?.owner===owner?localStorage:null);
    const changedKeys=keys.filter(key=>current[key]!==cloud.data[key]).map(localKey);
    const before = changedKeys.map(key => localStorage.getItem(key));
    try {
      for (const key of changedKeys) {
        if (local[key]) localStorage.setItem(key, local[key]);
        else localStorage.removeItem(key);
      }
      saved(asText(read()), cloud.revision);
    } catch (e) {
      changedKeys.forEach((key, i) => before[i] == null ? localStorage.removeItem(key) : localStorage.setItem(key, before[i]));
      throw e;
    }
    if(routeOnly){
      waiting=false;
      if(changedKeys.includes('bukwosha_lesson'+suffix))document.dispatchEvent(new window.Event('lesson:restored'));
      return;
    }
    stopped = true;
    location.reload();
  }
  function conflict(cloud) {
    waiting = true;
    status('Сохранения различаются. Выберите версию для всех профилей.', true);
    const box = $('sync-conflict');
    if (!box) return;
    box.hidden = false;
    const local=collect(localStorage);
    $('sync-compare').textContent = 'Для этого профиля в кабинете — ' + summary(cloud.data, suffix) + '.'
      + planChanges(local, cloud.data) + routeChanges(local,cloud.data) + ' Выбранная версия заменит другую.';
    box.querySelectorAll('button').forEach(button => {
      button.onclick = () => {
        if (!waiting || !confirm('Заменить данные всех профилей выбранной версией?')) return;
        waiting = false;
        box.hidden = true;
        if (button.dataset.syncUse === 'cloud') {
          waiting = true;
          restore(cloud).catch(() => { waiting = false; failure(); });
        } else {
          revision = cloud.revision;
          base = asText(cloud.data);
          run(false, false, true);
        }
      };
    });
  }
  async function sync(load, keepalive, explicit) {
    if (load || revision == null) {
      const cloud = await post({ action: 'load' }, keepalive);
      if (stopped) return;
      if (!Number.isInteger(cloud.revision) || !cloud.data) throw Error('Invalid revision');
      const local = read();
      switch (decide(owner, metadata(), local, cloud)) {
        case 'same': return saved(asText(local), cloud.revision);
        case 'restore': return restore(cloud);
        case 'ask': return conflict(cloud);
        case 'save': revision = cloud.revision; base = asText(cloud.data); break;
      }
    }
    const data = read();
    const sent = asText(data);
    if (sent === base) return;
    const last = metadata();
    // Clearing all browser data is not a request to delete the cloud copy.
    // The individual reset controls leave this metadata intact.
    if (!explicit && !last && revision > 0 && sent === '{}') {
      if (!keepalive) return sync(true, false, false);
      return;
    }
    if (!explicit && last && (last.owner !== owner || last.revision > revision)) {
      if (last.owner !== owner) throw Error('Account changed');
      return sync(true, false, false);
    }
    if(!explicit&&revision>0){
      const before=JSON.parse(base);
      if(routeKeys.some(key=>before[key]&&!data[key]))return sync(true,keepalive,false);
    }
    status('Сохраняем…');
    const result = await post({ action: 'save', revision, data, format: 4 }, keepalive);
    if(stopped)return;
    if (result.revision !== revision + 1) throw Error('Invalid revision');
    const newest=metadata();
    if(newest?.owner===owner&&newest.revision>result.revision){
      pending=pendingLoad=true;
      return;
    }
    if(newest&&newest.owner!==owner&&newest.owner!==last?.owner)throw Error('Account changed');
    saved(sent, result.revision);
    if (asText(read()) !== sent) pending = true;
  }
  function failure() {
    status('Облако недоступно. Ваши отметки остаются на устройстве.', true);
    const retry = $('sync-retry');
    if (retry) {
      retry.hidden = false;
      retry.onclick = () => { retry.hidden = true; run(true); };
    }
  }
  function run(load = false, keepalive = false, explicit = false) {
    if (stopped || waiting) return;
    if (busy) { pending = true; pendingLoad ||= load; return busy; }
    busy = sync(load, keepalive, explicit).catch(async e => {
      if (e.status !== 409) return failure();
      try { await sync(true, false, false); } catch { failure(); }
    }).finally(() => {
      busy = null;
      if (pending) {
        const reload=pendingLoad;
        pending = pendingLoad = false;
        run(reload, true);
      }
    });
    return busy;
  }
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => run(), 350);
  }
  document.addEventListener('family:progress', changed);
  document.addEventListener('lesson:changed', changed);
  document.addEventListener('tropa:change', changed);
  window.addEventListener('online', () => run(true));
  const leave=()=>{clearTimeout(timer);run(false,true);};
  window.addEventListener('pagehide',leave);
  window.addEventListener('pageshow',e=>{if(e.persisted)run(true);});
  document.addEventListener('visibilitychange', () => document.hidden?leave():run(true));
  window.addEventListener('storage', e => {
    if (e.key === 'bukwosha_account_changed') { stopped=true; clearTimeout(timer); return; }
    if (e.key === 'bukwosha_family') { stopped = true; location.reload(); return; }
    if (e.key === metaKey && !busy && !waiting) run(true);
  });
  run(true);
  return { async stop() {
    clearTimeout(timer);
    await busy;
    await run(false, true);
    stopped = true;
  }};
}
