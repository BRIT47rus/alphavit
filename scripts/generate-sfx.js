/**
 * Генератор коротких игровых звуков для AlphabetKids.
 *
 * Запуск:  node scripts/generate-sfx.js
 * Результат: assets/sounds/*.wav (7 файлов)
 *
 * Звуки синтезированы (синусы + шум + огибающие), без внешних зависимостей.
 * Их можно в любой момент заменить «настоящими» файлами с теми же именами —
 * audioEngine подхватит их автоматически.
 *
 * ── ТЕМБР ДЛЯ ДЕТСКОГО СЛУХА (правка 2026-10-27) ──────────────
 * У ребёнка 2–7 лет слуховой канал резонирует в 2–5 кГц, поэтому «писк» —
 * это измеримая доля энергии выше 2 кГц, а не вкусовщина. Замеры —
 * `node scripts/analyze-sfx.js`, разбор — SOUNDS_AUDIT.md.
 *
 * Здесь правится ТОЛЬКО тембр (высота тонов и гармоники). Громкость
 * НЕ трогается: normalize() держит пик 0.85 у всех файлов одинаково,
 * а приглушение для детского слуха живёт в коде (SOUND_PARAMS
 * в src/utils/audioEngine.ts). Так приглушение не применяется дважды
 * и не «уплывает» при перегенерации файлов.
 *
 *   click  — было 1400→900 Гц с обертоном 2800→1800 Гц. Это «тик», который
 *            щиплет. Стало 1175→755 Гц (−3 полутона), обертон приглушён
 *            0.35 → 0.22, шумовой всплеск 0.1 → 0.07.
 *   star   — было 1568→2093 Гц + отдельный тон 2637 Гц (доминанта 2638 Гц,
 *            28.8 % энергии выше 2 кГц — худший файл). Стало 1175→1568 Гц
 *            (−5 полутонов), верхний тон 2637 → 1976 Гц и тише (0.12 → 0.09).
 *   pop / correct / win / wrong / bonk — не тронуты: по замерам нормальные.
 * ─────────────────────────────────────────────────────────────
 */
const fs = require('fs');
const path = require('path');

const SR = 44100;
const ROOT = path.join(__dirname, '..', 'assets', 'sounds');

/** Буфер нужной длительности (секунды) */
function buffer(seconds) {
  return new Float32Array(Math.ceil(SR * seconds));
}

/**
 * Плавная огибающая: атака → спад (косинус).
 *
 * `smoothAttack` включает косинусную атаку вместо линейной. Линейный подъём
 * имеет излом в конце атаки — на слух это едва заметная «ступенька», которая
 * добавляет ВЧ-грязи именно там, где для новых мягких звуков нужна чистота.
 * По умолчанию выключено: старые звуки (win/correct/pop/bonk) должны
 * оставаться байт-в-байт прежними.
 */
function envelope(t, dur, attack = 0.006, release = 0.12, smoothAttack = false) {
  if (t < 0 || t > dur) return 0;
  const a = attack > 0
    ? (smoothAttack
        ? 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / attack))
        : Math.min(1, t / attack))
    : 1;
  const r = release > 0 ? Math.min(1, (dur - t) / release) : 1;
  return a * (0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, r))));
}

/**
 * Добавить тон.
 * opts: { freq, to (глиссандо), start, dur, gain, attack, release,
 *         harmonics, vibrato, smoothAttack }
 */
function addTone(buf, opts) {
  const {
    freq,
    to = null,
    start = 0,
    dur,
    gain = 0.5,
    attack = 0.006,
    release = 0.12,
    harmonics = [1],
    vibrato = 0,
    vibratoHz = 6,
    smoothAttack = false,
  } = opts;

  const from = Math.max(20, freq);
  const target = to != null ? Math.max(20, to) : from;
  const i0 = Math.max(0, Math.floor(start * SR));
  const i1 = Math.min(buf.length, Math.floor((start + dur) * SR));
  let phase = 0;

  for (let i = i0; i < i1; i++) {
    const t = (i - i0) / SR;
    const progress = dur > 0 ? t / dur : 1;
    let f = from * Math.pow(target / from, progress); // лог-глиссандо
    if (vibrato > 0) f *= 1 + vibrato * Math.sin(2 * Math.PI * vibratoHz * t);

    phase += (2 * Math.PI * f) / SR;
    const e = envelope(t, dur, attack, release, smoothAttack);

    let s = 0;
    for (let h = 0; h < harmonics.length; h++) {
      s += harmonics[h] * Math.sin(phase * (h + 1));
    }
    buf[i] += gain * e * s;
  }
}

