/* Диагностика меню: тап по категории → тап по карточке → href */
import { execFile } from 'child_process';
import WebSocket from 'ws';
import { setTimeout as sleep } from 'timers/promises';

const cdpPort = process.argv[2] || '9279';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = 'C:/Users/vovir/AppData/Local/Temp/opencode/game2-live/profile-nav';
const proc = execFile(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run',
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`,
  '--window-size=1440,900', 'http://localhost:8101/',
]);
let target = null;
for (let i = 0; i < 60; i++) {
  await sleep(500);
  try {
    const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
    if (target) break;
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 8 * 1024 * 1024 });
let msgId = 0;
const pending = new Map();
const send = (m, p = {}) => new Promise((res, rej) => {
  const id = ++msgId; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method: m, params: p }));
});
ws.on('message', (d) => {
  const m = JSON.parse(d.toString());
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
});
await new Promise((r) => ws.on('open', r));
await send('Page.enable'); await send('Runtime.enable');
await sleep(9000);

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result.value;
}
async function trustedClick(matchExpr) {
  const rect = await evalJs(`(() => {
    const el = (${matchExpr});
    if (!el) return null;
    el.scrollIntoView?.({ block: 'center' });
    const r = el.getBoundingClientRect();
    return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
  })()`);
  if (!rect) return null;
  const p = JSON.parse(rect);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  return p;
}
const gift = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').includes('Забрать'))`);
console.log('gift:', gift);
await sleep(1200);
const cat = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').trim() === 'Учимся')`);
console.log('cat:', cat);
await sleep(1200);
console.log('menu now:', (await evalJs(`JSON.stringify((document.body.innerText||'').slice(0,400))`)));
const card = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').includes('Найди'))`);
console.log('card:', card);
await sleep(3000);
console.log('href:', await evalJs(`location.href + ' | ' + (document.body.innerText||'').slice(0,150)`));
proc.kill(); process.exit(0);
