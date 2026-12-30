// One replaceable snapshot per active browser. Neither the path nor any DOM text
// is sent. The server resolves a signed-in user from its own session.
const optOut = 'bukwosha_presence_off';
const tempKey = 'bukwosha_presence_window';
const areas = {
  '':'home', igry:'games', skazki:'tales', pechat:'print', roditelyam:'parents',
  'sovet-roditeley':'council', 'plan-na-nedelyu':'plan', otchet:'report',
  'treker-bukv':'tracker', priklyucheniya:'garden', 'zadanie-na-segodnya':'daily',
  kot:'cat', poleznoe:'tools', bukva:'tools', podbor:'tools', raskraski:'print',
  'chto-delat-esli':'parents', 'podgotovka-k-shkole':'tools',
};
export function visitArea(path) {
  const key = path.replace(/^\/en\//,'/').split('/')[1];
  if (!key && path !== '/' && path !== '/en/') return null;
  // Keep account settings, payments, searches and personalised projects out of the feed.
  if (/^\/(?:en\/)?(?:auth|payment|subscription|upravlenie|poisk|oferta|privacy|vozvrat|kniga-na-pamyat|skazki\/(?:moya-kniga|s-imenem)|pechat\/(?:moya-azbuka|diplomy)|dz|vk-callback|play)(?:\/|$)/.test(path)) return null;
  return Object.hasOwn(areas,key) ? areas[key] : key.startsWith('trenazher') ? 'tools' : 'other';
}
function visitor(win, now) {
  const storage = win.localStorage;
  const [id, until] = (storage.getItem(tempKey) || '').split(':');
  if (/^[a-f0-9]{32}$/.test(id) && +until > now && +until <= now+900000) {
    // Do not count a continuously active browser twice at the 15-minute boundary.
    if (+until-now < 840000) storage.setItem(tempKey,id+':'+(now+900000));
    return id;
  }
  const bytes = win.crypto.getRandomValues(new Uint8Array(16));
  const next = [...bytes].map(n=>n.toString(16).padStart(2,'0')).join('');
  storage.setItem(tempKey,next+':'+(now+900000));
  return next;
}
function disabled(win) {
  return win.navigator.doNotTrack === '1' || win.navigator.globalPrivacyControl === true;
}
function preference(win, root) {
  const button = root.querySelector('button'), note = root.querySelector('[role=status]');
  const render = () => {
    root.hidden = false;
    try {
      const off = win.localStorage.getItem(optOut) === '1';
      button.textContent = off ? 'Разрешить показ активности' : 'Скрыть мою активность';
      button.hidden = disabled(win);
      note.textContent = disabled(win) ? 'Показ активности отключён настройками браузера.'
        : off ? 'Показ активности отключён в этом браузере.' : 'Показ активности разрешён в этом браузере.';
    } catch {
      button.hidden = true;
      note.textContent = 'Хранилище недоступно. Активность не передаётся.';
    }
  };
  button.onclick = () => {
    try {
      const store = win.localStorage;
      if (store.getItem(optOut)) store.removeItem(optOut);
      else { store.setItem(optOut,'1'); store.removeItem(tempKey); }
      render();
    } catch { note.textContent = 'Не удалось изменить настройку браузера.'; }
  };
  win.addEventListener('storage',e=>{ if (e.key===optOut || !e.key) render(); });
  render();
}
export function startVisits(win, account) {
  const doc = win.document;
  const control = doc.querySelector('[data-visit-preference]');
  if (control) return preference(win,control);
  const area = visitArea(win.location.pathname);
  if (!area || account?.presence !== true || disabled(win) || (account.authenticated && !account.csrf)) return;
  let timer, active = Date.now(), last = 0, lastAction = 0, activity = 'view', busy = false, stopped = false;
  const headers = {'Content-Type':'application/json'};
  if (account.authenticated) headers['X-Bukwosha-CSRF'] = account.csrf;
  async function send() {
    win.clearTimeout(timer);
    const now = Date.now();
    if (stopped || busy || doc.hidden || now-active > 65000 || !win.navigator.onLine) return;
    if (now-last < 5000) { timer = win.setTimeout(send, 5000-(now-last)); return; }
    try {
      if (win.localStorage.getItem(optOut) === '1') return;
      const packet = {visitor:visitor(win, now),area,activity:now-lastAction<40000 ? activity : 'view'};
      last = now;
      busy = true;
      const response = await win.fetch('/auth/presence.php', {
        method:'POST', headers, body:JSON.stringify(packet), credentials:'same-origin', referrerPolicy:'origin',
        cache:'no-store', signal:win.AbortSignal?.timeout?.(8000),
      });
      if ([401,403,404].includes(response.status)) stopped = true;
    } catch { /* Optional: keep the site usable if the live view is unavailable. */ }
    finally { busy = false; }
    if (!stopped && !doc.hidden) timer = win.setTimeout(send,30000);
  }
  const touch = (action = '') => {
    if (doc.hidden || stopped) return;
    const idle = Date.now()-active>65000;
    active = Date.now();
    if (action) {
      const changed = activity !== action || active-lastAction>=30000;
      activity = action;
      lastAction = active;
      if (changed) return void send();
    }
    if (idle || active-last>=30000) send();
  };
  const listen = (name, action) => doc.addEventListener(name,()=>touch(action),{passive:true});
  listen('lesson:solved','progress');
  listen('family:progress',area==='plan'?'plan':'progress');
  listen('council:saved','save');
  listen('scroll', area==='tales' ? 'read' : '');
  doc.addEventListener('pointerdown', e=>{
    const target = e.target.closest?.('main, canvas');
    if (!target && area!=='cat') return touch();
    if (area==='cat' || area==='garden' || (area==='games' && e.target.closest?.('canvas,[data-play]'))) touch('play');
    else if (area==='tales' && e.target.closest?.('#read,[data-reader]')) touch('read');
    else if (e.target.closest?.('.family-lessons,.family-goals')) touch('plan');
    else touch();
  },{passive:true});
  win.addEventListener('beforeprint',()=>touch('print'));
  win.addEventListener('pagehide',()=>win.clearTimeout(timer));
  win.addEventListener('pageshow',e=>{ if (e.persisted) { active=Date.now(); send(); } });
  win.addEventListener('online',send);
  doc.addEventListener('visibilitychange',()=>{
    if (doc.hidden) win.clearTimeout(timer);
    else { active=Date.now(); send(); }
  });
  win.addEventListener('storage',e=>{
    if (e.key===optOut || !e.key) send();
    if (e.key==='bukwosha_account_changed') { stopped = true; win.clearTimeout(timer); }
  });
  void send();
}

// The standalone kitten room does not load the family header.
if (typeof window !== 'undefined' && location.pathname==='/kot/' && !disabled(window)) {
  fetch('/auth/status.php',{cache:'no-store',referrerPolicy:'origin',credentials:'same-origin'})
    .then(response=>response.ok ? response.json() : null).then(account=>startVisits(window,account)).catch(()=>{});
}
