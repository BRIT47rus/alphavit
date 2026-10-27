/**
 * Спектральный анализ игровых звуков (assets/sounds/*.wav).
 *
 * Запуск:  node scripts/analyze-sfx.js [файл.wav ...]
 * Без аргументов — все WAV из assets/sounds.
 *
 * Зачем: «писклявость» для детского слуха — это не субъективное ощущение,
 * а измеримая вещь. Уши 2–7 лет чувствительны к 2–5 кГц (резонанс слухового
 * канала ребёнка), поэтому звук с большой долей энергии выше 2 кГц и высоким
 * спектральным центроидом «колет». Скрипт считает ровно это:
 *
 *   • длительность, пик, RMS (общая громкость);
 *   • доминирующую частоту (пик спектра);
 *   • спектральный центроид — «центр тяжести» спектра, Гц;
 *   • доли энергии по полосам: <500, 500–2k, 2k–4k, 4k–8k, >8k;
 *   • rolloff85 — частота, ниже которой лежит 85 % энергии.
 *
 * Ориентиры (по опыту детского аудио):
 *   центроид < 1500 Гц и energy2k+ < 15 %  → мягкий звук;
 *   центроид 1500–2500 Гц или energy2k+ 15–35 % → «чуть резкий»;
 *   центроид > 2500 Гц или energy2k+ > 35 % → «писклявый».
 *
 * Без внешних зависимостей: WAV читается вручную, FFT — radix-2 на месте.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'assets', 'sounds');

/** Чтение 16-bit PCM WAV (моно/стерео, любой SR). */
function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`${file}: не WAV`);
  }

  let pos = 12;
  let fmt = null;
  let data = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') {
      fmt = {
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bits: buf.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      data = { start: body, size: Math.min(size, buf.length - body) };
    }
    pos = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error(`${file}: нет fmt/data`);
  if (fmt.bits !== 16) throw new Error(`${file}: ожидался 16-bit PCM, получено ${fmt.bits}`);

  const frames = Math.floor(data.size / (2 * fmt.channels));
  const mono = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c++) {
      sum += buf.readInt16LE(data.start + (i * fmt.channels + c) * 2) / 32768;
    }
    mono[i] = sum / fmt.channels;
  }
  return { samples: mono, sampleRate: fmt.sampleRate, channels: fmt.channels };
}

/** Итеративная radix-2 FFT на месте. re/im — массивы длины 2^n. */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

/**
 * Спектр одного кадра + его центроид.
 * Кадр короткий (1024 = 23 мс): для кликов важен именно ОНСЕТ —
 * первое касание уха, а не усреднённая картина за 100 мс.
 */
function frameSpectrum(samples, sampleRate, start, N = 1024) {
  const half = N / 2;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const idx = start + i;
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
    re[i] = (idx < samples.length ? samples[idx] : 0) * w;
  }
  fft(re, im);
  const mag = new Float64Array(half);
  for (let k = 0; k < half; k++) mag[k] = Math.hypot(re[k], im[k]);

  let total = 0;
  let weighted = 0;
  for (let k = 1; k < half; k++) {
    const e = mag[k] * mag[k];
    total += e;
    weighted += e * (k * sampleRate) / N;
  }
  return { mag, binHz: sampleRate / N, centroid: total > 0 ? weighted / total : 0 };
}

/**
 * A-взвешивание — кривая чувствительности уха (IEC 61672).
 * Показывает, насколько звук «резче», чем его сырая энергия:
 * у мягкого басового «бупа» поправка около 0 дБ, у звона 3–4 кГц — +8…+10 дБ.
 */
function aWeightDb(hz) {
  const f2 = hz * hz;
  const num = 12194 * 12194 * f2 * f2;
  const den =
    (f2 + 20.6 * 20.6) *
    Math.sqrt((f2 + 107.7 * 107.7) * (f2 + 737.9 * 737.9)) *
    (f2 + 12194 * 12194);
  return 20 * Math.log10(num / den) + 2.0;
}

