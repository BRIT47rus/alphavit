import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const worktree = process.argv[2];
const statePath = join(worktree, 'PROJECT_STATE.md');
const lines = readFileSync(statePath, 'utf8').replace(/\r\n/g, '\n').split('\n');
const summaryIndex = lines.findIndex((line) => line.startsWith('- **Витрина — подкатегории печатных материалов (2026-12-10, локально):'));
const workIndex = lines.findIndex((line) => line.startsWith('- **Витрина — подкатегории печатных материалов:**'));
if (summaryIndex < 0 || workIndex < 0) throw new Error('Print-category state entries are missing');
lines[summaryIndex] = lines[summaryIndex]
  .replace('(2026-12-10, локально):**', '(2026-12-10, задеплоено):**')
  + ' На проде каталог доступен; sitemap `lastmod` для `/pechat/` привязан к шаблону хаба. IndexNow: `https://bukwosha.ru/pechat/` принят API (HTTP 200).';
lines.splice(workIndex, 1);
writeFileSync(statePath, lines.join('\n'), 'utf8');