/**
 * Добавить шумовой всплеск (для «поп», «клик»).
 *
 * `lp` — коэффициент однополюсного ФНЧ (`y = lp*y + (1-lp)*x`).
 * 0.6 (дефолт) ≈ срез 3.6 кГц — прежнее «шипящее» поведение;
 * 0.9 ≈ 740 Гц, 0.95 ≈ 360 Гц — «фетр», «бумага», без ВЧ.
 */
function addNoise(buf, { start = 0, dur, gain = 0.2, release = 0.05, attack = 0.001, lp = 0.6, smoothAttack = false }) {
  const i0 = Math.max(0, Math.floor(start * SR));
  const i1 = Math.min(buf.length, Math.floor((start + dur) * SR));
  let seed = 123456789;
  const rand = () => {
    // xorshift32 — детерминированный шум
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) / 0xffffffff) * 2 - 1;
  };
  let prev = 0;
  for (let i = i0; i < i1; i++) {
    const t = (i - i0) / SR;
    const e = envelope(t, dur, attack, release, smoothAttack);
    prev = prev * lp + rand() * (1 - lp);
    buf[i] += gain * e * prev;
  }
}

/** Нормализация по пику */
function normalize(buf, peak = 0.85) {
  let max = 0;
  for (let i = 0; i < buf.length; i++) max = Math.max(max, Math.abs(buf[i]));
  if (max === 0) return;
  const k = peak / max;
  for (let i = 0; i < buf.length; i++) buf[i] *= k;
}

/** Float32 → 16-bit PCM WAV */
function writeWav(file, samples) {
  const dataSize = samples.length * 2;
  const out = Buffer.alloc(44 + dataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16); // размер fmt-блока
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28); // byte rate
  out.writeUInt16LE(2, 32); // block align
  out.writeUInt16LE(16, 34); // bits
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
  return out.length;
}

// ─── Звуки ───────────────────────────────────────────────

const sounds = {};

// click_v4: «механический клац» — ноготь по пластиковому корпусу.
// Цель: доминанта 400–700 Гц, центроид 450–900, >2 кГц <1 %, 40–60 мс.
//
// Чем отличается от click_v2 («бусина по фетру»): у клаца есть ТРАНЗИЕНТ —
// короткий сухой шум удара, а не только тон. Без него любой короткий тон
// читается «тик/дзынь». Но транзиент здесь с ФНЧ 0.82 (≈1.4 кГц): щелчок
// остаётся щелчком, а шипение и «стекло» выше 2 кГц не появляются.
// Тело — 560→500 Гц (пластик «садится» вниз), обертоны 0.25/0.06.
// Громкость сюда НЕ зашита: файл нормализован как все (пик 0.85), а 5 %
// живут в SOUND_PARAMS — иначе при перегенерации приглушение удвоилось бы.
sounds['click_v4'] = () => {
  const b = buffer(0.055);
  addTone(b, {
    freq: 560, to: 500, dur: 0.045, gain: 0.55,
    attack: 0.005, release: 0.032, harmonics: [1, 0.25, 0.06], smoothAttack: true,
  });
  addNoise(b, { dur: 0.022, gain: 0.3, attack: 0.002, release: 0.018, lp: 0.82, smoothAttack: true });
  return b;
};

// correct: восходящее арпеджио C5-E5-G5
sounds['correct'] = () => {
  const b = buffer(0.5);
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((f, i) => {
    addTone(b, {
      freq: f,
      start: i * 0.1,
      dur: 0.34,
      gain: 0.38,
      release: 0.2,
      harmonics: [1, 0.5, 0.2],
    });
  });
  return b;
};

