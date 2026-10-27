/**
 * Собирает автономную страницу прослушивания звуков: было / стало.
 *
 * Запуск:
 *   node scripts/sfx-ab.js --before <папка-с-прежними-wav> [--out <файл.html>]
 *
 * Зачем: у агента нет слуха, «стало мягче» надо подтвердить ушами владельца.
 * Страница self-contained — WAV вшиты в base64, открывается двойным кликом,
 * работает без сервера и без сети. Рядом с каждым звуком — замеры
 * (`scripts/analyze-sfx.js`): доминанта, центроид, атака, доля >2 кГц.
 *
 * Кнопки «как в игре» проигрывают файл через Web Audio с ТЕМИ ЖЕ параметрами,
 * что в `SOUND_PARAMS` (src/utils/audioEngine.ts): gain и playbackRate.
 * Кнопки «файл 1/1» — без правок кода, только сам файл.
 *
 * Важно: у звука может меняться и файл, и gain. Поэтому у записи есть
 * `before` с СОБСТВЕННЫМИ gain/rate — иначе для правки «только громкость»
 * сравнение «было/стало» показывало бы одно и то же.
 */
const fs = require('fs');
const path = require('path');
const { analyze, verdict } = require('./analyze-sfx');

const ROOT = path.join(__dirname, '..', 'assets', 'sounds');

/**
 * Должно совпадать с SOUND_PARAMS в src/utils/audioEngine.ts.
 * Дублирование осознанное: скрипт не тянет TS-модуль. Если числа разойдутся,
 * страница начнёт врать — сверять при правке таблицы.
 *
 * `file` / `volume` / `rate` — как звучит СЕЙЧАС.
 * `before` — как звучал раньше (файл и его параметры). Нет `before` — звук
 * не трогали, и это видно по карточке.
 */
const ENTRIES = [
  {
    key: 'click',
    file: 'click_v4.wav',
    title: 'Клик — 77 вызовов, все экраны («клац», 5 % громкости)',
    volume: 0.05,
    rate: 1,
    before: { file: 'click_v2.wav', volume: 0.43, rate: 1 },
    // «а если не слышно» — бриф разрешает 0.07–0.08; 0.08 = −22 dB от файла
    alt: [{ label: '0.08 · если 0.05 не слышно', volume: 0.08, rate: 1 }],
  },
  {
    key: 'star',
    file: 'star_v2.wav',
    title: 'Звезда — награды (только −20 %)',
    volume: 0.472,
    rate: 1,
    before: { file: 'star_v2.wav', volume: 0.59, rate: 1 },
  },
  {
    key: 'wrong',
    file: 'wrong_v3.wav',
    title: 'Wrong — ошибка (только −20 %)',
    volume: 0.4,
    rate: 1,
    before: { file: 'wrong_v3.wav', volume: 0.5, rate: 1 },
  },
  {
    key: 'pop',
    file: 'pop.wav',
    title: 'Поп — лопание, match3 / syllables (только −20 %)',
    volume: 0.336,
    rate: 0.92,
    before: { file: 'pop.wav', volume: 0.42, rate: 0.92 },
  },
  {
    key: 'correct',
    file: 'correct.wav',
    title: 'Correct — верный ответ (только −20 %)',
    volume: 0.476,
    rate: 0.96,
    before: { file: 'correct.wav', volume: 0.595, rate: 0.96 },
  },
  {
    key: 'win',
    file: 'win.wav',
    title: 'Win — победа (только −20 %)',
    volume: 0.64,
    rate: 1,
    before: { file: 'win.wav', volume: 0.8, rate: 1 },
  },
  {
    key: 'bonk',
    file: 'bonk.wav',
    title: 'Bonk — удар о стену, snake (только −20 %)',
    volume: 0.52,
    rate: 1,
    before: { file: 'bonk.wav', volume: 0.65, rate: 1 },
  },
];

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const beforeDir = arg('before', null);
const outFile = arg('out', path.join(__dirname, '..', 'sfx-ab.html'));

function metricCells(r) {
  if (!r) return '<td colspan="5" class="muted">нет файла</td>';
  const v = verdict(r);
  const cls = v === 'ПИСКЛЯВЫЙ' ? 'bad' : v === 'чуть резкий' ? 'warn' : 'ok';
  return (
    `<td>${r.dominantHz} Hz</td><td>${r.centroidHz} Hz</td><td>${r.attackMs} ms</td>` +
    `<td>${r.highPct.toFixed(1)} %</td><td class="${cls}">${v}</td>`
  );
}

function gainLabel(g) {
  return `gain ${g} (${(20 * Math.log10(g)).toFixed(1)} dB)`;
}

const cards = [];
const data = [];

