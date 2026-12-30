// Zero dependencies, runs under the same Node as the static build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, YM_COUNTER_ID } from '../src/config.mjs';

export const site = new URL(SITE_URL);
export const base = fileURLToPath(new URL('../', import.meta.url));
export const read = file => fs.readFileSync(path.join(base, 'dist', file), 'utf8');
export function pages(xml) {
  const map = new Map();
  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') || !xml.includes('</urlset>'))
    throw new Error('Invalid sitemap root');
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const url = entry.match(/<loc>(.*?)<\/loc>/)?.[1];
    const date = entry.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] || '';
    const u = new URL(url);
    if (u.origin !== site.origin || u.origin + u.pathname !== url || !u.pathname.endsWith('/') || map.has(url))
      throw new Error('Invalid or duplicate sitemap URL: ' + url);
    if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0,10) !== date))
      throw new Error('Bad lastmod: ' + url);
    map.set(url, date);
  }
  if (!map.size || map.size > 50000 || map.size !== (xml.match(/<loc>/g) || []).length)
    throw new Error('Invalid URL count in sitemap');
  return map;
}

export function checkPage(url, html) {
  const canonicals = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)];
  if (canonicals.length !== 1 || canonicals[0][1] !== url ||
      !html.includes('property="og:url" content="' + url + '"') ||
      /<meta[^>]+(?:noindex|none\b)[^>]*>/i.test(html.match(/<meta[^>]+name="robots"[^>]*>/gi)?.join('') || ''))
    throw new Error('Page is not canonical/indexable: ' + url);
}

export function checkTag(html, url) {
  // The personal book holds a child's name and drawings. No analytics, ads or third-party pixels.
  if (new URL(url, site).pathname === '/kniga-na-pamyat/') {
    if (/mc\.yandex\.|top-fwz1\.mail\.ru|yandex\.ru\/ads\/|(?:\bym\s*\(|_tmr\.push)/i.test(html))
      throw new Error('Tracking code on the personal book page');
    for (const [, src] of html.matchAll(/<(?:script|img|iframe)\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/gi)) {
      if (new URL(src, site).origin !== site.origin)
        throw new Error('Third-party resource on the personal book page: ' + src);
    }
    return;
  }
  if (!YM_COUNTER_ID) return;
  if (!html.includes('if (location.hostname === ' + JSON.stringify(site.hostname) + ') {'))
    throw new Error('Missing production host guard for Metrika: ' + url);
  if (html.split('ym(' + YM_COUNTER_ID + ', "init"').length !== 2 ||
      html.split('https://mc.yandex.ru/metrika/tag.js').length !== 2 ||
      !html.includes('mc.yandex.ru/watch/' + YM_COUNTER_ID) || !html.includes('webvisor:false'))
    throw new Error('Missing or duplicate Metrika counter: ' + url);
}
export function audit() {
  const list = pages(read('sitemap.xml'));
  const redirects = read('.htaccess').split(/\r?\n/).filter(line => /^\s*RedirectMatch\s/.test(line));
  for (const line of redirects) {
    const [, , pattern, target] = line.trim().split(/\s+/);
    const match = new RegExp(pattern);
    if (!list.has(target) || [...list.keys()].some(url => match.test(new URL(url).pathname)))
      throw new Error('Redirect missing its canonical target or overriding a sitemap URL: ' + line);
  }
  const robots = read('robots.txt');
  if (!robots.split(/\r?\n/).includes('Sitemap: ' + site.href + 'sitemap.xml') || /^Disallow:\s*\/\s*$/m.test(robots))
    throw new Error('Check robots.txt');
  const reported = Object.keys(JSON.parse(read('build-report.json')).pages);
  if (reported.length !== list.size || reported.some(u => !list.has(new URL(u, site).href)))
    throw new Error('Sitemap and indexable pages differ');
  const titles = new Set(), descriptions = new Set(), links = new Set();
  for (const url of list.keys()) {
    const html = read(new URL(url).pathname.slice(1) + 'index.html');
    checkPage(url, html);
    checkTag(html, url);
    if (html.includes('<footer class="site-footer">')) {
      const footer = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0] || '';
      if (footer.split('href="https://rutube.ru/channel/33399876/"').length !== 2)
        throw new Error('Missing or duplicate RUTUBE link: ' + url);
    }
    if (/^\/bukva\/[^/]+\/$/.test(new URL(url).pathname) && !html.includes('id="word-puzzle"'))
      throw new Error('Missing letter puzzle: ' + url);
    if (/^\/pechat\/trafarety\/[^/]+\/$/.test(new URL(url).pathname)) {
      const target = html.match(/href="(\/bukva\/[^/]+\/)#word-puzzle"/)?.[1];
      if (!target || !list.has(new URL(target, site).href)) throw new Error('Missing letter link: ' + url);
    }
    for (const [pattern, seen] of [[/<title>([^<]+)<\/title>/g, titles], [/name="description" content="([^"]+)"/g, descriptions]]) {
      const found = [...html.matchAll(pattern)];
      if (found.length !== 1 || seen.has(found[0][1])) throw new Error('Missing/duplicate metadata: ' + url);
      seen.add(found[0][1]);
    }
    for (const [,href] of html.matchAll(/<a\s[^>]*?href="(\/[^"#?]*)/gi)) links.add(href);
  }
  const orphaned = [...list.keys()].filter(url => !links.has(new URL(url).pathname));
  if (orphaned.length) throw new Error('Missing internal links: ' + orphaned.join(', '));
  const office = read('upravlenie/index.html');
  if (!/<meta name="robots" content="noindex/.test(office) || list.has(site.href+'upravlenie/') ||
      /mc\.yandex\.|top-fwz1\.mail\.ru|yandex\.ru\/ads\/|account\.js|\/js\/visits\.js/.test(office) ||
      !office.includes('id="studio-seeds"') || !office.includes('id="studio-links"'))
    throw Error('Check studio metadata, public scripts and editorial originals');
  const game = read('kot/index.html');
  checkTag(game, '/kot/');
  if (!game.includes('content="noindex, follow"') || list.has(site.href + 'kot/') ||
      !list.has(site.href + 'igry/komnata-kotenka/') || (YM_COUNTER_ID &&
      (!game.includes("'kitten_ready'") || !read('kot/src/main.js').includes("new Event('kitten:ready')"))))
    throw new Error('Check kitten page and room tracking');
  console.log('SEO OK: ' + list.size + ' canonical pages, ' + redirects.length + ' redirects, robots.txt, sitemap, metadata, internal links, Metrika and room.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) audit();