// wrong_v3: «плюх / не туда» — НЕПРЕРЫВНОЕ нисходящее глиссандо 400 → 250 Гц.
// Цель: доминанта 280–450 Гц, центроид 350–550, >2 кГц 0 %, 150–250 мс, атака 15–25 мс.
//
// Почему не двухнотье (ни C5→A4 из брифа, ни прежний A4→F4): две ЧИСТЫЕ ноты
// подряд с паузой — это буквально системный звук «устройство отключено».
// Владелец так и описал прошлую версию. Непрерывный слайд — другая языковая
// единица: это «плюх/бульк» из мультфильмов, а не мелодия из двух шагов.
// Плюс короткий деревянный шум на входе (ФНЧ 0.88 ≈ 900 Гц) — «касание», а не «бип».
// Атака 16 мс косинусная: не бьёт по ушам, но 150 мс звука остаются слышны.
sounds['wrong_v3'] = () => {
  const b = buffer(0.18);
  addTone(b, {
    freq: 400, to: 250, dur: 0.16, gain: 0.5,
    attack: 0.016, release: 0.09, harmonics: [1, 0.3, 0.08], smoothAttack: true,
  });
  addNoise(b, { dur: 0.02, gain: 0.06, attack: 0.008, release: 0.018, lp: 0.88, smoothAttack: true });
  return b;
};

// win: фанфара C5-E5-G5-C6 + искры
sounds['win'] = () => {
  const b = buffer(1.1);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    addTone(b, {
      freq: f,
      start: i * 0.13,
      dur: i === notes.length - 1 ? 0.65 : 0.36,
      gain: 0.32,
      release: i === notes.length - 1 ? 0.45 : 0.2,
      harmonics: [1, 0.45, 0.2],
    });
  });
  // «звёздочки» сверху
  [1568, 2093, 2637].forEach((f, i) => {
    addTone(b, { freq: f, start: 0.42 + i * 0.07, dur: 0.28, gain: 0.12, release: 0.22 });
  });
  return b;
};

// star_v2: «тёплый ксилофон / маримба», две ноты C5 → E5.
// Цель: доминанта 500–800 Гц, центроид 600–1000, >2 кГц <3 %, 250–400 мс.
// Никаких «искр» и высоких тонов (прежние 2637 Гц и были тем «дзынем»).
// Обертоны только 2-й и 3-й, тихие: у второй ноты 3-я гармоника = 1977 Гц,
// поэтому её нет вовсе — иначе снова упираемся в 2 кГц.
// Атака 14 мс: молоточек маримбы, а не удар по стеклу.
sounds['star_v2'] = () => {
  const b = buffer(0.34);
  addTone(b, {
    freq: 523.25, dur: 0.22, gain: 0.34,
    attack: 0.014, release: 0.17, harmonics: [1, 0.2, 0.05], smoothAttack: true,
  });
  addTone(b, {
    freq: 659.25, start: 0.1, dur: 0.22, gain: 0.3,
    attack: 0.014, release: 0.19, harmonics: [1, 0.16], smoothAttack: true,
  });
  return b;
};

// pop: лопание шарика
sounds['pop'] = () => {
  const b = buffer(0.16);
  addNoise(b, { dur: 0.09, gain: 0.5, release: 0.07 });
  addTone(b, { freq: 700, to: 260, dur: 0.09, gain: 0.4, attack: 0.001, release: 0.06 });
  return b;
};

// bonk: глухой удар о стену
sounds['bonk'] = () => {
  const b = buffer(0.22);
  addTone(b, { freq: 180, to: 90, dur: 0.18, gain: 0.7, attack: 0.001, release: 0.12, harmonics: [1, 0.5] });
  addNoise(b, { dur: 0.03, gain: 0.18, release: 0.02 });
  return b;
};

// ─── Рендер ──────────────────────────────────────────────

let total = 0;
for (const [name, make] of Object.entries(sounds)) {
  const samples = make();
  normalize(samples, 0.85);
  const file = path.join(ROOT, `${name}.wav`);
  total += writeWav(file, samples);
  console.log(`✓ ${path.relative(process.cwd(), file)}  ${(samples.length / SR).toFixed(2)}s`);
}
console.log(`\nГотово: ${Object.keys(sounds).length} звуков, ${(total / 1024).toFixed(1)} КБ.`);
