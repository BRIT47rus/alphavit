/* Диагностика меню: какие кнопки/метки есть */
import { execFile } from 'child_process';
import WebSocket from 'ws';
import { setTimeout as sleep } from 'timers/promises';

const cdpPort = process.argv[2] || '9271';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = 'C:/Users/vovir/AppData/Local/Temp/opencode/game2-live/profile-menu';
const proc = execFile(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run',
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`,
  '--window-size=844,390', 'http://localhost:8101/',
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
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 4 * 1024 * 1024 });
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
const r = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    href: location.href,
    text: (document.body.innerText||'').slice(0, 300),
    buttons: [...document.querySelectorAll('[role="button"],a,div[tabindex]')].slice(0, 40).map(b => (b.getAttribute('aria-label')||b.textContent||'').trim().slice(0, 30)).filter(Boolean),
  })`,
  returnByValue: true,
});
console.log(r.result.value);
proc.kill(); process.exit(0);
