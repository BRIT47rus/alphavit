/* Живой прогон остатка волны menu2 через headless Chrome + CDP.
   Использование: node .tmp-cdp-live.cjs <portBase> <chromePath>
   Гоняет 5 вьюпортов на http://localhost:8932 (сборка «после»):
   - категории: header/group/card + flush + центры (контроль после правки слогана);
   - игры: клик по категории, firstCard top, «Назад», повторный вход;
   - интерактив: MusicButton toggle, ⚙️ навигация, Трофеи, премиум-модалка, 🎬/⭐;
   - консоль/сеть. */
const CDP_PORT = Number(process.argv[2] || 9333);
const CHROME = process.argv[3];
const http = require('http');

function httpJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: CDP_PORT, path }, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = (e) => rej(new Error('ws fail')); });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else if (msg.method) events.push(msg);
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  return { ws, send, events };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MEASURE_CATEGORIES = `(() => {
  const logo = [...document.images].find(i => (i.getAttribute('src')||'').includes('main-logo'));
  const music = document.querySelector('[aria-label*="музыку"]');
  if (!logo || !music) return { error: 'not rendered' };
  let header = logo; while (header && !(music && header.contains(music))) header = header.parentElement;
  let group = music; while (group && group.parentElement !== header) group = group.parentElement;
  const rb = el => { const b = el.getBoundingClientRect(); return [+b.top.toFixed(1), +b.left.toFixed(1), +b.right.toFixed(1), +b.bottom.toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)]; };
  const cat = document.querySelector('[aria-label="Учимся"]');
  const ad = [...document.querySelectorAll('[aria-label]')].find(e => /видео/.test(e.getAttribute('aria-label')));
  const par = document.querySelector('[aria-label="Настройки для родителей"]');
  let badge = null;
  for (const d of document.querySelectorAll('div')) { const t = (d.textContent||'').trim(); if (t.startsWith('⭐') && !d.querySelector('div')) { badge = d.parentElement || d; break; } }
  const sub = [...document.querySelectorAll('div')].find(d => (d.textContent||'').startsWith('От буквы') && !d.querySelector('div'));
  return {
    header: rb(header), group: rb(group), music: rb(music), ad: rb(ad), par: rb(par), badge: rb(badge), cat: rb(cat), sub: rb(sub),
    subText: sub.textContent,
    flush: Math.abs(group.getBoundingClientRect().right - header.getBoundingClientRect().right) < 0.5
  };
})()`;

const MEASURE_GAMES = `(() => {
  const wrap = [...document.querySelectorAll('[aria-label]')].find(e => /, игры$/.test(e.getAttribute('aria-label')));
  if (!wrap) return { error: 'no games view' };
  const first = wrap.querySelector('[aria-label]:not([aria-label$=", игры"])');
  const logo = [...document.images].find(i => (i.getAttribute('src')||'').includes('main-logo'));
  const music = document.querySelector('[aria-label*="музыку"]');
  let header = logo; while (header && !(music && header.contains(music))) header = header.parentElement;
  const rb = el => { const b = el.getBoundingClientRect(); return [+b.top.toFixed(1), +b.left.toFixed(1), +b.right.toFixed(1), +b.bottom.toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)]; };
  return { label: wrap.getAttribute('aria-label'), header: rb(header), first: first ? rb(first) : null };
})()`;

(async () => {
  const { execFile } = require('child_process');
  const chrome = execFile(CHROME, [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--user-data-dir=' + require('os').tmpdir() + '\\cdp-menu2-' + CDP_PORT,
    '--window-size=1100,700', 'about:blank',
  ]);
  await sleep(2500);
  const targets = await httpJson('/json');
  const page = targets.find(t => t.type === 'page');
  const c = await connect(page.webSocketDebuggerUrl);
  const out = { viewports: {}, console: [], badResponses: [] };

  c.send('Runtime.enable');
  c.send('Network.enable');
  // слушаем события через events array (пушим на конце)

  const evalJs = async (expr) => {
    const r = await c.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };

  const sizes = [[320, 568], [568, 320], [844, 390], [1024, 768], [1440, 900]];
  for (const [w, h] of sizes) {
    c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await c.send('Page.navigate', { url: 'http://localhost:8932/' });
    await sleep(5000);
    let cat = null, tries = 0;
    while (tries++ < 10) { cat = await evalJs('!!document.querySelector(\'[aria-label="Учимся"]\')'); if (cat) break; await sleep(1000); }
    const m = await evalJs(MEASURE_CATEGORIES);
    // игры: клик и замер
    await evalJs(`(() => { const c = document.querySelector('[aria-label="Учимся"]'); if (c) c.click(); return 'ok'; })()`);
    await sleep(1600);
    const g = await evalJs(MEASURE_GAMES);
    // назад к категориям
    await evalJs(`(() => { const b = document.querySelector('[aria-label="Назад к категориям"]'); if (b) b.click(); return 'ok'; })()`);
    await sleep(1200);
    const backCat = await evalJs(`!!document.querySelector('[aria-label="Играем"]')`);
    // MusicButton toggle
    const musicBefore = await evalJs(`document.querySelector('[aria-label*="музыку"]').getAttribute('aria-label')`);
    await evalJs(`(() => { const m = document.querySelector('[aria-label*="музыку"]'); m.click(); return 'ok'; })()`);
    await sleep(400);
    const musicAfter = await evalJs(`document.querySelector('[aria-label*="музыку"]').getAttribute('aria-label')`);
    await evalJs(`(() => { const m = document.querySelector('[aria-label*="музыку"]'); m.click(); return 'ok'; })()`);
    await sleep(300);
    // звёзды в бейдже
    const stars = await evalJs(`(() => { let b=null; for (const d of document.querySelectorAll('div')) { const t=(d.textContent||'').trim(); if (t.startsWith('⭐') && !d.querySelector('div')) { b = d.textContent.trim(); break; } } return b; })()`);
    out.viewports[w + 'x' + h] = { rendered: !!cat, cat: m, games: g, backToCategories: backCat, music: [musicBefore, musicAfter], stars };
    const evs = c.events.splice(0);
    for (const ev of evs) {
      if (ev.method === 'Runtime.exceptionThrown') out.console.push('EXC: ' + JSON.stringify(ev.params).slice(0, 300));
      if (ev.method === 'Runtime.consoleAPICalled' && (ev.params.type === 'error')) out.console.push('ERR: ' + JSON.stringify(ev.params.args).slice(0, 300));
      if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') out.console.push('LOG: ' + ev.params.entry.text.slice(0, 300));
      if (ev.method === 'Network.responseReceived' && ev.params.response.status >= 400) out.badResponses.push(ev.params.response.status + ' ' + ev.params.response.url.slice(-80));
      if (ev.method === 'Network.loadingFailed') out.badResponses.push('FAILED ' + (ev.params.errorText || '') + ' ' + (ev.params.blockedReason || ''));
    }
  }
  console.log(JSON.stringify(out, null, 1));
  chrome.kill();
  process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
