// Кодемод карт длительностей после пережима голоса (scripts/reencode-voice.mjs).
// Читает фактические замеры ffprobe (voice-durations.json) и переписывает
// значения в *_DURATIONS_MS по ключам require-карт того же файла; конвенция
// прежняя - округление вверх до 50 мс, комментарии вида «// file.mp3 X.XXX»
// обновляются по факту (прочая проза в комментарии сохраняется).
//
// Запуск: node scripts/update-duration-maps.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const DUR = JSON.parse(
  readFileSync('C:/Users/vovir/AppData/Local/Temp/opencode/voice-durations.json', 'utf8'),
);

const TARGETS = [
  'src/utils/letterAudio.ts',      // LETTER_DURATIONS_MS + WORD_DURATIONS_MS
  'src/utils/letterAudioEn.ts',    // EN_LETTER_DURATIONS_MS + EN_WORD_DURATIONS_MS
  'src/utils/actionAudio.ts',      // ACTION_DURATIONS_MS
  'src/utils/ruWordAudio.ts',      // RU_TRANSLATION_DURATIONS_MS
  'src/utils/syllableAudio.ts',    // SYLLABLE_DURATIONS_MS
  'src/utils/sentenceAudio.ts',    // SENTENCE_DURATIONS_MS
  'src/utils/rhymeAudio.ts',       // RHYME_DURATIONS_MS
  'src/utils/verseAudio.ts',       // VERSE_DURATIONS_MS
  'src/utils/verseZaitsevAudio.ts',// VERSE_ZAITSEV_DURATIONS_MS
];

const normKey = (raw) => raw.trim().replace(/^['"]|['"]$/g, '');
const normPath = (p) => p.replace(/^(\.\.\/)+/, '');
const round50 = (ms) => Math.ceil(ms / 50) * 50;

for (const rel of TARGETS) {
  const abs = join(ROOT, rel);
  const text = readFileSync(abs, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);

  // 1) ключ → файл из require-строк. Два шаблона:
  //    A) `key: require('file.mp3')[,][ // …]` — require является значением
  //       строки (строгий якорь конца, чтобы не съесть строки вида B);
  //    B) `key: { ru: '…', asset: require('file.mp3') }` — RU_TRANSLATION_AUDIO.
  const byKey = new Map();
  for (const line of lines) {
    let m = line.match(/^\s*(.+?)\s*:\s*require\(['"]([^'"]+\.mp3)['"]\)\s*,?\s*(\/\/.*)?\s*$/);
    if (!m) {
      m = line.match(/^\s*(.+?)\s*:\s*\{\s*ru\s*:\s*(['"]).*?\2\s*,\s*asset\s*:\s*require\(['"]([^'"]+\.mp3)['"]\)/);
      if (m) m = [m[0], m[1], m[3]];
    }
    if (!m) continue;
    const file = normPath(m[2]);
    if (DUR[file]) byKey.set(normKey(m[1]), { file, ms: DUR[file].ms });
  }

  // 2) переписать строки длительностей
  let replaced = 0;
  const warnings = [];
  const out = lines.map((line) => {
    const m = line.match(/^(\s*)(.+?)\s*:\s*(\d+)\s*,(\s*)(\/\/.*)?$/);
    if (!m) return line;
    const info = byKey.get(normKey(m[2]));
    if (!info) return line;
    const oldMs = Number(m[3]);
    const rounded = round50(info.ms);
    if (oldMs === rounded) return line;
    if (Math.abs(rounded - oldMs) > Math.max(150, oldMs * 0.18)) {
      warnings.push(`  ?? ${normKey(m[2])}: ${oldMs} → ${rounded} (${info.file})`);
    }
    const sec = (info.ms / 1000).toFixed(3);
    const basename = info.file.split('/').pop();
    // комментарий: заменить только число после «file.mp3», прозу не трогаем
    let comment = m[5] ?? '';
    if (comment && !comment.includes(basename)) {
      // имя файла в комментарии могло устареть - заменяем целиком по конвенции
      comment = `// ${basename} ${sec}`;
    } else if (comment) {
      comment = comment.replace(/(\.mp3\s+)[\d.]+/, `$1${sec}`);
    }
    replaced += 1;
    return `${m[1]}${m[2]}: ${rounded},${m[4]}${comment}`.replace(/\s+$/, '');
  });

  writeFileSync(abs, out.join(eol), 'utf8');
  console.log(`${rel}: ключей с require: ${byKey.size}, значений обновлено: ${replaced}`);
  for (const w of warnings) console.log(w);
}
console.log('done.');
