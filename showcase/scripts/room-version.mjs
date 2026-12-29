import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Версия нужна и входным модулям, и их зависимостям. Без общего адреса
// book.js браузер может создать две копии состояния семейного профиля.
export function readRoomVersion(root) {
  const paths = ['style.css', ...readdirSync(join(root, 'src'))
    .filter(name => /\.(js|css)$/.test(name)).map(name => 'src/' + name)];
  return roomVersion(new Map(paths.map(name => [name, readFileSync(join(root, name), 'utf8')])));
}

export function roomVersion(files) {
  const hash = createHash('sha1');
  for (const name of [...files.keys()].sort()) hash.update(name + '\0' + files.get(name) + '\0');
  const query = '?v=' + hash.digest('hex').slice(0, 8);

  function imports(code, insideRoom = false) {
    // Витрина импортирует модули комнаты по абсолютным адресам.
    // Относительное ./book.js относится к комнате только в /kot/src/.
    return code.replace(/(\b(?:from\s*|import\s*(?:\(\s*)?)['"])(\.\/|\/kot\/src\/)([\w-]+\.js)(?=['"])/g,
      (match, prefix, dir, name) =>
        (insideRoom || dir === '/kot/src/') && files.has('src/' + name) ? match + query : match);
  }

  function html(text, insideRoom = false) {
    return text.replace(/(\s(?:src|href)\s*=\s*['"])(\.\/|\/kot\/)(style\.css|src\/[\w-]+\.(?:js|css))(?=['"])/g,
      (match, prefix, dir, name) =>
        (insideRoom || dir === '/kot/') && files.has(name) ? prefix + '/kot/' + name + query : match);
  }

  const scripts = new Map();
  for (const [name, source] of files) {
    if (!name.endsWith('.js')) continue;
    const updated = imports(source, true);
    if (updated !== source) scripts.set(name, updated);
  }
  return { query, html, imports, scripts };
}