/** Усреднённый по кадрам амплитудный спектр (окно Ханна, 4096). */
function averageSpectrum(samples, sampleRate) {
  const N = 4096;
  const half = N / 2;
  const acc = new Float64Array(half);
  const hop = Math.max(1, Math.floor(N / 4));
  const frames = Math.max(1, Math.floor((samples.length - N) / hop) + 1);
  const window = new Float64Array(N);
  for (let i = 0; i < N; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));

  for (let f = 0; f < frames; f++) {
    const start = f * hop;
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const idx = start + i;
      re[i] = (idx < samples.length ? samples[idx] : 0) * window[i];
    }
    fft(re, im);
    for (let k = 0; k < half; k++) acc[k] += Math.hypot(re[k], im[k]);
  }
  for (let k = 0; k < half; k++) acc[k] /= frames;
  return { mag: acc, binHz: sampleRate / N };
}

function analyze(file) {
  const { samples, sampleRate, channels } = readWav(file);

  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples.length));

  const { mag, binHz } = averageSpectrum(samples, sampleRate);

  // Спектральный центроид и распределение энергии по полосам
  const bands = [
    [0, 500],
    [500, 2000],
    [2000, 4000],
    [4000, 8000],
    [8000, sampleRate / 2],
  ];
  const bandEnergy = bands.map(() => 0);
  let total = 0;
  let weighted = 0;
  let domBin = 1;
  for (let k = 1; k < mag.length; k++) {
    const hz = k * binHz;
    const e = mag[k] * mag[k];
    total += e;
    weighted += e * hz;
    if (mag[k] > mag[domBin]) domBin = k;
    for (let b = 0; b < bands.length; b++) {
      if (hz >= bands[b][0] && hz < bands[b][1]) {
        bandEnergy[b] += e;
        break;
      }
    }
  }
  const centroid = total > 0 ? weighted / total : 0;

  // rolloff 85 %
  let run = 0;
  let rolloff = 0;
  for (let k = 1; k < mag.length; k++) {
    run += mag[k] * mag[k];
    if (run >= total * 0.85) {
      rolloff = k * binHz;
      break;
    }
  }

  // Онсет: первые 25 мс — именно они «щиплют» ухо.
  const onset = frameSpectrum(samples, sampleRate, 0);

  // Самое «яркое» окно 23 мс за весь звук (для длинных — пик резкости).
  let maxFrameCentroid = 0;
  let maxFrameEnergy = 0;
  for (let start = 0; start < samples.length; start += 512) {
    const fr = frameSpectrum(samples, sampleRate, start);
    let e = 0;
    for (let k = 1; k < fr.mag.length; k++) e += fr.mag[k] * fr.mag[k];
    if (e > maxFrameEnergy * 0.05) {
      maxFrameCentroid = Math.max(maxFrameCentroid, fr.centroid);
    }
    maxFrameEnergy = Math.max(maxFrameEnergy, e);
  }

  // A-взвешенная громкость: насколько звук «резче» своей сырой энергии.
  let rawE = 0;
  let aE = 0;
  for (let k = 1; k < mag.length; k++) {
    const hz = k * binHz;
    const e = mag[k] * mag[k];
    rawE += e;
    aE += e * Math.pow(10, aWeightDb(hz) / 10);
  }
  const aWeightOffsetDb = 10 * Math.log10(aE / (rawE || 1e-12));

  // Атака: время от начала до 90 % пика по сглаженной огибающей.
  // «Мягкая атака» из брифа (10–25 мс) — это именно эта величина:
  // чем она меньше, тем резче «щёлк» по ушам.
  //
  // Пик ищется в ПЕРВЫХ 60 мс: у двухнотных звуков (star/wrong) вторая нота
  // входит на 85–100 мс, и «атака» по всему файлу показывала 100+ мс — это был
  // момент наложения нот, а не атака. Атака — свойство ПЕРВОГО касания.
  const env = new Float32Array(samples.length);
  let smooth = 0;
  for (let i = 0; i < samples.length; i++) {
    smooth += (Math.abs(samples[i]) - smooth) * 0.02;
    env[i] = smooth;
  }
  const attackWindow = Math.min(samples.length, Math.round(0.06 * sampleRate));
  let envPeak = 0;
  for (let i = 0; i < attackWindow; i++) envPeak = Math.max(envPeak, env[i]);
  let attackSamples = 0;
  for (let i = 0; i < attackWindow; i++) {
    if (env[i] >= envPeak * 0.9) {
      attackSamples = i;
      break;
    }
  }
  const attackMs = Math.round((attackSamples / sampleRate) * 1000);

  return {
    name: path.basename(file),
    durationMs: Math.round((samples.length / sampleRate) * 1000),
    sampleRate,
    channels,
    peakDb: 20 * Math.log10(Math.max(peak, 1e-9)),
    rmsDb: 20 * Math.log10(Math.max(rms, 1e-9)),
    dominantHz: Math.round(domBin * binHz),
    centroidHz: Math.round(centroid),
    onsetHz: Math.round(onset.centroid),
    maxFrameHz: Math.round(maxFrameCentroid),
    aOffsetDb: Math.round(aWeightOffsetDb * 10) / 10,
    attackMs,
    rolloff85Hz: Math.round(rolloff),
    bandPct: bandEnergy.map((e) => (total > 0 ? Math.round((e / total) * 1000) / 10 : 0)),
    highPct: bandEnergy.slice(2).reduce((a, b) => a + b, 0) / (total || 1) * 100,
    /** Оценка воспринимаемой громкости: RMS + A-взвешивание. */
    loudnessDb: Math.round((20 * Math.log10(Math.max(rms, 1e-9)) + aWeightOffsetDb) * 10) / 10,
  };
}

