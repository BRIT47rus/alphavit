// One replaceable snapshot per active browser. Neither the path nor any DOM text
// is sent. The server resolves a signed-in user from its own session.
const optOut = 'bukwosha_presence_off';
const tempKey = 'bukwosha_presence_window';
// Mirror the public catalogue and the allowlist in studio-stats.php. Inspect a
// game destination locally. Never forward its query string, anchor or link text.
const gameIds = new Set([
  'study','game','missing-letter','spot-it','draw-letter','coloring','dorozhka','parovozik-zvukov',
  'bubbles','match3','memory','trace-letter','snake','mosaic','risuika','laberint','zaitsev-cubes',
  'letter-piano','build-word','build-sentence','slovarnye-slova-beta','rebus','trainer','word-train',
  'typewriter','skazki-po-slogam','find-cats','journey','logopediya-parol-bukv','logopediya-parol-slogi',
  'logopediya-volshebnaya-bukva','logopediya-kruzhochki','logopediya-glasnye-soglasnye',
  'logopediya-pervyj-zvuk','logopediya-tverdye-myagkie','logopediya-mozaika','logopediya-bukvy',
]);
export function gameDestination(link) {
  if (!link || link.hasAttribute('download') || link.origin !== 'https://game.bukwosha.ru') return null;
  const route = /^\/([a-z0-9-]+)\/?$/.exec(link.pathname)?.[1];
  const id = route === 'post' ? new URLSearchParams(link.search).get('postGame') : route;
  return gameIds.has(id) ? id : null;
}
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
// The only information allowed in this request is a fixed catalogue code.
// It never enters the live feed. Respect the preference even on pagehide.
function learning(win) {
  const doc = win.document;
  const state = doc.documentElement.dataset;
  let stopped = false;
  function send(counter) {
    try {
      if (stopped || disabled(win) || !win.navigator.onLine || win.localStorage.getItem(optOut)==='1') return;
      void win.fetch('/auth/learning.php', {
        method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',
        body:JSON.stringify({counter}), referrerPolicy:'no-referrer', cache:'no-store', keepalive:true,
      }).catch(()=>{});
    } catch { /* Optional, including when browser storage is blocked. */ }
  }
  win.addEventListener('storage',e=>{ if (e.key==='bukwosha_account_changed') stopped=true; });
  if (win.location.pathname==='/poisk/') {
    const submitted = () => {
      const code=state.searchCounter;
      delete state.searchCounter;
      if (code==='search:found' || /^(miss|partial):(all|game|book|paint|trace|print|riddle):(dino|space|animals|auto|robots|unicorn|princess|season|holiday|sea|nature|food|chess|music|english|math|logic|crossword|tongue|sound|syllable|letter|read|other)$/.test(code)) send(code);
    };
    doc.addEventListener('search:submitted', submitted);
    submitted(); // The initial search can finish before /auth/status.php.
    return;
  }
  const ids = ['letters','words','join','garden','seed','fish'];
  let active;
  function finish(result) {
    if (!active || active!==state.lessonTask) return;
    send('lesson:'+result+':'+active);
    active=null;
  }
  function attempt() {
    active=ids.includes(state.lessonTask) ? state.lessonTask : null;
    if (state.lessonDone==='1') finish('done');
  }
  doc.addEventListener('lesson:attempt', attempt);
  doc.addEventListener('lesson:credited', ()=>{ if (state.lessonDone==='1') finish('done'); });
  win.addEventListener('pagehide', ()=>finish('left'));
  win.addEventListener('pageshow', e=>{ if (e.persisted && !state.lessonDone) attempt(); });
  attempt();
}

export function startVisits(win, account) {
  const doc = win.document;
  const control = doc.querySelector('[data-visit-preference]');
  if (control) return preference(win,control);
  const area = visitArea(win.location.pathname);
  if (account?.presence !== true || disabled(win) || (account.authenticated && !account.csrf)) return;
  if (win.location.pathname==='/poisk/' || new URLSearchParams(win.location.search).get('lesson')==='1') learning(win);
  if (!area) return;
  let timer, active = Date.now(), last = 0, lastAction = 0, activity = 'view', busy = false, stopped = false;
  const headers = {'Content-Type':'application/json'};
  if (account.authenticated) headers['X-Bukwosha-CSRF'] = account.csrf;
  const submit = async (packet, keepalive = false) => {
    const response = await win.fetch('/auth/presence.php', {
      method:'POST', headers, body:JSON.stringify(packet), credentials:'same-origin', referrerPolicy:'origin',
      cache:'no-store', signal:win.AbortSignal?.timeout?.(8000), keepalive,
    });
    if ([401,403,404].includes(response.status)) stopped = true;
  };
  async function send() {
    win.clearTimeout(timer);
    const now = Date.now();
    if (stopped || busy || doc.hidden || now-active > 65000 || !win.navigator.onLine) return;
    if (now-last < 5000) { timer = win.setTimeout(send, 5000-(now-last)); return; }
    try {
      if (disabled(win) || win.localStorage.getItem(optOut) === '1') return;
      const packet = {visitor:visitor(win, now),area,activity:now-lastAction<40000 ? activity : 'view'};
      last = now;
      busy = true;
      await submit(packet);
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
  // Keep an actual departure independent of the heartbeat timer and any pending
  // request. A refresh never replays this packet. Cross-tab dedup is server-side.
  let previousGame, previousTime = 0;
  const openGame = e => {
    if (stopped || doc.hidden || !win.navigator.onLine || disabled(win) || e.defaultPrevented
        || (e.type === 'auxclick' ? e.button !== 1 : e.button !== 0)) return;
    const game = gameDestination(e.target.closest?.('a[href]'));
    const now = Date.now();
    if (!game || (game === previousGame && now-previousTime < 60000)) return;
    try {
      if (win.localStorage.getItem(optOut) === '1') return;
      const packet = {visitor:visitor(win,now), area, activity:'play', game};
      previousGame = game;
      previousTime = now;
      void submit(packet,true).catch(()=>{});
    } catch { /* A storage restriction must not block the link. */ }
  };
  doc.addEventListener('click',openGame,{passive:true});
  doc.addEventListener('auxclick',openGame,{passive:true});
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
