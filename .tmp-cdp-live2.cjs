/* Живой прогон №2 волны menu2: премиум-модалка, ⚙️, Трофеи, 🎬+звёзды, AdBanner. */
const CDP_PORT = Number(process.argv[2] || 9334);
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
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws fail')); });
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
  return { send, events };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const { execFile } = require('child_process');
  const chrome = execFile(CHROME, [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--user-data-dir=' + require('os').tmpdir() + '\\cdp-menu2b-' + CDP_PORT,
    '--window-size=900,500', 'about:blank',
  ]);
  await sleep(2500);
  const targets = await httpJson('/json');
  const page = targets.find(t => t.type === 'page');
  const c = await connect(page.webSocketDebuggerUrl);
  const out = {};
  c.send('Runtime.enable');
  c.send('Network.enable');

  const evalJs = async (expr) => {
    const r = await c.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const drain = () => c.events.splice(0);

  c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: 'http://localhost:8932/' });
  await sleep(6000);
  for (let i = 0; i < 10 && !(await evalJs(`!!document.querySelector('[aria-label="Играем"]')`)); i++) await sleep(1000);

  const stars0 = await evalJs(`(() => { for (const d of document.querySelectorAll('div')) { const t=(d.textContent||'').trim(); if (t.startsWith('⭐') && !d.querySelector('div')) return t; } return null; })()`);
  out.starsStart = stars0;

  // ── 1. Премиум-модалка: «Играем» → закрытая игра (match3) ──
  await evalJs(`(() => { const c = document.querySelector('[aria-label="Играем"]'); c.click(); return 1; })()`);
  await sleep(1600);
  const lockedLabel = await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /закрыта/.test(e.getAttribute('aria-label'))); return el ? el.getAttribute('aria-label') : null; })()`);
  out.lockedGame = lockedLabel;
  await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /закрыта/.test(e.getAttribute('aria-label'))); if (el) el.click(); return 1; })()`);
  await sleep(1200);
  const modalText = await evalJs(`(() => { const t = document.body.innerText; return /Открой все игры|звёзд|Премиум/.test(t) ? t.slice(0, 120).replace(/\\s+/g, ' ') : null; })()`);
  out.premiumModalText = modalText;
  // закрыть «Позже»/крестик: ищем кнопку с текстом «Позже» или aria-label «Закрыть»
  const closed = await evalJs(`(() => { const btn = [...document.querySelectorAll('[aria-label]')].find(e => /Закрыть|Позже/.test(e.getAttribute('aria-label'))) || [...document.querySelectorAll('div[role="button"], div[role="imagebutton"]')].find(e => /Позже/.test(e.textContent||'')); if (btn) { btn.click(); return btn.getAttribute('aria-label') || btn.textContent.slice(0,20); } return null; })()`);
  out.modalClosedBy = closed;
  await sleep(800);
  const modalGone = await evalJs(`(() => { const el = document.querySelector('[aria-label*="закрыта"]'); return el ? 'still-there' : 'ok'; })()`);
  out.afterClose = modalGone;

  // ── 2. ⚙️ → /parents → назад ──
  await evalJs(`(() => { const p = document.querySelector('[aria-label="Настройки для родителей"]'); p.click(); return 1; })()`);
  await sleep(2000);
  out.parentsReached = await evalJs(`(() => { const t = document.body.innerText; return /Родитель|родител|PIN|звезд|звёзд/.test(t) ? 'parents-screen' : document.body.innerText.slice(0,80); })()`);
  await evalJs(`(() => { const b = document.querySelector('[aria-label="Назад"]') || [...document.querySelectorAll('[aria-label]')].find(e => /Назад/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(1500);
  out.backFromParents = await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`);

  // ── 3. Трофеи ──
  await evalJs(`(() => { const t = document.querySelector('[aria-label="Трофеи"]'); t.click(); return 1; })()`);
  await sleep(2000);
  out.trophiesReached = await evalJs(`(() => { const t = document.body.innerText; return /Трофе|рекорд|достиж/.test(t) ? 'trophies-screen' : t.slice(0,80); })()`);
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Назад/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(1500);
  out.backFromTrophies = await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`);

  // ── 4. 🎬 видео-награда (fallback-заглушка) ──
  const adLabel0 = await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /видео/.test(e.getAttribute('aria-label'))); return el ? el.getAttribute('aria-label') : null; })()`);
  await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /видео/.test(e.getAttribute('aria-label'))); el.click(); return 1; })()`);
  await sleep(4500);
  const adLabel1 = await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /видео/.test(e.getAttribute('aria-label'))); return el ? el.getAttribute('aria-label') : null; })()`);
  const stars1 = await evalJs(`(() => { for (const d of document.querySelectorAll('div')) { const t=(d.textContent||'').trim(); if (t.startsWith('⭐') && !d.querySelector('div')) return t; } return null; })()`);
  out.ad = { before: adLabel0, after: adLabel1, starsBefore: stars0, starsAfter: stars1 };
  // закрываем возможный KidAlert
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Закрыть/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(500);

  // ── 5. Смена категории → сетка пересчитывается ──
  await evalJs(`(() => { const c = document.querySelector('[aria-label="Читаем"]'); c.click(); return 1; })()`);
  await sleep(1600);
  out.categorySwitch = await evalJs(`(() => { const w = [...document.querySelectorAll('[aria-label]')].find(e => /, игры$/.test(e.getAttribute('aria-label'))); return w ? w.getAttribute('aria-label') : null; })()`);

  const evs = drain();
  const consoleErrs = [];
  const bad = [];
  for (const ev of evs) {
    if (ev.method === 'Runtime.exceptionThrown') consoleErrs.push('EXC ' + JSON.stringify(ev.params).slice(0, 250));
    if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') consoleErrs.push('ERR ' + JSON.stringify(ev.params.args).slice(0, 250));
    if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrs.push('LOG ' + ev.params.entry.text.slice(0, 250));
    if (ev.method === 'Network.responseReceived' && ev.params.response.status >= 400) bad.push(ev.params.response.status + ' ' + ev.params.response.url.slice(-70));
    if (ev.method === 'Network.loadingFailed') bad.push('FAILED ' + (ev.params.errorText || ''));
  }
  out.console = consoleErrs;
  out.badResponses = bad;

  // ── 6. AdBanner на 1024×768 ──
  c.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: 'http://localhost:8932/' });
  await sleep(6000);
  for (let i = 0; i < 10 && !(await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`)); i++) await sleep(1000);
  out.banner = await evalJs(`(() => {
    const ifr = document.querySelector('iframe');
    if (!ifr) return 'no iframe banner';
    const b = ifr.getBoundingClientRect();
    const cat = document.querySelector('[aria-label="Учимся"]').getBoundingClientRect();
    return { bannerTop: +b.top.toFixed(1), bannerBottom: +b.bottom.toFixed(1), catBottom: +cat.bottom.toFixed(1), overlap: cat.bottom > b.top + 0.5, viewportH: innerHeight };
  })()`);
  const evs2 = drain();
  for (const ev of evs2) {
    if (ev.method === 'Runtime.exceptionThrown') out.console.push('EXC ' + JSON.stringify(ev.params).slice(0, 250));
    if (ev.method === 'Network.responseReceived' && ev.params.response.status >= 400) out.badResponses.push(ev.params.response.status + ' ' + ev.params.response.url.slice(-70));
    if (ev.method === 'Network.loadingFailed') out.badResponses.push('FAILED ' + (ev.params.errorText || ''));
  }

  console.log(JSON.stringify(out, null, 1));
  chrome.kill();
  process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