for (const entry of ENTRIES) {
  const afterFile = path.join(ROOT, entry.file);
  if (!fs.existsSync(afterFile)) continue;

  const beforeSpec = entry.before || null;
  const beforeFile = beforeSpec && beforeDir ? path.join(beforeDir, beforeSpec.file) : null;
  const hasBefore = !!(beforeFile && fs.existsSync(beforeFile));
  const id = entry.key;

  const afterM = analyze(afterFile);
  const beforeM = hasBefore ? analyze(beforeFile) : null;

  const beforeButtons = hasBefore
    ? `<button data-src="b-${id}" data-gain="${beforeSpec.volume}" data-rate="${beforeSpec.rate}">
         было · как в игре</button>
       <button data-src="b-${id}" data-gain="1" data-rate="1">было · файл 1/1</button>`
    : '';

  const afterButtons = `
      <button class="primary" data-src="a-${id}" data-gain="${entry.volume}" data-rate="${entry.rate}">
        ▶ стало · как в игре</button>
      <button data-src="a-${id}" data-gain="1" data-rate="1">стало · файл 1/1</button>
      ${(entry.alt || [])
        .map(
          (v) =>
            `<button data-src="a-${id}" data-gain="${v.volume}" data-rate="${v.rate}">${v.label}</button>`
        )
        .join('')}`;

  const paramsLine = hasBefore
    ? `было: <b>${beforeSpec.file}</b> · ${gainLabel(beforeSpec.volume)} · rate ${beforeSpec.rate}
       <br>стало: <b>${entry.file}</b> · ${gainLabel(entry.volume)} · rate ${entry.rate}`
    : `<b>${entry.file}</b> · ${gainLabel(entry.volume)} · rate ${entry.rate}`;

  cards.push(`
  <section class="card">
    <h2>${entry.title}</h2>
    <div class="params">${paramsLine}</div>
    <table>
      <thead><tr><th></th><th>доминанта</th><th>центроид</th><th>атака</th><th>&gt;2 кГц</th><th>вердикт</th></tr></thead>
      <tbody>
        <tr><th>было</th>${metricCells(beforeM)}</tr>
        <tr><th>стало</th>${metricCells(afterM)}</tr>
      </tbody>
    </table>
    <div class="buttons">${beforeButtons}${afterButtons}</div>
  </section>`);

  if (hasBefore) {
    data.push(`__b[${JSON.stringify(`b-${id}`)}]=${JSON.stringify(fs.readFileSync(beforeFile).toString('base64'))};`);
  }
  data.push(`__b[${JSON.stringify(`a-${id}`)}]=${JSON.stringify(fs.readFileSync(afterFile).toString('base64'))};`);
}

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AlphabetKids — звуки было/стало</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; padding:24px; font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;
         background:#1a1430; color:#f2eefc; }
  h1 { font-size:20px; margin:0 0 6px; }
  .lead { color:#b9aee0; margin:0 0 20px; max-width:82ch; }
  .lead code { background:#2e2455; padding:1px 5px; border-radius:4px; }
  .grid { display:grid; gap:14px; grid-template-columns:repeat(auto-fill,minmax(440px,1fr)); }
  .card { background:#241c42; border:1px solid #3a2f66; border-radius:14px; padding:14px 16px; }
  h2 { font-size:15px; margin:0 0 4px; }
  .params { color:#a99bd6; font-size:12px; margin-bottom:10px; }
  table { width:100%; border-collapse:collapse; font-size:12px; margin-bottom:12px; }
  th,td { text-align:left; padding:3px 6px 3px 0; }
  thead th { color:#8f80c4; font-weight:500; font-size:11px; }
  tbody th { color:#c9bff0; font-weight:500; width:52px; }
  .ok { color:#7ee0a8; } .warn { color:#ffd166; } .bad { color:#ff7b8a; }
  .muted { color:#6d6099; }
  .buttons { display:flex; gap:8px; flex-wrap:wrap; }
  button { font:inherit; font-size:13px; padding:9px 14px; min-height:40px; border-radius:10px;
           border:1px solid #4a3d80; background:#2e2455; color:#e8e1ff; cursor:pointer; }
  button:hover { background:#382b66; }
  button:active { transform:scale(.98); }
  button.primary { background:#6b4bd6; border-color:#8a6ff0; font-weight:600; }
</style></head>
<body>
  <h1>AlphabetKids — звуки: было / стало</h1>
  <p class="lead">Кнопка <b>«как в игре»</b> играет файл с теми же gain и playbackRate, что в
  <code>SOUND_PARAMS</code>. «файл 1/1» — без правок кода, только сам файл.
  Слушать в наушниках на привычной громкости: сравнивать надо <i>резкость и уместность</i>,
  а не громкость. У клика в этой итерации сменился и файл, и gain (5 %); у остальных —
  только gain (×0.8), файлы те же, поэтому «было» и «стало · файл 1/1» звучат одинаково.</p>
  <div class="grid">${cards.join('')}</div>
  <script>var __b = {};${data.join('')}
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var cache = {};
    function b64ToBuf(s) {
      var bin = atob(s), len = bin.length, bytes = new Uint8Array(len);
      for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    }
    function getBuf(id) {
      if (!cache[id]) cache[id] = ctx.decodeAudioData(b64ToBuf(__b[id]));
      return cache[id];
    }
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-src]');
      if (!btn) return;
      if (ctx.state === 'suspended') ctx.resume();
      getBuf(btn.dataset.src).then(function (buf) {
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = Number(btn.dataset.rate);
        var gain = ctx.createGain();
        gain.gain.value = Number(btn.dataset.gain);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      });
    });
  </script>
</body></html>`;

fs.writeFileSync(outFile, html);
console.log(`✓ ${path.relative(process.cwd(), outFile)} — ${(html.length / 1024).toFixed(0)} КБ`);
if (!beforeDir) console.log('  (без --before: колонка «было» пустая)');
