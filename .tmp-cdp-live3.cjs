/* Живой прогон №3 волны menu2: закрываем daily-модалку, затем честные текстовые проверки. */
const CDP_PORT = Number(process.argv[2] || 9335);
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
    '--user-data-dir=' + require('os').tmpdir() + '\\cdp-menu2c-' + CDP_PORT,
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

  c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: 'http://localhost:8932/' });
  await sleep(6000);
  for (let i = 0; i < 12 && !(await evalJs(`!!document.querySelector('[aria-label="Играем"]')`)); i++) await sleep(1000);

  // ── 0. Закрываем daily-модалку «Забрать +N ⭐» ──
  out.dailyModalClosed = await evalJs(`(() => {
    const btns = [...document.querySelectorAll('div[role="button"]')];
    const take = btns.find(b => /Забрать/.test(b.textContent || ''));
    if (take) { take.click(); return 'clicked: ' + (take.textContent || '').slice(0, 20); }
    return 'no daily modal';
  })()`);
  await sleep(800);
  out.modalReallyGone = await evalJs(`(() => { const t = document.body.innerText; return /С возвращением/.test(t) ? 'still-open' : 'closed'; })()`);

  // ── 1. Премиум-модалка ──
  await evalJs(`(() => { document.querySelector('[aria-label="Играем"]').click(); return 1; })()`);
  await sleep(1600);
  await evalJs(`(() => { const el = [...document.querySelectorAll('[aria-label]')].find(e => /закрыта/.test(e.getAttribute('aria-label'))); el.click(); return 1; })()`);
  await sleep(1200);
  out.premiumModal = await evalJs(`(() => { const t = document.body.innerText.replace(/\\s+/g, ' ').slice(0, 220); return t; })()`);
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Закрыть/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(800);
  out.premiumModalClosed = await evalJs(`(() => { const t = document.body.innerText; return /нужно 30 звёзд/.test(t) ? 'modal-gone-back-to-games' : t.slice(0, 60); })()`);
  // назад к категориям
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Назад к категориям/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(1300);

  // ── 2. ⚙️ → родители ──
  await evalJs(`(() => { document.querySelector('[aria-label="Настройки для родителей"]').click(); return 1; })()`);
  await sleep(2200);
  out.parents = await evalJs(`(() => { const t = document.body.innerText.replace(/\\s+/g, ' ').slice(0, 150); return t; })()`);
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Назад/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(1500);
  out.backFromParents = await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`);

  // ── 3. Трофеи ──
  await evalJs(`(() => { document.querySelector('[aria-label="Трофеи"]').click(); return 1; })()`);
  await sleep(2200);
  out.trophies = await evalJs(`(() => { const t = document.body.innerText.replace(/\\s+/g, ' ').slice(0, 150); return t; })()`);
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Назад/.test(e.getAttribute('aria-label'))); if (b) b.click(); return 1; })()`);
  await sleep(1500);
  out.backFromTrophies = await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`);

  // ── 4. Возврат из игры → категория сохраняется (lastGameCategoryRef): «Читаем» → игра «Буква потерялась»... она премиум; возьмём free-игру из «Учимся» (study) ──
  await evalJs(`(() => { document.querySelector('[aria-label="Читаем"]').click(); return 1; })()`);
  await sleep(1600);
  out.gamesLevel = await evalJs(`(() => { const w = [...document.querySelectorAll('[aria-label]')].find(e => /, игры$/.test(e.getAttribute('aria-label'))); return w ? w.getAttribute('aria-label') : null; })()`);
  await evalJs(`(() => { const b = [...document.querySelectorAll('[aria-label]')].find(e => /Назад к категориям/.test(e.getAttribute('aria-label'))); b.click(); return 1; })()`);
  await sleep(1300);
  out.backToCategories2 = await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`);

  // ── 5. Баннер (виден только ≥1024... на самом деле r.isWeb && !isMobilePhone: 844×390 — isMobilePhone true → баннера нет; проверяем на 1024×768) ──
  c.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: 'http://localhost:8932/' });
  await sleep(6000);
  for (let i = 0; i < 12 && !(await evalJs(`!!document.querySelector('[aria-label="Учимся"]')`)); i++) await sleep(1000);
  await evalJs(`(() => { const t = [...document.querySelectorAll('div[role="button"]')].find(b => /Забрать/.test(b.textContent||'')); if (t) t.click(); return 1; })()`);
  await sleep(800);
  out.banner = await evalJs(`(() => {
    const sv = [...document.querySelectorAll('div')].filter(d => d.style && (d.style.overflow === 'hidden' || d.getAttribute('style')||'').includes('overflow'));
    const cat = document.querySelector('[aria-label="Учимся"]').getBoundingClientRect();
    // баннер — контейнер AdBanner: последний ребёнок SafeAreaView высотой ~100+
    const cand = [...document.querySelectorAll('div')].filter(d => { const b = d.getBoundingClientRect(); return b.height >= 60 && b.height <= 220 && b.top > 600 && b.width > innerWidth - 2; });
    const bn = cand.length ? cand[cand.length - 1].getBoundingClientRect() : null;
    return { bannerFound: !!bn, banner: bn ? [+bn.top.toFixed(1), +bn.bottom.toFixed(1), +bn.height.toFixed(1)] : null, catBottom: +cat.bottom.toFixed(1), overlap: bn ? cat.bottom > bn.top + 0.5 : null, viewportH: innerHeight };
  })()`);
  const evs = c.events.splice(0);
  const consoleErrs = []; const bad = [];
  for (const ev of evs) {
    if (ev.method === 'Runtime.exceptionThrown') consoleErrs.push('EXC ' + JSON.stringify(ev.params).slice(0, 250));
    if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') consoleErrs.push('ERR ' + JSON.stringify(ev.params.args).slice(0, 250));
    if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrs.push('LOG ' + ev.params.entry.text.slice(0, 250));
    if (ev.method === 'Network.responseReceived' && ev.params.response.status >= 400) bad.push(ev.params.response.status + ' ' + ev.params.response.url.slice(-70));
    if (ev.method === 'Network.loadingFailed') bad.push('FAILED ' + (ev.params.errorText || ''));
  }
  out.console = consoleErrs;
  out.badResponses = bad;
  console.log(JSON.stringify(out, null, 1));
  chrome.kill();
  process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
