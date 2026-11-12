#!/usr/bin/env node
/**
 * Быстрая проверка окружения AlphabetKids: отвечает на вопрос
 * «почему не собирается / почему не работает звук», не запуская сборку.
 *
 * Запуск:
 *   node scripts/check-env.js            — базовые проверки (веб/разработка)
 *   node scripts/check-env.js --android  — плюс Android-тулчейн (java, adb, ANDROID_HOME)
 *
 * Код возврата: 0 — всё в порядке (возможны предупреждения), 1 — есть ошибки.
 * Только Node, без внешних зависимостей.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const wantAndroid = process.argv.slice(2).includes('--android');

// Активные файлы SFX (mp3, перегенерация владельца 2026-10-30; сироты
// slide2/slide3 — вне группы и вне списка, см. SFX-отчёт и Audio2.md).
const SOUNDS = [
  'click', 'correct', 'wrong', 'star', 'win', 'win2', 'pop', 'pop2', 'bonk',
  'hiss', 'hiss2', 'hiss3', 'chomp', 'chomp2', 'explosion', 'big_bomb',
  'bonus', 'magic', 'lightning', 'lightning2', 'rainbow', 'rainbow2',
  'slide', 'slide4', 'step', 'step2', 'step3', 'toggle',
  'whoosh', 'whoosh2', 'whoosh3', 'pet',
  'weather_sunny', 'weather_rain', 'weather_snow', 'weather_autumn',
  'weather_night',
];
const REQUIRED_MODULES = ['expo', 'expo-router', 'expo-asset', 'react-native-audio-api'];
// Пакеты, которые были удалены намеренно (см. AGENTS.md, раздел «Звук»).
const FORBIDDEN_MODULES = ['expo-audio', 'expo-av', 'react-native-google-mobile-ads'];

let errors = 0;
let warnings = 0;

const ok = (msg) => console.log(`  ✓ ${msg}`);
const info = (msg) => console.log(`  · ${msg}`);
const warn = (msg, hint) => {
  warnings += 1;
  console.log(`  ⚠ ${msg}`);
  if (hint) console.log(`      → ${hint}`);
};
const fail = (msg, hint) => {
  errors += 1;
  console.log(`  ✗ ${msg}`);
  if (hint) console.log(`      → ${hint}`);
};

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const section = (title) => {
  console.log('');
  console.log(title);
};

// ─── Версии и зависимости ─────────────────────────────────

section('Окружение');

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor >= 20) {
  ok(`Node ${process.versions.node}`);
} else {
  fail(`Node ${process.versions.node} — нужен 20+`, 'Установите LTS: https://nodejs.org');
}

let pkg = null;
try {
  pkg = readJson('package.json');
  ok(`expo ${pkg.dependencies.expo}, react-native ${pkg.dependencies['react-native']}`);
} catch (e) {
  fail('package.json не читается', String(e.message));
}

section('Зависимости');

const nodeModulesMissing = !exists('node_modules');
if (nodeModulesMissing) {
  fail('node_modules отсутствует', 'npm install');
} else {
  for (const name of REQUIRED_MODULES) {
    if (exists(path.join('node_modules', name, 'package.json'))) {
      ok(name);
    } else {
      fail(`${name} не установлен`, 'npm install');
    }
  }

  const forbidden = FORBIDDEN_MODULES.filter((name) => exists(path.join('node_modules', name)));
  if (forbidden.length === 0) {
    ok('мёртвых аудио/реклама-пакетов нет (expo-audio, expo-av, AdMob)');
  } else {
    warn(
      `в node_modules остались удалённые пакеты: ${forbidden.join(', ')}`,
      'Эти пакеты удалены намеренно (AGENTS.md, «Звук»), но всё ещё тянут нативный код — npm install после чистки package.json',
    );
  }

  if (pkg) {
    const declared = { ...pkg.dependencies, ...pkg.devDependencies };
    const declaredForbidden = FORBIDDEN_MODULES.filter((name) => name in declared);
    if (declaredForbidden.length > 0) {
      fail(
        `удалённые пакеты вернулись в package.json: ${declaredForbidden.join(', ')}`,
        'Уберите их из package.json и app.json (plugins)',
      );
    }
  }

  // react-native-audio-api содержит нативный код: проверяем, что он распаковался целиком.
  const audioAndroid = path.join('node_modules', 'react-native-audio-api', 'android', 'build.gradle');
  if (exists(audioAndroid)) {
    ok('react-native-audio-api: android-модуль на месте (автолинковка возможна)');
  } else if (exists(path.join('node_modules', 'react-native-audio-api'))) {
    warn('react-native-audio-api установлен, но android/build.gradle не найден', 'npm install');
  }
}

// ─── Ассеты ───────────────────────────────────────────────

section('Ассеты');

const missingSounds = SOUNDS.filter((name) => !exists(path.join('assets', 'sounds', `${name}.mp3`)));
if (missingSounds.length === 0) {
  const totalKb = SOUNDS.reduce(
    (sum, name) => sum + fs.statSync(path.join(ROOT, 'assets', 'sounds', `${name}.mp3`)).size,
    0,
  ) / 1024;
  ok(`звуки: ${SOUNDS.length} mp3 (~${totalKb.toFixed(0)} КБ)`);
} else {
  fail(
    `нет звуков: ${missingSounds.join(', ')}`,
    'Файлы перегенерированы владельцем 2026-10-30 (mp3, внешняя генерация) — проверить assets/sounds/.',
  );
}

const countFiles = (rel, ext) => {
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(ext)).length;
};

const videos = countFiles(path.join('assets', 'videos'), '.mp4');
if (videos >= 33) {
  ok(`видео букв: ${videos} MP4`);
} else {
  info(`видео букв: ${videos}/33 MP4 — ещё не все (известный TODO, игра работает без них)`);
}

// forLive-видео («живые награды» на карточках победы) — необязательный ассет:
// слова без mp4 показывают старую картинку (fallback в ForLiveVideo)
const forLiveVideos = countFiles(path.join('assets', 'videos', 'forLive'), '.mp4');
if (forLiveVideos > 0) {
  ok(`forLive-видео (награды): ${forLiveVideos} MP4`);
} else {
  info(`forLive-видео (награды): 0 — карточки победы показывают картинки (fallback)`);
}

const countImages = (rel) => {
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f)).length;
};

const words = countImages(path.join('assets', 'images', 'words'));
if (words > 0) {
  ok(`картинки слов: ${words}`);
} else {
  warn('assets/images/words пуста', 'Картинки нужны для study/mosaic/snake');
}

// ─── Записи: mp3 букв и слов (карты letterAudio.ts) + музыка ─────
// Сверяемся ПО ИМЕНАМ из require-строк исходников, а не по количеству файлов
// в папке: сироты старого набора (h.mp3, c.mp3) не должны ломать гейт, а
// расхождение карты и файлов нужно ловить именно на этом уровне.

const collectAudioRequires = (srcRel) => {
  try {
    const src = fs.readFileSync(path.join(ROOT, srcRel), 'utf8');
    const names = new Set();
    const re = /require\('(?:\.\.\/)*assets\/audio\//g;
    let m;
    while ((m = re.exec(src))) {
      // Хвост require-строки — путь внутри assets/audio/ («bukvi/A.mp3»).
      const tail = src.slice(re.lastIndex, src.indexOf("'", re.lastIndex));
      names.add(tail);
    }
    return [...names];
  } catch {
    return [];
  }
};

const audioRequires = [
  ...collectAudioRequires('src/utils/letterAudio.ts'),
  ...collectAudioRequires('src/utils/musicPlayer.ts'),
  ...collectAudioRequires('src/utils/actionAudio.ts'),
  ...collectAudioRequires('src/utils/rhymeAudio.ts'),
  ...collectAudioRequires('src/utils/syllableAudio.ts'),
  ...collectAudioRequires('src/utils/verseAudio.ts'),
];

const mp3ByDir = (sub) =>
  audioRequires
    .filter(
      (p) =>
        p.toLowerCase().endsWith('.mp3') &&
        p.startsWith(`${sub}/`) &&
        // Вложенных папок в этих картах нет: «bukvi/x.mp3» — буква,
        // «bukvi/words/x.mp3» — слово. Точная папка не должна ловить вложенные.
        !p.slice(sub.length + 1).includes('/'),
    )
    .map((p) => path.basename(p))
    .sort();

const checkMp3 = (label, dirRel, names) => {
  if (names.length === 0) {
    fail(`${label}: карта не читается (${dirRel} в исходниках)`, 'Проверить require-строки в letterAudio.ts/musicPlayer.ts');
    return;
  }
  const missing = names.filter((name) => !exists(path.join(dirRel, name)));
  if (missing.length === 0) {
    const totalKb =
      names.reduce((sum, name) => sum + fs.statSync(path.join(ROOT, dirRel, name)).size, 0) / 1024;
    ok(`${label}: ${names.length} mp3 (~${totalKb.toFixed(0)} КБ)`);
  } else {
    fail(`${label}: нет mp3 ${missing.join(', ')}`, `Файлы из карты ${dirRel} отсутствуют — перегенерировать или поправить карту`);
  }
};

checkMp3('буквы', 'assets/audio/bukvi', mp3ByDir('bukvi'));
checkMp3('слова', 'assets/audio/bukvi/words', mp3ByDir('bukvi/words'));
checkMp3('фразы (actions)', 'assets/audio/actions', mp3ByDir('actions'));
checkMp3('стихи (styhi)', 'assets/audio/styhi', mp3ByDir('styhi'));
checkMp3('стихи слов (styhi_words)', 'assets/audio/styhi_words', mp3ByDir('styhi_words'));
checkMp3('слоги (slogi)', 'assets/audio/slogi', mp3ByDir('slogi'));
checkMp3('музыка', 'assets/audio/music', mp3ByDir('music'));

// Сироты: mp3 в папке, которые карта не подключает. Не ошибка (в бандл
// не попадают), только заметка: h.mp3/c.mp3 — буквы вне карты (удалены
// владельцем 2026-10-29), koshka.mp3 в slogi/ — «возможный слог 'ка'»,
// судьбу решает владелец (Audio2.md, примечание 2).
const AUDIO_DIRS = [
  ['буквы', 'assets/audio/bukvi', 'bukvi'],
  ['слова', 'assets/audio/bukvi/words', 'bukvi/words'],
  ['фразы', 'assets/audio/actions', 'actions'],
  ['стихи', 'assets/audio/styhi', 'styhi'],
  ['стихи слов', 'assets/audio/styhi_words', 'styhi_words'],
  ['слоги', 'assets/audio/slogi', 'slogi'],
  ['музыка', 'assets/audio/music', 'music'],
];

for (const [label, dirRel, sub] of AUDIO_DIRS) {
  const dirAbs = path.join(ROOT, dirRel);
  if (!fs.existsSync(dirAbs)) continue;
  const referenced = new Set(mp3ByDir(sub));
  const orphans = fs
    .readdirSync(dirAbs)
    .filter((f) => f.toLowerCase().endsWith('.mp3') && !referenced.has(f));
  if (orphans.length > 0) {
    const hint =
      sub === 'slogi'
        ? 'koshka.mp3 — «возможный слог „ка“», решение за владельцем (Audio2.md, примечание 2)'
        : 'Файл либо запланирован к подтверждению, либо лишний — решение за владельцем';
    warn(`сироты в ${dirRel}/ (карта ${label} не подключает): ${orphans.join(', ')}`, hint);
  }
}

// ─── Windows: сломанный AutoRun у cmd ─────────────────────
// Expo-плагин автолинковки запускает `cmd /c` и парсит stdout как JSON,
// поэтому любая посторонняя строка (например, «Не удалось найти… 1251»)
// роняет `android/settings.gradle:32`.

/** cmd печатает в консольной кодировке (cp866 или cp1251 — зависит от chcp). */
function decodeConsole(buf) {
  if (!buf) return '';
  const decoded = [];
  for (const encoding of ['windows-1251', 'ibm866']) {
    try {
      decoded.push(new TextDecoder(encoding).decode(buf));
    } catch {
      // кодировка не поддержана рантаймом — пропускаем
    }
  }
  if (decoded.length === 0) return buf.toString('utf8');
  // Признак «не той» кодировки — псевдографика вместо кириллицы.
  const boxy = (text) => (text.match(/[\u2500-\u257F]/g) || []).length;
  decoded.sort((a, b) => boxy(a) - boxy(b));
  return decoded[0];
}

