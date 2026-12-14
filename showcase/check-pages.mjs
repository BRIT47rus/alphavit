import fs from 'node:fs';
import path from 'node:path';

const base = path.resolve('dist/pechat');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const f of list) {
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) results = results.concat(walk(full));
    else if (f === 'index.html') results.push(full);
  }
  return results;
}

const files = walk(base);
const issues = [];
const stats = { withQR: 0, withoutQR: 0, total: 0, qrSvgEmpty: 0, noSheetFoot: 0, qrWithLabel: 0, emptyFoot: 0 };

for (const f of files) {
  stats.total++;
  const html = fs.readFileSync(f, 'utf8');
  const rel = path.relative(base, f).replace(/\\index\.html$/, '').replace(/\\/g, '/');

  const hasQR = html.includes('sheet__qr');
  const hasFoot = html.includes('sheet__foot');

  if (hasQR) {
    stats.withQR++;
    const svgMatch = html.match(/<svg class="sheet__qr"[^>]*>([\s\S]*?)<\/svg>/);
    if (!svgMatch) {
      issues.push(rel + ': QR SVG not found despite sheet__qr');
      stats.qrSvgEmpty++;
    } else {
      const hasPath = svgMatch[1].includes('<path');
      if (!hasPath) {
        issues.push(rel + ': QR SVG has no <path> data');
        stats.qrSvgEmpty++;
      }
    }
    if (html.includes('aria-label="QR-')) stats.qrWithLabel++;
    if (!hasFoot) {
      issues.push(rel + ': has sheet__qr but no sheet__foot wrapper');
      stats.noSheetFoot++;
    }
  } else {
    stats.withoutQR++;
  }
}

console.log('=== Статистика по всем листам /pechat ===');
console.log('Всего страниц: ' + stats.total);
console.log('С QR-кодом: ' + stats.withQR);
console.log('Без QR-кода: ' + stats.withoutQR);
console.log('QR с aria-label: ' + stats.qrWithLabel);
console.log('Проблем: ' + issues.length);
if (issues.length > 0) {
  console.log('\n=== Найдены проблемы ===');
  issues.forEach(i => console.log('  ' + i));
}

// Check teksty pages
console.log('\n=== tekсты (без QR) ===');
['teksty/teksty-kratkie', 'teksty/teksty-istorii', 'teksty/repka-po-slogam'].forEach(t => {
  const fp = path.join(base, t, 'index.html');
  const html = fs.readFileSync(fp, 'utf8');
  const hasQR = html.includes('sheet__qr');
  const hasFoot = html.includes('sheet__foot');
  const hasSheet = html.includes('data-sheet');
  const hasBody = html.includes('sheet__body');
  const hasTitle = html.match(/sheet__title[^<]*>([^<]+)</);
  console.log('  ' + t + ': QR=' + hasQR + ', foot=' + hasFoot + ', sheet=' + hasSheet + ', body=' + hasBody + (hasTitle ? ', title="' + hasTitle[1] + '"' : ''));
});

// Check a few sample propisi pages
console.log('\n=== Выборка propisi (с QR) ===');
['propisi/bukva-a', 'propisi/bukva-m', 'propisi/bukva-ya', 'propisi/bukva-myagkij-znak'].forEach(t => {
  const fp = path.join(base, t, 'index.html');
  if (!fs.existsSync(fp)) { console.log('  ' + t + ': FILE NOT FOUND'); return; }
  const html = fs.readFileSync(fp, 'utf8');
  const hasQR = html.includes('sheet__qr');
  const hasFoot = html.includes('sheet__foot');
  const hasSheet = html.includes('data-sheet');
  const hasBody = html.includes('sheet__body');
  const qrLabel = html.match(/aria-label="QR-код: ([^"]+)"/);
  console.log('  ' + t + ': QR=' + hasQR + ', foot=' + hasFoot + ', sheet=' + hasSheet + ', qrLabel="' + (qrLabel ? qrLabel[1] : 'none') + '"');
});

// Check sample pages from other sections
console.log('\n=== Выборка других разделов ===');
const samples = [
  'slogi/tablitsa-a', 'slogi/kartochki-2-sloga',
  'labirinty/bukva-a', 'labirinty/bukva-zh',
  'propisi-cifr/cifra-1', 'propisi-cifr/cifra-10',
  'diktanty/diktant-elka', 'diktanty/diktant-uzory',
  'golovolomki/sudoku-4-lyogkie', 'golovolomki/rebusy-1',
  'english/alfavit-a-m', 'english/colors-numbers',
  'logopediya/chistogovorki-r',
  'mir/dni-nedeli', 'mir/zhivotnye',
  'trafarety/elka', 'trafarety/serdce',
  'vnimanie/shulte-3x3', 'vnimanie/memori',
  'pazly-slova/pazl-flag',
  'knizhki/knizhka-osen',
  'novogodnie/labirint',
  '23-fevralya/propisi', '8-marta/propisi',
  'sostav-chisla/domiki-2-5',
];
for (const t of samples) {
  const fp = path.join(base, t, 'index.html');
  if (!fs.existsSync(fp)) { console.log('  ' + t + ': FILE NOT FOUND'); continue; }
  const html = fs.readFileSync(fp, 'utf8');
  const hasQR = html.includes('sheet__qr');
  const hasFoot = html.includes('sheet__foot');
  const hasSheet = html.includes('data-sheet');
  console.log('  ' + t + ': QR=' + hasQR + ', foot=' + hasFoot + ', sheet=' + hasSheet);
}
