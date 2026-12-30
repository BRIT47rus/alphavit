/**
 * Сборка витрины «Буквоша» - zero-dependency (node >= 18).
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
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { skazkiPages } from './skazki-pages.mjs';
import { taleSources } from './tale-editor.mjs';
import { spellingPages } from './word-pages.mjs';
import { readingAssets } from '../src/scripts/reading-plan.js';
import { scriptWeight } from './page-weight.mjs';
import { readRoomVersion } from './room-version.mjs';
import { dorogiPages } from './dorogi-pages.mjs';
import { igryPages } from './igry-pages.mjs';
import { ekranyPages } from './ekrany-pages.mjs';
import { raskraskiPages } from './raskraski-pages.mjs';
import { pechatPages } from './pechat-pages.mjs';
import { withLogoGames, gameExtras, logoGameSources } from './logogames.mjs';
import { paroliPages } from './paroli-pages.mjs';
import { volshebnayaBukvaPages } from './volshebnaya-bukva-pages.mjs';
import { pervyeBukvyPages } from './pervye-bukvy-pages.mjs';
import { kruzhochkiPages } from './kruzhochki-pages.mjs';
import { volshebnayaMozaikaPages } from './volshebnaya-mozaika-pages.mjs';
import { glasnyeSoglasnyePages } from './glasnye-soglasnye-pages.mjs';
import { pervyjZvukPages } from './pervyj-zvuk-pages.mjs';
import { tverdyeMyagkiePages } from './tverdye-myagkie-pages.mjs';
import { ZADANIE_MISSING } from './zadanie-voice.mjs';
import { slogiSeoPages } from './slogi-pages.mjs';
import { novogodniePages } from './novogodnie-pages.mjs';
import { sezonyPages } from './sezony-pages.mjs';
import { trafaretyPages } from './trafarety-pages.mjs';
import { hodilkiPages } from './hodilki-pages.mjs';
import { pazlyPages } from './pazly-pages.mjs';
import { knizhkiPages } from './knizhki-pages.mjs';
import { cifryPages } from './cifry-pages.mjs';
import { bukvaPages } from './bukva-pages.mjs';
import { withButtonIcons } from './button-icons.mjs';
import { studioPage } from './studio-page.mjs';
import { tekstyPages } from './teksty-pages.mjs';
import { golovolomkiPages } from './golovolomki-pages.mjs';
import { genPages } from './gen-pages.mjs';
import { diktantyPages } from './diktanty-pages.mjs';
import { logopediyaPages } from './logopediya-pages.mjs';
import { bukvyZadaniyaPages } from './bukvy-zadaniya-pages.mjs';
import { avtomatizatsiyaPages } from './avtomatizatsiya-pages.mjs';
import { poetapnoPages } from './poetapno-pages.mjs';
import { mirPages } from './mir-pages.mjs';
import { englishPages } from './english-pages.mjs';
import { vnimaniePages } from './vnimanie-pages.mjs';
import { RASKRASKI as RASKRASKI_DATA } from '../src/data/raskraski.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url)); // showcase/scripts
const SHOWCASE = path.resolve(ROOT, '..');
const SRC = path.join(SHOWCASE, 'src');
const DIST = path.join(SHOWCASE, 'dist');

const cfgModule = await import(pathToFileURL(path.join(SRC, 'config.mjs')).href);
const cfg = cfgModule;
const { SITE_URL, GAME_URL, URL_PLACEHOLDER, SUBSCRIPTION_PRICE, PAYMENT_CREATE_URL, PAYMENT_CHECK_URL, PAYMENT_STATUS_URL, PAYMENT_CLAIM_URL } = cfg;

/* ── Хелперы ── */
const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const mkdir = (p) => fs.mkdirSync(p, { recursive: true });
const copy = (from, to) => fs.cpSync(from, to, { recursive: true });
const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, data) => { mkdir(path.dirname(p)); fs.writeFileSync(p, data); };

/* Счётчики витрины (2026-12-22, сверены 2026-12-23): считаются при сборке, в шаблонах -
   {{COUNT_GAMES}}, {{COUNT_SKAZKI}}, {{COUNT_SHEETS}}, {{COUNT_ARTICLES}}.
   Игры - карточки трёх игровых категорий на /igry/ (без тренажёров), сказки - народные,
   авторские и зарубежные; листы - все печатные листы А4 (/pechat/ + /raskraski/:
   .sheet-wrap, .print-sheet и .lg-paper, кроме панели-диплома в рабочих листах по буквам);
   статьи - уникальные статьи пяти категорий «Полезного» (JSON-LD категорий). */
