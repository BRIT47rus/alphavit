/**
 * Превью печатных листов для каталога /pechat/katalog/ (2026-12-14).
 *
 * Зачем: в каталоге карточка показывала только букву и слово, и родитель
 * не видел, что именно напечатает. Скрипт снимает каждый лист из уже
 * собранного dist (класс .sheet) в WebP и кладёт в src/assets/pechat/preview/.
 * Следующая сборка сама подхватит файлы: katalogPage() проверяет их наличие.
 *
 * Запуск (после npm run build):
 *   node scripts/pechat-previews.mjs
 *   node scripts/pechat-previews.mjs --type=propisi
 *
 * Зависимостей нет: локальный сервер (node:http), Chrome по CDP
 * (встроенный WebSocket Node 18+) и ffmpeg для PNG → WebP.
 *
 * Почему Chrome: лист - это HTML/CSS с container queries, шрифтом Nunito
 * и inline-SVG (QR, лабиринты). Растеризовать его без браузера нельзя.
 * Эмодзи-декор (.sheet__deco) в headless выходит чёрно-белым, поэтому
 * в превью он скрыт - на самом листе для печати остаётся.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'pechat', 'preview');
const PORT = Number(process.env.PREVIEW_PORT || 4399);
const DEBUG_PORT = Number(process.env.PREVIEW_CHROME_PORT || 9333);
const PROFILE = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'bukwosha-preview-' + Date.now());
const TYPES = new Set(['propisi', 'labirinty', 'slogi']);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
};

const findChrome = () => {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
};

const startServer = () =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath.endsWith('/')) urlPath += 'index.html';
      const file = path.join(DIST, urlPath.replace(/^\//, ''));
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });

const waitFor = async (fn, timeout = 15000, interval = 200) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const value = await fn();
      if (value) return value;
    } catch { /* сервер/Chrome ещё поднимаются */ }
    await new Promise((r) => setTimeout(r, interval));
  }
  return null;
};

/* Минимальный CDP-клиент: одно соединение с одной вкладкой. */
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
        return;
      }
      if (msg.method && this.events.has(msg.method)) {
        this.events.get(msg.method).splice(0).forEach((fn) => fn(msg.params));
      }
    };
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  once(method) {
    return new Promise((resolve) => {
      if (!this.events.has(method)) this.events.set(method, []);
      this.events.get(method).push(resolve);
    });
  }
}

const toWebp = (png, webp) =>
  new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', png,
      '-vf', 'scale=480:-1:flags=lanczos',
      '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6',
      webp,
    ], { stdio: 'ignore' });
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg: код ' + code))));
  });

const readCards = async () => {
  const html = await (await fetch(`http://127.0.0.1:${PORT}/pechat/katalog/`)).text();
  const cards = [...html.matchAll(/<li class="pechat-card[^"]*" data-type="([^"]+)"[^>]*>\s*<a href="([^"]+)">/g)]
    .map((m) => ({ type: m[1], href: m[2] }));
  return cards.filter((c) => TYPES.has(c.type));
};

const slugOf = (href) => href.split('/').filter(Boolean).pop();

const main = async () => {
  if (!fs.existsSync(path.join(DIST, 'pechat', 'katalog', 'index.html'))) {
    throw new Error('Нет dist/pechat/katalog/index.html — сначала npm run build');
  }
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Edge не найден: задайте CHROME_PATH');

  const only = (process.argv.find((a) => a.startsWith('--type=')) || '').split('=')[1];
  const server = await startServer();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--hide-scrollbars',
    '--user-data-dir=' + PROFILE,
    '--remote-debugging-port=' + DEBUG_PORT,
    'about:blank',
  ], { stdio: 'ignore' });

  let exitCode = 0;
  try {
    const version = await waitFor(async () => {
      const r = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      return r.ok ? r.json() : null;
    }, 15000);
    if (!version) throw new Error('Chrome не открыл CDP-порт');

    const target = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    const cdp = new Cdp(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', {
      urls: ['*yandex*', '*mail.ru*', '*mediamax*', '*adriver*', '*top-fwz*'],
    });
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1000, height: 1400, deviceScaleFactor: 1, mobile: false,
    });

    const cards = (await readCards()).filter((c) => !only || c.type === only);
    if (!cards.length) throw new Error('В каталоге не найдено карточек нужных типов');

    let done = 0;
    for (const card of cards) {
      const url = `http://127.0.0.1:${PORT}${card.href}`;
      const name = `${card.type}-${slugOf(card.href)}`;
      const out = path.join(OUT_DIR, name + '.webp');
      const png = path.join(OUT_DIR, name + '.png');
      try {
        const loaded = cdp.once('Page.loadEventFired');
        await cdp.send('Page.navigate', { url });
        await Promise.race([loaded, new Promise((r) => setTimeout(r, 12000))]);
        await cdp.send('Runtime.evaluate', { expression: 'document.fonts.ready.then(()=>true)', awaitPromise: true });

        const replaced = await cdp.send('Runtime.evaluate', {
          expression: `(() => {
            const sheet = document.querySelector('.sheet');
            if (!sheet) return 'no sheet';
            const wrap = document.createElement('div');
            wrap.className = 'sheet-wrap shot';
            wrap.innerHTML = sheet.outerHTML;
            document.body.innerHTML = '';
            document.body.appendChild(wrap);
            const style = document.createElement('style');
            style.textContent = 'html,body{margin:0;padding:0;background:#fff}'
              + '.shot{width:720px;max-width:100%;margin:0 auto;display:block}'
              + '.sheet__deco{display:none}';
            document.head.appendChild(style);
            scrollTo(0, 0);
            return 'ok';
          })()`,
          returnByValue: true,
        });
        if (replaced.result.value !== 'ok') throw new Error('на странице нет .sheet');

        await cdp.send('Runtime.evaluate', {
          expression: `Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r; })))`,
          awaitPromise: true,
        });
        await cdp.send('Runtime.evaluate', { expression: 'new Promise(r=>setTimeout(r,120))', awaitPromise: true });

        const rect = await cdp.send('Runtime.evaluate', {
          expression: `(() => { const r = document.querySelector('.sheet').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`,
          returnByValue: true,
        });
        const { x, y, w, h } = rect.result.value;
        if (!w || !h) throw new Error('лист нулевого размера');
        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x, y, width: w, height: h, scale: 2 },
          captureBeyondViewport: true,
        });
        fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
        await toWebp(png, out);
        fs.rmSync(png, { force: true });
        done++;
        console.log(`  [${done}/${cards.length}] ${name}.webp`);
      } catch (err) {
        exitCode = 1;
        console.error(`  ! ${name}: ${err.message}`);
        fs.rmSync(png, { force: true });
      }
    }
    ws.close();
    console.log(`\nГотово: ${done} из ${cards.length}. следующая сборка подхватит превью.`);
  } finally {
    chrome.kill();
    server.close();
  }
  process.exitCode = exitCode;
};

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exitCode = 1;
});
