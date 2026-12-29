/**
 * Локальный сервер предпросмотра витрины (zero-dependency).
 * Запуск: npm run serve  →  http://localhost:4321/
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = process.env.PORT || 4321;
// По умолчанию сохраняем несжатый режим для сравнения веса исходных файлов.
const useGzip = process.env.SHOWCASE_GZIP === '1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

http
  .createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    const file = path.join(ROOT, urlPath.replace(/^\//, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404');
      return;
    }
    const ext = path.extname(file);
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (useGzip && ['.css', '.js', '.glb'].includes(ext)) {
      headers.Vary = 'Accept-Encoding';
      const encodings = (req.headers['accept-encoding'] || '').split(',');
      const gzip = encodings.find(s => /^\s*gzip\s*(?:;|$)/i.test(s));
      if (gzip && !/;\s*q=0(?:\.0*)?\s*$/i.test(gzip)) {
        headers['Content-Encoding'] = 'gzip';
      }
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    const streams = [fs.createReadStream(file)];
    if (headers['Content-Encoding']) streams.push(createGzip());
    pipeline(...streams, res, err => {
      if (err && err.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.warn(err.message);
    });
  })
  .listen(PORT, () => console.log(`Предпросмотр: http://localhost:${PORT}/`));
