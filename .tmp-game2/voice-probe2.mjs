/* Live-проба №2: первый вход через МЕНЮ с доверенными (trusted) кликами.
 * Патчим __voiceLog в бандле (TEMP-хук в audioEngine), лог: key+время. */
import { execFile } from 'child_process';
import WebSocket from 'ws';
import { setTimeout as sleep } from 'timers/promises';

const cdpPort = process.argv[2] || '9277';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = 'C:/Users/vovir/AppData/Local/Temp/opencode/game2-live/profile-p2';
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
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 16 * 1024 * 1024 });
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
  if (!rect) return false;
  const p = JSON.parse(rect);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  return true;
}

// 1) если модалка подарка — забрать
const giftOk = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').includes('Забрать'))`);
console.log('GIFT_CLICKED:', giftOk);
await sleep(1500);
// 2) категория «Учимся» (если карточек ещё нет)
await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').trim() === 'Учимся')`);
await sleep(1200);
// 3) карточка «Найди букву»
const ok = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').includes('Найди'))`);
console.log('CARD_CLICKED:', ok);
if (!ok) {
  console.log('DUMP:', await evalJs(`JSON.stringify((document.body.innerText||'').slice(0,600))`));
  proc.kill(); process.exit(0);
}
await sleep(9000);
console.log('VOICELOG_FIRST_ENTRY:', await evalJs(`JSON.stringify({ href: location.href, log: (globalThis.__voiceLog||[]) })`));
// 4) «Повторить» на экране игры — та же последовательность, что на старте раунда
const repOk = await trustedClick(`[...document.querySelectorAll('[aria-label]')].find(b => (b.getAttribute('aria-label')||'').includes('Повторить'))`);
console.log('REPEAT_CLICKED:', repOk);
await sleep(5000);
console.log('VOICELOG_REPEAT:', await evalJs(`JSON.stringify(globalThis.__voiceLog||[])`));
proc.kill(); process.exit(0);
