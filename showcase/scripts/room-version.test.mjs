import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRoomVersion, roomVersion } from './room-version.mjs';

const files = [
  ['style.css', 'body{}'], ['src/reader-pet.css', 'button{}'],
  ['src/main.js', "import {read} from './book.js'; export {x} from './child.js';"],
  ['src/child.js', "import './book.js';"], ['src/book.js', 'export function read(){}']
];

test('Версия зависит от вложенных модулей и стилей, не от порядка файлов', () => {
  const first = roomVersion(new Map(files));
  assert.match(first.query, /^\?v=[0-9a-f]{8}$/);
  assert.equal(first.query, roomVersion(new Map([...files].reverse())).query);
  for (const name of ['src/book.js', 'src/reader-pet.css', 'style.css']) {
    const changed = roomVersion(new Map(files).set(name, '/* change */'));
    assert.notEqual(changed.query, first.query);
    assert.notEqual(changed.scripts.get('src/main.js'), first.scripts.get('src/main.js'));
    assert.notEqual(changed.imports("import('/kot/src/book.js')"), first.imports("import('/kot/src/book.js')"));
  }
});

test('Прямой импорт, вложенный, динамический и реэкспорт согласованы. Версии не дублируются', () => {
  const { query, scripts, imports, html } = roomVersion(new Map(files));
  const code = "import {read} from '/kot/src/book.js'; import( '/kot/src/child.js' );";
  assert.equal(imports(code), "import {read} from '/kot/src/book.js"+query+"'; import( '/kot/src/child.js"+query+"' );");
  assert.equal(imports(imports(code)), imports(code));
  assert.equal(scripts.get('src/main.js'), "import {read} from './book.js"+query+"'; export {x} from './child.js"+query+"';");
  assert.equal(scripts.get('src/child.js'), "import './book.js"+query+"';");
  const untouched = "import './book.js'; import('https://example.org/kot/src/book.js'); import('/kot/src/book.js?v=old'); const link='/kot/src/book.js';";
  assert.equal(imports(untouched), untouched);
  const foreign = '<a href="/kot/?shelf"></a><script src="https://example.org/kot/src/book.js"></script><link href="/kot/src/reader-pet.css?print">';
  assert.equal(html(foreign, true), foreign);
});

test('Настоящие HTML комнаты, preload и витрина используют одну версию. Импорты из /js/ учтены в сборке', () => {
  const root = new URL('../../catroom3d/', import.meta.url);
  const room = readRoomVersion(fileURLToPath(root));
  const page = room.html(readFileSync(new URL('index.html', root), 'utf8'), true);
  assert.equal(page.split('/kot/src/main.js'+room.query+'"').length, 3);
  assert.ok(page.includes('href="/kot/style.css'+room.query+'"'));
  assert.ok(page.includes('href="./vendor/three.module.js"'));
  for (const name of ['moya-kniga', 'priklyucheniya']) {
    const html = room.html(readFileSync(new URL('../src/pages/'+name+'.html', import.meta.url), 'utf8'));
    assert.ok(html.includes('href="/kot/src/reader-pet.css'+room.query+'"'));
  }
  const build = readFileSync(new URL('build.mjs', import.meta.url), 'utf8');
  const modules = build.split('\n').filter(line => /^const readingModules =|^readingModules\.push/.test(line)).join('');
  const dir = new URL('../src/scripts/', import.meta.url);
  for (const file of readdirSync(dir).filter(name => name.endsWith('.js'))) {
    const source = readFileSync(new URL(file, dir), 'utf8');
    if (!source.includes('/kot/src/')) continue;
    assert.ok(modules.includes("'"+file+"'"), file+' не входит в readingModules');
    assert.doesNotMatch(room.imports(source), /['"]\/kot\/src\/[\w-]+\.js['"]/, file);
  }
});