const countIgryGames = () => {
  const src = read(path.join(SRC, 'pages', 'igry.html'));
  return ['igry-uchimsya', 'igry-igraem', 'igry-chitaem'].reduce((sum, id) => {
    const m = src.match(new RegExp(`id="${id}"[\\s\\S]*?<\\/details>`));
    return sum + (m ? (m[0].match(/class="pechat-tile__link"/g) || []).length : 0);
  }, 0);
};
const countSheets = () => {
  let total = 0;
  for (const p of PAGES) {
    if (!p.url || !/^\/(pechat|raskraski)\//.test(p.url)) continue;
    let html = p.html;
    if (html == null && p.file) html = read(path.join(SRC, 'pages', p.file));
    if (!html) continue;
    let n = (html.match(/class="(?:sheet-wrap|print-sheet|lg-paper)\b/g) || []).length;
    n += (html.match(/data-lp-game="/g) || []).length;
    if (/^\/pechat\/logopediya\/bukvy\/[^/]+\/$/.test(p.url)) n -= 1; // скрытая вкладка «Диплом»
    total += n;
  }
  return total;
};
const catArticles = (cat) =>
  [...new Set([...read(path.join(SRC, 'pages', 'poleznoe', `${cat}.html`)).matchAll(/"url": "[^"]*(\/poleznoe\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))].filter((u) => u !== `/poleznoe/${cat}/`).length;
const siteCounts = () => {
  const ru = PAGES.filter((p) => p.url && !p.url.startsWith('/en/') && !p.url.startsWith('/play/'));
  const has = (re) => ru.filter((p) => re.test(p.url)).length;
  const cats = {
    CAT_CHTENIE: catArticles('chtenie'),
    CAT_BUKVY: catArticles('bukvy'),
    CAT_RECH: catArticles('rech'),
    CAT_ANGLIJSKIJ: catArticles('anglijskij'),
    CAT_ZANYATIYA: catArticles('zanyatiya'),
  };
  return {
    GAMES: countIgryGames(),
    SKAZKI: has(/^\/skazki\/(narodnye|avtorskie|zarubezh)\/[^/]+\/$/),
    SHEETS: countSheets(),
    ARTICLES: cats.CAT_CHTENIE + cats.CAT_BUKVY + cats.CAT_RECH + cats.CAT_ANGLIJSKIJ + cats.CAT_ZANYATIYA,
    ...cats,
  };
};

/* ── Cache-busting статических ассетов (?v=<хэш исходника>).
   Причина (2026-11-27): после деплоя первый заход получал свежий HTML со СТАРЫМ
   CSS из кэша service worker (sw.js отдаёт css/js по stale-while-revalidate) -
   боковой РСЯ-блок рендерился в потоке документа внизу страницы и скроллился
   вместе с ней. С ?v= URL после каждого изменения файла новый → в кэше SW его ещё
   нет → запрос гарантированно идёт в сеть. Хэш считается по ИСХОДНИКУ (dist css/js
   минифицируются позже, чем пишутся страницы). ── */
const ASSET_SOURCES = {
  '/css/theme.css': 'styles/theme.css',
  '/css/main.css': 'styles/main.css',
  '/css/pechat.css': 'styles/pechat.css',
  '/css/logogames.css': 'styles/logogames.css',
  '/js/logogames.js': 'scripts/logogames.js',
  '/css/adventures.css': 'styles/adventures.css',
  '/js/adventures.js': 'scripts/adventures.js',
  '/js/journey.js': 'scripts/journey.js',
  '/js/island-workshop.js': 'scripts/island-workshop.js',
  '/css/workshop.css': 'styles/workshop.css',
  '/js/quest-cues.js': 'scripts/quest-cues.js',
  '/js/star-story.js': 'scripts/star-story.js',
  '/css/journey.css': 'styles/journey.css',
  '/js/trip.js': 'scripts/trip.js',
  '/js/missions.js': 'scripts/missions.js',
  '/css/trip.css': 'styles/trip.css',
  '/js/main.js': 'scripts/main.js',
  '/js/theme.js': 'scripts/theme.js',
  '/js/mascots.js': 'scripts/mascots.js',
  '/js/ad-fullscreen.js': 'scripts/ad-fullscreen.js',
  '/js/pechat.js': 'scripts/pechat.js',
  '/js/stamp-print.js': 'scripts/stamp-print.js',
  '/js/parol.js': 'scripts/parol.js',
  '/js/volshebnaya-bukva.js': 'scripts/volshebnaya-bukva.js',
  '/js/pervye-bukvy.js': 'scripts/pervye-bukvy.js',
  '/js/kruzhochki.js': 'scripts/kruzhochki.js',
  '/js/bukvy-zadaniya.js': 'scripts/bukvy-zadaniya.js',
  '/js/volshebnaya-mozaika.js': 'scripts/volshebnaya-mozaika.js',
  '/js/glasnye-soglasnye.js': 'scripts/glasnye-soglasnye.js',
  '/js/zadanie-voice.js': 'scripts/zadanie-voice.js',
  '/js/pervyj-zvuk.js': 'scripts/pervyj-zvuk.js',
  '/js/tverdye-myagkie.js': 'scripts/tverdye-myagkie.js',
  '/js/feedback.js': 'scripts/feedback.js',
  '/js/beta-signup.js': 'scripts/beta-signup.js',
  '/js/poems.js': 'scripts/poems.js',
  '/js/subscription.js': 'scripts/subscription.js',
  '/js/novogodnie.js': 'scripts/novogodnie.js',
  '/js/imya-page.js': 'scripts/imya-page.js',
  '/js/test-gotov.js': 'scripts/test-gotov.js',
  '/js/kalendar.js': 'scripts/kalendar.js',
  '/js/primery.js': 'scripts/primery.js',
  '/js/trenazher-scheta.js': 'scripts/trenazher-scheta.js',
  '/js/word-practice.js': 'scripts/word-practice.js',
  '/css/word-practice.css': 'styles/word-practice.css',
  '/js/diktant.js': 'scripts/diktant.js',
  '/js/search.js': 'scripts/search.js',
  '/css/search-page.css': 'styles/search-page.css',
  '/js/podbor.js': 'scripts/podbor.js',
  '/js/katalog.js': 'scripts/katalog.js',
  '/js/raskraska.js': 'scripts/raskraska.js',
  '/js/picture-games.js': 'scripts/picture-games.js',
  '/css/raskraski.css': 'styles/raskraski.css',
  '/js/share.js': 'scripts/share.js',
  '/js/trenazher.js': 'scripts/trenazher.js',
  '/js/sliyanie.js': 'scripts/sliyanie.js',
  '/css/parovozik.css': 'styles/parovozik.css',
  '/css/chtenie.css': 'styles/chtenie.css',
  '/js/parovozik-zvukov.js': 'scripts/parovozik-zvukov.js',
  '/js/trenazhor-bukvy.js': 'scripts/trenazhor-bukvy.js',
  '/js/letter-pairs.js': 'scripts/letter-pairs.js',
  '/css/letter-pairs.css': 'styles/letter-pairs.css',
  '/js/treker.js': 'scripts/treker.js',
  '/js/daily.js': 'scripts/daily.js',
  '/js/tropa.js': 'scripts/tropa.js',
  '/js/start-picker.js': 'scripts/start-picker.js',
  '/js/reader.js': 'scripts/reader.js',
  '/js/world.js': 'scripts/world.js',
  '/js/portal.js': 'scripts/portal.js',
  '/css/portal.css': 'styles/portal.css',
  '/css/letter-magic.css': 'styles/letter-magic.css',
  '/css/lesson.css': 'styles/lesson.css',
  '/css/memory-book.css': 'styles/memory-book.css',
  '/css/weekly-recap.css': 'styles/weekly-recap.css',
  '/css/council.css': 'styles/council.css',
  '/css/family-lessons.css': 'styles/family-lessons.css',
  '/css/family-awards.css': 'styles/family-awards.css',
  '/css/family-dashboard.css': 'styles/family-dashboard.css',
  '/css/studio.css': 'styles/studio.css',
  '/js/studio-promos.js': 'scripts/studio-promos.js',
  '/js/studio-summary.js': 'scripts/studio-summary.js',
  '/css/studio-summary.css': 'styles/studio-summary.css',
  '/css/family-schedule.css': 'styles/family-schedule.css',
  '/css/family-sky.css': 'styles/family-sky.css',
  '/css/family-extras.css': 'styles/family-extras.css',
  '/css/theatre.css': 'styles/theatre.css',
  '/css/theatre-drawing.css': 'styles/theatre-drawing.css',
  '/css/theatre-director.css': 'styles/theatre-director.css',
  '/css/theatre-album.css': 'styles/theatre-album.css',
  '/css/theatre-book.css': 'styles/theatre-book.css',
  '/css/studio-theatre.css': 'styles/studio-theatre.css',
  '/js/studio-theatre.js': 'scripts/studio-theatre.js',
  '/css/studio-promos.css': 'styles/studio-promos.css',
  '/js/family-promo.js': 'scripts/family-promo.js',
  '/css/family-promo.css': 'styles/family-promo.css',
  '/css/family-profile.css': 'styles/family-profile.css',
  '/js/family-profile.js': 'scripts/family-profile.js',
  '/css/studio-stats.css': 'styles/studio-stats.css',
  '/js/studio-stats.js': 'scripts/studio-stats.js',
  '/css/studio-passes.css': 'styles/studio-passes.css',
  '/js/studio-passes.js': 'scripts/studio-passes.js',
  '/css/studio-tales.css': 'styles/studio-tales.css',
  '/js/studio-tales.js': 'scripts/studio-tales.js',
  '/css/studio-notices.css': 'styles/studio-notices.css',
  '/js/studio-notices.js': 'scripts/studio-notices.js',
  '/css/public-tales.css': 'styles/public-tales.css',
  '/css/public-content.css': 'styles/public-content.css',
  '/js/studio.js': 'scripts/studio.js',
  '/js/visits.js': 'scripts/visits.js',
  '/js/public-content.js': 'scripts/public-content.js',
  '/css/world.css': 'styles/world.css',
  '/css/reading.css': 'styles/reading.css',
  '/css/cinema.css': 'styles/cinema.css',
  '/css/adventure.css': 'styles/adventure.css',
  '/js/otchet.js': 'scripts/otchet.js',
  '/css/azbuka.css': 'styles/azbuka.css',
  '/js/azbuka-words.js': 'scripts/azbuka-words.js',
  '/js/moya-azbuka.js': 'scripts/moya-azbuka.js',
  '/js/paket-po-bukvam.js': 'scripts/paket-po-bukvam.js',
  '/js/diplomy.js': 'scripts/diplomy.js',
  '/js/skazka-s-imenem.js': 'scripts/skazka-s-imenem.js',
  '/js/skazki-dorogi.js': 'scripts/skazki-dorogi.js',
  '/js/plan-na-nedelyu.js': 'scripts/plan-na-nedelyu.js',
  '/js/parent-navigator.js': 'scripts/parent-navigator.js',
  '/js/account.js': 'scripts/account.js',
  '/js/family-sync.js': 'scripts/family-sync.js',
  '/js/council.js': 'scripts/council.js',
  '/js/kvest-naydi-klad.js': 'scripts/kvest-naydi-klad.js',
  '/js/dz.js': 'scripts/dz.js',
  '/js/maze-word.js': 'scripts/maze-word.js',
  '/js/kross-svoi.js': 'scripts/kross-svoi.js',
  '/js/kartochki-svoi.js': 'scripts/kartochki-svoi.js',
  '/js/kartochki-emoji.js': 'scripts/kartochki-emoji.js',
  '/js/facts.js': 'scripts/facts.js',
  '/js/duet.js': 'scripts/duet.js',
  '/js/karaoke.js': 'scripts/karaoke.js',
  '/js/flashlight.js': 'scripts/flashlight.js',
  '/js/voice.js': 'scripts/voice.js',
  '/js/knizhka-imya.js': 'scripts/knizhka-imya.js',
  '/js/ozhivi.js': 'scripts/ozhivi.js',
  '/js/lishnii.js': 'scripts/lishnii.js',
  '/js/shum.js': 'scripts/shum.js',
  '/js/piramidki.js': 'scripts/piramidki.js',
  '/js/piramidki-slov.js': 'scripts/piramidki-slov.js',
  '/js/avto.js': 'scripts/avto.js',
};
const ASSET_VER = {};
for (const [url, srcRel] of Object.entries(ASSET_SOURCES)) {
  const srcPath = path.join(SRC, srcRel);
  if (!fs.existsSync(srcPath)) throw new Error(`cache-bust: нет исходника ${srcRel}`);
  ASSET_VER[url] = '?v=' + crypto.createHash('sha1').update(fs.readFileSync(srcPath)).digest('hex').slice(0, 8);
}
// На главной нужны только карточки с обложками. Правила листов А4
// остаются в мастерской, а стили карточек и их брейкпоинты имеют один источник.
const tileCss = read(path.join(SRC, 'styles/pechat.css'))
  .match(/\/\* home-tiles:start \*\/([\s\S]*?)\/\* home-tiles:end \*\//)?.[1];
if (!tileCss?.includes('.pechat-tiles')) {
  throw new Error('В pechat.css не найден блок home-tiles');
}
ASSET_VER['/css/pechat-tiles.css'] = '?v=' + crypto.createHash('sha1').update(tileCss).digest('hex').slice(0, 8);
// Кэш service worker может пережить переход на новую страницу. Версия
// импортирующих модулей меняется и при обновлении их зависимостей.
const readingModules = ['reading-plan.js', 'reading-diary.js', 'weekly-recap.js', 'reader.js', 'world.js', 'library.js', 'adventure-plan.js', 'adventure-motion.js', 'adventure.js', 'portal.js', 'home-return.js', 'word-garden.js', 'garden-tale.js', 'garden-visit.js'];
readingModules.push('kitten.js', 'keepsake-flight.js', 'lesson-picker.js', 'lesson-practice.js', 'lesson-plan.js', 'lesson.js');
readingModules.push('lesson-route.js', 'family-sync.js');
readingModules.push('garden-magic.js');
readingModules.push('public-tales.js');
readingModules.push('memory-book.js', 'memory-pages.js', 'memory-paper.js', 'memory-pdf.js');
const petRoot = path.resolve(SHOWCASE, '..', 'catroom3d');
const room = readRoomVersion(petRoot);
readingModules.push('journey.js', 'treker.js', 'workshop.js');
readingModules.push('family-tools.js', 'family-lessons.js', 'family-awards.js', 'family-milestones.js');
readingModules.push('family-sky.js','family-schedule.js','family-extras.js','schedule-page.js');
const theatreModules = ['theatre.js','theatre-film.js','theatre-render.js','theatre-cast.js','theatre-scenery.js','theatre-gif.js'];
theatreModules.push('theatre-adaptation.js','theatre-story.js','theatre-drawing.js');
theatreModules.push('theatre-career.js','theatre-director.js','theatre-name.js','theatre-rewards.js');
theatreModules.push('theatre-media.js','theatre-album.js','theatre-book.js','theatre-book-model.js','theatre-book-pdf.js');
const theatreVersion = crypto.createHash('sha1').update(read(path.join(SRC,'scripts/memory-pdf.js'))).update(read(path.join(SRC,'scripts/family-milestones.js')));
for (const name of theatreModules) theatreVersion.update(read(path.join(SRC,'scripts',name)));
const theatreQuery = '?v=' + theatreVersion.digest('hex').slice(0,8);
for (const name of theatreModules) ASSET_VER['/js/'+name] = theatreQuery;
const readingVersion = crypto.createHash('sha1').update(room.query);
for (const name of readingModules) readingVersion.update(read(path.join(SRC, 'scripts', name)));
const readingQuery = '?v=' + readingVersion.digest('hex').slice(0, 8);
for (const name of readingModules) ASSET_VER['/js/' + name] = readingQuery;
/* Добавляет ?v= ко всем ссылкам на статические ассеты в HTML/sw.js */
const bust = (html) => {
  for (const [u, v] of Object.entries(ASSET_VER)) html = html.split(u).join(u + v);
  return html.includes('/kot/src/') || html.includes('/kot/style.css') ? room.html(html) : html;
};

/* Отложенная загрузка картинок (2026-12-10): всё, что ниже первого экрана, не
   должно конкурировать с LCP. Первая картинка страницы (логотип в шапке)
   остаётся eager; счётчики Метрики/Мейл.ру сюда не попадают. Атрибуты
   добавляются по отдельности: у части шаблонов уже стоит loading="lazy",
   но без decoding="async". */
const TRACKING_IMG = /mc\.yandex\.ru|top-fwz1\.mail\.ru|top-fwz/;
const lazyImages = (html) => {
  let first = true;
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    if (TRACKING_IMG.test(tag)) return tag;
    // Размеры миниатюр задаём на этапе оптимизации. Общий шаблон заданий
    // участвует в lastmod всех связанных с ним листов для печати.
    if (/\ssrc="\/img\/logogames\/trip\/mini-\d+-\d+\.webp"/.test(tag) && !/\s(?:width|height)=/.test(tag)) {
      tag = tag.replace(/(\ssrc="[^"]+")/, '$1 width="216" height="216"');
    }
    if (first) {
      first = false;
      return tag;
    }
    if (!/\sloading=/.test(tag)) tag = tag.replace(/^<img\b/i, '<img loading="lazy"');
    if (!/\sdecoding=/.test(tag)) tag = tag.replace(/^<img\b/i, '<img decoding="async"');
    return tag;
  });
};

/* ── 1. Очистка ── */
rm(DIST);

/* ── Реклама РСЯ: ВКЛЮЧЕНА 2026-12-02 — Яндекс вернул страницу 20510314 после
   повторной модерации (была отключена 2026-12-01 «за низкое вовлечение»).
   Если понадобится снова скрыть — вернуть false (проверки 5.4d/5.4d-bis
   гейтятся тем же флагом). ── */
const ADS_ENABLED = true;

/* ── 2. Страницы ── */
const PAGES = [
  { file: 'index.html', dist: 'index.html', url: '/' },
  { file: 'bukvosha.html', dist: 'bukvosha/index.html', url: '/bukvosha/' },
  { file: 'cifry.html', dist: 'cifry/index.html', url: '/cifry/' },
  { file: 'laberint.html', dist: 'laberint/index.html', url: '/laberint/' },
  { file: 'about.html', dist: 'about/index.html', url: '/about/' },
  { file: 'subscription.html', dist: 'subscription/index.html', url: '/subscription/' },
  { file: 'privacy.html', dist: 'privacy/index.html', url: '/privacy/' },
  { file: 'poleznoe/index.html', dist: 'poleznoe/index.html', url: '/poleznoe/' },
  /* Подкатегории раздела «Полезное» (2026-12-01): хаб ведёт на категории,
     категории ведут на свои статьи. Все статьи раздела доступны переходом по сайту. */
  { file: 'poleznoe/chtenie.html', dist: 'poleznoe/chtenie/index.html', url: '/poleznoe/chtenie/' },
  { file: 'poleznoe/bukvy.html', dist: 'poleznoe/bukvy/index.html', url: '/poleznoe/bukvy/' },
  { file: 'poleznoe/rech.html', dist: 'poleznoe/rech/index.html', url: '/poleznoe/rech/' },
  { file: 'poleznoe/anglijskij.html', dist: 'poleznoe/anglijskij/index.html', url: '/poleznoe/anglijskij/' },
  { file: 'poleznoe/zanyatiya.html', dist: 'poleznoe/zanyatiya/index.html', url: '/poleznoe/zanyatiya/' },
  { file: 'poleznoe/kak-nauchit-rebenka-chitat.html', dist: 'poleznoe/kak-nauchit-rebenka-chitat/index.html', url: '/poleznoe/kak-nauchit-rebenka-chitat/' },
  /* Статьи-перелинковки с игрой «Рисуй-ка» (2026-12-14): рисование по возрастам,
     игры для двоих и речь через рисование - каждая ведёт на /igry/risuyka/. */
  { file: 'poleznoe/risovanie-dlya-doshkolnikov.html', dist: 'poleznoe/risovanie-dlya-doshkolnikov/index.html', url: '/poleznoe/risovanie-dlya-doshkolnikov/' },
  { file: 'poleznoe/igrat-vdvoem-domashnie-igry.html', dist: 'poleznoe/igrat-vdvoem-domashnie-igry/index.html', url: '/poleznoe/igrat-vdvoem-domashnie-igry/' },
  { file: 'poleznoe/razvivaem-rech-cherez-risovanie.html', dist: 'poleznoe/razvivaem-rech-cherez-risovanie/index.html', url: '/poleznoe/razvivaem-rech-cherez-risovanie/' },
  { file: 'poleznoe/kak-my-uchili-dochku-chitat.html', dist: 'poleznoe/kak-my-uchili-dochku-chitat/index.html', url: '/poleznoe/kak-my-uchili-dochku-chitat/' },
  { file: 'poleznoe/stihi-dlya-bukv.html', dist: 'poleznoe/stihi-dlya-bukv/index.html', url: '/poleznoe/stihi-dlya-bukv/' },
  /* Сезонная статья (2026-12-07): новогодние стихи, связана с кластером /pechat/novogodnie/ */
  { file: 'poleznoe/novogodnie-stihi-dlya-detey.html', dist: 'poleznoe/novogodnie-stihi-dlya-detey/index.html', url: '/poleznoe/novogodnie-stihi-dlya-detey/' },
  /* Стихи о временах года (2026-12-08): классики PD целиком + оригиналы «от Буквоша»,
     тексты классиков сверены по Wikisource/академическим изданиям. Связаны между собой,
     с новогодними стихами и с трафаретами своего сезона. */
  { file: 'poleznoe/stihi-pro-zimu.html', dist: 'poleznoe/stihi-pro-zimu/index.html', url: '/poleznoe/stihi-pro-zimu/' },
  { file: 'poleznoe/stihi-pro-vesnu.html', dist: 'poleznoe/stihi-pro-vesnu/index.html', url: '/poleznoe/stihi-pro-vesnu/' },
  { file: 'poleznoe/stihi-pro-leto.html', dist: 'poleznoe/stihi-pro-leto/index.html', url: '/poleznoe/stihi-pro-leto/' },
  { file: 'poleznoe/stihi-pro-osen.html', dist: 'poleznoe/stihi-pro-osen/index.html', url: '/poleznoe/stihi-pro-osen/' },
  /* Стихи к праздникам (2026-12-08): Масленица, 8 марта, 9 мая, 1 сентября, день рождения.
     PD-классика (Лермонтов, Пушкин, Некрасов, Маяковский) + народные песни + оригиналы «от Буквоша».
     Каждая статья связана с соседними стихами, с временами года и с трафаретами своего праздника. */
  { file: 'poleznoe/stihi-na-maslenitsu.html', dist: 'poleznoe/stihi-na-maslenitsu/index.html', url: '/poleznoe/stihi-na-maslenitsu/' },
  { file: 'poleznoe/stihi-k-8-marta.html', dist: 'poleznoe/stihi-k-8-marta/index.html', url: '/poleznoe/stihi-k-8-marta/' },
  { file: 'poleznoe/stihi-k-9-maya.html', dist: 'poleznoe/stihi-k-9-maya/index.html', url: '/poleznoe/stihi-k-9-maya/' },
  { file: 'poleznoe/stihi-k-1-sentyabrya.html', dist: 'poleznoe/stihi-k-1-sentyabrya/index.html', url: '/poleznoe/stihi-k-1-sentyabrya/' },
  { file: 'poleznoe/stihi-na-den-rozhdeniya.html', dist: 'poleznoe/stihi-na-den-rozhdeniya/index.html', url: '/poleznoe/stihi-na-den-rozhdeniya/' },
  /* Тематическая статья (2026-12-08): стихи про снеговика - оригиналы «от Буквоша»
     (PD-классики о снеговике нет, честно указано в lead); связана с зимними стихами,
     новогодними и с трафаретами снеговика. */
  { file: 'poleznoe/stihi-pro-snegovika.html', dist: 'poleznoe/stihi-pro-snegovika/index.html', url: '/poleznoe/stihi-pro-snegovika/' },
  { file: 'poleznoe/kubiki-zayceva-doma.html', dist: 'poleznoe/kubiki-zayceva-doma/index.html', url: '/poleznoe/kubiki-zayceva-doma/' },
  /* Обзор методик обучения буквам и чтению (2026-12-08): 7 подходов + карточки Домана,
     источники (Эльконин, Жукова, Зайцев, Монтессори, Доман), таблица-список, FAQ.
     Ведётся с категории «Учимся читать», перелинковка с Зайцевым, прописями и стихами для букв. */
  { file: 'poleznoe/metodiki-obucheniya-chteniyu.html', dist: 'poleznoe/metodiki-obucheniya-chteniyu/index.html', url: '/poleznoe/metodiki-obucheniya-chteniyu/' },
  { file: 'poleznoe/zvuki-ili-nazvaniya-bukv.html', dist: 'poleznoe/zvuki-ili-nazvaniya-bukv/index.html', url: '/poleznoe/zvuki-ili-nazvaniya-bukv/' },
  { file: 'poleznoe/s-kakih-bukv-nachinat.html', dist: 'poleznoe/s-kakih-bukv-nachinat/index.html', url: '/poleznoe/s-kakih-bukv-nachinat/' },
  { file: 'poleznoe/chtenie-po-slogam-ne-poluchaetsya.html', dist: 'poleznoe/chtenie-po-slogam-ne-poluchaetsya/index.html', url: '/poleznoe/chtenie-po-slogam-ne-poluchaetsya/' },
  { file: 'poleznoe/multiki-i-rech-rebenka.html', dist: 'poleznoe/multiki-i-rech-rebenka/index.html', url: '/poleznoe/multiki-i-rech-rebenka/' },
  { file: 'poleznoe/chek-list-k-shkole.html', dist: 'poleznoe/chek-list-k-shkole/index.html', url: '/poleznoe/chek-list-k-shkole/' },
  /* Тест готовности (2026-12-08): интерактивный квиз 2 части (чтение 3-5 лет / школа 5-7 лет),
     JS в src/scripts/test-gotov.js (/js/test-gotov.js). Ведётся с категории «Занятия». */
  { file: 'poleznoe/test-gotov-k-shkole.html', dist: 'poleznoe/test-gotov-k-shkole/index.html', url: '/poleznoe/test-gotov-k-shkole/' },
  /* Календарь занятий на 30 дней (2026-12-08): чек-лист «10 минут в день» с прямыми
     ссылками на игры и листы; галочки в localStorage, печать А4 (JS src/scripts/kalendar.js). */
  { file: 'poleznoe/kalendar-zanyatiy-30-dney.html', dist: 'poleznoe/kalendar-zanyatiy-30-dney/index.html', url: '/poleznoe/kalendar-zanyatiy-30-dney/' },
  { file: 'poleznoe/rebenok-ne-hochet-uchit-bukvy.html', dist: 'poleznoe/rebenok-ne-hochet-uchit-bukvy/index.html', url: '/poleznoe/rebenok-ne-hochet-uchit-bukvy/' },
  { file: 'poleznoe/kak-nauchit-rebenka-chitat-po-anglijski.html', dist: 'poleznoe/kak-nauchit-rebenka-chitat-po-anglijski/index.html', url: '/poleznoe/kak-nauchit-rebenka-chitat-po-anglijski/' },
  { file: 'poleznoe/trenazher-bukv.html', dist: 'poleznoe/trenazher-bukv/index.html', url: '/poleznoe/trenazher-bukv/' },
  /* Статьи этих тем больше не «скрытые» (решение владельца 2026-12-01): раздел
     «Полезное» поделен на подкатегории, и каждая статья доступна переходом по сайту -
     со своей категории (/poleznoe/chtenie/ … /poleznoe/zanyatiya/). В хабе /poleznoe/
     статей больше нет - только карточки категорий. */
  { file: 'poleznoe/slovesnye-igry-v-dorogu.html', dist: 'poleznoe/slovesnye-igry-v-dorogu/index.html', url: '/poleznoe/slovesnye-igry-v-dorogu/' },
  { file: 'poleznoe/podelki-iz-bumagi-dlya-detey-4-let.html', dist: 'poleznoe/podelki-iz-bumagi-dlya-detey-4-let/index.html', url: '/poleznoe/podelki-iz-bumagi-dlya-detey-4-let/' },
  /* Контент-план SEO-статей (волна 2026-11-24): тоже «только для поиска» -
     в /poleznoe/ не добавлять. (С 2026-12-01 статьи ведутся с подкатегорий
     «Полезного», см. комментарий выше.) */
  { file: 'poleznoe/so-skolki-let-uchit-anglijskij.html', dist: 'poleznoe/so-skolki-let-uchit-anglijskij/index.html', url: '/poleznoe/so-skolki-let-uchit-anglijskij/' },
  { file: 'poleznoe/anglijskij-alfavit-v-stihah.html', dist: 'poleznoe/anglijskij-alfavit-v-stihah/index.html', url: '/poleznoe/anglijskij-alfavit-v-stihah/' },
  { file: 'poleznoe/pervye-50-anglijskih-slov.html', dist: 'poleznoe/pervye-50-anglijskih-slov/index.html', url: '/poleznoe/pervye-50-anglijskih-slov/' },
  { file: 'poleznoe/tverdye-i-myagkie-soglasnye.html', dist: 'poleznoe/tverdye-i-myagkie-soglasnye/index.html', url: '/poleznoe/tverdye-i-myagkie-soglasnye/' },
  { file: 'poleznoe/rebenok-putaet-bukvy.html', dist: 'poleznoe/rebenok-putaet-bukvy/index.html', url: '/poleznoe/rebenok-putaet-bukvy/' },
  { file: 'poleznoe/zagadki-pro-bukvy.html', dist: 'poleznoe/zagadki-pro-bukvy/index.html', url: '/poleznoe/zagadki-pro-bukvy/' },
  { file: 'poleznoe/chistogovorki-i-skorogovorki.html', dist: 'poleznoe/chistogovorki-i-skorogovorki/index.html', url: '/poleznoe/chistogovorki-i-skorogovorki/' },
  { file: 'poleznoe/slova-iz-3-i-4-bukv.html', dist: 'poleznoe/slova-iz-3-i-4-bukv/index.html', url: '/poleznoe/slova-iz-3-i-4-bukv/' },
  { file: 'poleznoe/igry-bez-reklamy-dlya-detey.html', dist: 'poleznoe/igry-bez-reklamy-dlya-detey/index.html', url: '/poleznoe/igry-bez-reklamy-dlya-detey/' },
  { file: 'poleznoe/razvivashki-dlya-rebenka-1-5-goda.html', dist: 'poleznoe/razvivashki-dlya-rebenka-1-5-goda/index.html', url: '/poleznoe/razvivashki-dlya-rebenka-1-5-goda/' },
  { file: 'poleznoe/slovarnye-slova-1-2-klass.html', dist: 'poleznoe/slovarnye-slova-1-2-klass/index.html', url: '/poleznoe/slovarnye-slova-1-2-klass/' },
  { file: 'poleznoe/slovarnye-slova-3-4-klass.html', dist: 'poleznoe/slovarnye-slova-3-4-klass/index.html', url: '/poleznoe/slovarnye-slova-3-4-klass/' },
  { file: 'poleznoe/slovarnye-slova-kak-uchit.html', dist: 'poleznoe/slovarnye-slova-kak-uchit/index.html', url: '/poleznoe/slovarnye-slova-kak-uchit/' },
  { file: 'poleznoe/kak-zapomnit-slovarnye-slova.html', dist: 'poleznoe/kak-zapomnit-slovarnye-slova/index.html', url: '/poleznoe/kak-zapomnit-slovarnye-slova/' },
  /* Сказки по возрастам (2026-12-01): статья ведётся со своей категории
     «Игры, занятия и школа», перелинковка на раздел /skazki/. */
  { file: 'poleznoe/skazki-po-vozrastam.html', dist: 'poleznoe/skazki-po-vozrastam/index.html', url: '/poleznoe/skazki-po-vozrastam/' },
  /* Пальчиковые игры (2026-12-01): статья ведётся с категории «Речь и мотивация». */
  { file: 'poleznoe/palcikovye-igry.html', dist: 'poleznoe/palcikovye-igry/index.html', url: '/poleznoe/palcikovye-igry/' },
  /* Механическое чтение (2026-12-01): статья ведётся с категории «Учимся читать». */
  { file: 'poleznoe/mechanicheskoe-chtenie.html', dist: 'poleznoe/mechanicheskoe-chtenie/index.html', url: '/poleznoe/mechanicheskoe-chtenie/' },
  /* Счёт до 10 (2026-12-01): статья ведётся с категории «Игры, занятия и школа», поддерживает лендинг /cifry/. */
  { file: 'poleznoe/schitat-do-10.html', dist: 'poleznoe/schitat-do-10/index.html', url: '/poleznoe/schitat-do-10/' },
  /* Английские песенки (2026-12-01): статья ведётся с категории «Английский язык», подводка к «Буквоше EN». */
  { file: 'poleznoe/anglijskie-pesenki.html', dist: 'poleznoe/anglijskie-pesenki/index.html', url: '/poleznoe/anglijskie-pesenki/' },
  /* Новые статьи волны 2026-12-08 (SEO): письмо, дозирование занятий,
     подготовка к школе, фонематический слух, младший возраст, адаптация.
     Ведутся со своих категорий «Полезного». */
  { file: 'poleznoe/rebenok-znaet-bukvy-no-ne-chitaet.html', dist: 'poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/index.html', url: '/poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/' },
  { file: 'poleznoe/kak-nauchit-pisat-pechatnye-bukvy.html', dist: 'poleznoe/kak-nauchit-pisat-pechatnye-bukvy/index.html', url: '/poleznoe/kak-nauchit-pisat-pechatnye-bukvy/' },
  { file: 'poleznoe/kak-vybrat-pervuyu-propis.html', dist: 'poleznoe/kak-vybrat-pervuyu-propis/index.html', url: '/poleznoe/kak-vybrat-pervuyu-propis/' },
  { file: 'poleznoe/propisi-dlya-levshej.html', dist: 'poleznoe/propisi-dlya-levshej/index.html', url: '/poleznoe/propisi-dlya-levshej/' },
  { file: 'poleznoe/skolko-zanimatsya-s-doshkolnikom.html', dist: 'poleznoe/skolko-zanimatsya-s-doshkolnikom/index.html', url: '/poleznoe/skolko-zanimatsya-s-doshkolnikom/' },
  { file: 'poleznoe/podgotovka-k-shkole-za-3-mesyaca.html', dist: 'poleznoe/podgotovka-k-shkole-za-3-mesyaca/index.html', url: '/poleznoe/podgotovka-k-shkole-za-3-mesyaca/' },
  { file: 'poleznoe/fonematicheskiy-sluh-igry.html', dist: 'poleznoe/fonematicheskiy-sluh-igry/index.html', url: '/poleznoe/fonematicheskiy-sluh-igry/' },
  { file: 'poleznoe/bukvy-v-2-3-goda.html', dist: 'poleznoe/bukvy-v-2-3-goda/index.html', url: '/poleznoe/bukvy-v-2-3-goda/' },
  { file: 'poleznoe/pervyj-klass-adaptaciya.html', dist: 'poleznoe/pervyj-klass-adaptaciya/index.html', url: '/poleznoe/pervyj-klass-adaptaciya/' },
  /* Возрастные хабы (2026-12-08): подборки игр/листов/статей по возрасту
     под массовые запросы «занятия с ребёнком N лет». */
  { file: 'vozrast/index.html', dist: 'vozrast/index.html', url: '/vozrast/' },
  { file: 'vozrast/3-4-goda.html', dist: 'vozrast/3-4-goda/index.html', url: '/vozrast/3-4-goda/' },
  { file: 'vozrast/5-6-let.html', dist: 'vozrast/5-6-let/index.html', url: '/vozrast/5-6-let/' },
  { file: 'vozrast/6-7-let.html', dist: 'vozrast/6-7-let/index.html', url: '/vozrast/6-7-let/' },
  { file: 'oferta.html', dist: 'oferta/index.html', url: '/oferta/' },
  { file: 'vozvrat.html', dist: 'vozvrat/index.html', url: '/vozvrat/' },
  /* 404 (2026-12-08): статический файл для хостинга (dist/404.html), noindex -
     в sitemap и поисковый индекс не попадает, реклама не ставится. */
  { file: '404.html', dist: '404.html', url: '/404.html', noindex: true },
  { file: 'alfavit-online.html', dist: 'alfavit-online/index.html', url: '/alfavit-online/' },
  /* Тренажёр чтения (2026-12-08): онлайн-инструмент под вечнозелёный запрос
     «тренажёр чтения по слогам онлайн» - слова трёх уровней, озвучка, 3-5 минут. */
  { file: 'trenazher-chteniya.html', dist: 'trenazher-chteniya/index.html', url: '/trenazher-chteniya/' },
  /* Слияние слогов (2026-12-14): «Тянем дорожку» - котёнка ведут от согласной
     к гласной, пока едет - тянется звук, у гласной слог звучит записью.
     Закрывает переход «знаю буквы -> читаю слог», ведётся со статьи
     /poleznoe/rebenok-znaet-bukvy-no-ne-chitaet/ и с тренажёра чтения. */
  { file: 'trenazher-sliyaniya.html', dist: 'trenazher-sliyaniya/index.html', url: '/trenazher-sliyaniya/' },
  /* Паровозик звуков (2026-12-15): мини-игра на фонематический анализ -
     где звук в слове (начало/середина/конец). Паровоз и три вагона, груз -
     картинка из слова, озвучка записями из игры (/audio/zvuki, /audio/words).
     Ведётся со статьи /poleznoe/fonematicheskiy-sluh-igry/, кнопка «Дальше» -
     на «Словесный поезд» (game.bukwosha.ru/word-train, там слоги-вагоны). */
  { file: 'parovozik-zvukov.html', dist: 'parovozik-zvukov/index.html', url: '/parovozik-zvukov/' },
  /* Трекер букв (2026-12-08): возвраты на сайт - отмечайте выученные буквы,
     сайт подсказывает следующую и даёт пропись с ней. */
  { file: 'treker-bukv.html', dist: 'treker-bukv/index.html', url: '/treker-bukv/' },
  /* «Задание на сегодня» + отчёт для родителей (2026-12-09): удержание без приложения -
     одно задание дня и серия дней, отчёт собирает буквы недели из трекера и даёт печать. */
  { file: 'zadanie-na-segodnya.html', dist: 'zadanie-na-segodnya/index.html', url: '/zadanie-na-segodnya/' },
  /* «Тропа Буквоши» (2026-12-17): игровая карта прогресса ребёнка - 7 кочек,
     шаги «поиграть» и «почитать», вещи для комнаты; прогресс в localStorage. */
  { file: 'tropa.html', dist: 'tropa/index.html', url: '/tropa/' },
  { file: 'changelog.html', dist: 'changelog/index.html', url: '/changelog/' },
  { file: 'otchet.html', dist: 'otchet/index.html', url: '/otchet/' },
  { file: 'kniga-na-pamyat.html', dist: 'kniga-na-pamyat/index.html', url: '/kniga-na-pamyat/' },
  { file: 'moya-kniga.html', dist: 'skazki/moya-kniga/index.html', url: '/skazki/moya-kniga/' },
  { file: 'multfilmy/index.html', dist: 'multfilmy/index.html', url: '/multfilmy/' },
  { file: 'priklyucheniya.html', dist: 'priklyucheniya/index.html', url: '/priklyucheniya/' },
  /* Инструменты печати и персонализации (2026-12-10): азбука с фото, пакет по путаемым
     буквам, именные дипломы, сказка с именем ребёнка и план на неделю. Скрипты -
     src/scripts/azbuka-words.js (общие данные) + по одному на инструмент. */
  { file: 'pechat-moya-azbuka.html', dist: 'pechat/moya-azbuka/index.html', url: '/pechat/moya-azbuka/' },
  { file: 'pechat-paket-po-bukvam.html', dist: 'pechat/paket-po-bukvam/index.html', url: '/pechat/paket-po-bukvam/' },
  { file: 'pechat-diplomy.html', dist: 'pechat/diplomy/index.html', url: '/pechat/diplomy/' },
  { file: 'skazki-s-imenem.html', dist: 'skazki/s-imenem/index.html', url: '/skazki/s-imenem/' },
  { file: 'plan-na-nedelyu.html', dist: 'plan-na-nedelyu/index.html', url: '/plan-na-nedelyu/' },
  { file: 'raspisanie-zanyatiy.html', dist: 'raspisanie-zanyatiy/index.html', url: '/raspisanie-zanyatiy/' },
  { file: 'teatr.html', dist: 'teatr/index.html', url: '/teatr/' },
  { file: 'pervaya-kniga.html', dist: 'pervaya-kniga/index.html', url: '/pervaya-kniga/' },
  /* Домашний квест с печатными карточками (2026-12-10), без аккаунта и бэкенда. */
  { file: 'pechat-kvest-naydi-klad.html', dist: 'pechat/kvest-naydi-klad/index.html', url: '/pechat/kvest-naydi-klad/' },
  /* Домашнее задание от логопеда (2026-12-14): конструктор задания + родительский
     режим по ссылке ?v=1&b=…&s=…&g=… - всё состояние в самой ссылке, без бэкенда. */
  { file: 'dz.html', dist: 'dz/index.html', url: '/dz/' },
  /* Родительский маршрут и навигатор по домашним трудностям (2026-12-10). */
  { file: 'roditelyam.html', dist: 'roditelyam/index.html', url: '/roditelyam/' },
  { file: 'sovet-roditeley.html', dist: 'sovet-roditeley/index.html', url: '/sovet-roditeley/' },
  { file: 'chto-delat-esli.html', dist: 'chto-delat-esli/index.html', url: '/chto-delat-esli/' },
  { file: 'kubiki-zayceva.html', dist: 'kubiki-zayceva/index.html', url: '/kubiki-zayceva/' },
  { file: 'uchimsya-chitat-po-slogam.html', dist: 'uchimsya-chitat-po-slogam/index.html', url: '/uchimsya-chitat-po-slogam/' },
  { file: 'kak-nauchit-rebenka-chitat-po-angliyski-phonics-cvc.html', dist: 'kak-nauchit-rebenka-chitat-po-angliyski-phonics-cvc/index.html', url: '/kak-nauchit-rebenka-chitat-po-angliyski-phonics-cvc/' },
  { file: 'skolko-let-uchit-angliyskiy-s-rebenkom.html', dist: 'skolko-let-uchit-angliyskiy-s-rebenkom/index.html', url: '/skolko-let-uchit-angliyskiy-s-rebenkom/' },
  { file: 'angliyskiy-alfavit-dlya-detey-stihi-a-z.html', dist: 'angliyskiy-alfavit-dlya-detey-stihi-a-z/index.html', url: '/angliyskiy-alfavit-dlya-detey-stihi-a-z/' },
  { file: 'pervye-50-angliyskih-slov-dlya-malyshey.html', dist: 'pervye-50-angliyskih-slov-dlya-malyshey/index.html', url: '/pervye-50-angliyskih-slov-dlya-malyshey/' },
  { file: 'kubiki-zaytseva-kak-zanimatsya-doma.html', dist: 'kubiki-zaytseva-kak-zanimatsya-doma/index.html', url: '/kubiki-zaytseva-kak-zanimatsya-doma/' },
  { file: 'chto-dolzhen-umet-rebenok-4-5-6-let.html', dist: 'chto-dolzhen-umet-rebenok-4-5-6-let/index.html', url: '/chto-dolzhen-umet-rebenok-4-5-6-let/' },
  { file: 'tverdye-myagkie-soglasnye-glasnye-zvuki.html', dist: 'tverdye-myagkie-soglasnye-glasnye-zvuki/index.html', url: '/tverdye-myagkie-soglasnye-glasnye-zvuki/' },
  { file: 'rebenok-putaet-bukvy-b-d-z-e-i-y.html', dist: 'rebenok-putaet-bukvy-b-d-z-e-i-y/index.html', url: '/rebenok-putaet-bukvy-b-d-z-e-i-y/' },
  /* Тренажёр для путаемых пар букв (2026-12-14): интерактивный выбор буквы по картинке
     и слову, 7 слов за раунд, озвучка, ссылка на пакет листов по этим буквам. */
  { file: 'trenazhor-b-i-d.html', dist: 'trenazhor-b-i-d/index.html', url: '/trenazhor-b-i-d/' },
  { file: 'trenazhor-p-i-t.html', dist: 'trenazhor-p-i-t/index.html', url: '/trenazhor-p-i-t/' },
  { file: 'trenazhor-sh-i-shch.html', dist: 'trenazhor-sh-i-shch/index.html', url: '/trenazhor-sh-i-shch/' },
  { file: 'trenazhor-e-i-yo.html', dist: 'trenazhor-e-i-yo/index.html', url: '/trenazhor-e-i-yo/' },
  { file: 'trenazhor-i-i-y.html', dist: 'trenazhor-i-i-y/index.html', url: '/trenazhor-i-i-y/' },
  { file: 'trenazhor-z-i-v.html', dist: 'trenazhor-z-i-v/index.html', url: '/trenazhor-z-i-v/' },
  /* Тренажёры осознанного чтения (2026-12-16): «Оживи картинку словом»,
     «Четвёртый лишний», «Зашумлённые буквы», «Слоговые пирамидки».
     Слова озвучены записями из игры (/audio/words), пирамидки имеют
     печатную версию /pechat/piramidki-slov/ (генератор). */
  { file: 'ozhivi-kartinku-slovom.html', dist: 'ozhivi-kartinku-slovom/index.html', url: '/ozhivi-kartinku-slovom/' },
  { file: 'chetvertyi-lishnii.html', dist: 'chetvertyi-lishnii/index.html', url: '/chetvertyi-lishnii/' },
  { file: 'zashumlennye-bukvy.html', dist: 'zashumlennye-bukvy/index.html', url: '/zashumlennye-bukvy/' },
  { file: 'slogovye-piramidki.html', dist: 'slogovye-piramidki/index.html', url: '/slogovye-piramidki/' },
  { file: 'zagadki-pro-bukvy-i-alfavit-4-7-let.html', dist: 'zagadki-pro-bukvy-i-alfavit-4-7-let/index.html', url: '/zagadki-pro-bukvy-i-alfavit-4-7-let/' },
  { file: 'chistogovorki-i-skorogovorki-r-l-sh-s.html', dist: 'chistogovorki-i-skorogovorki-r-l-sh-s/index.html', url: '/chistogovorki-i-skorogovorki-r-l-sh-s/' },
  { file: 'slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam.html', dist: 'slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam/index.html', url: '/slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam/' },
  { file: 'razvivayushchie-igry-dlya-malyshey-2-7-let.html', dist: 'razvivayushchie-igry-dlya-malyshey-2-7-let/index.html', url: '/razvivayushchie-igry-dlya-malyshey-2-7-let/' },
  { file: 'igry.html', dist: 'igry/index.html', url: '/igry/' },
  { file: 'igry/shariki.html', dist: 'igry/shariki/index.html', url: '/igry/shariki/' },
  { file: 'igry/tri-v-ryad.html', dist: 'igry/tri-v-ryad/index.html', url: '/igry/tri-v-ryad/' },
  { file: 'igry/najdi-bukvu.html', dist: 'igry/najdi-bukvu/index.html', url: '/igry/najdi-bukvu/' },
  { file: 'igry/sobiraem-slova.html', dist: 'igry/sobiraem-slova/index.html', url: '/igry/sobiraem-slova/' },
  { file: 'igry/sobiraem-predlozheniya.html', dist: 'igry/sobiraem-predlozheniya/index.html', url: '/igry/sobiraem-predlozheniya/' },
  { file: 'igry/bukva-poteryalas.html', dist: 'igry/bukva-poteryalas/index.html', url: '/igry/bukva-poteryalas/' },
  { file: 'igry/memory.html', dist: 'igry/memory/index.html', url: '/igry/memory/' },
  { file: 'igry/risovalka.html', dist: 'igry/risovalka/index.html', url: '/igry/risovalka/' },
  { file: 'igry/zmeyka.html', dist: 'igry/zmeyka/index.html', url: '/igry/zmeyka/' },
  { file: 'igry/mozaika.html', dist: 'igry/mozaika/index.html', url: '/igry/mozaika/' },
  { file: 'igry/najdi-i-pokazhi.html', dist: 'igry/najdi-i-pokazhi/index.html', url: '/igry/najdi-i-pokazhi/' },
  { file: 'igry/narisuy-bukvu.html', dist: 'igry/narisuy-bukvu/index.html', url: '/igry/narisuy-bukvu/' },
  /* «Рисуй-ка» (2026-12-14): отдельная игра game.bukwosha.ru/risuika - рисовалка
     и угадайки для 2–7 лет, плюс комната с друзьями по ссылке до 4 человек. */
  { file: 'igry/komnata-kotenka.html', dist: 'igry/komnata-kotenka/index.html', url: '/igry/komnata-kotenka/' },
  { file: 'igry/risuyka.html', dist: 'igry/risuyka/index.html', url: '/igry/risuyka/' },
  /* «Словарные слова» — бета (2026-11-29): открытая страница с записью на тестирование */
  { file: 'igry/slovarnye-slova.html', dist: 'igry/slovarnye-slova/index.html', url: '/igry/slovarnye-slova/' },
  /* Поиск по сайту (2026-12-08): статический индекс + клиентский скрипт, без бэкенда.
     Работает и офлайн: страница и индекс - в PRECACHE service worker. */
  { file: 'poisk.html', dist: 'poisk/index.html', url: '/poisk/', noindex: true },
  /* Подборка занятий по квизу (2026-12-08): возраст → буквы → слоги → набор листов и игр. */
  { file: 'podbor.html', dist: 'podbor/index.html', url: '/podbor/' },
  { file: 'play-bukvosha.html', dist: 'play/bukvosha/index.html', url: '/play/bukvosha/' },
];

/* Раздел «Сказки»: страницы генерируются из src/data/skazki.mjs; с главной и из шапки не ссылаются. */
const spelling = spellingPages(URL_PLACEHOLDER,
  read(path.join(SHOWCASE, '..', 'src/data/vocabWords.ts')),
  read(path.join(SHOWCASE, '..', 'src/utils/vocabAudio.ts')));
PAGES.push(...spelling.pages);

const SKAZKI_PAGES = skazkiPages(URL_PLACEHOLDER);
PAGES.push(...SKAZKI_PAGES.filter((p) => p.lang !== 'en').map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* Сказки с дорогами (2026-12-15): /skazki/s-dorogami/ - хаб + 2 сказки
   с развилками; сказка собирается на клиенте (имя, пол, буква чипами),
   данные вшиваются inline JSON, без JS печатается статический путь. */
PAGES.push(...dorogiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* Раздел «Раскраски»: /raskraski/ и 33 страницы /raskraski/bukva-*\/.
   Генерируется из src/data/raskraski.mjs; ссылка - с /poleznoe/, в sitemap попадает. */
PAGES.push(...raskraskiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* Раздел «Распечатай и играй» (2026-12-04): /pechat/ - хаб с 4 категориями.
   Прописи (33 листа по буквам), слоги (таблицы по гласным + склады Зайцева +
   карточки слов) и бумажные лабиринты (30) генерируются из src/data/pechat.mjs;
   категория «Раскраски-азбука» ведёт на существующий открытый /raskraski/
   (URL раскрасок не переезжают - они уже проиндексированы). В sitemap попадает. */
PAGES.push(...pechatPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Секретный пароль из слогов» (2026-12-18): хаб /pechat/parol-iz-slogov/ и 9 листов
   по 4 задания (Лиса + Халат = САЛАТ): проверка на сайте + печать А4. Данные - src/data/paroli.mjs. */
PAGES.push(...paroliPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Волшебная буква» (2026-12-18): хаб /pechat/volshebnaya-bukva/ и 9 листов
   по 4 задания (рот + К = крот, ель + М = мель): проверка на сайте + печать А4.
   Данные - src/data/volshebnaya-bukva.mjs. */
PAGES.push(...volshebnayaBukvaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Секретный пароль из первых букв» (2026-12-18): хаб /pechat/parol-iz-pervyh-bukv/
   и 9 листов по 6 заданий (Санки, Нос, Ель, Гриб → СНЕГ): проверка на сайте +
   печать А4. Данные - src/data/pervye-bukvy.mjs. */
PAGES.push(...pervyeBukvyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Логопедические кружочки» (2026-12-21): хаб /pechat/kruzhochki/ и 4 листа
   по звукам Р, Л, С, Ш (закрашивай кружочки, называй слоги и картинки):
   интерактив на сайте + печать А4 цветная или чёрно-белая. Данные -
   src/data/kruzhochki.mjs, картинки - src/assets/kruzhochki. */
PAGES.push(...kruzhochkiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Волшебная мозаика» (2026-12-21): хаб /pechat/volshebnaya-mozaika/ и 4
   листа-картинки 15×12 (ёлка, домик, грибок, ракета): раскрась буквы —
   увидишь картинку. Интерактив на сайте + печать А4 цветная или
   чёрно-белая. Данные - src/data/volshebnaya-mozaika.mjs. */
PAGES.push(...volshebnayaMozaikaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Фонетическая разминка» (2026-12-21): три отдельные печатные игры:
   «Гласный или согласный?» (/pechat/glasnye-i-soglasnye/, 5 листов),
   «Определи первый звук» (/pechat/pervyj-zvuk/, 6 листов по 6 картинок) и
   «Твёрдый или мягкий?» (/pechat/tverdye-i-myagkie/, 5 листов со словами +
   лист «Слоги-близнецы»). Интерактив на сайте + печать А4 цветная/ч/б.
   Данные - src/data/glasnye-soglasnye.mjs, pervyj-zvuk.mjs, tverdye-myagkie.mjs. */
PAGES.push(...glasnyeSoglasnyePages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
PAGES.push(...pervyjZvukPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
PAGES.push(...tverdyeMyagkiePages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Посадочные «Слоги с буквой …» (2026-12-14): 20 согласных + Ь и Ъ -
   /pechat/slogi/slogi-<slug>/ (данные - src/data/slogiWords.mjs). */
PAGES.push(...slogiSeoPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Новогодний кластер (2026-12-07): адвент, письмо Деду Морозу, зимние листы /pechat/novogodnie/ */
PAGES.push(...novogodniePages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Сезонные кластеры (2026-12-07): 23 февраля и 8 марта - /pechat/23-fevralya/, /pechat/8-marta/ */
PAGES.push(...sezonyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Трафареты для вырезания, тематические статьи и три листа на каждую фигуру. */
PAGES.push(...trafaretyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Генераторы «своих слов» (2026-12-09): /pechat/labirint-svoe-slovo/ и
   /pechat/krossvord-svoi-slova/ - лист собирается на клиенте (maze-word.js,
   kross-svoi.js), на сборке вшит готовый вариант (без JS лист остаётся). */
PAGES.push(...genPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Настольные ходилки (2026-12-08): /pechat/hodilki/ - 3 поля (слоги, буквы, слова) + кубик и фишки.
   Поле - inline SVG (змейка 4×8 кружков), кубик - развёртка. Данные слов - src/data/pechat.mjs. */
PAGES.push(...hodilkiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Пазлы «Картинка + слово» (2026-12-08): /pechat/pazly-slova/ - 6 листов (ФЛАГ, ТОРТ, ГРИБ,
   СОВА, ЛУНА, РЫБКА). Картинка - трафарет из src/data/trafarety.mjs, кроп полоски -
   вложенный SVG с viewBox на вертикальный срез, под полоской - буква слова. */
PAGES.push(...pazlyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Цифры и счёт» (2026-12-08): /pechat/cifry/ - хаб, прописи цифр 1-10 (10 листов),
   примеры до 10/20 (+ генератор на клиенте) и домики состава числа (3 листа).
   Три SEO-статьи «Полезного» из того же модуля: uchim-cifry, sostav-chisla,
   primery-do-10-i-20. Данные и генератор примеров - src/data/cifry.mjs. */
PAGES.push(...cifryPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* По-буквенные лендинги (2026-12-10): /bukva/ + 33 страницы /bukva/<slug>/.
   Одна буква - стих, загадка, слова, пропись, раскраска, лабиринт, игра и
   сказка (если название начинается с этой буквы). Данные - PROPISI,
   LABIRINTY, LETTER_NOTES, стихи из poleznoe/stihi-dlya-bukv.html. */
PAGES.push(...bukvaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Тексты по слогам» (2026-12-08): /pechat/teksty/ - хаб + 3 листа (первые тексты,
   мини-истории, «Репка» по слогам) + статья /poleznoe/teksty-dlya-chteniya-po-slogam/.
   Слоговое деление - scripts/syllables.mjs; текст «Репки» - из src/data/skazki.mjs. */
PAGES.push(...tekstyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Головоломки» (2026-12-08): /pechat/golovolomki/ - хаб + 9 листов (ребусы с
   числами 2, «переставь слоги» 1, кроссворды-лесенки 3, судоку 4×4/6×6 3 -
   судоку генерируются с проверкой единственности решения) + статья
   /poleznoe/rebusy-dlya-detey/ с 20 ребусами. Данные внутри модуля. */
PAGES.push(...golovolomkiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Графические диктанты» (2026-12-08): /pechat/diktanty/ - хаб + 3 фигуры
   (ёлочка, домик, ракета - команды генерируются из пути фигуры) + генератор
   узоров на клиенте (src/scripts/diktant.js) + статья
   /poleznoe/graficheskie-diktanty/. Данные внутри модуля. */
PAGES.push(...diktantyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Логопедия» (2026-12-08): /pechat/logopediya/ - хаб + карточки артикуляционной
   гимнастики (2 листа, 16 упражнений) + чистоговорки на звук Р + статьи
   /poleznoe/artikulyacionnaya-gimnastika/ и /poleznoe/postanovka-zvuka-r/.
   Тон статей - без диагнозов: занятия дома не заменяют логопеда. */
PAGES.push(...logopediyaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Рабочие листы по буквам» (2026-12-22): хаб /pechat/logopediya/bukvy/ и 31 буква
   со звуком - онлайн-задания + четыре печатных листа А4. Данные и валидация -
   src/data/bukvyZadaniya.mjs, генератор - scripts/bukvy-zadaniya-pages.mjs. */
PAGES.push(...bukvyZadaniyaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* «Автоматизация звуков» (2026-12-22): хаб /pechat/avtomatizatsiya-zvukov/ и 9
   страниц звуков Ф, К, В, З, Т, Л, Ш, Р, С. На каждой — блоки «игра с озвучкой
   + печатный лист А4». Данные — src/data/avtomatizatsiya.mjs, картинки —
   src/assets/avto/, интерактив — src/scripts/avto.js. */
PAGES.push(...avtomatizatsiyaPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
PAGES.push(...gameExtras(URL_PLACEHOLDER));

/* «Рисуем поэтапно» (2026-12-08): /pechat/poetapno/ - хаб + 3 листа (кошка,
   машинка, снеговик - шаги из SVG-примитивов, шаг k = первые k этапов) +
   статьи /poleznoe/kak-narisovat-poetapno/ (6 схем) и
   /poleznoe/applikatsii-iz-bumagi/ (идеи из готовых трафаретов). */
PAGES.push(...poetapnoPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Мир вокруг» (2026-12-08): /pechat/mir/ - хаб + 3 листа (дни недели,
   циферблат со стрелками для вырезания, животные по слогам - слоги из
   scripts/syllables.mjs) + статьи /poleznoe/dni-nedeli/ и
   /poleznoe/uchim-vremya-chasy/. Данные внутри модуля. */
PAGES.push(...mirPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Английский для печати» (2026-12-08): /pechat/english/ - хаб + 4 листа
   (алфавит A-M/N-Z для обводки, карточки первых слов с переводом, цвета
   и числа) + статья /poleznoe/anglijskie-kartochki/. Подводка к «Буквоше EN». */
PAGES.push(...englishPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* «Игры на внимание» (2026-12-08): /pechat/vnimanie/ - хаб + таблицы Шульте
   3×3/4×4 (генератор mulberry32), «Найди тень», мемори + статья
   /poleznoe/neyroigry-dlya-detey/. Данные внутри модуля. */
PAGES.push(...vnimaniePages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));
/* Книжки-малышки (2026-12-08): /pechat/knizhki/ - 3 книжки на 8 страниц из одного
   листа А4 (Осень, Космос, Зима). Лист = 4 полоски × 2 страницы, картинки - трафареты. */
PAGES.push(...knizhkiPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* Экраны игры (решение владельца 2026-11-23): только для поиска, в sitemap есть,
   ссылок с сайта нет - на витрине пользователь переходит только на game.bukwosha.ru.
   Адреса = маршруты игры: /study/, /game/, /bubbles/ … Не добавлять их в шапку,
   /igry/ или подвал. Ссылки с них ведут на корень игры (см. ekrany-pages.mjs). */
PAGES.push(...ekranyPages(URL_PLACEHOLDER).map((p) => ({ url: p.url, dist: p.dist, html: p.html })));

/* Английская версия: /en/ зеркалит RU-страницы. Переключатель ведёт на английский вариант страницы
   (если есть) или на /en/. Пока переведена только главная - остальные страницы остаются на русском. */
const EN_PAGES = [
  { file: 'en/index.html', dist: 'en/index.html', url: '/en/', lang: 'en', ru: '/' },
  { file: 'en/about.html', dist: 'en/about/index.html', url: '/en/about/', lang: 'en', ru: '/about/' },
  { file: 'en/bukvosha.html', dist: 'en/bukvosha/index.html', url: '/en/bukvosha/', lang: 'en', ru: '/bukvosha/' },
  { file: 'en/cifry.html', dist: 'en/cifry/index.html', url: '/en/cifry/', lang: 'en', ru: '/cifry/' },
  { file: 'en/laberint.html', dist: 'en/laberint/index.html', url: '/en/laberint/', lang: 'en', ru: '/laberint/' },
  { file: 'en/alfavit-online.html', dist: 'en/alfavit-online/index.html', url: '/en/alfavit-online/', lang: 'en', ru: '/alfavit-online/' },
  { file: 'en/kubiki-zayceva.html', dist: 'en/kubiki-zayceva/index.html', url: '/en/kubiki-zayceva/', lang: 'en', ru: '/kubiki-zayceva/' },
  { file: 'en/uchimsya-chitat-po-slogam.html', dist: 'en/uchimsya-chitat-po-slogam/index.html', url: '/en/uchimsya-chitat-po-slogam/', lang: 'en', ru: '/uchimsya-chitat-po-slogam/' },
  { file: 'en/poleznoe/index.html', dist: 'en/poleznoe/index.html', url: '/en/poleznoe/', lang: 'en', ru: '/poleznoe/' },
  { file: 'en/poleznoe/kak-nauchit-rebenka-chitat.html', dist: 'en/poleznoe/kak-nauchit-rebenka-chitat/index.html', url: '/en/poleznoe/kak-nauchit-rebenka-chitat/', lang: 'en', ru: '/poleznoe/kak-nauchit-rebenka-chitat/' },
  { file: 'en/poleznoe/chtenie-po-slogam-ne-poluchaetsya.html', dist: 'en/poleznoe/chtenie-po-slogam-ne-poluchaetsya/index.html', url: '/en/poleznoe/chtenie-po-slogam-ne-poluchaetsya/', lang: 'en', ru: '/poleznoe/chtenie-po-slogam-ne-poluchaetsya/' },
  { file: 'en/poleznoe/rebenok-ne-hochet-uchit-bukvy.html', dist: 'en/poleznoe/rebenok-ne-hochet-uchit-bukvy/index.html', url: '/en/poleznoe/rebenok-ne-hochet-uchit-bukvy/', lang: 'en', ru: '/poleznoe/rebenok-ne-hochet-uchit-bukvy/' },
  { file: 'en/poleznoe/multiki-i-rech-rebenka.html', dist: 'en/poleznoe/multiki-i-rech-rebenka/index.html', url: '/en/poleznoe/multiki-i-rech-rebenka/', lang: 'en', ru: '/poleznoe/multiki-i-rech-rebenka/' },
  { file: 'en/poleznoe/chek-list-k-shkole.html', dist: 'en/poleznoe/chek-list-k-shkole/index.html', url: '/en/poleznoe/chek-list-k-shkole/', lang: 'en', ru: '/poleznoe/chek-list-k-shkole/' },
  ...igryPages(URL_PLACEHOLDER),
  ...SKAZKI_PAGES.filter((p) => p.lang === 'en').map((p) => ({ url: p.url, dist: p.dist, html: p.html, lang: 'en', ru: p.ru })),
];
PAGES.push(...EN_PAGES);

/* ── Консолидация дублей тем (решение владельца 2026-11-27) ──
   «Скрытые» страницы экранов и статей дублировали открытые разделы /igry/ и
   /poleznoe/: два self-canonical URL на один запрос делили сигналы, и ни один
   не выигрывал. Теперь у дубля canonical указывает на открытую страницу, стоит
   noindex, follow, и он не попадает в sitemap. Сама страница остаётся доступной
   по прямой ссылке - старые внешние ссылки не ломаются.
   Победитель не должен сам быть в этом списке (без цепочек: проверка 5.4e). */
const CONSOLIDATED = {
  /* Экраны игры → каталог /igry/ или профильный лендинг */
  '/study/': '/alfavit-online/',
  '/game/': '/igry/najdi-bukvu/',
  '/missing-letter/': '/igry/bukva-poteryalas/',
  '/spot-it/': '/igry/najdi-i-pokazhi/',
  '/draw-letter/': '/igry/narisuy-bukvu/',
  '/bubbles/': '/igry/shariki/',
  '/match3/': '/igry/tri-v-ryad/',
  '/mosaic/': '/igry/mozaika/',
  '/memory/': '/igry/memory/',
  '/snake/': '/igry/zmeyka/',
  '/trace-letter/': '/igry/risovalka/',
  '/build-word/': '/igry/sobiraem-slova/',
  '/build-sentence/': '/igry/sobiraem-predlozheniya/',
  '/zaitsev-cubes/': '/kubiki-zayceva/',
  '/letter-piano/': '/uchimsya-chitat-po-slogam/',
  /* Статьи «только для поиска» → статьи раздела «Полезное».
     С 2026-12-01 текст /kubiki-zaytseva-kak-zanimatsya-doma/ (754 слова) слит в
     открытую /poleznoe/kubiki-zayceva-doma/ - теперь пара консолидирована. */
  '/tverdye-myagkie-soglasnye-glasnye-zvuki/': '/poleznoe/tverdye-i-myagkie-soglasnye/',
  '/rebenok-putaet-bukvy-b-d-z-e-i-y/': '/poleznoe/rebenok-putaet-bukvy/',
  '/zagadki-pro-bukvy-i-alfavit-4-7-let/': '/poleznoe/zagadki-pro-bukvy/',
  '/slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam/': '/poleznoe/slova-iz-3-i-4-bukv/',
  '/pervye-50-angliyskih-slov-dlya-malyshey/': '/poleznoe/pervye-50-anglijskih-slov/',
  '/angliyskiy-alfavit-dlya-detey-stihi-a-z/': '/poleznoe/anglijskij-alfavit-v-stihah/',
  '/skolko-let-uchit-angliyskiy-s-rebenkom/': '/poleznoe/so-skolki-let-uchit-anglijskij/',
  '/chistogovorki-i-skorogovorki-r-l-sh-s/': '/poleznoe/chistogovorki-i-skorogovorki/',
  '/kak-nauchit-rebenka-chitat-po-angliyski-phonics-cvc/': '/poleznoe/kak-nauchit-rebenka-chitat-po-anglijski/',
  '/kubiki-zaytseva-kak-zanimatsya-doma/': '/poleznoe/kubiki-zayceva-doma/',
  /* Пересечение тем (2026-11-27): «развивающие игры 2-7 лет» → новая статья про
     развивашки в 1,5 года - она закрывает младший возраст и верх воронки. */
  '/razvivayushchie-igry-dlya-malyshey-2-7-let/': '/poleznoe/razvivashki-dlya-rebenka-1-5-goda/',
};

const HEADER = read(path.join(SRC, 'partials', 'header.html'));
/* Папка с уникальными og-обложками статей «Полезного» (см. подстановку ниже). */
const OG_DIR = path.join(SRC, 'assets', 'og');
/* Обложки с заголовком на плашке - только для og:image/twitter:image. */
const OG_T_DIR = path.join(SRC, 'assets', 'ogt');
const FOOTER = read(path.join(SRC, 'partials', 'footer.html'));
const HEADER_EN = read(path.join(SRC, 'partials', 'header.en.html'));
const FOOTER_EN = read(path.join(SRC, 'partials', 'footer.en.html'));
const EN_BY_RU = Object.fromEntries(EN_PAGES.map((p) => [p.ru, p.url]));
const RU_BY_EN = Object.fromEntries(EN_PAGES.map((p) => [p.url, p.ru]));
/* Язык задаёт адрес. Ссылка ведёт на перевод или на главную другого языка. */
const langSwitch = (page) => {
  if (page.lang === 'en') {
    const ru = RU_BY_EN[page.url] ?? '/';
    return `<a class="lang-switch" href="${ru}" hreflang="ru" lang="ru" data-lang-choice="ru" aria-label="Перейти на русский язык">RU</a>`;
  }
  const en = EN_BY_RU[page.url] ?? '/en/';
  return `<a class="lang-switch" href="${en}" hreflang="en" lang="en" data-lang-choice="en" aria-label="Switch to English">EN</a>`;
};
/* hreflang для пары RU/EN; у страниц без английской версии не ставится. */
const hreflangFor = (page) => {
  const ru = page.lang === 'en' ? RU_BY_EN[page.url] : page.url;
  const en = EN_BY_RU[ru];
  if (!en) return '';
  return `<link rel="alternate" hreflang="ru" href="${URL_PLACEHOLDER}${ru}">
  <link rel="alternate" hreflang="en" href="${URL_PLACEHOLDER}${en}">
  <link rel="alternate" hreflang="x-default" href="${URL_PLACEHOLDER}${ru}">`;
};
/* Фоновый декор (градиент игры + облачка/солнце/звёзды/радуга/пузырьки,
   aria-hidden, pointer-events: none) - на все страницы перед шапкой. */
const DECOR = read(path.join(SRC, 'partials', 'decor.html'));
/* Рекламная зона РСЯ (место резервируется CSS, блок R-A-20510314-1 встроен в партиал). Токен <!--AD_SLOT--> в страницах. */
const AD_SLOT = read(path.join(SRC, 'partials', 'ad-slot.html'));
const DEVLOG = read(path.join(SRC, 'partials', 'devlog.html'));
/* Загрузчик РСЯ - один на страницу, в <head> (официальная схема РСЯ: код загрузчика
   между <head> и </head>, все блоки рендерятся через window.yaContextCb).
   На /play/ рекламы нет вовсе - загрузчик туда не ставим. */
const AD_LOADER =
  '<script>window.yaContextCb=window.yaContextCb||[]</script>\n  <script src="https://yandex.ru/ads/system/context.js" async></script>';
/* Боковая реклама РСЯ (R-A-20510314-2): статьи и раздел «Полезное» (RU/EN).
   position: fixed справа, виден только при ширине ≥ 1360 px - правее колонки
   контента 800 px гарантированно есть 240 px блока + отступы. Контент не
   двигается и не перекрывается (порог в .ad-side main.css и matchMedia в
   партиале должны совпадать). Инжект перед </body>, токен в страницах не нужен. */
const AD_SIDE = read(path.join(SRC, 'partials', 'ad-side.html'));
const AD_SIDE_EN = read(path.join(SRC, 'partials', 'ad-side.en.html'));
/* Второй вертикальный боковой блок (R-A-20510314-3): ставится парой с первым на тех
   же страницах. Рендер сразу, показ после прокрутки ≈400 px (см. партиал и main.css). */
const AD_SIDE_2 = read(path.join(SRC, 'partials', 'ad-side-2.html'));
const AD_SIDE_2_EN = read(path.join(SRC, 'partials', 'ad-side-2.en.html'));
/* Боковой блок на главной (R-A-20510314-2, ширина ≥ 1640 px) - RU и EN. */
const AD_SIDE_HOME = read(path.join(SRC, 'partials', 'ad-side-home.html'));
const AD_SIDE_HOME_EN = read(path.join(SRC, 'partials', 'ad-side-home.en.html'));
/* Главная: левый блок 240×600 (R-A-20510314-7) и второй правый 240×600 (R-A-20510314-5). */
const AD_SIDE_HOME_LEFT = read(path.join(SRC, 'partials', 'ad-side-home-left.html'));
const AD_SIDE_HOME_LEFT_EN = read(path.join(SRC, 'partials', 'ad-side-home-left.en.html'));
const AD_SIDE_HOME_2 = read(path.join(SRC, 'partials', 'ad-side-home-2.html'));
const AD_SIDE_HOME_2_EN = read(path.join(SRC, 'partials', 'ad-side-home-2.en.html'));
/* Левый блок R-A-20510314-7 на всех страницах с рекламой, кроме главной (свой блок) и /play/.
   {{CLASS}} и {{MIN_W}} подставляет билд: 1080 px колонка → 1640, 800 px (page--narrow) → 1360. */
const AD_SIDE_LEFT = read(path.join(SRC, 'partials', 'ad-side-left.html'));
const AD_SIDE_LEFT_EN = read(path.join(SRC, 'partials', 'ad-side-left.en.html'));
const adSideLeft = (tpl, narrow) =>
  tpl
    .split('{{CLASS}}').join(narrow ? 'ad-side--left-narrow' : 'ad-side--left')
    .split('{{MIN_W}}').join(narrow ? '1360' : '1640');
const wantAdSideLeft = (url) => !NO_ADS_PAGES.includes(url) && !url.startsWith('/play/') && !AD_SIDE_HOME_PAGES.includes(url);
const AD_SIDE_HOME_PAGES = ['/', '/en/'];
/* Страницы, на которых рекламы нет вовсе (2026-12-04): оплата, оферта, возврат,
   политика. Человек пришёл решать денежный/правовой вопрос - баннеры здесь
   только мешают и снижают доверие. */
const NO_ADS_PAGES = ['/multfilmy/', '/subscription/', '/oferta/', '/vozvrat/', '/privacy/', '/404.html', '/skazki/moya-kniga/', '/priklyucheniya/', '/poleznoe/zvezda-dlya-pushi/', '/kniga-na-pamyat/', '/sovet-roditeley/', '/raspisanie-zanyatiy/', '/teatr/', '/pervaya-kniga/'];
/* Боковой блок R-A-20510314-5 (240×600) на страницах, где раньше боковой
   рекламы не было: игры, сказки и лендинги игр. Один блок, без второго
   (страницы детские/родительские, три поверхности на экран не ставим). */
const AD_SIDE_5 = read(path.join(SRC, 'partials', 'ad-side-5.html'));
const AD_SIDE_5_PREFIXES = ['/igry/', '/skazki/'];
const AD_SIDE_5_PAGES = [
  '/bukvosha/',
  '/cifry/',
  '/laberint/',
  '/alfavit-online/',
  '/word-album/',
  '/study/',
  '/match3/',
  '/memory/',
  '/bubbles/',
  '/build-word/',
  '/build-sentence/',
  '/missing-letter/',
  '/mosaic/',
  '/snake/',
  '/spot-it/',
  '/trace-letter/',
  '/draw-letter/',
  '/zaitsev-cubes/',
  '/letter-piano/',
  '/game/',
];
const wantAdSide5 = (url) =>
  !NO_ADS_PAGES.includes(url) && !wantAdSide(url) &&
  (AD_SIDE_5_PREFIXES.some((prefix) => url.startsWith(prefix)) || AD_SIDE_5_PAGES.includes(url));
/* Прямоугольный блок R-A-20510314-6 (300×250) внутри текста лендингов игр -
   вместо второго горизонтального 728×90: читается как часть статьи и не
   растягивает страницу. На хабе /igry/ уже два баннера, ему не добавляем. */
const AD_MID6 = read(path.join(SRC, 'partials', 'ad-mid-6.html'));
/* Только лендинги игр (у них есть секции «Как играть»/«Чему учит»/FAQ).
   Контентные страницы /bukvosha/, /cifry/, /laberint/ и т.п. уже имеют один
   горизонтальный баннер - второй им не нужен. */
const AD_MID6_PAGES = [
  '/study/',
  '/match3/',
  '/memory/',
  '/bubbles/',
  '/build-word/',
  '/build-sentence/',
  '/missing-letter/',
  '/mosaic/',
  '/snake/',
  '/spot-it/',
  '/trace-letter/',
  '/draw-letter/',
  '/zaitsev-cubes/',
  '/letter-piano/',
  '/game/',
];
const wantAdMid6 = (url) =>
  url !== '/igry/' &&
  (url.startsWith('/igry/') || AD_MID6_PAGES.includes(url));
/* Раздел «Полезное» задаётся префиксом URL, статьи вне раздела - явным списком.
   Сказки /skazki/ - не статьи: пары -2/-3 там нет (только один боковой -5). */
const AD_SIDE_PREFIXES = ['/poleznoe/', '/en/poleznoe/', '/raskraski/', '/pechat/'];
const AD_SIDE_ARTICLES = [
  '/kubiki-zayceva/',
  '/dz/',
  '/trenazher-chteniya/',
  '/trenazher-sliyaniya/',
  '/parovozik-zvukov/',
  '/treker-bukv/',
  '/zadanie-na-segodnya/',
  '/otchet/',
  '/kubiki-zaytseva-kak-zanimatsya-doma/',
  '/uchimsya-chitat-po-slogam/',
  '/en/kubiki-zayceva/',
  '/en/uchimsya-chitat-po-slogam/',
  '/kak-nauchit-rebenka-chitat-po-angliyski-phonics-cvc/',
  '/skolko-let-uchit-angliyskiy-s-rebenkom/',
  '/angliyskiy-alfavit-dlya-detey-stihi-a-z/',
  '/pervye-50-angliyskih-slov-dlya-malyshey/',
  '/chto-dolzhen-umet-rebenok-4-5-6-let/',
  '/tverdye-myagkie-soglasnye-glasnye-zvuki/',
  '/rebenok-putaet-bukvy-b-d-z-e-i-y/',
  '/zagadki-pro-bukvy-i-alfavit-4-7-let/',
  '/chistogovorki-i-skorogovorki-r-l-sh-s/',
  '/slova-iz-3-i-4-bukv-dlya-chteniya-po-slogam/',
  '/razvivayushchie-igry-dlya-malyshey-2-7-let/',
];
const wantAdSide = (url) =>
  !NO_ADS_PAGES.includes(url) && (AD_SIDE_PREFIXES.some((prefix) => url.startsWith(prefix)) || AD_SIDE_ARTICLES.includes(url));

/* Горизонтальные баннеры РСЯ (R-A-20510314-1) на статьях и в «Полезном» - схема
   2026-11-27: №1 под заголовком, №2 в конце, №3 по середине больших статей.
   Токен <!--AD_SLOT--> в страницах даёт один баннер (у большинства статей он уже
   стоит под заголовком после hero-панели; у части страниц - в конце перед </main>).
   Недостающие места билд добавляет сам, без правок исходников:
   - «под заголовком»: перед первым <section после hero-панели (если токен не там);
   - «в конце»: перед закрывающим </div> контентной колонки у </main> (если токен не там);
   - «по середине»: на стыке </section><section, ближайшем к середине контента,
     только если чистого текста ≥ AD_MID_MIN_TEXT (большие статьи);
   - «несколько средних» (2026-12-08): их число = целые шаги по AD_MID_STEP знаков (до AD_MID_MAX), равномерно по контенту; с верхним и нижним не больше AD_TOTAL_MAX. Прежде (2026-12-04): у очень длинных статей вместо
     одного среднего ставятся два - на 1/3 и 2/3 контента, чтобы между баннерами
     оставалось сопоставимое количество текста (пример: «Стихи и загадки для букв»,
     ~15,8 тыс. знаков - 4 баннера с шагом ≈ 3,9 тыс. знаков).
   У добавляемых баннеров renderTo уникален (-top/-mid/-bottom): один blockId РСЯ
   можно вызывать на странице несколько раз. */
const AD_MID_MIN_TEXT = 6000;
/* 2026-12-08: средних баннеров столько, сколько целых шагов по ~3,9 тыс. знаков
   (не больше AD_MID_MAX): с верхним и нижним на странице до 6 баннеров. */
const AD_MID_STEP = 3900;
const AD_MID_MAX = 4;
const AD_TOTAL_MAX = 6;
/* Генератор квеста: форму важно показать сразу, без рекламной вставки между
   hero и первым действием. Нижний баннер остаётся. */
const AD_NO_TOP_PAGES = new Set(['/pechat/kvest-naydi-klad/', '/dz/']);
/* Средний баннер уже стоит токеном <!--AD_SLOT--> в контенте страницы
   (именная книжка: сразу после листа) - авто-вставка «по середине» дала бы
   второй блок вплотную к нижнему. */
const AD_NO_MID_PAGES = new Set(['/pechat/knizhki/svoe-imya/']);
/* Карточки-раскраски/прописи заканчиваются рядом кнопок «Все …» / «Следующая
   буква». Второй (нижний) баннер там встаёт сразу под ними - убираем: на этих
   страницах остаётся верхний баннер и боковой блок. */
const skipBottomAd = (url) =>
  /^\/raskraski\/[^/]+\/$/.test(url) ||
  /^\/raskraski\/novogodnie\/[^/]+\/$/.test(url) ||
  /^\/pechat\/(?:propisi|slogi|labirinty)\/[^/]+\/$/.test(url);
const adBanner = (renderTo, blockId = 'R-A-20510314-1') => `  <aside class="ad-slot" aria-label="Рекламный блок">
    <span class="ad-slot__label">Реклама</span>
    <div id="${renderTo}" class="ad-slot__rtb"></div>
    <script>
    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(() => {
      Ya.Context.AdvManager.render({
        "blockId": "${blockId}",
        "renderTo": "${renderTo}"
      })
    })
    </script>
  </aside>`;

/* Конец hero-панели с учётом вложенных div (у kubiki-zayceva/uchimsya внутри есть <div>):
   балансировщик <div/</div> от открытия панели. Возвращает индекс после закрывающего </div>. */
const heroPanelEnd = (html) => {
  const openMatch = /<div class="page-panel hero-panel[^"]*"[^>]*>/.exec(html);
  if (!openMatch) return -1;
  const open = openMatch.index;
  const re = /<\/?div\b/g;
  re.lastIndex = open;
  let depth = 0, m;
  while ((m = re.exec(html)) !== null) {
    /* m[0] - префикс тега: '<div' или '</div' (без '>'), сравниваем по слэшу */
    depth += m[0][1] === '/' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
};

/* Ожидаемое число горизонтальных баннеров class="ad-slot" по страницам: заполняется
   при сборке, сверяется с dist в проверке 5.4d (единый источник правды). */
const AD_BANNER_COUNT = new Map();
/* Баннер PWA (установка / новая версия): на всех страницах с подвалом, кроме /play/ (noindex-плеер без SW). */
const PWA = read(path.join(SRC, 'partials', 'pwa.html'));
const PWA_EN = read(path.join(SRC, 'partials', 'pwa.en.html'));

/* Пункт меню текущего раздела получает aria-current (шапка и мобильное меню).
   Статьи «Полезного» подсвечивают «Полезное», страницы о проекте - «О разработчике». */
const NAV_SECTIONS = [
  '/poleznoe/', '/en/poleznoe/', '/subscription/', '/about/', '/en/about/',
  // Меню 2026-12-10: новые пункты верхнего уровня тоже подсвечивают раздел.
  '/igry/', '/pechat/', '/skazki/', '/vozrast/', '/zadanie-na-segodnya/',
  '/roditelyam/', '/chto-delat-esli/',
];
const navSection = (url) => url === '/chto-delat-esli/'
  ? '/roditelyam/'
  : NAV_SECTIONS.find((s) => url === s || url.startsWith(s)) ?? url;
const markCurrent = (block, url) => {
  const href = navSection(url);
  return block.split(`href="${href}">`).join(`href="${href}" aria-current="page">`);
};

/* Форма оплаты: без JS уходит в create.php (303 на ЮKassa), с JS - fetch и тот же ответ JSON. */
const PAY_ENABLED = Boolean(SUBSCRIPTION_PRICE && PAYMENT_CREATE_URL);
/* Родительский шлюз: пример 7 + 5 перед формой оплаты. Форма скрыта, пока ответ не верный (JS). */
const payBlock = PAY_ENABLED
  ? `<p class="form-status" role="status" aria-live="polite" data-return-status data-status-url="${PAYMENT_STATUS_URL}" data-claim-url="${PAYMENT_CLAIM_URL}" data-game-url="${GAME_URL}"></p>
          <div class="pay-gate" data-pay-gate>
            <form class="pay-gate__form" data-pay-gate-form>
              <label for="gate-answer">Родителям: сколько будет 7 + 5?</label>
              <input id="gate-answer" name="answer" type="number" inputmode="numeric" autocomplete="off" required aria-describedby="gate-error">
              <button class="btn" type="submit">Продолжить</button>
              <p class="form-status form-status--error" id="gate-error" role="alert" data-gate-error hidden>Неверно. Попробуйте ещё раз.</p>
            </form>
            <noscript><p class="subscribe__note">Для оплаты включите JavaScript.</p></noscript>
          </div>
          <form class="pay-form" action="${PAYMENT_CREATE_URL}" method="post" data-pay-form hidden>
            <input type="hidden" name="idempotence_nonce" value="" data-nonce>
            <label for="pay-email">E-mail для кода и чека</label>
            <input id="pay-email" name="email" type="email" autocomplete="email" inputmode="email" required placeholder="you@example.com">
            <button class="btn btn-cta" type="submit">Оформить подписку</button>
            <p class="form-status" role="status" aria-live="polite" data-pay-status></p>
          </form>`
  : `<button class="btn btn-cta" type="button" disabled aria-disabled="true">Оформить подписку</button>
        <p class="cta-note">Оплата скоро будет доступна.</p>`;

/* Код Яндекс Метрики (асинхронный тег + noscript-пиксель). Вебвизор и карта
   скроллинга выключены сознательно - см. config.mjs. */
const analyticsHost = JSON.stringify(new URL(SITE_URL).hostname);
const metrikaSnippet = (id, room = false) => `  <script>
    if (location.hostname === ${analyticsHost}) {
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
    (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
    ym(${id}, "init", {clickmap:${!room}, trackLinks:true, accurateTrackBounce:true, webvisor:false});
    ${room ? `window.addEventListener('kitten:ready', function () { ym(${id}, 'reachGoal', 'kitten_ready'); }, {once:true});` : ''}
    }
  </script>`;
const metrikaPixel = (id) =>
  `<noscript><div><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute; left:-9999px;" alt=""></div></noscript>`;

/* Пиксель Top.Mail.Ru (асинхронный код + noscript-пиксель), ID 3818629. */
const mailruScript = `  <script type="text/javascript">
    if (location.hostname === ${analyticsHost}) {
    var _tmr = window._tmr || (window._tmr = []);
    _tmr.push({id: "3818629", type: "pageView", start: (new Date()).getTime()});
    (function (d, w, id) {
      if (d.getElementById(id)) return;
      var ts = d.createElement("script"); ts.type = "text/javascript"; ts.async = true; ts.id = id;
      ts.src = "https://top-fwz1.mail.ru/js/code.js";
      var f = function () {var s = d.getElementsByTagName("script")[0]; s.parentNode.insertBefore(ts, s);};
      (w.opera == "[object Opera]") ? d.addEventListener("DOMContentLoaded", f, false) : f();
    })(document, window, "tmr-code");
    }
  </script>`;
const mailruPixel =
  `<noscript><div><img src="https://top-fwz1.mail.ru/counter?id=3818629;js=na" style="position:absolute;left:-9999px;" alt="Top.Mail.Ru" /></div></noscript>`;

/* Тема до первого кадра: ручной выбор из localStorage важнее авторежима,
   иначе ночная тема с 21:00 до 08:00 (как в «Сказках»). Вставляется в <head>
   каждой страницы; кнопка и живое переключение - в scripts/theme.js. */
const THEME_INIT = `<script>(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('bukwosha_theme')}catch(e){}if(t!=='light'&&t!=='dark'){var h=new Date().getHours();t=(h>=21||h<8)?'dark':'light';}if(t==='dark')d.classList.add('theme-night');d.setAttribute('data-theme',t);})();</script>`;

/* Предупреждения раскладки баннеров РСЯ (заполняются в цикле страниц, попадают в warnings) */
const adBannerWarnings = [];

/* Индекс поиска по сайту (2026-12-08): [url, title, description, раздел]. */
const TALES = [];
const SEARCH_ROWS = [];
const SEARCH_SECTIONS = {
  priklyucheniya: 'Приключения',
  multfilmy: 'Буквоша и друзья',
  podbor: 'Родителям',
  pechat: 'Распечатай и играй',
  poleznoe: 'Полезное',
  raskraski: 'Раскраски',
  skazki: 'Сказки',
  igry: 'Игры',
  'trenazher-chteniya': 'Тренажёр чтения',
  'trenazher-sliyaniya': 'Тренажёр слияния',
  'parovozik-zvukov': 'Тренажёр звуков',
  'treker-bukv': 'Трекер букв',
  'bukva': 'Буквы',
  'zadanie-na-segodnya': 'Задание на сегодня',
  'tropa': 'Тропа Буквоши',
  'otchet': 'Родителям',
  'roditelyam': 'Родителям',
  'chto-delat-esli': 'Родителям',
  'dz': 'Родителям',
  en: 'English',
  bukvosha: 'Игра «Буквоша»',
  cifry: 'Цифры',
  laberint: 'Лабиринты',
};

/* Миниатюра для выдачи поиска (2026-12-14): 56×56 слева от текста.
   Берём первую содержательную картинку страницы, затем обложку-плитку
   (og-thumbs) своей или родительской рубрики, затем чистую og-обложку.
   Служебные картинки (логотип, маскот-декор, счётчики) не берём: они
   повторяются на каждой странице и не помогают узнать материал. */
const searchThumb = (page, html) => {
  const segs = page.url.split('/').filter(Boolean);
  const slug = segs.length ? segs[segs.length - 1] : 'index';
  const parent = segs.length >= 3 ? segs[segs.length - 2] : null;
  const exists = (url) =>
    url.startsWith('/img/') && fs.existsSync(path.join(SRC, 'assets', url.slice('/img/'.length)));
  const mainMatch = html.match(/<main\b[\s\S]*?<\/main>/i);
  const main = mainMatch ? mainMatch[0] : '';
  const firstContent = [...main.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)]
    .map((m) => m[1])
    .find((src) => exists(src) && !/logo-360|\/mascot\/|favicon|apple-touch|top-fwz|mc\.yandex|\/icons\//.test(src));
  /* Страницы букв (/bukva/a/): своей картинки нет, но есть раскраска этой буквы. */
  const letterSlug = (page.url.match(/^\/bukva\/([^/]+)\/$/) || [])[1];
  const letterArt = letterSlug
    ? RASKRASKI_DATA.find((r) => r.slug === letterSlug)
    : null;
  /* Печатные листы: своё превью из src/assets/pechat/preview (его снимает
     scripts/pechat-previews.mjs) точнее, чем общая обложка рубрики. */
  const sheetSlug = (page.url.match(/^\/pechat\/(propisi|labirinty|slogi)\/([^/]+)\/$/) || []);
  const sheetArt = sheetSlug[1] && fs.existsSync(path.join(SRC, 'assets', 'pechat', 'preview', `${sheetSlug[1]}-${sheetSlug[2]}.webp`))
    ? `/img/pechat/preview/${sheetSlug[1]}-${sheetSlug[2]}.webp`
    : null;
  const candidates = [
    parent === 'trafarety' ? `/img/trafarety/${slug}.webp` : null,
    firstContent,
    letterArt ? `/img/raskraski/preview/${letterArt.id}.webp` : null,
    sheetArt,
    `/img/og-thumbs/${slug}.webp`,
    parent ? `/img/og-thumbs/${parent}.webp` : null,
    `/img/og/og-${slug}.webp`,
    `/img/og/og-${slug}.jpg`,
    parent ? `/img/og/og-${parent}.webp` : null,
    parent ? `/img/og/og-${parent}.jpg` : null,
    '/img/logo-360.webp',
  ].filter(Boolean);
  return candidates.find(exists) || '';
};

/* Минификация HTML: вырезаем комментарии, не трогая служебные токены и
   содержимое script/pre/textarea (JSON-LD, инлайн-скрипты, стихи pre-line).
   Отступы и переводы строк НЕ трогаем: .poem/.tale-text (white-space:
   pre-line) чувствительны к ним. Экономия ~1 КБ на страницу (замер
   2026-12-04: 187 КБ на 186 страниц). Токены (HEADER/FOOTER/AD_SLOT…)
   остаются, чтобы проверка 5.2b продолжала ловить незаменённые. */
const stripHtmlComments = (html) => {
  const masked = [];
  const MASK = '\u0000HTMLMIN\u0000';
  let out = html.replace(/<(script|pre|textarea)\b[\s\S]*?<\/\1>/gi, (m) => {
    masked.push(m);
    return `${MASK}${masked.length - 1}${MASK}`;
  });
  out = out.replace(/<!--[\s\S]*?-->/g, (m) =>
    /\b(HEADER|FOOTER|PRICE|PAY_FORM|CHECK_URL|HREFLANG|LANG_SWITCH|AD_SLOT)\b/.test(m) ? m : '');
  return out.replace(new RegExp(`${MASK}(\\d+)${MASK}`, 'g'), (m, i) => masked[+i]);
};

/* Правка JSON-LD блоков страницы: fn(node) возвращает true, если блок изменён.
   Узлы внутри "@graph" и массивов обходятся рекурсивно. Неразобранный блок
   остаётся байт-в-байт (JSON-LD в шаблонах пишется с отступом в 2 пробела). */
const rewriteJsonLd = (html, fn) =>
  html.replace(
    /^([ \t]*)<script type="application\/ld\+json">\r?\n([\s\S]*?)^\1<\/script>$/gm,
    (m, indent, body) => {
      let node;
      try { node = JSON.parse(body); } catch { return m; }
      if (!fn(node)) return m;
      const nl = body.includes('\r\n') ? '\r\n' : '\n';
      const json = JSON.stringify(node, null, 2).split('\n').join(nl + indent);
      return `${indent}<script type="application/ld+json">${nl}${indent}${json}${nl}${indent}</script>`;
    }
  );

/* ── Prev/next статей «Полезного» (2026-12-08): источник порядка - ItemList
   в исходниках категорий («url» встречается только в ItemList: в BreadcrumbList
   используется «item»). Категория знает порядок - статьи получают соседей
   и rel prev/next автоматически, включая статьи, генерируемые модулями. */
const CATEGORY_SOURCES = ['chtenie', 'bukvy', 'rech', 'anglijskij', 'zanyatiya'];
const ARTICLE_NEIGHBORS = new Map();
for (const cat of CATEGORY_SOURCES) {
  const catPath = path.join(SRC, 'pages', 'poleznoe', `${cat}.html`);
  if (!fs.existsSync(catPath)) continue;
  const list = [...read(catPath).matchAll(/"url": "[^"]*(\/poleznoe\/[a-z0-9-]+\/)",\s*"name": "([^"]+)"/g)]
    .map((m) => ({ url: m[1], name: m[2] }));
  list.forEach((a, i) => {
    ARTICLE_NEIGHBORS.set(a.url, {
      prev: i > 0 ? list[i - 1] : null,
      next: i < list.length - 1 ? list[i + 1] : null,
    });
  });
}

/* Чёрно-белые картинки-штампы для категорий печатных заданий (2026-12-23):
   рисование, вырезание, обводка, логопедия, обучение букв. Файлы лежат в
   src/assets/pechat/stamps/ и печатаются как раскраска на А4. */
const escStampAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stampPrintButton = (name, alt) =>
  `        <div class="pechat-ill__actions js-only">
          <button class="btn btn--outline pechat-ill__print" type="button" data-stamp-print="/img/pechat/stamps/${name}.webp" data-stamp-title="${escStampAttr(alt)}">🖨 Распечатать</button>
        </div>`;
const addStampPrintScript = (html) => {
  if (/\/js\/stamp-print\.js/.test(html)) return html;
  return html.replace('</body>', '  <script src="/js/stamp-print.js" defer></script>\n</body>');
};
const PRINT_STAMP_ALT = {
  'stamp-obvodka-bukv': 'Раскраска-штамп: котёнок помогает обводить печатную букву А по пунктиру',
  'stamp-vesyolyy-labirint': 'Раскраска-штамп: котёнок ищет дорогу в весёлом лабиринте к звёздочке',
  'stamp-raskraska-trafarety': 'Раскраска-штамп: ножницы, лист бумаги и бумажные фигурки',
  'stamp-trafarety-ng': 'Новогодняя раскраска-штамп: ёлка, подарки и снежинки',
  'stamp-trafarety-feb': 'Праздничная раскраска-штамп к 23 февраля: звезда, флаг, кораблик',
  'stamp-trafarety-mart': 'Праздничная раскраска-штамп к 8 марта: тюльпаны, мимоза, сердечко',
  'stamp-trafarety-masl': 'Раскраска-штамп на Масленицу: самовар, блины и солнышко',
  'stamp-trafarety-kosm': 'Космическая раскраска-штамп: ракета, космонавт и планеты',
  'stamp-trafarety-pash': 'Пасхальная раскраска-штамп: яйцо, кулич и цыплёнок',
  'stamp-trafarety-may9': 'Раскраска-штамп ко Дню Победы: голубь, гвоздики и салют',
  'stamp-trafarety-bday': 'Раскраска-штамп на день рождения: торт, шары и подарок',
  'stamp-trafarety-sept': 'Раскраска-штамп к 1 сентября: портфель, букет и карандаши',
  'stamp-trafarety-autumn': 'Осенняя раскраска-штамп: кленовый лист, грибок и ёжик',
  'stamp-trafarety-animals': 'Раскраска-штамп с лесными зверятами: зайчик, лисичка, мишка и мышка',
  'stamp-risovanie-poetapno': 'Раскраска-штамп: поэтапное рисование котёнка и карандаш',
  'stamp-applikatsii': 'Раскраска-штамп: аппликация ёжика из бумаги, ножницы и клей',
  'stamp-pazly-slova': 'Раскраска-штамп: пазл из полосок с корабликом и ножницы',
  'stamp-knizhka-malyshka': 'Раскраска-штамп: книжка-малышка из листа, ножницы и клей',
  'stamp-hodilka': 'Раскраска-штамп: настольная игра-ходилка, кубик и фишки',
  'stamp-kvest-klad': 'Раскраска-штамп: карта сокровищ, сундук, компас и котёнок',
  'stamp-cifry-obvodka': 'Раскраска-штамп: обводка цифр 1, 2, 3 по пунктиру и карандаш',
  'stamp-obvodka-bukv-paket': 'Раскраска-штамп: обводка букв Б и Д по пунктиру и карандаш',
  'stamp-propisi-imya': 'Раскраска-штамп: лист прописи с контурными буквами, строчками и карандашом',
  'stamp-english-abc': 'Раскраска-штамп: обводка английских букв A, B, C и карандаш',
  'stamp-diktant-kletki': 'Раскраска-штамп: графический диктант по клеточкам с ёлочкой и карандаш',
  'stamp-golovolomki': 'Раскраска-штамп: кроссворд, судоку, ребус и карандаш',
  'stamp-logopediya-mirror': 'Раскраска-штамп: ребёнок перед зеркалом делает артикуляционную гимнастику',
  'stamp-postanovka-r': 'Раскраска-штамп: логопедическое занятие у зеркала, упражнение «чашечка»',
  'stamp-logopediya-bukvy': 'Раскраска-штамп: рабочий лист по буквам с буквой А, арбузом и карандашом',
  'stamp-kruzhochki': 'Раскраска-штамп: логопедические кружочки с ракетой, рыбой и розой',
  'stamp-logopediya-kartochki': 'Раскраска-штамп: логопедические карточки с жуком, шариком, зайцем и рыбой',
  'stamp-pervyj-zvuk': 'Раскраска-штамп: карточки с картинками и клеточками для первых букв',
  'stamp-parol': 'Раскраска-штамп: карточки с картинками и клеточками для секретного слова',
  'stamp-volshebnaya-bukva': 'Раскраска-штамп: волшебная буква К, крот и волшебная палочка',
  'stamp-mozaika': 'Раскраска-штамп: клетчатая мозаика с буквами и ёлочкой',
  'stamp-slogi': 'Раскраска-штамп: слоговые карточки МА, ПА, ЛУ и кубики',
  'stamp-teksty': 'Раскраска-штамп: ребёнок читает книжку по слогам рядом с котёнком',
  'stamp-moya-azbuka': 'Раскраска-штамп: страница азбуки с буквой А и рамкой для рисунка',
  'stamp-diplomy': 'Раскраска-штамп: диплом с медалью, лентой и звездой',
  'stamp-risovanie-domik-poetapno': 'Раскраска-штамп: поэтапное рисование домика и карандаш',
  'stamp-risovanie-uzory': 'Раскраска-штамп: строки с узорами для обводки и карандаш',
  'stamp-raskraska-babochka-simmetriya': 'Раскраска-штамп: дорисуй вторую половину бабочки по клеткам',
  'stamp-risovanie-ladoshka': 'Раскраска-штамп: из ладошки получается весёлый осьминог',
  'stamp-vyrezanie-girlyanda': 'Раскраска-штамп: гирлянда из флажков и снежинок для вырезания',
  'stamp-vyrezanie-maska': 'Раскраска-штамп: маска зайчика для вырезания с ленточками',
  'stamp-vyrezanie-kubik': 'Раскраска-штамп: развёртка бумажного кубика с картинками',
  'stamp-obvodka-dorozhki': 'Раскраска-штамп: обводка дорожек от котёнка к рыбке и от пчёлки к цветку',
  'stamp-obvodka-figury': 'Раскраска-штамп: обводка круга, квадрата, треугольника и овала',
  'stamp-obvodka-cifry-456': 'Раскраска-штамп: обводка цифр 4, 5, 6 и котёнок с карандашом',
  'stamp-obvodka-bukvy-mak': 'Раскраска-штамп: обводка букв М, А, К и картинки мышка, арбуз, кот',
  'stamp-shtrihovka-frukty': 'Раскраска-штамп: штриховка яблока и груши, образцы линий',
  'stamp-labirint-zayac-morkov': 'Раскраска-штамп: простой лабиринт от зайчика к морковке',
  'stamp-logopediya-dyhanie': 'Раскраска-штамп: дыхательная гимнастика с пёрышком и вертушкой',
  'stamp-logopediya-chistogovorki': 'Раскраска-штамп: логопедическое занятие с хлопками и мячиком',
  'stamp-logopediya-pary': 'Раскраска-штамп: картинки-пары «большой — маленький» и клеточки',
  'stamp-logopediya-artikulyaciya-2': 'Раскраска-штамп: четыре упражнения артикуляционной гимнастики',
  'stamp-logopediya-labyrinth-r': 'Раскраска-штамп: лабиринт со звуком Р и картинками',
  'stamp-logopediya-kartochki-sh': 'Раскраска-штамп: карточки со звуком Ш — мишка, шарик, шишка, шапка',
  'stamp-bukvy-najdi-a': 'Раскраска-штамп: найди и обведи букву А в сетке букв',
  'stamp-bukvy-domiki': 'Раскраска-штамп: рассели буквы по домикам',
  'stamp-bukvy-lestenka': 'Раскраска-штамп: слоговая лесенка К, КО, КОТ, КОТИК',
  'stamp-bukvy-raskraska-a': 'Раскраска-штамп: раскрась буквы и найди букву А среди картинок',
  'stamp-bukvy-soedini-zvuk': 'Раскраска-штамп: соедини картинки с первой буквой',
  'stamp-risovanie-raketa-poetapno': 'Раскраска-штамп: поэтапное рисование ракеты и карандаш',
  'stamp-risovanie-raskraska-po-cifram': 'Раскраска-штамп: раскрась рыбку по цифрам 1, 2 и 3',
  'stamp-risovanie-kopi-po-kletkam': 'Раскраска-штамп: скопируй грибок по клеткам',
  'stamp-risovanie-dorisuy-kartinku': 'Раскраска-штамп: дорисуй ежу иголки, солнышку лучи и черепахе узор',
  'stamp-risovanie-ornament': 'Раскраска-штамп: продолжи орнамент из ромбов, волн и цветочков',
  'stamp-vyrezanie-domik': 'Раскраска-штамп: развёртка бумажного домика для вырезания и склейки',
  'stamp-vyrezanie-rybka': 'Раскраска-штамп: рыбки-подвески для вырезания и ниточка',
  'stamp-vyrezanie-otkrytka': 'Раскраска-штамп: открытка с цветком своими руками, ножницы и клей',
  'stamp-vyrezanie-korona': 'Раскраска-штамп: шаблон короны для вырезания',
  'stamp-vyrezanie-ptichka': 'Раскраска-штамп: бумажная птичка для вырезания и сгиба',
  'stamp-obvodka-linii-2': 'Раскраска-штамп: обводка вертикальных палочек, крючков и галочек',
  'stamp-obvodka-cifry-78910': 'Раскраска-штамп: обводка цифр 7, 8, 9, 10 по пунктиру',
  'stamp-obvodka-bukvy-soue': 'Раскраска-штамп: обводка букв С, О, Э, У и картинки',
  'stamp-obvodka-figury-2': 'Раскраска-штамп: обводка звезды, сердечка, облака и рыбки',
  'stamp-obvodka-slogi': 'Раскраска-штамп: обводка слогов МА, МО, МУ, МЫ',
  'stamp-logopediya-zvuk-s': 'Раскраска-штамп: логопедические карточки со звуком С',
  'stamp-logopediya-zvuk-l': 'Раскраска-штамп: логопедические карточки со звуком Л',
  'stamp-logopediya-dyhanie-2': 'Раскраска-штамп: подуй на бумажный кораблик, дыхательная гимнастика',
  'stamp-logopediya-palchikovaya-gimnastika': 'Раскраска-штамп: пальчиковая гимнастика — зайчик, собачка, домик, кошка',
  'stamp-logopediya-chego-ne-hvataet': 'Раскраска-штамп: чего не хватает — чайник, машина, домик, дерево',
  'stamp-bukvy-najdi-pary': 'Раскраска-штамп: найди пару заглавным и строчным буквам',
  'stamp-bukvy-sostav-slovo': 'Раскраска-штамп: составь слово КОТ из букв и пустых клеточек',
  'stamp-bukvy-slogi-hlopki': 'Раскраска-штамп: раздели слова лиса, корова, ракета на слоги',
  'stamp-bukvy-labirint-bukva': 'Раскраска-штамп: буквенный лабиринт — помоги букве А добраться до арбуза',
  'stamp-bukvy-slova-po-slogam': 'Раскраска-штамп: читаем слова по слогам МА-МА, ПА-ПА, ЛУ-НА',
  'stamp-risovanie-korablik-poetapno': 'Раскраска-штамп: поэтапное рисование кораблика и карандаш',
  'stamp-risovanie-cvety-po-obrazcu': 'Раскраска-штамп: нарисуй цветы по образцу в пустой рамке',
  'stamp-risovanie-dozhdik': 'Раскраска-штамп: дорисуй дождик из тучки над зонтиком',
  'stamp-risovanie-mandala': 'Раскраска-штамп: круглая мандала с лепестками и листиками',
  'stamp-risovanie-zhivotnye-iz-krugov': 'Раскраска-штамп: нарисуй кошку, сову, рыбку и улитку из кружков',
  'stamp-risovanie-geometricheskiy-domik': 'Раскраска-штамп: домик из геометрических фигур',
  'stamp-risovanie-snezhinka-po-tochkam': 'Раскраска-штамп: обведи снежинку по точкам и раскрась',
  'stamp-risovanie-rasteniye-etapy': 'Раскраска-штамп: как растёт цветок — четыре этапа',
  'stamp-risovanie-raduga': 'Раскраска-штамп: радуга, солнышко и цветы для раскрашивания',
  'stamp-risovanie-raspisnaya-varezhka': 'Раскраска-штамп: распиши варежку узором по образцу',
  'stamp-vyrezanie-snezhinka-shablon': 'Раскраска-штамп: шаблон снежинки-вырезанки и ножницы',
  'stamp-vyrezanie-zvezda-podveska': 'Раскраска-штамп: звезда-подвеска для вырезания и ниточка',
  'stamp-vyrezanie-ramka-fotoramka': 'Раскраска-штамп: бумажная рамка для рисунка с узорными углами',
  'stamp-vyrezanie-mashinka': 'Раскраска-штамп: бумажная машинка для вырезания и склейки',
  'stamp-vyrezanie-babochka': 'Раскраска-штамп: бабочка для вырезания с узорами на крыльях',
  'stamp-vyrezanie-vertushka': 'Раскраска-штамп: бумажная вертушка-ветрячок и палочка',
  'stamp-vyrezanie-paket-podarok': 'Раскраска-штамп: подарочный пакет из бумаги с ручками и бантом',
  'stamp-vyrezanie-samolet': 'Раскраска-штамп: бумажный самолётик с линиями сгиба',
  'stamp-vyrezanie-osennie-listya': 'Раскраска-штамп: осенние листья для вырезания — клён, дуб, берёза',
  'stamp-vyrezanie-korobochka': 'Раскраска-штамп: коробочка-сундучок из бумаги с клапанами',
  'stamp-obvodka-schet-do-5': 'Раскраска-штамп: обводка цифр 1–5 и картинки для счёта',
  'stamp-obvodka-lomanye-linii': 'Раскраска-штамп: обводка ломаных линий — молнии, лесенки, зигзаги',
  'stamp-obvodka-spiral-ulitka': 'Раскраска-штамп: обводка спиралей и улитка',
  'stamp-obvodka-bukvy-zh-sh': 'Раскраска-штамп: обводка букв Ж, Ш, Щ и картинки',
  'stamp-obvodka-bukvy-r-l-n': 'Раскраска-штамп: обводка букв Р, Л, Н и картинки',
  'stamp-obvodka-slogi-pa': 'Раскраска-штамп: обводка слогов ПА, ПО, ПУ, ПЫ',
  'stamp-obvodka-uzory-kletki': 'Раскраска-штамп: обводка узоров по клеткам — крестики, кружочки, зигзаги',
  'stamp-obvodka-bukvy-ya-yu-yo': 'Раскраска-штамп: обводка букв Я, Ю, Ё и картинки',
  'stamp-obvodka-figury-plan': 'Раскраска-штамп: обводка круга, овала, ромба, полукруга, пятиугольника',
  'stamp-obvodka-shtrihovka-figury': 'Раскраска-штамп: штриховка круга, квадрата и треугольника',
  'stamp-logopediya-zvuk-r-kartochki': 'Раскраска-штамп: логопедические карточки со звуком Р',
  'stamp-logopediya-zvuk-zh': 'Раскраска-штамп: логопедические карточки со звуком Ж',
  'stamp-logopediya-zvuk-z': 'Раскраска-штамп: логопедические карточки со звуком З',
  'stamp-logopediya-hlopki-kruzhki': 'Раскраска-штамп: повтори чистоговорку и раскрась кружки',
  'stamp-logopediya-slogovyy-poezd': 'Раскраска-штамп: слоговой паровозик с лисой, коровой и ракетой',
  'stamp-logopediya-dyhanie-snezhinka': 'Раскраска-штамп: подуй на снежинку на ладошке',
  'stamp-logopediya-artikulyaciya-3': 'Раскраска-штамп: артикуляционная гимнастика — часики, качели, лошадка, грибок',
  'stamp-logopediya-kto-chto-delaet': 'Раскраска-штамп: кто что делает — мальчик, девочка, кошка',
  'stamp-logopediya-predlogi-kot': 'Раскраска-штамп: предлоги с котёнком на столе, под стулом, в коробке',
  'stamp-logopediya-zvuk-ch': 'Раскраска-штамп: логопедические карточки со звуком Ч',
  'stamp-bukvy-alphabet-girlyanda': 'Раскраска-штамп: гирлянда с буквами А, Б, В, Г и картинками',
  'stamp-bukvy-raskraska-bukva-b': 'Раскраска-штамп: раскрась букву Б среди картинок',
  'stamp-bukvy-poteryalas-a': 'Раскраска-штамп: буква А потерялась в словах арбуз, мама, рак, лиса',
  'stamp-bukvy-sostav-predlozhenie': 'Раскраска-штамп: составь предложение «Кошка пьёт молоко»',
  'stamp-bukvy-tverdye-myagkie': 'Раскраска-штамп: твёрдый или мягкий — картинки и кружочки',
  'stamp-bukvy-putanica': 'Раскраска-штамп: найди и обведи все буквы Ж в сетке',
  'stamp-bukvy-domino': 'Раскраска-штамп: буквенное домино — соедини букву с картинкой',
  'stamp-bukvy-slova-v-kletkah': 'Раскраска-штамп: впиши слова в клеточки — кот, кит, дом, сыр',
  'stamp-bukvy-stranica-azbuki': 'Раскраска-штамп: страница азбуки с буквой Б, бабочкой и строчками',
  'stamp-bukvy-slogovye-kartochki': 'Раскраска-штамп: сложи слова из слогов — МА-МА, ПА-ПА, ЛУ-НА',
};
const HUB_STAMPS = {
  '/pechat/propisi/': ['stamp-obvodka-bukv', 'stamp-risovanie-uzory', 'stamp-obvodka-bukvy-mak', 'stamp-obvodka-linii-2', 'stamp-obvodka-bukvy-soue', 'stamp-obvodka-slogi', 'stamp-obvodka-lomanye-linii', 'stamp-obvodka-spiral-ulitka', 'stamp-obvodka-bukvy-zh-sh', 'stamp-obvodka-bukvy-r-l-n', 'stamp-obvodka-bukvy-ya-yu-yo', 'stamp-obvodka-shtrihovka-figury'],
  '/pechat/labirinty/': ['stamp-vesyolyy-labirint', 'stamp-labirint-zayac-morkov'],
  '/pechat/trafarety/': ['stamp-raskraska-trafarety', 'stamp-vyrezanie-girlyanda', 'stamp-vyrezanie-maska', 'stamp-vyrezanie-korona', 'stamp-vyrezanie-ptichka', 'stamp-vyrezanie-snezhinka-shablon', 'stamp-vyrezanie-babochka', 'stamp-vyrezanie-osennie-listya'],
  '/pechat/poetapno/': ['stamp-risovanie-poetapno', 'stamp-risovanie-domik-poetapno', 'stamp-risovanie-ladoshka', 'stamp-risovanie-raketa-poetapno', 'stamp-risovanie-dorisuy-kartinku', 'stamp-risovanie-ornament', 'stamp-risovanie-korablik-poetapno', 'stamp-risovanie-cvety-po-obrazcu', 'stamp-risovanie-rasteniye-etapy', 'stamp-risovanie-geometricheskiy-domik', 'stamp-risovanie-snezhinka-po-tochkam', 'stamp-risovanie-dozhdik'],
  '/raskraski/': ['stamp-raskraska-babochka-simmetriya', 'stamp-risovanie-raskraska-po-cifram', 'stamp-risovanie-kopi-po-kletkam', 'stamp-risovanie-mandala', 'stamp-risovanie-zhivotnye-iz-krugov', 'stamp-risovanie-raduga', 'stamp-risovanie-raspisnaya-varezhka'],
  '/pechat/pazly-slova/': ['stamp-pazly-slova'],
  '/pechat/knizhki/': ['stamp-knizhka-malyshka', 'stamp-vyrezanie-kubik', 'stamp-vyrezanie-domik', 'stamp-vyrezanie-otkrytka', 'stamp-vyrezanie-rybka', 'stamp-vyrezanie-zvezda-podveska', 'stamp-vyrezanie-ramka-fotoramka', 'stamp-vyrezanie-mashinka', 'stamp-vyrezanie-vertushka', 'stamp-vyrezanie-paket-podarok', 'stamp-vyrezanie-samolet', 'stamp-vyrezanie-korobochka'],
  '/pechat/hodilki/': ['stamp-hodilka'],
  '/pechat/kvest-naydi-klad/': ['stamp-kvest-klad'],
  '/pechat/labirint-svoe-slovo/': ['stamp-labirint-zayac-morkov'],
  '/pechat/propisi-cifr/': ['stamp-cifry-obvodka', 'stamp-obvodka-cifry-456', 'stamp-obvodka-cifry-78910', 'stamp-obvodka-schet-do-5'],
  '/pechat/paket-po-bukvam/': ['stamp-obvodka-bukv-paket', 'stamp-shtrihovka-frukty', 'stamp-obvodka-figury-2', 'stamp-obvodka-uzory-kletki', 'stamp-obvodka-figury-plan'],
  '/pechat/propisi-po-imeni/': ['stamp-propisi-imya', 'stamp-obvodka-dorozhki'],
  '/pechat/english/': ['stamp-english-abc'],
  '/pechat/diktanty/': ['stamp-diktant-kletki'],
  '/pechat/golovolomki/': ['stamp-golovolomki'],
  '/pechat/logopediya/': ['stamp-logopediya-mirror', 'stamp-logopediya-dyhanie', 'stamp-logopediya-chistogovorki', 'stamp-logopediya-pary', 'stamp-logopediya-dyhanie-2', 'stamp-logopediya-palchikovaya-gimnastika', 'stamp-logopediya-chego-ne-hvataet', 'stamp-logopediya-hlopki-kruzhki', 'stamp-logopediya-slogovyy-poezd', 'stamp-logopediya-dyhanie-snezhinka', 'stamp-logopediya-artikulyaciya-3', 'stamp-logopediya-kto-chto-delaet', 'stamp-logopediya-predlogi-kot'],
  '/pechat/logopediya/bukvy/': ['stamp-logopediya-bukvy', 'stamp-bukvy-najdi-a', 'stamp-bukvy-najdi-pary', 'stamp-bukvy-sostav-slovo', 'stamp-bukvy-slogi-hlopki', 'stamp-bukvy-labirint-bukva', 'stamp-bukvy-alphabet-girlyanda', 'stamp-bukvy-raskraska-bukva-b', 'stamp-bukvy-poteryalas-a', 'stamp-bukvy-sostav-predlozhenie', 'stamp-bukvy-tverdye-myagkie', 'stamp-bukvy-putanica', 'stamp-bukvy-domino', 'stamp-bukvy-slova-v-kletkah', 'stamp-bukvy-stranica-azbuki'],
  '/pechat/kruzhochki/': ['stamp-kruzhochki'],
  '/pechat/avtomatizatsiya-zvukov/': ['stamp-logopediya-kartochki', 'stamp-logopediya-labyrinth-r', 'stamp-logopediya-kartochki-sh', 'stamp-logopediya-zvuk-s', 'stamp-logopediya-zvuk-l', 'stamp-logopediya-zvuk-r-kartochki', 'stamp-logopediya-zvuk-zh', 'stamp-logopediya-zvuk-z', 'stamp-logopediya-zvuk-ch'],
  '/pechat/pervyj-zvuk/': ['stamp-pervyj-zvuk', 'stamp-bukvy-soedini-zvuk'],
  '/pechat/tverdye-i-myagkie/': ['stamp-pervyj-zvuk'],
  '/pechat/glasnye-i-soglasnye/': ['stamp-bukvy-domiki'],
  '/pechat/parol-iz-slogov/': ['stamp-parol'],
  '/pechat/parol-iz-pervyh-bukv/': ['stamp-parol', 'stamp-bukvy-soedini-zvuk'],
  '/pechat/piramidki-slov/': ['stamp-bukvy-lestenka'],
  '/pechat/volshebnaya-bukva/': ['stamp-volshebnaya-bukva'],
  '/pechat/volshebnaya-mozaika/': ['stamp-mozaika', 'stamp-bukvy-raskraska-a'],
  '/pechat/slogi/': ['stamp-slogi', 'stamp-obvodka-slogi', 'stamp-bukvy-slova-po-slogam', 'stamp-obvodka-slogi-pa', 'stamp-bukvy-slogovye-kartochki'],
  '/pechat/teksty/': ['stamp-teksty'],
  '/pechat/moya-azbuka/': ['stamp-moya-azbuka'],
  '/pechat/diplomy/': ['stamp-diplomy'],
};

for (const page of PAGES) {
  let html = page.html ?? read(path.join(SRC, 'pages', page.file));
  const practice = spelling.index[page.url];
  if (practice) html = html.replace('<!--WORD_DATA-->', practice.data).replace('<!--WORD_LINKS-->', practice.links);
  const original = html;
  html = withLogoGames(page.url, html, URL_PLACEHOLDER);
  if (html !== original) page.gameSources = logoGameSources(page.url);

  /* Карточки раскрасок/прописей: токен стоит внизу, сразу под кнопками
     «Все …»/«Следующая буква». Убираем его - верхний баннер добавит билд. */
  if (ADS_ENABLED && skipBottomAd(page.url)) {
    html = html.split('<!--AD_SLOT-->').join('');
  }

  // Тема и класс .js - до первого кадра: иначе шапка перестраивается после
  // загрузки (CLS), а ночная тема мигает светлым.
  html = html.replace(
    '</head>',
    `  ${THEME_INIT}\n  <script>document.documentElement.classList.add('js')</script>\n</head>`,
  );

  // На странице с именем и детскими рисунками оставляем только собственные скрипты.
  const personalBook = page.url === '/kniga-na-pamyat/';
  if (!personalBook && cfg.YM_COUNTER_ID) {
    html = html.replace('</head>', `${metrikaSnippet(cfg.YM_COUNTER_ID)}\n</head>`);
    html = html.replace('</body>', `  ${metrikaPixel(cfg.YM_COUNTER_ID)}\n</body>`);
  }

  if (!personalBook) {
    html = html.replace('</head>', `${mailruScript}\n</head>`);
    html = html.replace('</body>', `  ${mailruPixel}\n</body>`);
  }

  /* ── Реклама РСЯ: горизонтальные баннеры ── */
  let adBanners = 0;
  const adsAllowed = ADS_ENABLED && !NO_ADS_PAGES.includes(page.url);
  const tokenIdx = html.indexOf('<!--AD_SLOT-->');
  const heroEnd = heroPanelEnd(html);
  const mainIdx = html.indexOf('</main>');
  const firstSection = heroEnd !== -1 ? html.slice(heroEnd).search(/<section[\s>]/) : -1;
  const firstSectionIdx = firstSection === -1 ? -1 : heroEnd + firstSection;
  const lastSectionClose = html.lastIndexOf('</section>', mainIdx);
  /* Токен уже даёт баннер под заголовком (до первой секции) или в конце (после последней) */
  const topToken = tokenIdx !== -1 && firstSectionIdx !== -1 && tokenIdx < firstSectionIdx;
  const bottomToken = tokenIdx !== -1 && lastSectionClose !== -1 && tokenIdx > lastSectionClose;
  /* Вставки { pos, label } применяются с конца строки, чтобы позиции не поехали */
  const inserts = [];
  if (adsAllowed && wantAdSide(page.url)) {
    if (!topToken && firstSectionIdx !== -1 && !AD_NO_TOP_PAGES.has(page.url)) {
      /* Если первый <section> после hero лежит сразу внутри <div class="mascot-wrap">,
         баннер ставим ПЕРЕД wrap'ом, а не внутрь него: внутри он растягивает wrap
         вверх, и кот-стикер (bottom:100% от wrap) «отцепляется» от карточки -
         висел над рекламой на ~150px (2026-12-04: /pechat/propisi|slogi|labirinty,
         /poleznoe). Стык «wrap открывается → сразу section» - единственный случай. */
      const WRAP_OPEN = '<div class="mascot-wrap">';
      const wrapOpen = html.lastIndexOf(WRAP_OPEN, firstSectionIdx);
      const between = wrapOpen === -1 ? null : html.slice(wrapOpen + WRAP_OPEN.length, firstSectionIdx);
      const topPos = between !== null && /^\s*$/.test(between) ? wrapOpen : firstSectionIdx;
      inserts.push({ pos: topPos, label: 'top' });
    } else if (!topToken && firstSectionIdx === -1) {
      adBannerWarnings.push(`${page.url}: нет <section после hero - баннер «под заголовком» не вставлен`);
    }
    if (!bottomToken && mainIdx !== -1 && !skipBottomAd(page.url)) {
      const closeDiv = html.lastIndexOf('</div>', mainIdx);
      if (closeDiv !== -1) inserts.push({ pos: closeDiv, label: 'bottom' });
      else adBannerWarnings.push(`${page.url}: нет </div> перед </main> - баннер «в конце» не вставлен`);
    }
    /* Средний баннер больших статей: стык </section><section, ближайший к цели.
       Одна цель = середина контента; у очень длинных статей две цели = 1/3 и 2/3. */
    const contentStart = heroEnd === -1 ? 0 : heroEnd;
    const contentEnd = mainIdx === -1 ? html.length : mainIdx;
    const textLen = html
      .slice(contentStart, contentEnd)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim().length;
    if (adsAllowed && !AD_NO_MID_PAGES.has(page.url) && textLen >= AD_MID_MIN_TEXT) {
      /* На страницах с галереей штампов сверху появляется дополнительный баннер
         (stamp-top) — оставляем место в лимите AD_TOTAL_MAX, уменьшая число средних на 1. */
      const midMax = HUB_STAMPS[page.url] ? Math.max(0, AD_MID_MAX - 1) : AD_MID_MAX;
      const midCount = Math.min(midMax, Math.floor(textLen / AD_MID_STEP));
      const contentLen = contentEnd - contentStart;
      const targets = Array.from({ length: midCount }, (_, i) => contentStart + (contentLen * (i + 1)) / (midCount + 1));
      const seamRe = /<\/section>\s*<section\b/g;
      const seams = [];
      let seam;
      while ((seam = seamRe.exec(html)) !== null) {
        const pos = seam.index + '</section>'.length;
        if (pos <= contentStart || pos >= contentEnd) continue;
        seams.push(pos);
      }
      /* Соседние средние - не ближе половины равного шага: иначе два баннера вплотную
         выглядели бы как один сдвоенный (на страницах-аккордеонах стыков мало). */
      const minGap = (contentLen / (midCount + 1)) * 0.5;
      const used = new Set();
      let prevPos = null;
      targets.forEach((target, i) => {
        let best = null;
        for (const pos of seams) {
          if (used.has(pos)) continue;
          if (prevPos !== null && Math.abs(pos - prevPos) < minGap) continue;
          const dist = Math.abs(pos - target);
          if (!best || dist < best.dist) best = { pos, dist };
        }
        if (best) {
          used.add(best.pos);
          prevPos = best.pos;
          inserts.push({ pos: best.pos, label: `mid-${i + 1}` });
        }
      });
    }
  }
  /* Прямоугольный блок R-A-20510314-6 на лендингах игр: стык секций, ближайший
     к середине текста (после «Как играть»/«Чему учит», до FAQ/других игр).
     Не рядом с кнопкой «Играть» - та в hero-панели, выше первой секции. */
  if (adsAllowed && wantAdMid6(page.url)) {
    const contentStart = heroEnd === -1 ? 0 : heroEnd;
    const contentEnd = mainIdx === -1 ? html.length : mainIdx;
    const target = (contentStart + contentEnd) / 2;
    const seamRe = /<\/section>\s*<section\b/g;
    let best = null;
    let seam;
    while ((seam = seamRe.exec(html)) !== null) {
      const pos = seam.index + '</section>'.length;
      if (pos <= contentStart || pos >= contentEnd) continue;
      const dist = Math.abs(pos - target);
      if (!best || dist < best.dist) best = { pos, dist };
    }
    if (best) inserts.push({ pos: best.pos, label: 'mid6', block: 'mid6' });
    else adBannerWarnings.push(`${page.url}: нет стыка секций - блок R-A-20510314-6 не вставлен`);
  }
  /* Главная: горизонтальный баннер R-A-20510314-8 между hero-панелью и «Наши игры» */
  if (adsAllowed && AD_SIDE_HOME_PAGES.includes(page.url)) {
    const gamesIdx = html.indexOf('<section id="games"');
    if (gamesIdx !== -1) inserts.push({ pos: gamesIdx, label: 'home', block: 'home8' });
    else adBannerWarnings.push(`${page.url}: нет <section id="games"> - баннер главной не вставлен`);
  }
  inserts.sort((a, b) => b.pos - a.pos);
  for (const ins of inserts) {
    const block = ins.block === 'mid6'
      ? AD_MID6
      : ins.block === 'home8'
        ? adBanner(`yandex_rtb_R-A-20510314-8-${ins.label}`, 'R-A-20510314-8')
        : adBanner(`yandex_rtb_R-A-20510314-1-${ins.label}`);
    html = html.slice(0, ins.pos) + '\n\n' + block + '\n' + html.slice(ins.pos);
    adBanners += 1;
  }
  if (!adsAllowed && tokenIdx !== -1) {
    /* Реклама выключена или страница в NO_ADS_PAGES: токен просто убираем. */
    html = html.split('<!--AD_SLOT-->').join('');
  } else if (tokenIdx !== -1) {
    /* Токенов может быть несколько (например, /igry/: баннер под заголовком + в конце).
       Один токен - штатный партиал; несколько - каждому свой renderTo (id должен
       быть уникальным на странице). Счётчик растёт на число токенов. */
    const tokenCount = (html.match(/<!--AD_SLOT-->/g) || []).length;
    if (tokenCount === 1) {
      html = html.replace('<!--AD_SLOT-->', AD_SLOT);
    } else {
      let slotNum = 0;
      html = html.replace(/<!--AD_SLOT-->/g, () => adBanner(`yandex_rtb_R-A-20510314-1-slot${++slotNum}`));
    }
    adBanners += tokenCount;
  }
  AD_BANNER_COUNT.set(page.url, adBanners);
  if (adBanners > AD_TOTAL_MAX) adBannerWarnings.push(`${page.url}: горизонтальных баннеров ${adBanners}, максимум ${AD_TOTAL_MAX}`);

  // Загрузчик РСЯ - один раз в <head> (кроме /play/ и NO_ADS_PAGES)
  if (adsAllowed && !page.url.startsWith('/play/')) {
    html = html.replace('</head>', `  ${AD_LOADER}\n</head>`);
  }

  // Боковая реклама (R-A-20510314-2 + вертикальный R-A-20510314-3) - статьям и
  // разделу «Полезное», перед </body>
  if (ADS_ENABLED) {
    if (wantAdSide(page.url)) {
      const side = (page.lang === 'en' ? AD_SIDE_EN : AD_SIDE) +
        '\n\n  ' + (page.lang === 'en' ? AD_SIDE_2_EN : AD_SIDE_2);
      html = html.replace('</body>', `  ${side}\n</body>`);
    } else if (AD_SIDE_HOME_PAGES.includes(page.url)) {
      const homeSide = page.lang === 'en'
        ? [AD_SIDE_HOME_EN, AD_SIDE_HOME_LEFT_EN, AD_SIDE_HOME_2_EN]
        : [AD_SIDE_HOME, AD_SIDE_HOME_LEFT, AD_SIDE_HOME_2];
      html = html.replace('</body>', `  ${homeSide.join('\n  ')}\n</body>`);
    } else if (wantAdSide5(page.url)) {
      html = html.replace('</body>', `  ${AD_SIDE_5}\n</body>`);
    }
  }

  if (ADS_ENABLED && wantAdSideLeft(page.url)) {
    const narrow = html.includes('page--narrow');
    html = html.replace('</body>', `  ${adSideLeft(page.lang === 'en' ? AD_SIDE_LEFT_EN : AD_SIDE_LEFT, narrow)}\n</body>`);
  }

  // Тема: отдельный маленький скрипт (main.js держим в бюджете 4 КБ gzip).
  // Класс на <html> уже поставил THEME_INIT в <head>; theme.js - кнопки и авто.
  if (!page.url.startsWith('/play/')) {
    html = html.replace('</body>', '  <script src="/js/theme.js" defer></script>\n</body>');
    if (html.includes('<!--HEADER-->')) {
      const cards = html.includes('data-public-content=');
      if (page.url.startsWith('/skazki/')) html = html.replace('</head>', '  <link rel="stylesheet" href="/css/public-tales.css">\n</head>');
      if (cards) html = html.replace('</head>', '  <link rel="stylesheet" href="/css/public-content.css">\n</head>');
      const attrs = ' data-visits="/js/visits.js" data-personal="/js/family-profile.js"' + (cards ? ' data-updates="/js/public-content.js"' : '');
      html = html.replace('</body>', '  <script src="/js/account.js" data-sync="/js/family-sync.js"' + attrs + ' defer></script>\n</body>');
    }
  }

  // Картинки-штампы для хабов печатных категорий (2026-12-23): рисование,
  // вырезание, обводка, логопедия, обучение букв. Ставятся сразу под hero.
  {
    const rawHubStamps = HUB_STAMPS[page.url];
    const hubStampNames = (Array.isArray(rawHubStamps) ? rawHubStamps : rawHubStamps ? [rawHubStamps] : [])
      .filter((n) => fs.existsSync(path.join(SRC, 'assets', 'pechat', 'stamps', `${n}.webp`)));
    if (hubStampNames.length) {
      const he = heroPanelEnd(html);
      if (he !== -1) {
        const hc = html.indexOf('>', he) + 1;
        const figs = hubStampNames.map((hubStampName) => {
          const alt = PRINT_STAMP_ALT[hubStampName] || 'Раскраска-штамп для печати';
          return `      <figure class="article-ill pechat-ill">
        <img src="/img/pechat/stamps/${hubStampName}.webp" alt="${escStampAttr(alt)}" width="1024" height="1024" loading="lazy" decoding="async">
        <figcaption>Картинка-штамп для печати: распечатайте лист А4 и раскрасьте вместе с ребёнком.</figcaption>
${stampPrintButton(hubStampName, alt)}
      </figure>`;
        }).join('\n');
        /* Дополнительный горизонтальный баннер РСЯ между hero-заголовком и
           карточками-штампами (2026-12-23, просьба владельца). Уникальный
           renderTo на странице; счётчик зон обновляем для проверки 5.4d. */
        const stampTopAd = adsAllowed && !AD_NO_TOP_PAGES.has(page.url) && adBanners < AD_TOTAL_MAX
          ? adBanner('yandex_rtb_R-A-20510314-1-stamp-top')
          : '';
        const block = `\n\n${stampTopAd ? stampTopAd + '\n' : ''}  <div class="pechat-stamps${hubStampNames.length > 1 ? ' pechat-stamps--multi' : ''}">
${figs}
  </div>`;
        html = html.slice(0, hc) + block + html.slice(hc);
        if (stampTopAd) {
          adBanners += 1;
          AD_BANNER_COUNT.set(page.url, adBanners);
          if (adBanners > AD_TOTAL_MAX) adBannerWarnings.push(`${page.url}: горизонтальных баннеров ${adBanners}, максимум ${AD_TOTAL_MAX}`);
        }
        html = addStampPrintScript(html);
      }
    }
  }

  // Готовые обложки-иллюстрации для страниц возрастов и «Сказок с дорогами»
  // (2026-12-23): в этих шаблонах картинки не было, а og-обложка уже есть.
  if (/^\/vozrast\/(?:(?:3-4-goda|5-6-let|6-7-let)\/)?$/.test(page.url)
    || /^\/skazki\/s-dorogami\/(?:progulka-s-bukvoj|kak-bukva-dom-iskala)\/$/.test(page.url)) {
    const s = page.url.split('/').filter(Boolean).pop() || 'vozrast';
    let imgSrc = null;
    let imgW = 1200;
    let imgH = 630;
    if (page.url.startsWith('/vozrast/')) {
      const f = ['og-' + s + '.webp', 'og-' + s + '.jpg'].find((n) => fs.existsSync(path.join(OG_DIR, n)));
      if (f) imgSrc = `/img/og/${f}`;
    } else {
      const f = 'skazki-dorogami-hero.webp';
      if (fs.existsSync(path.join(SRC, 'assets', 'skazki', f))) { imgSrc = `/img/skazki/${f}`; imgW = 1200; imgH = 892; }
    }
    const bodyHasImg = /<img\b[^>]*src="(?!\/img\/(?:mascot|icons|logo))[^"]+"/.test(html.slice(html.indexOf('<main'), html.indexOf('</main>')));
    if (imgSrc && !bodyHasImg) {
      const h1Text = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || page.url)
        .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const alt = h1Text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const he = heroPanelEnd(html);
      if (he !== -1) {
        const hc = html.indexOf('>', he) + 1;
        html = html.slice(0, hc) + `\n\n  <figure class="article-ill">\n    <img src="${imgSrc}" alt="${alt}" width="${imgW}" height="${imgH}" loading="lazy" decoding="async">\n  </figure>` + html.slice(hc);
      }
    }
  }

  // Прогресс чтения вверху статьи (только статьи «Полезного», не хаб и не категории)
  const POLEZNOE_SECTIONS = ['/poleznoe/', '/poleznoe/chtenie/', '/poleznoe/bukvy/', '/poleznoe/rech/', '/poleznoe/anglijskij/', '/poleznoe/zanyatiya/'];
  if (/^\/poleznoe\/[^/]+\/$/.test(page.url) && !POLEZNOE_SECTIONS.includes(page.url)) {
    html = html.replace(/<body>/, '<body>\n  <div class="read-progress" aria-hidden="true"></div>');

    /* ── Тулбар статьи: время чтения, «Поделиться», оглавление, prev/next
       (2026-12-08). Достраивается билдом для всех /poleznoe/<slug>/ - и для
       статических страниц, и для генерируемых модулями. Вставка идёт ПОСЛЕ
       рекламных вставок, поэтому позиции баннеров не сдвигаются. ── */

    // 1. Время чтения: слова <main> / 150, минимум 2 минуты.
    const mainStart = html.indexOf('<main');
    const mainEnd = html.indexOf('</main>');
    const mainText = mainStart !== -1 && mainEnd !== -1
      ? html.slice(mainStart, mainEnd).replace(/<[^>]+>/g, ' ')
      : '';
    const wordCount = mainText.trim() ? mainText.trim().split(/\s+/).length : 0;
    const readMin = Math.max(2, Math.round(wordCount / 150));

    // 2. Оглавление: H2 с id внутри <main> (кроме навигационных секций).
    const TOC_SKIP = new Set(['next']);
    const tocItems = [];
    if (mainStart !== -1 && mainEnd !== -1) {
      for (const m of html.slice(mainStart, mainEnd).matchAll(/<h2 id="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/h2>/g)) {
        if (TOC_SKIP.has(m[1])) continue;
        const t = m[2].replace(/<[^>]+>/g, '').trim();
        if (t) tocItems.push({ id: m[1], title: t });
      }
    }

    // 3. Prev/next по порядку ItemList категории (источник порядка - исходники
    //    категорий, см. ARTICLE_NEIGHBORS перед главным циклом).
    const nb = ARTICLE_NEIGHBORS.get(page.url) || null;

    // Вставка тулбара + оглавления сразу после hero-панели.
    const heroEnd2 = heroPanelEnd(html);
    if (heroEnd2 !== -1) {
      /* heroPanelEnd указывает на «</div» без «>»: доводим до конца тега. */
      const heroClose = html.indexOf('>', heroEnd2) + 1;
      const toolsHtml = `
  <div class="article-tools">
    <span class="article-tools__time">📖 ${readMin} мин чтения</span>
    <button class="btn btn--outline" type="button" data-share>🔗 Поделиться</button>
  </div>` +
        (tocItems.length >= 4
          ? `
  <nav class="article-toc" aria-label="Оглавление статьи">
    <p class="article-toc__title">В статье:</p>
    <ol class="article-toc__list">
${tocItems.map((t) => `      <li><a href="#${t.id}">${t.title}</a></li>`).join('\n')}
    </ol>
  </nav>`
          : '');
      /* Иллюстрация статьи (2026-12-23): если в теле статьи ещё нет своей
         картинки (кроме масkота/логотипа), берём готовую og-обложку
         /img/og/og-<slug>.jpg (она уже нарисована для этой статьи) и
         ставим её сразу после тулбара/оглавления. Плюс для листов-заданий
         добавляем чёрно-белую картинку-штамп «как печать» в середину статьи. */
      const bodyMain = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
      const hasBodyImg = /<img\b[^>]*src="(?!\/img\/(?:mascot|icons|logo))[^"]+"/.test(bodyMain);
      const slugForIll = page.url.split('/').filter(Boolean).pop();
      const OG_ILL_ALIAS = { 'trafarety-zhivotnye': 'trafarety' };
      let ogIll = '';
      if (!hasBodyImg) {
        const ogSlug = OG_ILL_ALIAS[slugForIll] || slugForIll;
        const ogFile = ['og-' + ogSlug + '.webp', 'og-' + ogSlug + '.jpg'].find((f) => fs.existsSync(path.join(OG_DIR, f)));
        if (ogFile) {
          const h1Text = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || page.url)
            .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          const h1Attr = h1Text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          ogIll = `\n  <figure class="article-ill">
    <img src="/img/og/${ogFile}" alt="${h1Attr}" width="1200" height="630" loading="lazy" decoding="async">
  </figure>`;
        }
      }
      html = html.slice(0, heroClose) + '\n' + toolsHtml + html.slice(heroClose);
      if (ogIll) {
        /* Вставляем иллюстрацию после тулбара и (если есть) оглавления. */
        const tocPos = html.indexOf('<nav class="article-toc"', heroClose);
        const toolsDivEnd = html.indexOf('</div>', html.indexOf('<div class="article-tools"', heroClose));
        const insertAt = tocPos !== -1 && tocPos < toolsDivEnd + 800
          ? html.indexOf('</nav>', tocPos) + '</nav>'.length
          : toolsDivEnd + '</div>'.length;
        html = html.slice(0, insertAt) + ogIll + html.slice(insertAt);
      }
    }

    /* Картинки-штампы к статьям о печатных заданиях: трафареты, обводка
       букв, весёлые лабиринты. Чёрно-белые раскраски из
       src/assets/pechat/stamps/ (сгенерированы 2026-12-23). */
    const MID_STAMPS = {
      '/poleznoe/novogodnie-trafarety/': 'stamp-trafarety-ng',
      '/poleznoe/trafarety-k-23-fevralya/': 'stamp-trafarety-feb',
      '/poleznoe/trafarety-k-8-marta/': 'stamp-trafarety-mart',
      '/poleznoe/trafarety-na-maslenitsu/': 'stamp-trafarety-masl',
      '/poleznoe/trafarety-k-dnyu-kosmonavtiki/': 'stamp-trafarety-kosm',
      '/poleznoe/trafarety-na-paskhu/': 'stamp-trafarety-pash',
      '/poleznoe/trafarety-k-9-maya/': 'stamp-trafarety-may9',
      '/poleznoe/trafarety-na-den-rozhdeniya/': 'stamp-trafarety-bday',
      '/poleznoe/trafarety-k-dnyu-znaniy/': 'stamp-trafarety-sept',
      '/poleznoe/trafarety-osenyu/': 'stamp-trafarety-autumn',
      '/poleznoe/trafarety-zhivotnye/': 'stamp-trafarety-animals',
      '/poleznoe/kak-nauchit-pisat-pechatnye-bukvy/': 'stamp-obvodka-bukv',
      '/poleznoe/kak-vybrat-pervuyu-propis/': 'stamp-obvodka-bukv',
      '/poleznoe/propisi-dlya-levshej/': 'stamp-obvodka-bukv',
      '/poleznoe/kak-narisovat-poetapno/': 'stamp-risovanie-domik-poetapno',
      '/poleznoe/applikatsii-iz-bumagi/': 'stamp-applikatsii',
      '/poleznoe/graficheskie-diktanty/': 'stamp-diktant-kletki',
      '/poleznoe/rebusy-dlya-detey/': 'stamp-golovolomki',
      '/poleznoe/artikulyacionnaya-gimnastika/': 'stamp-logopediya-artikulyaciya-2',
      '/poleznoe/postanovka-zvuka-r/': 'stamp-postanovka-r',
      '/poleznoe/anglijskie-kartochki/': 'stamp-english-abc',
    };
    const STAMP_ALT = PRINT_STAMP_ALT;
    const stampName = MID_STAMPS[page.url];
    if (stampName && fs.existsSync(path.join(SRC, 'assets', 'pechat', 'stamps', `${stampName}.webp`))) {
      const midAlt = STAMP_ALT[stampName] || 'Раскраска-штамп к статье';
      const fig = `
      <figure class="article-ill article-ill--mid pechat-ill">
        <img src="/img/pechat/stamps/${stampName}.webp" alt="${escStampAttr(midAlt)}" width="1024" height="1024" loading="lazy" decoding="async">
        <figcaption>Картинка-штамп к статье: распечатайте лист и раскрасьте её вместе с ребёнком.</figcaption>
${stampPrintButton(stampName, midAlt)}
      </figure>`;
      const ms = html.indexOf('<main');
      const me = html.indexOf('</main>');
      const firstSecClose = ms !== -1 && me !== -1 ? html.indexOf('</section>', ms) : -1;
      if (firstSecClose !== -1 && firstSecClose < me) {
        const pos = firstSecClose + '</section>'.length;
        html = html.slice(0, pos) + '\n' + fig + html.slice(pos);
        html = addStampPrintScript(html);
      }
    }

    // Prev/next: ссылки в конец <main> + rel prev/next в <head>.
    if (nb && (nb.prev || nb.next)) {
      const mainClose = html.indexOf('</main>');
      if (mainClose !== -1) {
        const lastSection = html.lastIndexOf('</section>', mainClose);
        const pos = lastSection === -1 ? html.lastIndexOf('</div>', mainClose) : lastSection + '</section>'.length;
        if (pos !== -1) {
          const pnHtml = `

  <nav class="pn-nav" aria-label="Соседние статьи категории">
${nb.prev ? `    <a class="pn-nav__link pn-nav__prev" href="${nb.prev.url}"><span class="pn-nav__label">← Предыдущая</span><span class="pn-nav__title">${nb.prev.name}</span></a>` : '    <span class="pn-nav__link pn-nav__link--empty" aria-hidden="true"></span>'}
${nb.next ? `    <a class="pn-nav__link pn-nav__next" href="${nb.next.url}"><span class="pn-nav__label">Следующая →</span><span class="pn-nav__title">${nb.next.name}</span></a>` : '    <span class="pn-nav__link pn-nav__link--empty" aria-hidden="true"></span>'}
  </nav>`;
          html = html.slice(0, pos) + pnHtml + html.slice(pos);
        }
      }
      if (nb.prev) html = html.replace('</head>', `  <link rel="prev" href="${SITE_URL.replace(/\/$/, '')}${nb.prev.url}">\n</head>`);
      if (nb.next) html = html.replace('</head>', `  <link rel="next" href="${SITE_URL.replace(/\/$/, '')}${nb.next.url}">\n</head>`);
    }

    // У статей и материалов для печати общий обработчик «Поделиться».
    html = html.replace('</body>', '  <script src="/js/share.js" defer></script>\n</body>');
  }
  if (html.includes('data-share') && html.includes('src="/js/pechat.js"') && !html.includes('src="/js/share.js"')) {
    html = html.replace('</body>', '  <script src="/js/share.js" defer></script>\n</body>');
  }

  // Общие блоки: фоновый декор, шапка (с текущим пунктом) и подвал
  const isEn = page.lang === 'en';
  html = html.replace('<!--HEADER-->', markCurrent(DECOR + '\n\n' + (isEn ? HEADER_EN : HEADER), page.url));
  html = html.replace('<!--DEVLOG_CONTENT-->', DEVLOG);
  html = html.replace(/\{\{COUNT_(GAMES|SKAZKI|SHEETS|ARTICLES|CAT_[A-Z]+)\}\}/g, (_, k) => String(siteCounts()[k]));
  html = html.split('<!--LANG_SWITCH-->').join(langSwitch(page));
  html = html.replace('<!--HREFLANG-->', hreflangFor(page));
  html = html.replace('<!--FOOTER-->', (page.url.startsWith('/play/') ? '' : (isEn ? PWA_EN : PWA) + '\n') + (isEn ? FOOTER_EN : FOOTER));
  html = withButtonIcons(html);

  // Плейсхолдер домена → реальный SITE_URL.
  // Вторая запись - частая опечатка «bukwosha.example» (w вместо v): без неё
  // canonical/OG оставались на несуществующем домене (найдено 2026-11-22).
  const siteUrl = SITE_URL.replace(/\/$/, '');
  html = html.split(URL_PLACEHOLDER).join(siteUrl).split('https://bukwosha.example').join(siteUrl);

  // Дубль темы: canonical на открытую страницу + noindex, follow (в sitemap не попадает).
  // og:url тоже ведёт на победителя: иначе соцсети/мессенджеры получают адрес
  // страницы, которую поисковик не индексирует, а canonical говорит другое (2026-12-07).
  const canonicalTo = CONSOLIDATED[page.url];
  if (canonicalTo) {
    html = html.replace(
      /<link rel="canonical" href="[^"]*">/,
      `<link rel="canonical" href="${siteUrl}${canonicalTo}">`
    );
    html = html.replace(
      /(<meta property="og:url" content=")[^"]*(")/,
      `$1${siteUrl}${canonicalTo}$2`
    );
    html = html.replace('</head>', '  <meta name="robots" content="noindex, follow">\n</head>');
  }

  // max-image-preview:large всем индексируемым страницам (2026-12-07): без него
  // Яндекс и Google показывают в сниппете мелкую превью-картинку. Генерируемые
  // разделы (печать, раскраски, сказки) уже несут этот тег в шаблоне; тут
  // дозаполняются статические страницы и хабы. noindex-дубли сюда не попадают.
  if (!canonicalTo && !page.url.startsWith('/play/')) {
    if (/<meta name="robots"[^>]*>/.test(html)) {
      html = html.replace(
        /(<meta name="robots" content=")([^"]*)(")/,
        (m, open, content, close) =>
          /noindex|max-image-preview/.test(content)
            ? m
            : `${open}${content}, max-image-preview:large${close}`
      );
    } else {
      html = html.replace(
        '</head>',
        '  <meta name="robots" content="index, follow, max-image-preview:large">\n</head>'
      );
    }
  }

  // Уникальные og:image статей и раздела «Полезное» (2026-12-01): обложки лежат
  // в src/assets/og/ (чистые - они же показываются в карточках категорий) и
  // src/assets/ogt/ (с заголовком на плашке - только для og:image/twitter:image).
  // Имя файла = og-<последний сегмент URL>.jpg; файла нет - остаётся дефолтная og-cover.jpg.
  // 2026-12-04: то же правило для /pechat/ (хаб + каталоги: og-pechat/propisi/
  // slogi/labirinty) и /raskraski/ (og-raskraski; страницам букв хватает их
  // собственных картинок - og-bukva-*.jpg не существует, замены не будет).
  // 2026-12-07: сезонные мини-кластеры: 1) отдельные страницы вне /pechat/
  // (адвент, письмо) тоже ищут свою og-<последний сегмент>.jpg;
  // 2) листы внутри сезона (/pechat/novogodnie/*/, /pechat/23-fevralya/*/,
  // /pechat/8-marta/*/) при отсутствии своей картинки берут обложку сезона
  // (og-novogodnie / og-23-fevralya / og-8-marta), а не общий og-cover.
  const OG_HUB_FALLBACK = new Set(['novogodnie', '23-fevralya', '8-marta', 'propisi-cifr', 'primery', 'sostav-chisla', 'teksty', 'golovolomki', 'diktanty', 'logopediya', 'poetapno', 'mir', 'english', 'vnimanie', 'knizhki', 'hodilki', 'pazly-slova', 'trafarety', 'parol-iz-slogov', 'volshebnaya-bukva', 'parol-iz-pervyh-bukv', 'kruzhochki', 'volshebnaya-mozaika',
    'glasnye-i-soglasnye', 'pervyj-zvuk', 'tverdye-i-myagkie']);
  /* 2026-12-07: og-podstanovka rasshirena na vse stranicy (skazki, kornevye
     SEO-stranicy, hab /igry/). Podstavlyaetsya tolko esli og-<segment>.jpg
     naiden v ogt/ ili og/, poetomu stranicy bez svoej og-kartinki (cifry,
     about, laberint, subscription...) ostayutsya na obshey og-cover ili
     so svoej og:image iz shablona. */
  const ogPrefixes = true;
  if (ogPrefixes) {
    const segs = page.url.split('/').filter(Boolean);
    /* У отдельных страниц обложка не совпадает с последним сегментом URL:
       хаб «Рабочих листов по буквам» (/pechat/logopediya/bukvy/) использует
       og-bukvy-zadaniya, чтобы не занимать обложку статьи «Буквы» (og-bukvy). */
    const OG_SEG_ALIAS = { '/pechat/logopediya/bukvy/': 'bukvy-zadaniya' };
    /* Сперва точное совпадение по последнему сегменту (у листов может быть
       своя обложка - og-cifra-1 и т.п.), затем обложка сезона/каталога,
       затем дефолт og-cover. */
    const ogCandidates = [];
    /* Главная (URL '/') не имеет сегментов - её обложка og-index.jpg (2026-12-09). */
    ogCandidates.push(OG_SEG_ALIAS[page.url] || (segs.length ? segs[segs.length - 1] : 'index'));
    if (segs.length >= 3 && OG_HUB_FALLBACK.has(segs[segs.length - 2])) ogCandidates.push(segs[segs.length - 2]);
    let ogPath = null;
    for (const seg of ogCandidates) {
      const ogFile = `og-${seg}.jpg`;
      if (fs.existsSync(path.join(OG_T_DIR, ogFile))) { ogPath = `/img/ogt/${ogFile}`; break; }
      if (fs.existsSync(path.join(OG_DIR, ogFile))) { ogPath = `/img/og/${ogFile}`; break; }
    }
    if (ogPath) {
      const ogUrl = `${siteUrl}${ogPath}`;
      const described = html.includes('property="og:image" content="' + ogUrl + '"');
      const altText = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || 'Обложка статьи';
      html = html.replace(/(<meta property="og:image" content=")[^"]+(")/, `$1${ogUrl}$2`);
      if (!described) html = html.replace(/(<meta property="og:image:alt" content=")[^"]+(")/, `$1${altText}$2`);
      html = html.replace(/(<meta name="twitter:image" content=")[^"]+(")/, `$1${ogUrl}$2`);
    }
  }

  // Финальные og:image/description нужны для структурированных данных ниже.
  const ogImage = (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
  const metaDesc = (html.match(/<meta name="description" content="([^"]+)"/) || [])[1];

  // Article JSON-LD: image обязателен для расширенного сниппета (2026-12-07).
  // У 49 статей «Полезного» картинка не была указана вовсе - подставляем их
  // собственный og:image (у всех он есть).
  if (ogImage) {
    html = rewriteJsonLd(html, (node) => {
      let changed = false;
      const visit = (o) => {
        if (!o || typeof o !== 'object') return;
        if (Array.isArray(o)) { o.forEach(visit); return; }
        if (o['@graph']) visit(o['@graph']);
        const types = Array.isArray(o['@type']) ? o['@type'] : [o['@type']];
        if (types.some((t) => t === 'Article' || t === 'NewsArticle' || t === 'BlogPosting') && !o.image) {
          o.image = [ogImage];
          changed = true;
        }
      };
      visit(node);
      return changed;
    });
  }

  // VideoGame + SoftwareApplication на открытые лендинги игр /igry/* (2026-12-07).
  // Схема была только у скрытых noindex-экранов - открытые страницы её не имели.
  // Хабы (/igry/) и noindex-дубли не трогаем. Данные берутся из самой страницы:
  // h1 → короткое имя, description/og:image → описание и картинка.
  if (/^\/(?:en\/)?igry\/[^/]+\/$/.test(page.url) && !canonicalTo && !html.includes('"VideoGame"')) {
    const isEn = page.lang === 'en';
    const h1Text = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&[a-z]+;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const shortName = h1Text.split(':')[0].trim() || h1Text;
    const gameLd = {
      '@context': 'https://schema.org',
      '@type': ['VideoGame', 'SoftwareApplication'],
      name: isEn ? `${shortName} online game` : `Игра «${shortName}»`,
      url: `${siteUrl}${page.url}`,
      description: metaDesc || h1Text,
      inLanguage: page.lang === 'en' ? 'en' : 'ru',
      applicationCategory: 'Game',
      operatingSystem: 'Web',
      gamePlatform: 'Web browser',
      playMode: 'SinglePlayer',
      genre: isEn ? 'Educational games for kids' : 'Обучающие игры для детей',
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 2, suggestedMaxAge: 7 },
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'RUB', availability: 'https://schema.org/InStock' },
      publisher: { '@type': 'Organization', name: isEn ? 'Bukwosha' : 'Буквоша', url: `${siteUrl}/` },
      ...(ogImage ? { image: ogImage } : {}),
    };
    const json = JSON.stringify(gameLd, null, 2).split('\n').join('\n  ');
    html = html.replace(
      '</head>',
      `  <script type="application/ld+json">\n  ${json}\n  </script>\n</head>`
    );
  }

  // Кнопка «Играть» на /bukvosha/: GAME_URL или внутренний плеер
  if (GAME_URL) {
    html = html.replace(
      /<a class="btn btn-cta" href="\/play\/bukvosha\/" data-game-link>/,
      `<a class="btn btn-cta" href="${GAME_URL}" target="_blank" rel="noopener noreferrer" data-game-link>`
    );
  }

  // Подписка: цена и кнопка оплаты из конфига
  html = html.replace(
    '<!--PRICE-->',
    SUBSCRIPTION_PRICE ? `${SUBSCRIPTION_PRICE} ₽ - на 30 дней` : 'Цена скоро'
  );
  html = html.replace('<!--PAY_FORM-->', payBlock);
  html = html.replace('<!--CHECK_URL-->', PAYMENT_CHECK_URL);

  // Плеер: если игра опубликована - мгновенный редирект на неё
  if (page.file === 'play-bukvosha.html' && GAME_URL) {
    html = html.replace(
      '<!--GAME_URL_META-->',
      `<meta http-equiv="refresh" content="0; url=${GAME_URL}" />`
    );
  }

  if (page.url === '/skazki/moya-kniga/') {
    TALES.push({path:page.url,title:'Моя первая книжка',cover:'/img/tropa/tropa-prop-book.webp',time:3});
  }
  if (page.url.startsWith('/skazki/') && html.includes(' tale-text')) {
    const story = html.split(' tale-text')[1]?.split('</section>')[0] || '';
    const words = story.replace(/<[^>]*>/g, '').trim().split(/\s+/).length;
    const title = html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]*>/g,'').trim();
    const cover = html.match(/<figure class="tale-ill">\s*<img[^>]*?src="([^"]+)"/)?.[1] || '/img/skazki/skazki-dorogami-hero.webp';
    const slug = page.url.split('/').filter(Boolean).pop();
    const thumb = '/img/og-thumbs/'+slug+'.webp';
    if (title) TALES.push({path:page.url,title,cover,thumb:fs.existsSync(path.join(SRC,'assets','og-thumbs',slug+'.webp'))?thumb:cover,time:Math.max(1,Math.ceil(words/105))});
  }
  // The reader and the adventure already own their controls and award listener.
  const lesson = page.url === '/priklyucheniya/' || page.url === '/skazki/moya-kniga/';
  if (page.lang !== 'en' && !/^\/(?:en|igry|play|privacy|oferta|vozvrat|subscription|sovet-roditeley)(\/|$)/.test(page.url) && html.includes('<main')) {
    html = html.replace('</head>', '<link rel="stylesheet" href="/css/world.css"></head>');
    if (!lesson) html = html.replace('</body>', '<script type="module" src="/js/world.js"></script></body>');
  }
  const playPage = ['/', '/igry/', '/tropa/', '/otchet/', '/zadanie-na-segodnya/'].includes(page.url);
  if (!lesson && (playPage || /src="\/js\/(?:tropa|bukvy-zadaniya|daily|karaoke|trenazher|parovozik-zvukov|sliyanie)\.js/.test(html))) {
    html = html.replace('</body>', '<script type="module" src="/js/portal.js"></script></body>');
    if (playPage) html = html.replace('</head>', '<link rel="stylesheet" href="/css/portal.css"></head>')
      .replace('<body>', '<body class="pet-page">');
  }
  if (lesson || ['/trenazher-sliyaniya/', '/poleznoe/pusha-i-semechko/', '/poleznoe/rybka-ishchet-mamu/'].includes(page.url)) {
    html = html.replace('</body>', '<script type="module" src="/js/lesson.js"></script></body>');
  }
  write(path.join(DIST, page.dist), bust(stripHtmlComments(lazyImages(html))));

  /* Поиск по сайту (2026-12-08): строка индекса из финального HTML страницы.
     Дубли (CONSOLIDATED, noindex) и /play/ в индекс не попадают. */
  if (!page.url.startsWith('/play/') && !page.noindex && !CONSOLIDATED[page.url]) {
    const t = ((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*[|—-]\s*Буквоша\s*$/, '');
    const d = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
    const seg = page.url.split('/')[1];
    SEARCH_ROWS.push([
      page.url,
      t,
      d.slice(0, 160),
      SEARCH_SECTIONS[seg] || (page.lang === 'en' ? 'English' : 'Раздел'),
      searchThumb(page, html),
    ]);
  }
}

// Independent of SEO pages, ad code, counters, public menus and the search index.
const office = studioPage(read(path.join(SRC,'pages/upravlenie.html')), read(path.join(SRC,'pages/sovet-roditeley.html')), SEARCH_ROWS);
write(path.join(DIST,'upravlenie/index.html'), bust(office));

/* Статический индекс поиска: грузится только на /poisk/, обновляется каждой
   сборкой (SW отдаст свежую версию при первом заходе, офлайн - из кэша). */
write(path.join(DIST, 'js', 'tales.json'), JSON.stringify(TALES));
write(path.join(DIST, 'js', 'tale-sources.json'), JSON.stringify(taleSources()));
const minutes = Object.fromEntries(TALES.map(({path,time}) => [path,time]));
write(path.join(DIST, 'js', 'search-index.js'), 'window.BUKWOSHA_SEARCH=' + JSON.stringify({ pages: SEARCH_ROWS, minutes }) + ';\n');

/* ── 3. Стили, скрипты, ассеты ── */
// Publish only the runtime files, excluding Blender sources and backups.
const petDist = path.join(DIST, 'kot');
for (const part of ['src', 'vendor', 'style.css', 'assets/reader', 'assets/models/cast','assets/models/daisy.glb']) {
  mkdir(path.dirname(path.join(petDist,part)));
  copy(path.join(petRoot,part), path.join(petDist,part));
}
for (const [name, code] of room.scripts) {
  write(path.join(petDist, name), code.replaceAll('/js/theatre-render.js','/js/theatre-render.js'+theatreQuery));
}
let petHtml = room.html(read(path.join(petRoot,'index.html')), true)
  .replace('</body>', '<script type="module" src="/js/visits.js'+ASSET_VER['/js/visits.js']+'"></script></body>')
  .replace('</head>', '<script defer src="/js/journey.js' + readingQuery + '"></script></head>')
  .replace(/<link rel="icon" [^>]+>/, '<link rel="icon" href="/img/logo-360.webp">')
  .replace(/href="\.\/(vendor|assets\/models)\//g, 'href="/kot/$1/')
  .replace('  <title>', '  <meta name="robots" content="noindex, follow">\n  <title>');
// Сама игра и ссылки с параметрами не конкурируют со страницей для родителей.
if (cfg.YM_COUNTER_ID) {
  const id = cfg.YM_COUNTER_ID;
  const tag = metrikaSnippet(id, true);
  petHtml = petHtml.replace('</head>', tag + '\n</head>')
    .replace('</body>', metrikaPixel(id) + '\n</body>');
}
write(path.join(petDist,'index.html'), petHtml);
copy(path.join(SRC, 'styles'), path.join(DIST, 'css'));
write(path.join(DIST, 'css/pechat-tiles.css'), tileCss);
// CSS: убираем комментарии и пробелы (без внешних минификаторов)
for (const f of fs.readdirSync(path.join(DIST, 'css'))) {
  const p = path.join(DIST, 'css', f);
  if (fs.statSync(p).isDirectory()) continue;
  write(p, read(p)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\s*([{};:,>])\s*/g, '$1')
    .replace(/\n/g, '')
    .trim());
}
copy(path.join(SRC, 'scripts'), path.join(DIST, 'js'));
for (const name of [...readingModules,...theatreModules]) {
  const file = path.join(DIST, 'js', name);
  write(file, room.imports(read(file)).replace(/\.\/([\w-]+\.js)(?=['"])/g,
    (url, id) => theatreModules.includes(id) ? url + theatreQuery : readingModules.includes(id) ? url + readingQuery : url));
}
/* Шрифты (веб-шрифты раздела /pechat/): в dist/css их не держим - минимизатор
   css читает каталог как файлы; тут они копируются как есть, лицензия рядом. */
if (fs.existsSync(path.join(SRC, 'fonts'))) {
  copy(path.join(SRC, 'fonts'), path.join(DIST, 'fonts'));
}
if (fs.existsSync(path.join(SRC, 'assets'))) {
  copy(path.join(SRC, 'assets'), path.join(DIST, 'img'));
  // Keep the catalogue and home shortcuts in sync with the artwork in src/data/menuGames.ts.
  const menuDir = path.join(DIST, 'img', 'game-menu');
  mkdir(menuDir);
  const fileByRoute = {
    bubbles:'bubbles-logo',memory:'memory-logo',match3:'match3-logo','missing-letter':'missing-letter-logo',
    'spot-it':'spot','zaitsev-cubes':'zaitsev','letter-piano':'piano',coloring:'paints-logo',
    'logopediya-mozaika':'logopediya-volshebnaya-mozaika'
  };
  const routes = [
    'study','game','missing-letter','spot-it','draw-letter','coloring','dorozhka','parovozik-zvukov','trainer',
    'bubbles','find-cats','match3','memory','trace-letter','snake','mosaic','zaitsev-cubes','letter-piano','build-word',
    'build-sentence','rebus','skazki-po-slogam','word-train','typewriter',
    'logopediya-parol-bukv','logopediya-parol-slogi','logopediya-volshebnaya-bukva','logopediya-kruzhochki',
    'logopediya-glasnye-soglasnye','logopediya-pervyj-zvuk','logopediya-tverdye-myagkie','logopediya-mozaika','logopediya-bukvy'
  ];
  for (const id of routes) {
    const file = fileByRoute[id] || id;
    copy(path.join(SHOWCASE,'..','assets','images','logos',file+'.webp'),path.join(menuDir,id+'.webp'));
  }
  /* Озвучка тренажёра (2026-12-08) живёт в /audio/, а не в /img/: из общей
     копии ассетов её вырезаем, ниже - отдельная копия в dist/audio. */
  rm(path.join(DIST, 'img', 'audio'));
}
/* Озвучка слогов/слов тренажёра (2026-12-08): записи из игры «Буквоша»
   (assets/audio/slogi/, копия набора - showcase/src/assets/audio/slogi).
   Отдельный путь /audio/, не /img/ - это звук, а не картинки. */
// Для диктантов в статьях берём только записи выбранных слов из игры.
for (const file of spelling.files) {
  copy(path.join(SHOWCASE, '..', 'assets', 'audio', 'vocab', file + '.mp3'), path.join(DIST, 'audio', 'vocab', file + '.mp3'));
}
if (fs.existsSync(path.join(SRC, 'assets', 'audio'))) {
  copy(path.join(SRC, 'assets', 'audio'), path.join(DIST, 'audio'));
}
for (const [image, audio] of Object.entries(readingAssets)) {
  const assets = path.join(SHOWCASE, '..', 'assets');
  copy(path.join(assets, 'images', 'words', image + '.webp'), path.join(DIST, 'img', 'words', image + '.webp'));
  copy(path.join(assets, 'audio', 'bukvi', 'words', audio + '.mp3'), path.join(DIST, 'audio', 'words', image + '.mp3'));
}
copy(path.join(SHOWCASE,'..','assets','audio','sentences','kot_pet_moloko.mp3'),path.join(DIST,'audio','actions','kot_pet_moloko.mp3'));
for (const effect of ['magic','star','bonus','pop']) {
  copy(path.join(SHOWCASE,'..','assets','sounds',effect+'.mp3'),path.join(DIST,'audio','trip',effect+'.mp3'));
}
for (const clip of ['molodec','kakzdorovo','otlichno','super','podarokpoluchen','umniza','ura','votetoda','zdorovo','zdorovopoluchilos','uhhty','pobeda','tuspravilsya','myau','naidibukvu', 'poprobuietotslog', 'najminakartinu','soberislovo','soberipredlozhenie','narisui','nazhmisyuda']) {
  const file = path.join('audio', 'actions', clip + '.mp3');
  copy(path.join(SHOWCASE, '..', 'assets', file), path.join(DIST, file));
}
/* 2026-12-04: чистые og-обложки (без плашки с заголовком) не попадают в dist,
   если для них есть ogt-пара: og:image тогда берёт ogt-версию, а видимые карточки
   категорий используют webp-двойник из /img/og/. Мастера остаются в src/assets/og
   (для пересжатия webp). Если у новой обложки ogt-пары нет - файл копируется и
   становится og:image (прежняя схема), см. подстановку ogFile выше. */
{
  const ogDir = path.join(SRC, 'assets', 'og');
  const ogtDir = path.join(SRC, 'assets', 'ogt');
  if (fs.existsSync(ogDir) && fs.existsSync(ogtDir)) {
    for (const f of fs.readdirSync(ogDir)) {
      if (!f.endsWith('.jpg')) continue;
      if (fs.existsSync(path.join(ogtDir, f))) {
        fs.rmSync(path.join(DIST, 'img', 'og', f));
      }
    }
  }
}
// Файлы, которые должны лежать в корне сайта (app-ads.txt, манифест)
if (fs.existsSync(path.join(SRC, 'root'))) {
  copy(path.join(SRC, 'root'), DIST);
}

/* Метка сборки для service worker: хэш содержимого dist (без файлов, которые меняются каждый день).
   Новый деплой → другие байты sw.js (браузер обновит SW) и другие имена кэшей (старые удалятся). */
const SW_IGNORE = new Set(['sw.js', 'sitemap.xml', 'robots.txt', 'build-report.json']);
const BUILD_ID = (() => {
  const files = [];
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else files.push(path.relative(DIST, p).split(path.sep).join('/'));
    }
  };
  walk(DIST);
  const h = crypto.createHash('sha1');
  for (const f of files.sort()) {
    if (SW_IGNORE.has(f)) continue;
    h.update(f);
    h.update(fs.readFileSync(path.join(DIST, f)));
  }
  return h.digest('hex').slice(0, 8);
})();
{
  const swPath = path.join(DIST, 'sw.js');
  if (!fs.existsSync(swPath) || !read(swPath).includes("'__BUILD__'")) {
    throw new Error('src/root/sw.js: нет токена __BUILD__');
  }
  /* Прекэш тоже с ?v= - совпадает с URL, по которым страницы запрашивают css/js,
     иначе SW держал бы две копии и мог отдать непроversionную устаревшую. */
  write(swPath, bust(read(swPath).replace("'__BUILD__'", `'${BUILD_ID}'`)));
}

/* ── 4. robots.txt и sitemap.xml ── */
const SITE_URL_TRAILING = SITE_URL.replace(/\/$/, '');
const INDEXED = PAGES.filter((p) => !p.url.startsWith('/play/') && !CONSOLIDATED[p.url] && !p.noindex);

/* «/play/» в robots.txt НЕ запрещён: при Disallow робот не видит
   <meta name="robots" content="noindex, nofollow"> на /play/bukvosha/ и может
   держать URL в выдаче («Indexed, though blocked by robots.txt»). Страница
   плеера сама noindex + мгновенный meta-refresh на игру, crawl-бюджет это не
   экономит — запрещать нечего. */

/* Честный lastmod: дата последнего коммита исходника страницы. Датa сборки у всех
   URL одинаковая и роботы перестают воспринимать поле как сигнал (2026-12-01).
   Для сгенерированных разделов берём последнюю дату их исходников.
   Если история недоступна, пропускаем дату, не подставляя день сборки. */
const REPO = path.resolve(SHOWCASE, '..');
const gitLastmodCache = new Map();
const gitLastmod = (rel) => {
  if (!gitLastmodCache.has(rel)) {
    let d = null;
    // Один временный сбой git не должен убирать даты у всей группы листов.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        d = execFileSync('git', ['log', '-1', '--format=%cs', '--', rel], {
          cwd: REPO, timeout: 10000, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
        }).trim() || null;
        break;
      } catch (error) {
        if (error.code === 'ENOENT') break;
        if (attempt === 1) console.warn(`WARN: не удалось получить lastmod для ${rel}`);
      }
    }
    gitLastmodCache.set(rel, d);
  }
  return gitLastmodCache.get(rel);
};
const GENERATED_SOURCES = [
  { test: u => u === '/novogodniy-advent/' || u === '/pismo-dedu-morozu/', file: 'showcase/scripts/novogodnie-pages.mjs' },
  { test: u => u.startsWith('/bukva/'), file: 'showcase/scripts/bukva-pages.mjs' },
  { test: u => u === '/word-album/', file: 'showcase/scripts/ekrany-pages.mjs' },
  { test: u => u === '/poleznoe/trenazher-scheta/', file: 'showcase/scripts/cifry-pages.mjs' },
  { test: u => u.startsWith('/poleznoe/trafarety-'), file: 'showcase/src/data/trafarety.mjs' },
  { test: (url) => url === '/skazki/moya-kniga/', file: 'showcase/src/pages/moya-kniga.html' },
  { test: (url) => url === '/priklyucheniya/', file: 'showcase/src/pages/priklyucheniya.html' },
  { test: (url) => url.startsWith('/skazki/po-slogam/'), file: 'showcase/scripts/skazki-pages.mjs' },
  { test: (url) => url.startsWith('/skazki/'), file: 'showcase/src/data/skazki.mjs' },
  { test: (url) => url.startsWith('/en/skazki/'), file: 'showcase/src/data/skazki.en.mjs' },
  { test: (url) => url.startsWith('/raskraski/'), file: 'showcase/src/data/raskraski.mjs' },
  /* Трафареты (2026-12-07): свой lastmod - до общего правила /pechat/ (find берёт первое совпадение). */
  { test: (url) => url.startsWith('/pechat/trafarety/'), file: 'showcase/src/data/trafarety.mjs' },
  /* «Цифры и счёт» (2026-12-08): свой lastmod - до общего правила /pechat/.
     Статьи генерируются из того же модуля данных. */
  { test: (url) => url.startsWith('/pechat/cifry/') || url.startsWith('/pechat/propisi-cifr/') || url.startsWith('/pechat/primery/') || url.startsWith('/pechat/sostav-chisla/') || url === '/poleznoe/uchim-cifry/' || url === '/poleznoe/sostav-chisla/' || url === '/poleznoe/primery-do-10-i-20/', file: 'showcase/src/data/cifry.mjs' },
  /* «Тексты по слогам» (2026-12-08): данные внутри модуля - lastmod по нему же. */
  { test: (url) => url.startsWith('/pechat/teksty/') || url === '/poleznoe/teksty-dlya-chteniya-po-slogam/', file: 'showcase/scripts/teksty-pages.mjs' },
  /* «Головоломки» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/golovolomki/') || url === '/poleznoe/rebusy-dlya-detey/', file: 'showcase/scripts/golovolomki-pages.mjs' },
  { test: (url) => url === '/pechat/labirint-svoe-slovo/' || url === '/pechat/krossvord-svoi-slova/' || url === '/pechat/kartochki-svoi-slova/' || url === '/pechat/piramidki-slov/', file: 'showcase/scripts/gen-pages.mjs' },
  /* «Слоги с согласными и знаками» (2026-12-14): данные в slogiWords.mjs -
     до общего правила /pechat/ (find берёт первое совпадение). */
  { test: (url) => url.startsWith('/pechat/slogi/slogi-'), file: 'showcase/src/data/slogiWords.mjs' },
  /* «Графические диктанты» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/diktanty/') || url === '/poleznoe/graficheskie-diktanty/', file: 'showcase/scripts/diktanty-pages.mjs' },
  /* «Рабочие листы по буквам» (2026-12-22): свой lastmod до общего правила /pechat/logopediya/. */
  { test: (url) => url.startsWith('/pechat/logopediya/bukvy/'), file: 'showcase/src/data/bukvyZadaniya.mjs' },
  /* «Логопедия» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/logopediya/') || url === '/poleznoe/artikulyacionnaya-gimnastika/' || url === '/poleznoe/postanovka-zvuka-r/', file: 'showcase/scripts/logopediya-pages.mjs' },
  /* «Рисуем поэтапно» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/poetapno/') || url === '/poleznoe/kak-narisovat-poetapno/' || url === '/poleznoe/applikatsii-iz-bumagi/', file: 'showcase/scripts/poetapno-pages.mjs' },
  /* «Мир вокруг» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/mir/') || url === '/poleznoe/dni-nedeli/' || url === '/poleznoe/uchim-vremya-chasy/', file: 'showcase/scripts/mir-pages.mjs' },
  /* «Английский для печати» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/english/') || url === '/poleznoe/anglijskie-kartochki/', file: 'showcase/scripts/english-pages.mjs' },
  /* «Игры на внимание» (2026-12-08): то же - данные внутри модуля. */
  { test: (url) => url.startsWith('/pechat/vnimanie/') || url === '/poleznoe/neyroigry-dlya-detey/', file: 'showcase/scripts/vnimanie-pages.mjs' },
  /* Статьи «Трафаретов» генерируются из того же модуля данных. */
  { test: (url) => url === '/poleznoe/novogodnie-trafarety/' || url === '/poleznoe/trafarety-k-23-fevralya/' || url === '/poleznoe/trafarety-k-8-marta/' || url === '/poleznoe/trafarety-zhivotnye/', file: 'showcase/src/data/trafarety.mjs' },
  /* «Волшебная мозаика» (2026-12-21): lastmod по модулю данных листов. */
  { test: (url) => url.startsWith('/pechat/volshebnaya-mozaika/'), file: 'showcase/src/data/volshebnaya-mozaika.mjs' },
  /* «Фонетическая разминка» (2026-12-21): lastmod по модулям данных трёх игр. */
  { test: (url) => url.startsWith('/pechat/glasnye-i-soglasnye/'), file: 'showcase/src/data/glasnye-soglasnye.mjs' },
  { test: (url) => url.startsWith('/pechat/pervyj-zvuk/'), file: 'showcase/src/data/pervyj-zvuk.mjs' },
  { test: (url) => url.startsWith('/pechat/tverdye-i-myagkie/'), file: 'showcase/src/data/tverdye-myagkie.mjs' },
  /* Хаб печати создаётся из шаблона, не из набора данных листов. */
  { test: (url) => url === '/pechat/', file: 'showcase/scripts/pechat-pages.mjs' },
  { test: (url) => url.startsWith('/pechat/'), file: 'showcase/src/data/pechat.mjs' },
  { test: (url) => url.startsWith('/igry/') || url.startsWith('/en/igry/'), file: 'showcase/scripts/igry-pages.mjs' },
];
const lastmodFor = (page) => {
  let rel = page.file ? `showcase/src/pages/${page.file}` : null;
  if (!rel) {
    const gen = GENERATED_SOURCES.find((g) => g.test(page.url));
    rel = gen ? gen.file : null;
  }
  const files = [rel, ...(page.gameSources ?? [])];
  if (spelling.index[page.url] || spelling.pages.includes(page)) {
    files.push('showcase/scripts/word-pages.mjs', 'src/data/vocabWords.ts', 'showcase/src/scripts/word-practice.js');
    if (spelling.index[page.url]) files.push('showcase/src/scripts/word-sets.js');
  }
  if (page.url.startsWith('/pechat/propisi/')) files.push('showcase/scripts/pechat-pages.mjs', 'showcase/scripts/propisi-art.mjs', 'showcase/src/data/propisi.mjs', 'showcase/src/data/letterNotes.mjs');
  if (page.url.startsWith('/pechat/labirinty/')) files.push('showcase/scripts/pechat-pages.mjs', 'showcase/src/data/letterMazes.mjs');
  if (page.url.startsWith('/pechat/volshebnaya-bukva/')) files.push('showcase/scripts/volshebnaya-bukva-pages.mjs', 'showcase/src/data/volshebnaya-bukva.mjs');
  if (page.url.startsWith('/pechat/parol-iz-pervyh-bukv/')) files.push('showcase/scripts/pervye-bukvy-pages.mjs', 'showcase/src/data/pervye-bukvy.mjs');
  if (page.url.startsWith('/pechat/parol-iz-slogov/')) files.push('showcase/scripts/paroli-pages.mjs', 'showcase/src/data/paroli.mjs');
  if (page.url.startsWith('/pechat/parol-iz-') && page.url.includes('/vypusk-')) files.push('showcase/scripts/password-example.mjs');
  if (page.url.startsWith('/pechat/kruzhochki/')) files.push('showcase/scripts/kruzhochki-pages.mjs', 'showcase/src/data/kruzhochki.mjs', 'showcase/src/scripts/kruzhochki.js');
  if (page.url.startsWith('/pechat/tverdye-i-myagkie/')) files.push('showcase/scripts/tverdye-myagkie-pages.mjs');
  if (page.url === '/pechat/volshebnaya-mozaika/gribok/') files.push('showcase/scripts/volshebnaya-mozaika-pages.mjs');
  if (page.url === '/skazki/zarubezh/stoykiy-olovyannyy-soldatik/') files.push('showcase/scripts/skazki-pages.mjs');
  if (/^\/pechat\/slogi\/(?:$|(?:slogi-|tablitsa-|sklady-zayceva))/.test(page.url)) {
    files.push('showcase/scripts/syllable-exercises.mjs');
    if (page.url.startsWith('/pechat/slogi/slogi-')) files.push('showcase/scripts/slogi-pages.mjs');
    else files.push('showcase/scripts/pechat-pages.mjs');
    if (page.url.startsWith('/pechat/slogi/tablitsa-')) files.push('showcase/src/data/letterNotes.mjs');
  }
  if (page.url.startsWith('/raskraski/bukva-')) files.push('showcase/scripts/raskraski-pages.mjs', 'showcase/scripts/picture-games.mjs', 'showcase/scripts/picture-search.mjs', 'showcase/scripts/letter-paint.mjs', 'showcase/src/data/picture-words.json');
  if (page.url === '/changelog/') files.push('showcase/src/partials/devlog.html');
  if (page.url === '/priklyucheniya/') files.push('showcase/src/scripts/adventure.js', 'showcase/src/scripts/adventure-plan.js', 'showcase/src/scripts/adventure-motion.js', 'showcase/src/scripts/word-garden.js', 'showcase/src/scripts/garden-tale.js', 'showcase/src/scripts/garden-visit.js');
  if (page.url === '/priklyucheniya/') files.push('showcase/src/scripts/garden-magic.js');
  if (page.url === '/skazki/moya-kniga/') files.push('showcase/src/scripts/reader.js', 'showcase/src/scripts/reading-plan.js', 'showcase/src/scripts/reading-diary.js');
  if (page.url === '/kniga-na-pamyat/') files.push(...['memory-book.js','memory-pages.js','memory-paper.js','memory-pdf.js'].map(file => 'showcase/src/scripts/' + file));
  if (page.url.startsWith('/bukva/')) files.push('showcase/src/data/letterFacts.mjs', 'showcase/src/data/letterNotes.mjs');
  if (/^\/bukva\/[^/]+\/$/.test(page.url)) files.push('showcase/scripts/letter-puzzles.mjs');
  if (/^\/pechat\/trafarety\/[^/]+\/$/.test(page.url)) files.push('showcase/src/data/letterNotes.mjs');
  if (page.url.startsWith('/poleznoe/trafarety-') || page.url === '/poleznoe/novogodnie-trafarety/' || page.url.startsWith('/pechat/trafarety/')) {
    files.push('showcase/scripts/trafarety-pages.mjs', 'showcase/scripts/stencil-art.mjs', 'showcase/scripts/stencil-motifs.mjs', 'showcase/src/data/stencil-cuts.json');
  }
  // Без истории git дату лучше пропустить, чем выдавать дату сборки за правку.
  return files.filter(Boolean).map(gitLastmod).filter(Boolean).sort().at(-1);
};

write(
  path.join(DIST, 'robots.txt'),
  [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${SITE_URL_TRAILING}/sitemap.xml`,
    '',
  ].join('\n')
);

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...INDEXED.map((p) => {
    const date = lastmodFor(p);
    const stamp = date ? `<lastmod>${date}</lastmod>` : '';
    return `  <url><loc>${SITE_URL_TRAILING}${p.url}</loc>${stamp}</url>`;
  }),
  '</urlset>',
  '',
].join('\n');
write(path.join(DIST, 'sitemap.xml'), sitemap);

/* ── 5. Проверки ── */
const errors = [];
const warnings = [];
const report = { built: new Date().toISOString(), siteUrl: SITE_URL, gameUrl: GAME_URL || null, pages: {}, jsGzipKB: null };
warnings.push(...adBannerWarnings);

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
    lang: page.lang === 'en' ? /<html lang="en">/.test(html) : /<html lang="ru">/.test(html),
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

// 5.2b. Токены не остались; у каждой картинки есть alt
for (const page of PAGES) {
  const html = read(path.join(DIST, page.dist));
  if (/<!--(HEADER|FOOTER|PRICE|PAY_FORM|CHECK_URL)-->/.test(html)) {
    errors.push(`${page.url}: не подставлен служебный токен`);
  }
  // Домен-плейсхолдер не должен дожить до dist (canonical/OG на несуществующий адрес)
  if (!SITE_URL.includes('.example') && /(bukwosha|bukvosha)\.example/.test(html)) {
    errors.push(`${page.url}: в разметке остался плейсхолдер домена .example`);
  }
  for (const img of html.match(/<img\b[^>]*>/g) || []) {
    if (!/\salt="/.test(img)) errors.push(`${page.url}: <img> без alt: ${img.slice(0, 80)}`);
  }
}
if (!/"@type": "FAQPage"/.test(read(path.join(DIST, 'subscription/index.html')))) {
  errors.push('/subscription/: нет JSON-LD FAQPage');
}

// 5.2c. JSON-LD парсится (2026-12-10). Раньше у ключей в /vozrast/ и /otchet/
// не было кавычек - блок молча выпадал из разметки, а сборка этого не замечала.
for (const page of PAGES) {
  const html = read(path.join(DIST, page.dist));
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      errors.push(`${page.url}: JSON-LD не парсится (${String(e.message).slice(0, 90)})`);
    }
  }
}

// 5.2d. og:image:width/height = фактические размеры файла (2026-12-10, аудит).
// Сборка подменяет og:image на реальную обложку, но меты размеров не трогала:
// у 5 страниц остались размеры исходных картинок (1024/2496/512/750) вместо 1200x630.
function imgActualSize(buf) {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) return [buf.readUInt32BE(16), buf.readUInt32BE(20)]; // PNG
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) { // JPEG
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
        return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  if (buf.length > 30 && buf.slice(8, 12).toString('ascii') === 'WEBP') { // WebP (VP8/VP8L/VP8X)
    const four = buf.slice(12, 16).toString('ascii');
    if (four === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (four === 'VP8L')
      return [1 + ((buf[21] >> 2) | ((buf[22] & 0x3f) << 8)), 1 + (((buf[22] >> 6) | (buf[23] << 2) | ((buf[24] & 0xf) << 10)) & 0x3fff)];
    if (four === 'VP8X') return [1 + (buf.readUIntLE(24, 3)), 1 + (buf.readUIntLE(27, 3))];
  }
  return null;
}
for (const page of PAGES) {
  const html = read(path.join(DIST, page.dist));
  const og = (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
  const w = (html.match(/<meta property="og:image:width" content="(\d+)"/) || [])[1];
  const h = (html.match(/<meta property="og:image:height" content="(\d+)"/) || [])[1];
  if (!og || !w || !h) continue;
  if (!og.startsWith(SITE_URL)) continue; // внешние обложки не проверяем
  const file = path.join(DIST, decodeURIComponent(og.replace(SITE_URL + '/', '')));
  if (!fs.existsSync(file)) continue; // отсутствие файла ловит проверка ниже (5.5)
  const size = imgActualSize(fs.readFileSync(file));
  if (size && (+w !== size[0] || +h !== size[1]))
    errors.push(`${page.url}: og:image:width/height ${w}x${h} != файл ${size[0]}x${size[1]} (${path.relative(DIST, file)})`);
}

// 5.3. noindex у /play/
const playHtml = read(path.join(DIST, 'play/bukvosha/index.html'));
if (!/name="robots" content="noindex, nofollow"/.test(playHtml)) {
  errors.push('/play/bukvosha/: нет <meta name="robots" content="noindex, nofollow">');
}

// 5.4. Sitemap: только индексируемые URL, без /play/, без служебных файлов
const sitemapOut = read(path.join(DIST, 'sitemap.xml'));
if (sitemapOut.includes('/play/')) errors.push('sitemap.xml: содержит /play/');
if (/app-ads\.txt|manifest\.webmanifest/.test(sitemapOut)) errors.push('sitemap.xml: содержит служебный файл');

// 5.4b. ads.txt и app-ads.txt существуют в корне (могут быть пустыми до подключения РСЯ)
for (const f of ['ads.txt', 'app-ads.txt']) {
  if (!fs.existsSync(path.join(DIST, f))) errors.push(`dist/${f} отсутствует`);
}
if (/ads\.txt/.test(sitemapOut)) errors.push('sitemap.xml: содержит ads.txt');
if (/Disallow: \/play\//.test(read(path.join(DIST, 'robots.txt'))))
  errors.push('robots.txt: /play/ запрещён — робот не увидит noindex на /play/bukvosha/');

// 5.4d. Горизонтальные баннеры РСЯ: токен + добавленные билдом. На статьях и в
// «Полезном» - 2, в больших статьях - 3, в длинных (≥ AD_MID_MIN_TEXT, по шагам AD_MID_STEP) - до 6,
// на остальных страницах - 1, на плеере /play/ - 0 (noindex). Ожидание считает
// тот же код, что вставлял (AD_BANNER_COUNT).
const AD_EXCLUDE = ['/play/bukvosha/'];
if (ADS_ENABLED) for (const page of PAGES) {
  const n = (read(path.join(DIST, page.dist)).match(/class="ad-slot(?:\s|")/g) || []).length;
  const want = NO_ADS_PAGES.includes(page.url) || AD_EXCLUDE.includes(page.url)
    ? 0
    : (AD_BANNER_COUNT.get(page.url) ?? 1);
  if (n !== want) errors.push(`${page.url}: зон рекламы ${n}, ожидалось ${want}`);
}

// 5.4d-bis. Боковая реклама R-A-20510314-2 (+ вертикальный R-A-20510314-3): ровно
// пара на статьях и в «Полезном» (RU/EN), нигде больше; загрузчик РСЯ в <head>
// на всех страницах, кроме /play/
if (ADS_ENABLED) for (const page of PAGES) {
  const html = read(path.join(DIST, page.dist));
  const n = (html.match(/class="ad-side(?: ad-side--(?:2|5))?"/g) || []).length +
    (html.match(/class="ad-side--home(?:-left|-2)?"/g) || []).length;
  const want = wantAdSide(page.url)
    ? 2
    : AD_SIDE_HOME_PAGES.includes(page.url)
      ? 3
      : wantAdSide5(page.url)
        ? 1
        : 0;
  if (n !== want) errors.push(`${page.url}: боковых зон рекламы ${n}, ожидалось ${want}`);
  const leftN = (html.match(/class="ad-side--left(?:-narrow)?"/g) || []).length;
  const leftWant = wantAdSideLeft(page.url) ? 1 : 0;
  if (leftN !== leftWant) errors.push(`${page.url}: левых зон рекламы ${leftN}, ожидалось ${leftWant}`);
  if (AD_SIDE_HOME_PAGES.includes(page.url) && !(html.includes('R-A-20510314-7') && html.includes('R-A-20510314-5') && html.includes('R-A-20510314-8'))) {
    errors.push(`${page.url}: на главной нет блоков R-A-20510314-7 / -5 / -8`);
  }
  if (wantAdSide(page.url) && !html.includes('R-A-20510314-3')) {
    errors.push(`${page.url}: нет второго бокового блока R-A-20510314-3`);
  }
  if (wantAdSide5(page.url) && !html.includes('R-A-20510314-5')) {
    errors.push(`${page.url}: нет бокового блока R-A-20510314-5`);
  }
  const loader = html.includes('yandex.ru/ads/system/context.js');
  const loaderNeeded = !page.url.startsWith('/play/') && !NO_ADS_PAGES.includes(page.url);
  if (loader !== loaderNeeded) {
    errors.push(`${page.url}: загрузчик РСЯ ${loader ? 'есть, а не нужен' : 'отсутствует'}`);
  }
}

// 5.4c. Незаполненные TODO на публичных страницах - предупреждение, не ошибка
for (const page of INDEXED) {
  const n = (read(path.join(DIST, page.dist)).match(/TODO:/g) || []).length;
  if (n) warnings.push(`${page.url}: ${n} незакрытых TODO - заполнить до публикации`);
}
if ((sitemapOut.match(/<url>/g) || []).length !== INDEXED.length) {
  errors.push(`sitemap.xml: ожидалось ${INDEXED.length} URL`);
}

// 5.4e. Консолидация дублей: canonical на существующего победителя, noindex,
// дубль отсутствует в sitemap, цепочек нет.
for (const [dup, winner] of Object.entries(CONSOLIDATED)) {
  const dupPage = PAGES.find((p) => p.url === dup);
  const winnerPage = PAGES.find((p) => p.url === winner);
  if (!dupPage) { errors.push(`CONSOLIDATED: нет страницы ${dup}`); continue; }
  if (!winnerPage) { errors.push(`CONSOLIDATED: победитель ${winner} не найден`); continue; }
  if (CONSOLIDATED[winner]) {
    errors.push(`CONSOLIDATED: цепочка ${dup} → ${winner} → ${CONSOLIDATED[winner]}`);
  }
  const dupHtml = read(path.join(DIST, dupPage.dist));
  if (!dupHtml.includes(`<link rel="canonical" href="${SITE_URL_TRAILING}${winner}">`)) {
    errors.push(`${dup}: canonical не ведёт на ${winner}`);
  }
  if (!/name="robots" content="noindex, follow"/.test(dupHtml)) {
    errors.push(`${dup}: нет <meta name="robots" content="noindex, follow">`);
  }
  if (sitemapOut.includes(`<loc>${SITE_URL_TRAILING}${dup}</loc>`)) {
    errors.push(`sitemap.xml: содержит дубль ${dup}`);
  }
}

// 5.5. robots.txt: Sitemap на месте, /play/ не запрещён (иначе робот не
// увидит noindex на /play/bukvosha/ и URL может застрять в выдаче)
const robotsOut = read(path.join(DIST, 'robots.txt'));
if (!/Sitemap: /.test(robotsOut)) errors.push('robots.txt: нет директивы Sitemap');
if (/Disallow: \/play\//.test(robotsOut)) errors.push('robots.txt: /play/ запрещён — нет доступа к noindex');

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
      if (/^(https?:)?\/\//.test(link) || link.startsWith('mailto:') || link.startsWith('tel:')) continue;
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

// 5.7. Отдельно измеряем локальные скрипты с их статическими зависимостями.
report.staticScripts = Object.fromEntries(['index.html', 'priklyucheniya/index.html', 'skazki/moya-kniga/index.html', 'otchet/index.html']
  .map(file => [file, scriptWeight(DIST, file)]));
for (const [file, key] of [['js/main.js', 'jsGzipKB'], ['js/subscription.js', 'subscriptionJsGzipKB']]) {
  const gz = zlib.gzipSync(fs.readFileSync(path.join(DIST, file)));
  report[key] = +(gz.length / 1024).toFixed(2);
  if (report[key] > 4) errors.push(`${file}: ${report[key]} КБ gzip > 4 КБ (бюджет)`);
}

// 5.8. PWA: service worker, манифест, офлайн-страница, баннер, /play/ без PWA-кода
{
  const sw = read(path.join(DIST, 'sw.js'));
  const swGz = zlib.gzipSync(Buffer.from(sw)).length;
  report.swGzipKB = +(swGz / 1024).toFixed(2);
  if (swGz > 3 * 1024) errors.push(`sw.js: ${report.swGzipKB} КБ gzip > 3 КБ`);
  const pre = (sw.match(/const PRECACHE = \[([\s\S]*?)\];/) || [])[1];
  if (!pre) errors.push('sw.js: не найден PRECACHE');
  else {
    for (const m of pre.matchAll(/'([^']+)'/g)) {
      const u = m[1];
      const clean = u.split('?')[0]; // cache-busted PRECACHE: '/css/main.css?v=...'
      const rel = clean === '/' ? 'index.html' : clean.replace(/^\//, '') + (clean.endsWith('/') ? 'index.html' : '');
      if (!fs.existsSync(path.join(DIST, rel))) errors.push(`sw.js: PRECACHE «${u}» отсутствует в dist`);
    }
  }
  report.pwa = { build: BUILD_ID };

  const mfPath = path.join(DIST, 'manifest.webmanifest');
  if (!fs.existsSync(mfPath)) {
    errors.push('manifest.webmanifest отсутствует в dist');
  } else {
    const mf = JSON.parse(read(mfPath));
    if (mf.display !== 'standalone' || mf.start_url !== '/' || mf.scope !== '/') errors.push('manifest: display/start_url/scope');
    const sizes = (mf.icons || []).map((i) => i.sizes);
    for (const s of ['192x192', '512x512']) if (!sizes.includes(s)) errors.push(`manifest: нет иконки ${s}`);
    for (const ic of mf.icons || []) {
      if (!fs.existsSync(path.join(DIST, ic.src.replace(/^\//, '')))) errors.push(`manifest: иконка ${ic.src} отсутствует`);
    }
  }
  if (!fs.existsSync(path.join(DIST, 'img/icons/apple-touch-icon-180.png'))) errors.push('dist/img/icons/apple-touch-icon-180.png отсутствует');

  const off = read(path.join(DIST, 'offline.html'));
  if (!/<meta name="robots" content="noindex">/.test(off)) errors.push('offline.html: нет <meta name="robots" content="noindex">');
  if (/<script/i.test(off)) errors.push('offline.html: скрипты запрещены');
  if (sitemapOut.includes('offline')) errors.push('sitemap.xml: содержит offline.html');

  for (const page of INDEXED) {
    const h = read(path.join(DIST, page.dist));
    if (!h.includes('<link rel="manifest" href="/manifest.webmanifest">')) errors.push(`${page.url}: нет <link rel="manifest">`);
    if (!h.includes('id="pwa"')) errors.push(`${page.url}: нет баннера PWA`);
    if (!/<script src="\/js\/main\.js\?v=[0-9a-f]{8}" defer>/.test(h)) errors.push(`${page.url}: нет js/main.js (cache-busted)`);
    if (!/<link rel="stylesheet" href="\/css\/theme\.css\?v=[0-9a-f]{8}">/.test(h)) errors.push(`${page.url}: нет css/theme.css (cache-busted)`);
    if (!/<link rel="stylesheet" href="\/css\/main\.css\?v=[0-9a-f]{8}">/.test(h)) errors.push(`${page.url}: нет css/main.css (cache-busted)`);
  }
  const playPwa = read(path.join(DIST, 'play/bukvosha/index.html'));
  if (/sw\.js|main\.js|id="pwa"|manifest\.webmanifest/.test(playPwa)) {
    errors.push('/play/bukvosha/: PWA-код на странице плеера (должен быть без SW, баннера и манифеста)');
  }
}

if (SITE_URL.includes('.example')) {
  warnings.push('SITE_URL - плейсхолдер (.example): заменить реальным доменом перед публикацией');
}
if (!GAME_URL) {
  warnings.push('GAME_URL пуст: кнопка «Играть» ведёт на /play/bukvosha/ (заглушка)');
}
if (!SUBSCRIPTION_PRICE) {
  warnings.push('SUBSCRIPTION_PRICE пуст: форма оплаты скрыта, кнопка неактивна');
}

/* ── 6. Отчёт ── */
write(path.join(DIST, 'build-report.json'), JSON.stringify({ ...report, errors, warnings }, null, 2));
/* Список записей для диктора: какие файлы zadanie-*.mp3 ещё не записаны и что читать. */
write(
  path.join(DIST, 'zadaniya-zapis.txt'),
  [...ZADANIE_MISSING].map(([name, text]) => `${name}.mp3\n  ${text}\n`).join('\n') || 'Все записи заданий есть.\n'
);

for (const w of warnings) console.warn('WARN:', w);
for (const e of errors) console.error('ERROR:', e);
console.log(`\nСобрано в ${DIST}`);
console.log(`main.js: ${report.jsGzipKB} КиБ gzip, статические скрипты главной: ${(report.staticScripts['index.html'].gzipBytes/1024).toFixed(2)} КиБ gzip`);
if (errors.length) { process.exit(1); }
console.log('Проверки: OK');
