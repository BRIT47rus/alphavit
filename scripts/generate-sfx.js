/**
 * Генератор коротких игровых звуков для AlphabetKids.
 *
 * Запуск:  node scripts/generate-sfx.js
 * Результат: assets/sounds/*.wav (7 файлов)
 *
 * Звуки синтезированы (синусы + шум + огибающие), без внешних зависимостей.
 * Их можно в любой момент заменить «настоящими» файлами с теми же именами —
 * audioEngine подхватит их автоматически.
 */
const fs = require('fs');
const path = require('path');

const SR = 44100;
const ROOT = path.join(__dirname, '..', 'assets', 'sounds');

/** Буфер нужной длительности (секунды) */
function buffer(seconds) {
  return new Float32Array(Math.ceil(SR * seconds));
}

/** Плавная огибающая: атака → спад (косинус) */
function envelope(t, dur, attack = 0.006, release = 0.12) {
  if (t < 0 || t > dur) return 0;
  const a = attack > 0 ? Math.min(1, t / attack) : 1;
  const r = release > 0 ? Math.min(1, (dur - t) / release) : 1;
  return a * (0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, r))));
}

/**
 * Добавить тон.
 * opts: { freq, to (глиссандо), start, dur, gain, attack, release, harmonics, vibrato }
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
    const e = envelope(t, dur, attack, release);

    let s = 0;
    for (let h = 0; h < harmonics.length; h++) {
      s += harmonics[h] * Math.sin(phase * (h + 1));
    }
    buf[i] += gain * e * s;
  }
}

/** Добавить шумовой всплеск (для «поп», «клик») */
function addNoise(buf, { start = 0, dur, gain = 0.2, release = 0.05 }) {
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
    const e = envelope(t, dur, 0.001, release);
    // лёгкий low-pass, чтобы «поп» не шипел
    prev = prev * 0.6 + rand() * 0.4;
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

// click: игровой клик
sounds['click'] = () => {
  const b = buffer(0.1);
  addTone(b, { freq: 1400, to: 900, dur: 0.075, gain: 0.6, attack: 0.001, release: 0.05, harmonics: [1, 0.35] });
  addNoise(b, { dur: 0.015, gain: 0.1, release: 0.01 });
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

// wrong: нисходящий мягкий «бвуп»
sounds['wrong'] = () => {
  const b = buffer(0.42);
  addTone(b, { freq: 260, to: 150, dur: 0.38, gain: 0.45, release: 0.18, harmonics: [1, 0.6, 0.25], vibrato: 0.02 });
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

// star: короткий «дзынь» за звезду
sounds['star'] = () => {
  const b = buffer(0.4);
  addTone(b, { freq: 1568, to: 2093, dur: 0.3, gain: 0.35, release: 0.24, harmonics: [1, 0.4] });
  addTone(b, { freq: 2637, start: 0.03, dur: 0.22, gain: 0.12, release: 0.18 });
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