if (process.platform === 'win32') {
  section('Windows: cmd AutoRun');

  const probe = '__alphabet_cmd_ok__';
  const res = spawnSync('cmd', ['/c', 'echo', probe], { encoding: 'buffer' });
  const stdout = decodeConsole(res.stdout).trim();

  if (res.error) {
    warn(`не удалось запустить cmd: ${res.error.message}`);
  } else if (stdout === probe) {
    ok('cmd /c пишет в stdout только свой вывод');
  } else {
    const extra = stdout.split(/\r?\n/).filter((line) => line.trim() && line.trim() !== probe);
    const message = [
      'cmd /c дописывает в stdout посторонний текст (ломает нативную сборку)',
      extra.length > 0 ? `      получили: ${JSON.stringify(extra[0].slice(0, 120))}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const fix =
      'PowerShell от админа: Set-ItemProperty -Path \'HKLM:\\SOFTWARE\\Microsoft\\Command Processor\' -Name AutoRun -Value \'chcp 1251 >nul\'';

    if (wantAndroid) {
      fail(message, fix);
    } else {
      warn(message, fix);
    }
  }
}

// ─── Android-тулчейн (по флагу) ───────────────────────────

if (wantAndroid) {
  section('Android');

  if (process.platform !== 'win32' && process.platform !== 'darwin' && process.platform !== 'linux') {
    info(`платформа ${process.platform} — проверка Android пропущена`);
  }

  const java = spawnSync('java', ['-version'], { encoding: 'utf8' });
  if (java.error) {
    fail('java не найдена в PATH', 'Android Studio → SDK Manager / установите JDK 17+');
  } else {
    const version = `${java.stderr || ''}${java.stdout || ''}`.split(/\r?\n/)[0].trim();
    ok(`java: ${version || 'запустилась'}`);
  }

  if (process.env.JAVA_HOME) {
    ok(`JAVA_HOME=${process.env.JAVA_HOME}`);
  } else {
    warn('JAVA_HOME не задан', 'Gradle обычно находит java из PATH, но с JAVA_HOME надёжнее');
  }

  const envSdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const defaultSdk = process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk')
    : null;
  const sdkRoot = envSdk || (defaultSdk && fs.existsSync(defaultSdk) ? defaultSdk : null);

  if (envSdk) {
    ok(`ANDROID_HOME=${envSdk}`);
  } else if (sdkRoot) {
    info(`ANDROID_HOME не задан, но SDK найден в ${sdkRoot} (Gradle берёт путь из android/local.properties)`);
  } else {
    warn('Android SDK не найден', 'Установите SDK через Android Studio и задайте ANDROID_HOME');
  }

  if (exists('android')) {
    ok('папка android/ есть (prebuild выполнен)');
  } else {
    warn('папки android/ нет', 'npx.cmd expo prebuild --platform android');
  }

  // adb может быть не в PATH — тогда берём его прямо из SDK.
  const adbInSdk = sdkRoot ? path.join(sdkRoot, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb') : null;
  const adbInPath = spawnSync('adb', ['version'], { encoding: 'utf8' });
  const adbCmd = !adbInPath.error ? 'adb' : adbInSdk && fs.existsSync(adbInSdk) ? adbInSdk : null;

  if (!adbCmd) {
    fail('adb не найден', 'platform-tools из Android SDK: добавьте в PATH или задайте ANDROID_HOME');
  } else {
    if (adbCmd !== 'adb') {
      info(`adb берём из SDK (${adbCmd}) — в PATH его нет`);
    }
    const adb = spawnSync(adbCmd, ['devices'], { encoding: 'utf8' });
    if (adb.error) {
      fail(`adb не запускается: ${adb.error.message}`, 'Проверьте установку platform-tools');
    } else {
      const devices = (adb.stdout || '')
        .split(/\r?\n/)
        .slice(1)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('*'));
      if (devices.length > 0) {
        ok(`adb devices: ${devices.join(', ')}`);
      } else {
        warn('adb не видит ни одного устройства/эмулятора', 'Запустите эмулятор или подключите телефон по USB');
      }
    }
  }
}

// ─── Итог ─────────────────────────────────────────────────

console.log('');
if (errors > 0) {
  console.log(`✗ Проверка не пройдена: ошибок ${errors}, предупреждений ${warnings}`);
  process.exit(1);
}
if (warnings > 0) {
  console.log(`⚠ Всё работоспособно, но есть предупреждения: ${warnings}`);
} else {
  console.log('✓ Всё в порядке');
}
if (!wantAndroid) {
  console.log('  · Android-тулчейн: node scripts/check-env.js --android');
}
