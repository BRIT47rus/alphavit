// Пережим голосовых mp3 — волна оптимизации 2026-12-04 (решение владельца).
//
// Что делает: перекодирует ВСЕ голосовые записи из ~200 kbps в 96 kbps CBR
// mono 44.1 кГц (детская речь занимает полосу < 11 кГц — потерь на речи нет;
// музыка и SFX НЕ трогаются). Замеряет фактические длительности ДО и ПОСЛЕ
// (ffprobe) и складывает их в JSON для последующего кодемода карт
// LETTER/WORD/ACTION/SYLLABLE/VERSE/SENTENCE/RU_TRANSLATION_DURATIONS_MS.
//
// Запуск:
//   node scripts/reencode-voice.mjs --dry     // только статистика, без записи
//   node scripts/reencode-voice.mjs --ab      // только A/B-пары для прослушивания
//   node scripts/reencode-voice.mjs           // полный прогон (in-place, git — история)
//
// Важно: файлы меняются in-place; откат — git checkout. Карты длительностей
// обновляет scripts/update-duration-maps.mjs по фактическим замерам.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const FFMPEG = join(ROOT, 'node_modules/ffmpeg-static/ffmpeg.exe');
const FFPROBE = join(ROOT, 'node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe');

// Только голос. Музыка (music/) уже пережата (VBR 62-93 kbps), SFX (sounds/)
// маленькие — вне волны.
const VOICE_FOLDERS = [
  'assets/audio/bukvi',
  'assets/audio/bukvi/words',
  'assets/audio/actions',
  'assets/audio/en/letters',
  'assets/audio/en/words',
  'assets/audio/ru/words',
  'assets/audio/sentences',
  'assets/audio/slogi',
  'assets/audio/styhi',
  'assets/audio/styhi_words',
  'assets/audio/styhi_zaitsev',
];

// A/B-пары для прослушивания владельцем (разные типы записей).
const AB_SAMPLES = [
  'assets/audio/bukvi/words/kot.mp3',
  'assets/audio/bukvi/words/morojenoe.mp3',
  'assets/audio/actions/naidybukvu.mp3',
  'assets/audio/en/words/apple.mp3',
  'assets/audio/slogi/ka.mp3',
  'assets/audio/styhi/a.mp3',
];

const AB_DIR = 'C:/Users/vovir/AppData/Local/Temp/opencode/ab-audio';
const DURATIONS_JSON = 'C:/Users/vovir/AppData/Local/Temp/opencode/voice-durations.json';

function listMp3(folder) {
  return readdirSync(join(ROOT, folder))
    .filter((f) => f.toLowerCase().endsWith('.mp3'))
    .map((f) => join(ROOT, folder, f));
}

function probe(file) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', file],
    { encoding: 'utf8' },
  );
  const sec = Number(JSON.parse(out).format?.duration ?? 0);
  const ch = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=channels,sample_rate', '-of', 'json', file],
    { encoding: 'utf8' },
  );
  const stream = JSON.parse(ch).streams?.[0] ?? {};
  return { sec, channels: stream.channels ?? 0, sampleRate: stream.sample_rate ?? 0 };
}

function convert(file) {
  const tmp = file + '.96k.tmp';
  execFileSync(FFMPEG, [
    '-loglevel', 'error', '-y',
    '-i', file,
    '-codec:a', 'libmp3lame',
    '-b:a', '96k',
    '-ar', '44100',
    '-ac', '1',
    '-f', 'mp3',
    tmp,
  ]);
  return tmp;
}

const mode = process.argv[2] ?? '';
const files = VOICE_FOLDERS.flatMap(listMp3);
const totalBefore = files.reduce((sum, f) => sum + statSync(f).size, 0);
console.log(`Голосовых файлов: ${files.length}, исходный вес: ${(totalBefore / 1048576).toFixed(2)} МБ`);

if (mode === '--ab') {
  mkdirSync(AB_DIR, { recursive: true });
  for (const rel of AB_SAMPLES) {
    const abs = join(ROOT, rel);
    if (!existsSync(abs)) continue;
    const name = rel.split('/').pop().replace('.mp3', '');
    copyFileSync(abs, join(AB_DIR, `${name}.orig.mp3`));
    const tmp = convert(abs);
    copyFileSync(tmp, join(AB_DIR, `${name}.96k.mp3`));
    execFileSync('node', ['-e', `require('fs').rmSync(${JSON.stringify(tmp)})`]);
    const after = probe(join(AB_DIR, `${name}.96k.mp3`));
    console.log(
      `A/B: ${name} — ${statSync(abs).size} B → ${statSync(join(AB_DIR, name + '.96k.mp3')).size} B (${after.sec.toFixed(3)} с)`,
    );
  }
  console.log(`A/B-папка: ${AB_DIR}`);
  process.exit(0);
}

if (mode === '--dry') {
  let stereo = 0;
  for (const f of files) {
    const p = probe(f);
    if (p.channels === 2) stereo++;
  }
  console.log(`Стерео среди голосовых: ${stereo} (будут сведены в моно).`);
  console.log('dry: файлы не менялись.');
  process.exit(0);
}

const durations = {};
let totalAfter = 0;
let idx = 0;
for (const file of files) {
  idx += 1;
  const rel = relative(ROOT, file).replaceAll('\\', '/');
  const before = probe(file);
  const tmp = convert(file);
  const after = probe(tmp);
  // страховка: новая длительность не должна «схлопнуться» (битый файл)
  if (after.sec < 0.05 || after.sec < before.sec * 0.5) {
    execFileSync('node', ['-e', `require('fs').rmSync(${JSON.stringify(tmp)})`]);
    console.error(`!! подозрительно: ${rel} ${before.sec.toFixed(3)} → ${after.sec.toFixed(3)}, пропущен`);
    continue;
  }
  const { renameSync, rmSync } = await import('node:fs');
  renameSync(tmp, file);
  durations[rel] = { beforeSec: Number(before.sec.toFixed(3)), ms: Math.round(after.sec * 1000) };
  totalAfter += statSync(file).size;
  if (idx % 100 === 0) console.log(`  ${idx}/${files.length}…`);
}

writeFileSync(DURATIONS_JSON, JSON.stringify(durations, null, 0), 'utf8');
console.log(`Готово: ${(totalBefore / 1048576).toFixed(2)} МБ → ${(totalAfter / 1048576).toFixed(2)} МБ ` +
  `(−${(100 - (totalAfter / totalBefore) * 100).toFixed(1)}%)`);
console.log(`Длительности: ${DURATIONS_JSON} (${Object.keys(durations).length} файлов)`);
