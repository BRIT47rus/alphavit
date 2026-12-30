// Website profiles have their own revision stream. Never send the game save,
// account credentials, child names, age questionnaire, recordings or all of localStorage.
const metaKey = 'bukwosha_site_sync_v1';
const keys = ['', '_1', '_2', '_3'].flatMap(suffix =>
  ['treker', 'daily', 'tropa', 'adventure_v1'].map(id => 'bukwosha_' + id + suffix));
const asText = data => JSON.stringify(data, keys);

export function collect(storage) {
  const data = {};
  for (const key of keys) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object') continue;
    // Do not turn a new browser's automatic empty Tropa/day into a conflict.
    if (key.startsWith('bukwosha_tropa') && !value.started && !value.totalBumps && !value.items?.length) continue;
    if (key.startsWith('bukwosha_treker') && !Object.keys(value).length) continue;
    if (key.startsWith('bukwosha_daily') && !Object.keys(value.days || {}).length) continue;
    if (key.startsWith('bukwosha_adventure_v1') && !value.stage && !value.done?.length && !value.garden?.results?.length && !value.part && !value.date) continue;
    data[key] = raw;
  }
  return data;
}

export function decide(owner, previous, local, cloud) {
  const here = asText(local);
  if (here === asText(cloud.data)) return 'same';
  if (previous?.owner === owner) {
    if (here === previous.base) return 'restore';
    if (previous.revision === cloud.revision) return 'save';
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
  return [['Буквы', letters + '/33'], ['Дни занятий', days], ['Шаги Тропы', steps], ['Сад слов', garden + '/6']];
}
function summary(data, suffix) {
  return metrics(data, suffix).map(([label, amount]) => label + ' ' + amount).join(' · ');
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
  const read = () => {
    const data = collect(localStorage);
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
  let revision, base, busy, pending = false, stopped = false, waiting = false, timer;
  function saved(value, rev) {
    base = value;
    revision = rev;
    const next = JSON.stringify({ owner, base, revision });
    if (localStorage.getItem(metaKey) !== next) localStorage.setItem(metaKey, next);
    status(rev ? 'Сохранено в кабинете' : 'Новые занятия сохранятся автоматически');
  }
  function restore(cloud) {
    // All keys are fixed. An empty remote slot may represent an intentional reset.
    for (const key of keys) {
      if (Object.hasOwn(cloud.data, key)) {
        if (typeof cloud.data[key] !== 'string') throw Error('Invalid save');
        JSON.parse(cloud.data[key]);
      }
    }
    const before = keys.map(key => localStorage.getItem(key));
    try {
      for (const key of keys) {
        if (cloud.data[key]) localStorage.setItem(key, cloud.data[key]);
        else localStorage.removeItem(key);
      }
      saved(asText(read()), cloud.revision);
    } catch (e) {
      keys.forEach((key, i) => before[i] == null ? localStorage.removeItem(key) : localStorage.setItem(key, before[i]));
      throw e;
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
    $('sync-compare').textContent = 'Для этого профиля в кабинете — ' + summary(cloud.data, suffix) + '. Выбранная версия заменит другую.';
    box.querySelectorAll('button').forEach(button => {
      button.onclick = () => {
        if (!waiting || !confirm('Заменить данные всех профилей выбранной версией?')) return;
        waiting = false;
        box.hidden = true;
        if (button.dataset.syncUse === 'cloud') {
          try { restore(cloud); } catch { failure(); }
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
    if (!explicit && last && (last.owner !== owner || last.revision > revision)) {
      if (last.owner !== owner) throw Error('Account changed');
      return sync(true, false, false);
    }
    status('Сохраняем…');
    const result = await post({ action: 'save', revision, data }, keepalive);
    if (result.revision !== revision + 1) throw Error('Invalid revision');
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
    if (busy) { pending = true; return busy; }
    busy = sync(load, keepalive, explicit).catch(async e => {
      if (e.status !== 409) return failure();
      try { await sync(true, false, false); } catch { failure(); }
    }).finally(() => {
      busy = null;
      if (pending) { pending = false; run(false, true); }
    });
    return busy;
  }
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => run(), 350);
  }
  document.addEventListener('family:progress', changed);
  document.addEventListener('tropa:change', changed);
  window.addEventListener('online', () => run(true));
  window.addEventListener('pagehide', () => run(false, true));
  document.addEventListener('visibilitychange', () => run(!document.hidden, document.hidden));
  window.addEventListener('storage', e => {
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
