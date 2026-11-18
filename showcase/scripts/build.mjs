/**
 * Сборка витрины «Буквоша» — zero-dependency (node >= 18).
 *
 * Что делает:
 *  1. чистит dist/;
 *  2. копирует страницы src/pages → dist, подставляя SITE_URL/GAME_URL;
 *  3. копирует стили, скрипты и ассеты;
 *  4. генерирует robots.txt и sitemap.xml из конфига;
 *  5. проверяет SEO-обязательства каждой страницы (title/description/h1/
 *     canonical/og/jsonld), краулит внутренние ссылки, мерит JS gzip;
 *  6. пишет dist/build-report.json. Exit 1 при любой ошибке.
 *
 * Запуск: npm run build (из папки showcase/)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url)); // showcase/scripts
const SHOWCASE = path.resolve(ROOT, '..');
const SRC = path.join(SHOWCASE, 'src');
const DIST = path.join(SHOWCASE, 'dist');

const cfgModule = await import(pathToFileURL(path.join(SRC, 'config.mjs')).href);
const cfg = cfgModule;
const { SITE_URL, GAME_URL, URL_PLACEHOLDER } = cfg;

/* ── Хелперы ── */
const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const mkdir = (p) => fs.mkdirSync(p, { recursive: true });
const copy = (from, to) => fs.cpSync(from, to, { recursive: true });
const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, data) => { mkdir(path.dirname(p)); fs.writeFileSync(p, data); };

/* ── 1. Очистка ── */
rm(DIST);

/* ── 2. Страницы ── */
const PAGES = [
  { file: 'index.html', dist: 'index.html', url: '/' },
  { file: 'bukvosha.html', dist: 'bukvosha/index.html', url: '/bukvosha/' },
  { file: 'cifry.html', dist: 'cifry/index.html', url: '/cifry/' },
  { file: 'about.html', dist: 'about/index.html', url: '/about/' },
  { file: 'play-bukvosha.html', dist: 'play/bukvosha/index.html', url: '/play/bukvosha/' },
];

for (const page of PAGES) {
  let html = read(path.join(SRC, 'pages', page.file));

  // Плейсхолдер домена → реальный SITE_URL
  html = html.split(URL_PLACEHOLDER).join(SITE_URL.replace(/\/$/, ''));

  // Кнопка «Играть» на /bukvosha/: GAME_URL или внутренний плеер
  if (GAME_URL) {
    html = html.replace(
      /<a class="btn btn--play" href="\/play\/bukvosha\/" data-game-link>/,
      `<a class="btn btn--play" href="${GAME_URL}" target="_blank" rel="noopener">`
    );
  }

  // Плеер: если игра опубликована — мгновенный редирект на неё
  if (page.file === 'play-bukvosha.html' && GAME_URL) {
    html = html.replace(
      '<!--GAME_URL_META-->',
      `<meta http-equiv="refresh" content="0; url=${GAME_URL}" />`
    );
  }

  write(path.join(DIST, page.dist), html);
}

/* ── 3. Стили, скрипты, ассеты ── */
copy(path.join(SRC, 'styles'), path.join(DIST, 'css'));
copy(path.join(SRC, 'scripts'), path.join(DIST, 'js'));
if (fs.existsSync(path.join(SRC, 'assets'))) {
  copy(path.join(SRC, 'assets'), path.join(DIST, 'img'));
}

/* ── 4. robots.txt и sitemap.xml ── */
const SITE_URL_TRAILING = SITE_URL.replace(/\/$/, '');
const INDEXED = PAGES.filter((p) => !p.url.startsWith('/play/'));

write(
  path.join(DIST, 'robots.txt'),
  [
    'User-agent: *',
    'Allow: /',
    'Disallow: /play/',
    '',
    `Sitemap: ${SITE_URL_TRAILING}/sitemap.xml`,
    '',
  ].join('\n')
);

const now = new Date().toISOString().slice(0, 10);
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...INDEXED.map((p) =>
    `  <url><loc>${SITE_URL_TRAILING}${p.url}</loc><lastmod>${now}</lastmod></url>`
  ),
  '</urlset>',
  '',
].join('\n');
write(path.join(DIST, 'sitemap.xml'), sitemap);

/* ── 5. Проверки ── */
const errors = [];
const warnings = [];
const report = { built: new Date().toISOString(), siteUrl: SITE_URL, gameUrl: GAME_URL || null, pages: {}, jsGzipKB: null };

