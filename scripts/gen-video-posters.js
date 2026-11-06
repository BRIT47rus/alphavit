/**
 * Генератор постеров для видео (Task «Долгая загрузка медиа», 2026-11-06).
 *
 * ffmpeg в PATH (9.0.2, Gyan; см. AGENTS.md) — child_process, без внешних
 * ffmpeg-модулей. Для каждого видео берём ПЕРВЫЙ кадр:
 *   - assets/videos/*.mp4 (33 буквенных) → assets/videos/posters/<slug>.webp
 *   - assets/images/events/{hello-video,magik,success,sad,wink}.mp4
 *     → assets/images/events/posters/<slug>.webp
 *
 * Постеры нужны потому, что expo-video ~57.0.5 не имеет постера: VideoView
 * до readyToPlay — чёрный прямоугольник. Нем `[slug]: require(...)`
 * поверх видео до готовности рендерит src/utils/videoPosters.ts.
 *
 * Запуск: node scripts/gen-video-posters.js [--force]
 *    --force — перегенерировать существующие постеры.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Качество webp: подбираем, чтобы один постер весил ~30–50 КБ
const TARGET_WIDTH = 512;
const WEBP_QUALITY = 78;

// Событийные видео, реально подключённые require() в экранах
// (loading / play-with-ball / question / think — не подключены, постеров не надо)
const EVENT_VIDEOS = ['hello-video', 'magik', 'success', 'sad', 'wink'];

/** slug буквенных видео = VIDEO_MAP в src/data/alphabet.ts */
const LETTER_VIDEOS = [
  'a', 'b', 'v', 'g', 'd', 'e', 'yo', 'je', 'z', 'i', 'yi', 'k', 'l', 'm',
  'n', 'o', 'p', 'r', 'c', 't', 'u', 'f', 'h', 'ce', 'che', 'she', 'cha',
  'tv', 'ui', 'mya', 'yeu', 'yooo', 'ya',
];

function runFfmpeg(input, output) {
  const vf = `scale=${TARGET_WIDTH}:512:force_original_aspect_ratio=decrease:force_divisible_by=2`;
  const args = [
    '-y', '-loglevel', 'error',
    '-i', input,
    '-map', '0:v:0',
    '-frames:v', '1',
    '-vf', vf,
    '-c:v', 'libwebp',
    '-compression_level', '6',
    '-q:v', String(WEBP_QUALITY),
    output,
  ];
  const res = spawnSync('ffmpeg', args, { stdio: 'pipe', encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed for ${path.basename(input)}: ${res.stderr ?? res.stdout ?? res.status}`);
  }
}

function kb(file) {
  return Math.round(fs.statSync(file).size / 1024);
}

function processBatch(dir, posterDir, slugs) {
  const outDir = path.join(ROOT, dir, posterDir);
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];
  for (const slug of slugs) {
    const input = path.join(ROOT, dir, `${slug}.mp4`);
    const output = path.join(outDir, `${slug}.webp`);
    if (!fs.existsSync(input)) {
      console.warn(`SKIP (no source): ${input}`);
      continue;
    }
    if (fs.existsSync(output) && !process.argv.includes('--force')) {
      results.push([slug, `exist ${kb(output)} KB`]);
      continue;
    }
    runFfmpeg(input, output);
    results.push([slug, `${kb(output)} KB`]);
  }
  return results;
}

const letters = processBatch('assets/videos', 'posters', LETTER_VIDEOS);
const events = processBatch('assets/images/events', 'posters', EVENT_VIDEOS);

console.log('letters:');
letters.forEach(([s, r]) => console.log(`  ${s}: ${r}`));
console.log('events:');
events.forEach(([s, r]) => console.log(`  ${s}: ${r}`));
const totalKb = [...letters, ...events].reduce((acc, [, r]) => acc + (parseInt(r, 10) || 0), 0);
console.log(`total: ${totalKb} KB`);