function verdict(r) {
  const high = Math.round(r.highPct * 10) / 10;
  // Для коротких звуков решает онсет: клик «щиплет» первым касанием.
  const onset = r.durationMs <= 250 ? r.onsetHz : r.centroidHz;
  if (onset > 2000 || high > 35 || r.aOffsetDb > 4) return 'ПИСКЛЯВЫЙ';
  if (onset > 1200 || high > 15 || r.aOffsetDb > 2) return 'чуть резкий';
  return 'норм';
}

const args = process.argv.slice(2);

function main() {
  const files = args.length
    ? args.map((f) => path.resolve(f))
    : fs.readdirSync(ROOT).filter((f) => f.toLowerCase().endsWith('.wav')).map((f) => path.join(ROOT, f));

  console.log(
    ['файл', 'длит', 'атака', 'доминанта', 'центроид', 'A-сдвиг', 'громк.', '>2кГц', 'вердикт'].join('\t'),
  );
  const rows = [];
  for (const file of files) {
    const r = analyze(file);
    rows.push(r);
    console.log(
      [
        r.name,
        `${r.durationMs}ms`,
        `${r.attackMs}ms`,
        `${r.dominantHz}Hz`,
        `${r.centroidHz}Hz`,
        `${r.aOffsetDb > 0 ? '+' : ''}${r.aOffsetDb}dB`,
        `${r.loudnessDb}dB`,
        `${r.highPct.toFixed(1)}%`,
        verdict(r),
      ].join('\t'),
    );
  }
  console.log('\nПолосы, % энергии: <500 | 500–2k | 2k–4k | 4k–8k | >8k');
  for (const r of rows) {
    console.log(`${r.name}\t${r.bandPct.map((p) => p.toFixed(1)).join(' | ')}`);
  }
  return rows;
}

module.exports = { readWav, analyze, verdict, aWeightDb };

if (require.main === module) main();

