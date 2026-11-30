// Одноразовый статический сервер для проверки prod-сборки Expo (dist-skia-test).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist-skia-test');
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.wasm': 'application/wasm', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml',
  '.txt': 'text/plain', '.riv': 'application/octet-stream', '.mp4': 'video/mp4',
};
// Заголовки - как на боевом хостинге (.htaccess): wasm живёт в кеше год.
const cacheControl = (ext) =>
  ext === '.wasm' ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600';

// Диагностика: раньше сервер молча умирал (exit 1 без стека в логе) -
// пишем причину, чтобы отличить краш от внешнего закрытия консоли.
process.on('uncaughtException', (err) => {
  console.error('[serve-dist] uncaughtException:', err);
  process.exit(1);
});
process.on('unhandledRejection', (err) => {
  console.error('[serve-dist] unhandledRejection:', err);
});

const server = http.createServer((req, res) => {
  // Обрыв соединения браузером (навигация/abort) не должен ронять сервер
  res.on('error', () => {});
  req.on('error', () => {});
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    urlPath = '/';
  }
  let fp = path.join(root, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    const deep = path.join(root, urlPath, 'index.html');
    if (fs.existsSync(deep)) fp = deep; else fp = path.join(root, 'index.html');
  }
  const ext = path.extname(fp).toLowerCase();
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': cacheControl(ext) });
  const stream = fs.createReadStream(fp);
  stream.on('error', () => {
    // dist пересобирается - файл исчез между existsSync и стримом; не роняем сервер
    try { res.end(); } catch { /* уже закрыт */ }
  });
  stream.pipe(res);
});
// Битые/оборванные запросы (сканеры, закрытые вкладки) - просто закрываем сокет
server.on('clientError', (err, socket) => {
  try { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch { /* уже закрыт */ }
});
server.listen(8090, () => console.log('static on 8090'));
