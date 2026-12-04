/* Отправка изменённых URL в IndexNow (Яндекс, Bing и др. принимают этот API).
   Ключ уже лежит в src/root/<ключ>.txt и после деплоя доступен по
   https://bukwosha.ru/<ключ>.txt (keyLocation проверяется по этому адресу).

   Использование (из папки showcase/):
     node scripts/indexnow.mjs /poleznoe/ /raskraski/      # URL аргументами
     node scripts/indexnow.mjs --file ../docs/indexnow-2026-12-04.txt
     node scripts/indexnow.mjs --dry-run /raskraski/       # показать и не отправлять

   Правила:
   - отправлять только открытые индексируемые страницы (хабы, категории, статьи);
   - консолидированные дубли и скрытые экраны НЕ отправлять (noindex, см.
     CONSOLIDATED в build.mjs и docs/articles-for-indexing.txt);
   - отправка имеет смысл после деплоя: по keyLocation робот должен найти
     свежие файлы на хостинге.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)); // showcase/scripts
const SHOWCASE = path.resolve(ROOT, '..');
const SRC = path.join(SHOWCASE, 'src');

const DRY = process.argv.includes('--dry-run');
const fileIdx = process.argv.indexOf('--file');
const args = fileIdx === -1 ? process.argv.slice(2).filter((a) => !a.startsWith('--')) : [];

let urls = [];
if (fileIdx !== -1) {
  const listPath = path.resolve(SHOWCASE, process.argv[fileIdx + 1]);
  urls = fs.readFileSync(listPath, 'utf8')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'));
} else {
  urls = args.map((u) => (u.startsWith('http') ? u : 'https://bukwosha.ru' + (u.startsWith('/') ? u : '/' + u)));
}

if (!urls.length) {
  console.error('Нет URL. Пример: node scripts/indexnow.mjs /poleznoe/ --file docs/indexnow-2026-12-04.txt');
  process.exit(1);
}

/* Ключ IndexNow = имя 32-hex файла в src/root (тот же, что лежит на хостинге). */
const keyFile = fs.readdirSync(path.join(SRC, 'root')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) {
  console.error('Не найден ключ IndexNow в src/root/ (файл <32hex>.txt)');
  process.exit(1);
}
const key = keyFile.replace(/\.txt$/, '');
const host = 'bukwosha.ru';
const keyLocation = `https://${host}/${keyFile}`;

console.log(`IndexNow: ${urls.length} URL, host=${host}, key=${key.slice(0, 8)}…`);
for (const u of urls) console.log('  ' + u);
if (DRY) { console.log('dry-run: отправка пропущена'); process.exit(0); }

const body = JSON.stringify({ host, key, keyLocation, urlList: urls });
try {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body,
  });
  console.log(`Ответ IndexNow: HTTP ${res.status} ${res.statusText}`);
  const text = await res.text().catch(() => '');
  if (text) console.log(text.slice(0, 300));
  if (res.status === 202 || res.status === 200) console.log('OK: URL приняты в очередь на переобход.');
  else if (res.status === 400) console.log('Ошибка запроса: проверьте формат URL и ключ.');
  else if (res.status === 403) console.log('Ключ отклонён: проверьте, что https://' + host + '/' + keyFile + ' доступен на хостинге.');
  else if (res.status === 422) console.log('URL не приняты: проверьте, что все адреса относятся к host.');
  else if (res.status === 429) console.log('Слишком много запросов: повторить позже (лимит 10 000 URL в сутки).');
} catch (e) {
  console.error('Сеть недоступна:', e.message);
  process.exit(1);
}
