const http = require('http');
const fs = require('fs');
const path = require('path');
const port = Number(process.argv[2] || 8931);
const root = path.resolve(process.argv[3] || '.tmp-menu-baseline');
http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    fs.readFile(f, (e, d) => {
      if (e) {
        res.writeHead(404);
        res.end('nf');
        return;
      }
      const ext = path.extname(f);
      const m = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.mp3': 'audio/mpeg',
        '.mp4': 'video/mp4',
        '.wav': 'audio/wav',
        '.svg': 'image/svg+xml',
      };
      res.writeHead(200, { 'Content-Type': m[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(d);
    });
  })
  .listen(port, () => console.log('serving ' + port));
