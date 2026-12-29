// Веб-версии «Тянем дорожку» нужны длинные согласные. Обычная
// озвучка в остальных играх и при повторе слога остаётся короткой.
// Точки стыка подобраны на мастер-записях (44,1 кГц) до сжатия.
// Время в секундах одинаково и для декодера 48 кГц.
function take(source: number, start: number, end: number, release: number, durationMs: number) {
  return { source, start: start / 44100, end: end / 44100, release: release / 44100, durationMs };
}

export const sustainedSyllables: Partial<Record<string, ReturnType<typeof take>>> = {
  МА: take(require('../../../assets/audio/dorozhka/ma.mp3'), 17379, 71462, 84319, 2570),
  МО: take(require('../../../assets/audio/dorozhka/mo.mp3'), 17909, 74921, 82996, 2530),
  МИ: take(require('../../../assets/audio/dorozhka/mii.mp3'), 16849, 58090, 70901, 2151),
  НА: take(require('../../../assets/audio/dorozhka/na.mp3'), 12002, 38381, 45952, 1720),
  НО: take(require('../../../assets/audio/dorozhka/no.mp3'), 16584, 74327, 84099, 2595),
  НУ: take(require('../../../assets/audio/dorozhka/nu.mp3'), 12002, 36978, 40660, 1630),
  НИ: take(require('../../../assets/audio/dorozhka/ni.mp3'), 15259, 76375, 85642, 2610),
  ЛА: take(require('../../../assets/audio/dorozhka/la.mp3'), 14994, 60229, 70072, 2277),
  ЛО: take(require('../../../assets/audio/dorozhka/lo.mp3'), 18704, 57505, 68999, 2083),
  ЛУ: take(require('../../../assets/audio/dorozhka/lu.mp3'), 14994, 59517, 69757, 2215),
  ЛИ: take(require('../../../assets/audio/dorozhka/li.mp3'), 17644, 57597, 69522, 2232),
  ЛЕ: take(require('../../../assets/audio/dorozhka/le.mp3'), 18969, 59528, 69588, 2071),
  ЛЁ: take(require('../../../assets/audio/dorozhka/lyo.mp3'), 16054, 57214, 69584, 2264),
  ЛЯ: take(require('../../../assets/audio/dorozhka/lya.mp3'), 16849, 57243, 69084, 2331),
  СА: take(require('../../../assets/audio/dorozhka/sa.mp3'), 19234, 74359, 83878, 2590),
  СО: take(require('../../../assets/audio/dorozhka/so.mp3'), 19499, 72419, 83437, 2610),
  СЫ: take(require('../../../assets/audio/dorozhka/syi.mp3'), 17644, 77179, 89611, 2680),
  СИ: take(require('../../../assets/audio/dorozhka/si.mp3'), 17909, 75239, 86083, 2500),
  ВА: take(require('../../../assets/audio/dorozhka/va.mp3'), 18704, 56956, 69183, 2321),
  ВО: take(require('../../../assets/audio/dorozhka/vo.mp3'), 18439, 61183, 69731, 2099),
  ВИ: take(require('../../../assets/audio/dorozhka/vii.mp3'), 17644, 58036, 69120, 2436),
  ВЕ: take(require('../../../assets/audio/dorozhka/ve.mp3'), 17644, 62092, 69770, 2270),
  ЗА: take(require('../../../assets/audio/dorozhka/za.mp3'), 19499, 78272, 88288, 2620),
  ЗИ: take(require('../../../assets/audio/dorozhka/zi.mp3'), 14994, 61707, 69923, 2219),
  ЗЕ: take(require('../../../assets/audio/dorozhka/ze.mp3'), 15259, 61772, 70098, 2307),
  РА: take(require('../../../assets/audio/dorozhka/ra.mp3'), 19499, 59101, 71530, 2400),
  РО: take(require('../../../assets/audio/dorozhka/ro.mp3'), 16054, 69674, 82159, 2581),
  РИ: take(require('../../../assets/audio/dorozhka/ri.mp3'), 12002, 31693, 37970, 1629),
  РЕ: take(require('../../../assets/audio/dorozhka/re.mp3'), 10412, 31513, 35809, 1650),
  ЩА: take(require('../../../assets/audio/dorozhka/shcha.mp3'), 15524, 62307, 70595, 2179),
  ЩЕ: take(require('../../../assets/audio/dorozhka/she.mp3'), 15524, 58325, 71022, 2518),
  ЩУ: take(require('../../../assets/audio/dorozhka/shu.mp3'), 10677, 43752, 50803, 1940),
  ША: take(require('../../../assets/audio/dorozhka/sha.mp3'), 19234, 77534, 85863, 2585),
  ШИ: take(require('../../../assets/audio/dorozhka/shi.mp3'), 17114, 62811, 70817, 2164),
  ЖА: take(require('../../../assets/audio/dorozhka/ja.mp3'), 17379, 74957, 82776, 2615),
  ЖИ: take(require('../../../assets/audio/dorozhka/ji.mp3'), 18174, 76325, 84540, 2625),
};

// Ищем похожую фазу рядом с переходом в гласную. Иначе при смешивании
// двух противоположных фаз «м» может ненадолго пропасть. Поиск только
// в момент финиша, на коротком отрезке в центре 50-мс перехода.
export function releaseOffset(
  take: { start: number; end: number; release: number }, elapsed: number, samples: Float32Array, rate: number,
): number {
  const { start, end, release } = take;
  const span = end - start;
  const position = elapsed < end ? elapsed : start + (elapsed - start) % span;
  const base = Math.round(position * rate);
  const target = Math.round(release * rate);
  const boundary = Math.round(end * rate);
  const loop = Math.round(span * rate);
  let best = -Infinity;
  let shift = 0;
  for (let d = 0; d < rate * .009; d += 2) {
    let score = 0;
    for (let i = Math.round(rate * .015); i < rate * .035; i += 5) {
      const x = base + i;
      const diff = samples[x < boundary ? x : x - loop] - samples[target + d + i];
      score -= diff * diff;
    }
    if (score > best) { best = score; shift = d; }
  }
  return (target + shift) / rate;
}
