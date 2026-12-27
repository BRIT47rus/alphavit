/* From showcase/: node scripts/indexnow.mjs --dry-run /igry/
   CI compares the published sitemap before FTP, then submits only after publication. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { site, base, read, pages, checkPage } from './seo-audit.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'dry-run': { type: 'boolean' }, file: { type: 'string' },
    prepare: { type: 'string' }, previous: { type: 'string' },
  },
});
const map = pages(read('sitemap.xml'));
const keyFile = fs.readdirSync(path.join(base,'src/root')).find(f => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile || read(keyFile).trim() !== keyFile.slice(0,-4)) throw Error('IndexNow verification file missing or invalid');
const key = keyFile.slice(0,-4);
const keyLocation = new URL(keyFile, site).href;

async function get(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), cache: 'no-store' });
  if (response.status !== 200) throw Error('Site check: HTTP ' + response.status);
  return response.text();
}

async function changed() {
  const before = pages(values.previous ? fs.readFileSync(values.previous, 'utf8') : await get(site.href + 'sitemap.xml'));
  // An edit on the same day does not advance lastmod. Include changed page sources too.
  const paths = new Set();
  const sha = process.env.BEFORE_SHA;
  if (sha && /^[0-9a-f]{40}$/.test(sha) && !/^0+$/.test(sha)) {
    const diff = execFileSync('git', ['diff', '--name-only', sha, 'HEAD', '--', 'showcase/src'], {
      cwd: path.dirname(base), encoding: 'utf8',
    });
    for (const filename of diff.split(/\r?\n/)) {
      const match = filename.match(/^showcase\/src\/pages\/(.+)\.html$/);
      if (match) paths.add(match[1] === 'index' ? '/' : '/' + match[1].replace(/\/index$/, '') + '/');
      if (filename === 'showcase/src/partials/devlog.html') paths.add('/changelog/');
    }
  }
  return [...map].filter(([url,date]) => !before.has(url) || date > before.get(url) || paths.has(new URL(url).pathname))
    .map(([url]) => url);
}

if (values.prepare) {
  // File is outside dist; no candidate list is published by FTP.
  const next = await changed();
  fs.writeFileSync(values.prepare, next.join('\n'), 'utf8');
  console.log('IndexNow candidates: ' + next.length);
} else {
  let inputs = positionals;
  if (values.file) inputs = inputs.concat(fs.readFileSync(path.resolve(base, values.file), 'utf8').split(/\r?\n/));
  if (!values.file && !inputs.length) throw Error('Specify URL paths or --file');
  const urls = new Set();
  for (const line of inputs) {
    const text = line.trim();
    if (!text || text.startsWith('#')) continue;
    const url = new URL(text, site);
    if (!map.has(url.href)) throw Error('Not in the canonical sitemap: ' + url.pathname);
    checkPage(url.href, read(url.pathname.slice(1) + 'index.html'));
    urls.add(url.href);
  }
  const list = [...urls];
  console.log('IndexNow: ' + list.length + ' URL', list.slice(0, 25));
  if (!list.length || values['dry-run']) {
    console.log('No request sent.');
  } else {
    if ((await get(keyLocation)).trim() !== key) throw Error('Published key mismatch');
    const live = pages(await get(site.href + 'sitemap.xml'));
    for (const url of list) {
      if (!live.has(url) || live.get(url) !== map.get(url)) throw Error('Sitemap not published yet: ' + url);
    }
    for (let i=0; i<list.length; i+=10000) {
      const urlList = list.slice(i, i + 10000);
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: site.hostname, key, keyLocation, urlList }),
        signal: AbortSignal.timeout(30000), redirect: 'error',
      });
      console.log('IndexNow HTTP ' + response.status);
      if (![200,202].includes(response.status)) throw Error('IndexNow rejected the request');
      if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
        'IndexNow HTTP ' + response.status + ' · ' + urlList.length + ' URL\n\n' + urlList.map(u => '- ' + u).join('\n') + '\n');
    }
  }
}