// 5.1. SEO-обязательства на индексируемых страницах
for (const page of INDEXED) {
  const file = path.join(DIST, page.dist);
  const html = read(file);
  const h1s = html.match(/<h1[\s>]/g) || [];
  const checks = {
    title: /<title>[^<]+<\/title>/.test(html),
    description: /<meta\s+name="description"\s+content="[^"]+"/.test(html),
    canonical: /<link\s+rel="canonical"\s+href="[^"]+"/.test(html),
    og: /property="og:title"/.test(html) && /property="og:image"/.test(html),
    twitter: /name="twitter:card" content="summary_large_image"/.test(html),
    jsonld: /type="application\/ld\+json"/.test(html),
    langRu: /<html lang="ru">/.test(html),
    h1Count: h1s.length,
    noPlaceholder: !html.includes('<домен>'),
  };
  report.pages[page.url] = checks;
  for (const [k, v] of Object.entries(checks)) {
    if (k === 'h1Count') {
      if (v !== 1) errors.push(`${page.url}: ожидался один <h1>, найдено ${v}`);
    } else if (v !== true) {
      errors.push(`${page.url}: не выполнено ${k}`);
    }
  }
}

// 5.2. Длина title и description
for (const page of INDEXED) {
  const html = read(path.join(DIST, page.dist));
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/) || [])[1] || '';
  if (title.length > 65) warnings.push(`${page.url}: title ${title.length} симв. (> 65)`);
  if (desc.length < 120 || desc.length > 165) {
    warnings.push(`${page.url}: description ${desc.length} симв. (ожидание 140–160)`);
  }
}

// 5.3. noindex у /play/
const playHtml = read(path.join(DIST, 'play/bukvosha/index.html'));
if (!/name="robots" content="noindex, nofollow"/.test(playHtml)) {
  errors.push('/play/bukvosha/: нет <meta name="robots" content="noindex, nofollow">');
}

// 5.4. Sitemap: только 4 URL, без /play/
const sitemapOut = read(path.join(DIST, 'sitemap.xml'));
if (sitemapOut.includes('/play/')) errors.push('sitemap.xml: содержит /play/');
if ((sitemapOut.match(/<url>/g) || []).length !== INDEXED.length) {
  errors.push(`sitemap.xml: ожидалось ${INDEXED.length} URL`);
}

// 5.5. robots.txt: Disallow /play/
const robotsOut = read(path.join(DIST, 'robots.txt'));
if (!/Disallow: \/play\//.test(robotsOut)) errors.push('robots.txt: нет Disallow: /play/');

// 5.6. Краулер внутренних ссылок: все href резолвятся в dist
{
  const targets = new Set(['index.html']);
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith('.html')) targets.add(path.relative(DIST, p).split(path.sep).join('/'));
    }
  };
  walk(DIST);

  const distFiles = new Set();
  const walkAll = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walkAll(p);
      else distFiles.add(path.relative(DIST, p).split(path.sep).join('/'));
    }
  };
  walkAll(DIST);

  for (const target of targets) {
    const html = read(path.join(DIST, target));
    for (const m of html.matchAll(/(?:href|src)="([^"#]+?)(?:#[^"]*)?"/g)) {
      let link = m[1];
      if (/^(https?:)?\/\//.test(link) || link.startsWith('mailto:')) continue;
      const clean = link.split('?')[0];
      if (!clean.startsWith('/')) { warnings.push(`${target}: относительная ссылка "${link}"`); continue; }
      let resolved = clean === '/' ? 'index.html' : clean.replace(/^\//, '') + (clean.endsWith('/') ? 'index.html' : '');
      // якорь/файл без завершающего слэша (напр. /about/#privacy)
      if (!distFiles.has(resolved) && distFiles.has(resolved.replace(/index\.html$/, 'index.html'))) {
        // ok
      }
      if (!distFiles.has(resolved)) {
        errors.push(`${target}: ссылка "${link}" не резолвится (ищем ${resolved})`);
      }
    }
  }
}

// 5.7. JS на страницу (gzip)
{
  const jsPath = path.join(DIST, 'js/main.js');
  const gz = zlib.gzipSync(fs.readFileSync(jsPath));
  report.jsGzipKB = +(gz.length / 1024).toFixed(2);
  if (report.jsGzipKB > 100) errors.push(`js/main.js: ${report.jsGzipKB} КБ gzip > 100 КБ`);
}

if (SITE_URL.includes('.example')) {
  warnings.push('SITE_URL — плейсхолдер (.example): заменить реальным доменом перед публикацией');
}
if (!GAME_URL) {
  warnings.push('GAME_URL пуст: кнопка «Играть» ведёт на /play/bukvosha/ (заглушка)');
}

/* ── 6. Отчёт ── */
write(path.join(DIST, 'build-report.json'), JSON.stringify({ ...report, errors, warnings }, null, 2));

for (const w of warnings) console.warn('WARN:', w);
for (const e of errors) console.error('ERROR:', e);
console.log(`\nСобрано в ${DIST}`);
console.log(`JS на страницу: ${report.jsGzipKB} КБ gzip`);
if (errors.length) { process.exit(1); }
console.log('Проверки: OK');
