/**
 * Статик-сервер прогона zaitsev-rsy (2026-11-18).
 *
 * /vp?w=320&h=568 — HTML-обёртка с iframe точного размера вьюпорта
 * (приём «iframe-вьюпорты» из отчётов build-word/trace-letter: окно браузера
 * occluded/неизменяемого размера, вьюпорт эмулируется фреймом).
 * Всё остальное — файлы из корня, переданного argv[2] (dist baseline/current).
 *
 * Печать в stdout: «listening <port>».
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'dist');
const port = Number(process.argv[3] || 8901);

const MIME = {
  '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.map': 'application/json', '.txt': 'text/plain',
};

function html(req, res, code, body) {
  // rAF-шим (occluded-окно: Chromium не красит окно → rAF не тикает, бандл
  // висит на Reanimated/Boot). Приём из отчётов build-word/trace-letter:
  // шим ставится ДО бандла — инжект в <head> каждого html.
  const shim = `<script>
    if (!window.__rafShim) {
      window.__rafShim = true;
      var __last = 0;
      window.requestAnimationFrame = function (cb) {
        var t = Math.max(0, 16 - (Date.now() - __last));
        return setTimeout(function () { __last = Date.now(); cb(Date.now()); }, t);
      };
      window.cancelAnimationFrame = function (id) { clearTimeout(id); };
      // prefers-reduced-motion: reduce — entrance/полёт-анимации статичны,
      // прямоугольники не ловят замершие пружины (occluded-окно)
      var __mm = window.matchMedia ? window.matchMedia.bind(window) : null;
      window.matchMedia = function (q) {
        if (String(q).indexOf('prefers-reduced-motion') >= 0) {
          return { matches: true, media: String(q), onchange: null,
            addEventListener: function () {}, removeEventListener: function () {},
            addListener: function () {}, removeListener: function () {}, dispatchEvent: function () { return false; } };
        }
        return __mm ? __mm(q) : { matches: false, media: String(q), onchange: null,
          addEventListener: function () {}, removeEventListener: function () {},
          addListener: function () {}, removeListener: function () {}, dispatchEvent: function () { return false; } };
      };
    }
  </script>`;
  send(res, code, body.replace(/<head>/i, `<head>${shim}`), 'text/html');
}

function send(res, code, body, type = 'text/plain') {
  res.writeHead(code, { 'Content-Type': `${type}; charset=utf-8` });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/vp') {
    const w = Number(url.searchParams.get('w') || 320);
    const h = Number(url.searchParams.get('h') || 568);
    const label = url.searchParams.get('label') || `${w}x${h}`;
    html(
      req,
      res,
      200,
      `<!doctype html><html><head><meta charset="utf-8"><title>${label}</title>
<style>html,body{margin:0;padding:0;background:#222;}
iframe{display:block;border:0;width:${w}px;height:${h}px;}</style></head>
<body><iframe id="vp" src="/zaitsev-cubes"></iframe></body></html>`,
    );
    return;
  }

  const file = path.join(root, pathname === '/' ? 'index.html' : pathname);
  if (!file.startsWith(root)) { send(res, 403, 'forwarded'); return; }
  const serveStatic = (p, onFail) => {
    fs.readFile(p, (err, data) => {
      if (err) { onFail(); return; }
      if (path.extname(p) === '.html') { html(req, res, 200, data.toString('utf8')); return; }
      send(res, 200, data, MIME[path.extname(p).toLowerCase()] || 'application/octet-stream');
    });
  };
  serveStatic(file, () => {
    // Expo Router static export: /zaitsev-cubes → zaitsev-cubes.html; прочие
    // без расширения → index.html (SPA-fallback)
    if (!path.extname(file)) {
      serveStatic(file + '.html', () => serveStatic(path.join(root, 'index.html'), () => send(res, 404, 'not found')));
      return;
    }
    send(res, 404, 'not found');
  });
});

server.listen(port, () => console.log(`listening ${port} root=${root}`));
