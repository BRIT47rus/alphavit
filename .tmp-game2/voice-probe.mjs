/* Live: сколько голосовых запусков звучит при ПЕРВОМ входе в «Найди букву».
 * Патчим AudioBufferSourceNode.start и speechSynthesis.speak ДО бандла,
 * кликаем карточку игры в меню, собираем plays за 8 с. */
import { execFile } from 'child_process';
import WebSocket from 'ws';
import { setTimeout as sleep } from 'timers/promises';

const cdpPort = process.argv[2] || '9270';
const url = process.argv[3] || 'http://localhost:8101/';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = 'C:/Users/vovir/AppData/Local/Temp/opencode/game2-live/profile-probe';
const proc = execFile(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`,
  '--window-size=844,390', url,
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
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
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
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `
    window.__plays = [];
    try {
      const orig = window.AudioBufferSourceNode.prototype.start;
      window.AudioBufferSourceNode.prototype.start = function (...args) {
        window.__plays.push({ t: Math.round(performance.now()) });
        return orig.apply(this, args);
      };
    } catch (e) { window.__plays.push({ err: 'patch failed: ' + e.message }); }
    try {
      const origSpeak = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = function (u) {
        window.__plays.push({ t: Math.round(performance.now()), tts: u.text ? u.text.slice(0, 40) : '' });
        return origSpeak(u);
      };
    } catch (e) {}
    // синтетический жест до монтирования маршрута (как тап из меню):
    // firstGesture слушает pointerdown на уровне модуля — untrusted dispatch
    // слушателей триггерит; точка вне интерактивных зон
    [2500, 3500].forEach((ms) => setTimeout(() => {
      try {
        const fire = (type) => {
          const ev = new PointerEvent(type, { bubbles: true, clientX: 839, clientY: 200 });
          (document.body || document).dispatchEvent(ev);
        };
        fire('pointerdown'); fire('pointerup');
      } catch (e) {}
    }, ms));
  `,
});
await sleep(5000); // boot + вход в /game

// читать лог запусков голосов из приложения
const res2 = await send('Runtime.evaluate', {
  expression: `JSON.stringify({ href: location.href, log: (globalThis.__voiceLog||[]) })`,
  returnByValue: true,
});
console.log('VOICELOG:', res2.result.value);
await sleep(6000);
const res3 = await send('Runtime.evaluate', {
  expression: `JSON.stringify({ log: (globalThis.__voiceLog||[]) })`,
  returnByValue: true,
});
console.log('VOICELOG+6s:', res3.result.value);
proc.kill(); process.exit(0);
