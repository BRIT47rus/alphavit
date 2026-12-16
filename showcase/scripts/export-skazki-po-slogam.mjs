/* Тексты шести коротких сказок «по слогам» для озвучки «Читаем вместе»
   (2026-12-16). Режем на те же предложения, что и .fsent на страницах
   (splitSentences из skazki-pages.mjs), и чистим для чтения вслух:
   снимаем знаки ударения U+0301, раскрываем сущности, убираем пометку (?) и
   редакторскую скобку в «Репке». Результат - docs/ozvuchka-chitaem-vmeste:
   texts/<slug>.txt (по предложению на строку), all.txt, sentences.csv/json.
   Запуск из showcase/: node scripts/export-skazki-po-slogam.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKAZKI_SECTIONS } from '../src/data/skazki.mjs';
import { splitSentences } from './skazki-pages.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '../../docs/ozvuchka-chitaem-vmeste');
const TEXTS = path.join(OUT, 'texts');
const SLUGS = ['kurochka-ryaba', 'repka', 'teremok', 'kolobok', 'masha-i-medved', 'tri-porosenka'];

const decode = (s) => s
  .replace(/&hellip;/g, '…')
  .replace(/&mdash;/g, '—')
  .replace(/&ndash;/g, '–')
  .replace(/&nbsp;/g, ' ')
  .replace(/&laquo;/g, '«')
  .replace(/&raquo;/g, '»')
  .replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');

const clean = (s) => decode(s)
  .replace(/\u0301/g, '')
  .replace(/\(\?\)/g, '')
  .replace(/\s*\(и так далее до пятой ноги\)/gi, '')
  .replace(/!\./g, '!')
  .replace(/\s+/g, ' ')
  .trim();

const taleSentences = (tale) => {
  const out = [];
  for (const p of tale.paragraphs) {
    const lines = typeof p === 'string' ? [p] : p.text.split('\n');
    for (const line of lines) {
      for (const tok of splitSentences(line)) {
        const t = clean(tok.s);
        if (t) out.push(t);
      }
    }
  }
  return out;
};

fs.mkdirSync(TEXTS, { recursive: true });

const folk = SKAZKI_SECTIONS.find((s) => s.slug === 'narodnye');
const stories = [];
const all = [];
for (const slug of SLUGS) {
  const t = folk.tales.find((x) => x.slug === slug);
  if (!t) throw new Error(`Нет сказки ${slug}`);
  const sentences = taleSentences(t);
  fs.writeFileSync(path.join(TEXTS, `${slug}.txt`), sentences.join('\n') + '\n', 'utf8');
  all.push(`### ${t.title} - по слогам (/skazki/po-slogam/${slug}/)`);
  all.push(...sentences.map((s, i) => `${String(i + 1).padStart(2, '0')}. ${s}`));
  all.push('');
  stories.push({
    id: `po-slogam/${slug}`,
    slug,
    title: t.title,
    url: `/skazki/po-slogam/${slug}/`,
    sentences: sentences.map((s, i) => ({
      n: i + 1,
      audio: `${slug}/${String(i + 1).padStart(2, '0')}.mp3`,
      text: s,
    })),
  });
}
fs.writeFileSync(path.join(TEXTS, 'all.txt'), all.join('\n'), 'utf8');

const csvEsc = (v) => `"${String(v).replace(/"/g, '""')}"`;
const rows = [['story', 'title', 'url', 'n', 'audio', 'text'].map(csvEsc).join(',')];
for (const st of stories) {
  for (const s of st.sentences) {
    rows.push([st.id, st.title, st.url, s.n, s.audio, s.text].map(csvEsc).join(','));
  }
}
fs.writeFileSync(path.join(OUT, 'sentences.csv'), '\uFEFF' + rows.join('\r\n') + '\r\n', 'utf8');
fs.writeFileSync(path.join(OUT, 'sentences.json'), JSON.stringify({
  generated: '2026-12-16',
  title: 'Тексты шести сказок «по слогам» для озвучки «Читаем вместе»',
  format: {
    audio: 'mp3, моно, 44.1 кГц, 96-128 кбит/с, тишина 100-150 мс по краям',
    naming: 'одно предложение = один mp3; путь - поле audio (например repka/01.mp3)',
    destination: 'showcase/src/assets/audio/skazki/<audio>',
    numbering: 'номера и порядок предложений совпадают с .fsent на странице',
  },
  stories,
}, null, 2) + '\n', 'utf8');

console.log(JSON.stringify({
  stories: stories.length,
  sentences: stories.reduce((n, s) => n + s.sentences.length, 0),
  perStory: stories.map((s) => `${s.slug}: ${s.sentences.length}`),
}, null, 2));
