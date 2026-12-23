/**
 * Генерация детской картинки для приложения через Cloud.ru Foundation Models
 * (google/gemini-3.1-flash-lite-image) → JPEG от модели → WebP 1024×1024
 * (ffmpeg libwebp q82) → сохранение в assets.
 *
 * Ключ берётся из CLOUD_RU_API_KEY в корневом .env.
 *
 * Пример:
 *   node scripts/generate-image.mjs moloko "прозрачный стеклянный стакан, доверху наполненный белым молоком"
 *   node scripts/generate-image.mjs parusnik "деревянный парусник с белым парусом" --out assets/images/words/parusnik.webp
 *
 * Флаги:
 *   --out <path>     куда сохранить webp (по умолчанию assets/images/words/<name>.webp)
 *   --prompt-file <path>  готовый промт целиком (стиль не добавляется)
 *   --aspect <ratio> пропорции (по умолчанию 1:1)
 *   --size <px>      сторона квадрата (по умолчанию 1024)
 *   --w <px> --h <px> ширина и высота итогового webp (по умолчанию size×size)
 *   --quality <n>    качество webp (по умолчанию 82)
 *   --raw <path>     сохранить исходный JPEG от модели
 *   --scene          сюжетная сценка (несколько объектов/персонажей) вместо одного объекта
 *   --people         разрешить людей/персонажей (по умолчанию «без людей»)
 *   --stamp          чёрно-белая картинка-раскраска «как печать» (контуры на белом фоне)
 *   --stamp-text     в штампе можно крупные буквы/цифры по заданию (обводка, слоги)
 *   --stamp-style <name>  стиль штампа: bold (по умолчанию), cute, book, doodle, minimal, worksheet
 *   --force          перезаписать существующий webp
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const args = process.argv.slice(2);
const positional = [];
const flags = {};
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a.startsWith('--')) {
    const next = args[i + 1];
    if (next && !next.startsWith('--')) {
      flags[a.slice(2)] = next;
      i += 1;
    } else {
      flags[a.slice(2)] = true;
    }
  } else {
    positional.push(a);
  }
}

const name = positional[0];
if (!name) {
  console.error('Укажите имя файла без расширения: node scripts/generate-image.mjs <name> "<описание>"');
  process.exit(1);
}

const envPath = path.join(root, '.env');
const envText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const keyMatch = envText.match(/^\s*CLOUD_RU_API_KEY\s*=\s*(.+?)\s*$/m);
const apiKey = keyMatch ? keyMatch[1].replace(/^['"]|['"]$/g, '') : process.env.CLOUD_RU_API_KEY;
if (!apiKey) {
  console.error('CLOUD_RU_API_KEY не найден в .env или окружении');
  process.exit(1);
}

const outPath = path.resolve(root, flags.out || path.join('assets', 'images', 'words', `${name}.webp`));
if (fs.existsSync(outPath) && !flags.force) {
  console.error(`Файл уже существует: ${outPath} (добавьте --force для перезаписи)`);
  process.exit(1);
}

const styleTail =
  'Мягкие пастельные цвета, акварельная текстура, тонкий коричневый контур, добрый и яркий детский стиль. ' +
  `Без текста, без надписей, без рамки${flags.people ? '.' : ', без людей.'}`;
const baseStyle = flags.scene
  ? 'Детская книжная иллюстрация для обучающей игры для детей 2–7 лет. ' +
    'Небольшая цельная сюжетная сценка по центру кадра, единая композиция, ' +
    'однотонный светлый тёплый кремовый фон по краям, без лишних предметов. ' +
    styleTail
  : 'Детская книжная иллюстрация для обучающей игры для детей 2–7 лет. ' +
    'Один крупный объект по центру кадра, занимает около 75% высоты, единая композиция, ' +
    'однотонный светлый тёплый кремовый фон без сцены и без других предметов. ' +
    styleTail;
const STAMP_STYLES = {
  bold: 'Толстые чёткие чёрные контуры, крупные простые замкнутые формы, объект по центру кадра и занимает около 80% кадра.',
  cute: 'Каваи-стиль: милые персонажи с большими круглыми глазами и пухлыми округлыми формами, толстый чёткий контур, чистый белый фон, объект по центру кадра и занимает около 80% кадра.',
  book: 'Стиль детской книжки-раскраски: аккуратные контуры средней толщины, больше милых деталей и декоративных элементов, чистый белый фон, объект по центру кадра и занимает около 80% кадра.',
  doodle: 'Стиль дудл-скетча: живые линии от руки, слегка небрежные, крупные простые значки и завитушки, короткая штриховка или точки допустимы, чистый белый фон, объект по центру кадра и занимает около 80% кадра.',
  minimal: 'Минималистичный геометрический стиль: очень простые чистые формы, мало линий, много белого пространства, одинаковая толщина контура, объект по центру кадра и занимает около 70% кадра.',
  worksheet: 'Стиль школьного рабочего листа: аккуратные ровные чёткие контуры, крупные понятные элементы, много места для выполнения задания, чистый белый фон, объект по центру кадра и занимает около 80% кадра.',
};
const stampVariant = typeof flags['stamp-style'] === 'string' && STAMP_STYLES[flags['stamp-style']]
  ? flags['stamp-style']
  : 'bold';
const stampStyle =
  'Чёрно-белая раскраска-штамп для печати на листе А4 для детей 2–7 лет: ' +
  'только чёрные контуры на чистом белом фоне, без цветной заливки, ' +
  'без серых теней и градиентов, без рамки. ' +
  (flags['stamp-text']
    ? 'Без лишнего мелкого текста и подписей; если в задании названы буквы или цифры — рисуй их крупными печатными контурами. '
    : 'Без текста, без надписей, без букв и цифр. ') +
  STAMP_STYLES[stampVariant] + ' ';

let prompt;
if (flags['prompt-file']) {
  prompt = fs.readFileSync(path.resolve(root, flags['prompt-file']), 'utf8').trim();
} else {
  const subject = positional.slice(1).join(' ').trim();
  if (!subject) {
    console.error('Укажите описание объекта или --prompt-file');
    process.exit(1);
  }
  prompt = flags.stamp ? `${stampStyle}${subject}.` : `${baseStyle} ${subject}.`;
}

const aspect = typeof flags.aspect === 'string' ? flags.aspect : '1:1';
const size = Number(flags.size) || 1024;
const outW = Number(flags.w) || size;
const outH = Number(flags.h) || size;
const padColor = flags.stamp ? '0xFFFFFF' : '0xFDF6EC';
const quality = Number(flags.quality) || 82;

const body = {
  model: 'google/gemini-3.1-flash-lite-image',
  max_tokens: 2500,
  temperature: 0.5,
  image_config: { aspect_ratio: aspect },
  messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
};

console.log(`Генерирую «${name}»...`);
// POST через Python/urllib: Node fetch на этом хосте периодически ловит
// ConnectTimeout при исходящем POST, urllib работает стабильно.
const reqTmp = path.join(os.tmpdir(), `alphabetkids-req-${process.pid}-${Date.now()}.json`);
const respTmp = path.join(os.tmpdir(), `alphabetkids-resp-${process.pid}-${Date.now()}.json`);
fs.writeFileSync(reqTmp, JSON.stringify(body), 'utf8');
let postOk = false;
for (let attempt = 1; attempt <= 3; attempt += 1) {
  const pyRes = spawnSync(
    'python',
    [path.join(root, 'scripts', 'cloudru-post.py'), reqTmp, respTmp],
    { stdio: 'inherit', env: { ...process.env, CLOUD_RU_API_KEY: apiKey } },
  );
  if (pyRes.status === 0) {
    postOk = true;
    break;
  }
  console.warn(`POST не прошёл (попытка ${attempt}/3, код ${pyRes.status})`);
  await new Promise((r) => setTimeout(r, 1500 * attempt));
}
const text = fs.existsSync(respTmp) ? fs.readFileSync(respTmp, 'utf8') : '';
fs.rmSync(reqTmp, { force: true });
fs.rmSync(respTmp, { force: true });
if (!postOk) {
  console.error(`HTTP-запрос не удался: ${text.slice(0, 1000)}`);
  process.exit(1);
}
const data = JSON.parse(text);
const imgUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url || '';
const m = /^data:([^;]+);base64,(.+)$/.exec(imgUrl);
if (!m) {
  console.error('Модель не вернула изображение:', String(data.choices?.[0]?.message?.content || '').slice(0, 500));
  process.exit(1);
}

const rawPath = flags.raw
  ? path.resolve(root, flags.raw)
  : path.join(os.tmpdir(), `alphabetkids-${name}-${Date.now()}.jpg`);
fs.mkdirSync(path.dirname(rawPath), { recursive: true });
fs.writeFileSync(rawPath, Buffer.from(m[2], 'base64'));

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const vf =
  `scale=${outW}:${outH}:force_original_aspect_ratio=decrease:flags=lanczos,` +
  `pad=${outW}:${outH}:(ow-iw)/2:(oh-ih)/2:color=${padColor}`;
const ff = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-v',
    'error',
    '-i',
    rawPath,
    '-vf',
    vf,
    '-c:v',
    'libwebp',
    '-quality',
    String(quality),
    '-compression_level',
    '6',
    '-preset',
    'picture',
    '-map_metadata',
    '-1',
    outPath,
  ],
  { stdio: 'inherit' },
);
if (!flags.raw) fs.rmSync(rawPath, { force: true });
if (ff.status !== 0) {
  console.error('ffmpeg не смог конвертировать изображение');
  process.exit(ff.status || 1);
}

const st = fs.statSync(outPath);
console.log(`Готово: ${path.relative(root, outPath)} (${st.size} Б, ${outW}×${outH}, webp q${quality})`);
