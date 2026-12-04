// Одноразовый статический сервер для проверки prod-сборки «Лабиринтов».
// Игра живёт в подпапке /laberint (baseUrl), поэтому проверяем именно
// так: http://localhost:8095/laberint/ - как на боевом хостинге.
//
// Запуск:  node scripts/serve.mjs           (после `npx expo export -p web`)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const BASE = '/laberint';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
};
const cacheControl = (ext) =>
  ext === '.wasm'
    ? 'public, max-age=31536000, immutable'
    : ext === '.html'
      ? 'no-cache'
      : 'public, max-age=3600';

process.on('uncaughtException', (err) => {
  console.error('[serve] uncaughtException:', err);
  process.exit(1);
});
process.on('unhandledRejection', (err) => {
  console.error('[serve] unhandledRejection:', err);
});

const server = http.createServer((req, res) => {
  res.on('error', () => {});
  req.on('error', () => {});
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    urlPath = '/';
  }
  if (!urlPath.startsWith(BASE)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Сервируется только ${BASE}/ (как на хостинге)`);
    return;
  }
  const rel = urlPath.slice(BASE.length) || '/';
  let fp = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    // Чистые адреса через .htaccess: /laberint/menu → menu.html
    const asHtml = path.join(root, `${rel}.html`);
    if (fs.existsSync(asHtml)) fp = asHtml;
    else fp = path.join(root, 'index.html'); // SPA fallback
  }
  const ext = path.extname(fp).toLowerCase();
  res.writeHead(200, {
    'Content-Type': mime[ext] ?? 'application/octet-stream',
    'Cache-Control': cacheControl(ext),
  });
  const stream = fs.createReadStream(fp);
  stream.on('error', () => {
    try {
      res.end();
    } catch {
      /* уже закрыт */
    }
  });
  stream.pipe(res);
});
server.on('clientError', (err, socket) => {
  try {
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  } catch {
    /* игнор */
  }
});
server.listen(8095, () => console.log(`static on http://localhost:8095${BASE}/`));
